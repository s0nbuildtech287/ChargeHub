package com.chargehub.sync;

import com.chargehub.domain.Station;
import com.chargehub.domain.StationNewsLead;
import com.chargehub.repository.StationNewsLeadRepository;
import com.chargehub.service.StationService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.w3c.dom.Document;
import org.w3c.dom.Element;
import org.w3c.dom.NodeList;

import javax.xml.XMLConstants;
import javax.xml.parsers.DocumentBuilderFactory;
import java.io.ByteArrayInputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.NoSuchElementException;

@Service
public class DailySyncAgentService {

    private static final Logger log = LoggerFactory.getLogger(DailySyncAgentService.class);

    private static final List<String> RSS_QUERIES = List.of(
            "tráº¡m sáº¡c xe Ä‘iá»‡n khai trÆ°Æ¡ng",
            "siÃªu tráº¡m sáº¡c V-Green",
            "tá»§ Ä‘á»•i pin xe mÃ¡y Ä‘iá»‡n"
    );

    private static final List<String> KNOWN_PROVINCES = List.of(
            "HÃ  Ná»™i", "TP.HCM", "Há»“ ChÃ­ Minh", "Nam Äá»‹nh", "Ninh BÃ¬nh", "Háº£i PhÃ²ng",
            "ÄÃ  Náºµng", "Báº¯c Ninh", "Quáº£ng Ninh", "Thanh HÃ³a", "Nghá»‡ An", "Huáº¿",
            "KhÃ¡nh HÃ²a", "Nha Trang", "Cáº§n ThÆ¡", "BÃ¬nh DÆ°Æ¡ng", "Äá»“ng Nai", "VÅ©ng TÃ u",
            "LÃ o Cai", "ThÃ¡i NguyÃªn", "Háº£i DÆ°Æ¡ng", "ThÃ¡i BÃ¬nh", "VÄ©nh PhÃºc"
    );

    public record AgentStatus(
            Instant lastRunAt,
            int lastOsmAdded,
            int lastNewsAdded
    ) {}

    private final OsmSyncService osmSyncService;
    private final DilabSyncService dilabSyncService;
    private final StationNewsLeadRepository leadRepository;
    private final StationService stationService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    private volatile Instant lastRunAt;
    private volatile int lastOsmAdded;
    private volatile int lastNewsAdded;

    public DailySyncAgentService(
            OsmSyncService osmSyncService,
            DilabSyncService dilabSyncService,
            StationNewsLeadRepository leadRepository,
            StationService stationService,
            ObjectMapper objectMapper
    ) {
        this.osmSyncService = osmSyncService;
        this.dilabSyncService = dilabSyncService;
        this.leadRepository = leadRepository;
        this.stationService = stationService;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(6))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
    }

    @Scheduled(cron = "0 0 6 * * *")
    public void scheduledMorningScan() {
        log.info("Running scheduled 6:00 AM ChargeHub Daily Sync Agent...");
        runDailyScanNow();
    }

    public AgentStatus runDailyScanNow() {
        int dilabAdded = dilabSyncService.isConfigured() ? dilabSyncService.syncAllVietnam() : 0;
        int osmAdded = osmSyncService.syncVietnamStations();
        int newsAdded = scanPublicNewsRss();
        this.lastRunAt = Instant.now();
        this.lastOsmAdded = dilabAdded + osmAdded;
        this.lastNewsAdded = newsAdded;
        log.info("Daily Sync Agent finished: dilabAdded={}, osmAdded={}, newsAdded={}", dilabAdded, osmAdded, newsAdded);
        return getStatus();
    }

    public AgentStatus getStatus() {
        return new AgentStatus(lastRunAt, lastOsmAdded, lastNewsAdded);
    }

    private int scanPublicNewsRss() {
        int added = 0;
        for (String q : RSS_QUERIES) {
            try {
                String encoded = URLEncoder.encode(q, StandardCharsets.UTF_8);
                String rssUrl = "https://news.google.com/rss/search?q=" + encoded + "&hl=vi&gl=VN&ceid=VN:vi";
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(rssUrl))
                        .timeout(Duration.ofSeconds(10))
                        .header("User-Agent", "ChargeHub-DailyAgent/0.1")
                        .GET()
                        .build();

                HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (res.statusCode() != 200) {
                    log.warn("RSS returned status {} for query {}", res.statusCode(), q);
                    continue;
                }

                DocumentBuilderFactory factory = DocumentBuilderFactory.newInstance();
                factory.setFeature(XMLConstants.FEATURE_SECURE_PROCESSING, true);
                factory.setFeature("http://apache.org/xml/features/disallow-doctype-decl", true);
                Document doc = factory.newDocumentBuilder()
                        .parse(new ByteArrayInputStream(res.body().getBytes(StandardCharsets.UTF_8)));

                NodeList items = doc.getElementsByTagName("item");
                int maxPerQuery = Math.min(items.getLength(), 8);
                for (int i = 0; i < maxPerQuery; i++) {
                    Element item = (Element) items.item(i);
                    String title = getTagText(item, "title");
                    String link = getTagText(item, "link");
                    String pubDate = getTagText(item, "pubDate");
                    String source = getTagText(item, "source");

                    if (title.isBlank() || link.isBlank()) continue;
                    if (isNoiseArticle(title)) continue;
                    if (leadRepository.findBySourceUrl(link).isPresent()) continue;

                    StationNewsLead lead = new StationNewsLead();
                    lead.setTitle(title);
                    lead.setSourceUrl(link);
                    lead.setPublisher(source.isBlank() ? "Tin tá»©c cÃ´ng khai" : source);
                    lead.setPublishedAt(pubDate);
                    lead.setDetectedPlace(detectProvince(title));
                    lead.setCategory(detectCategory(title));
                    lead.setStatus(StationNewsLead.LeadStatus.PENDING);
                    leadRepository.save(lead);
                    added++;
                }
            } catch (Exception ex) {
                log.warn("Failed RSS scan for '{}': {}", q, ex.getMessage());
            }
        }
        return added;
    }

    @Transactional
    public Station approveLead(Long leadId, String customName, String customAddress, String customCity, Station.VehicleSupport support) {
        StationNewsLead lead = leadRepository.findById(leadId)
                .orElseThrow(() -> new NoSuchElementException("KhÃ´ng tÃ¬m tháº¥y tin gá»£i Ã½ #" + leadId));

        String place = (customCity != null && !customCity.isBlank())
                ? customCity
                : (lead.getDetectedPlace() != null ? lead.getDetectedPlace() : "HÃ  Ná»™i");
        String address = (customAddress != null && !customAddress.isBlank())
                ? customAddress
                : place;
        String name = (customName != null && !customName.isBlank())
                ? customName
                : "Tráº¡m má»›i tá»« tin tá»©c (" + place + ")";

        double[] coords = geocodeAddress(address + ", Viá»‡t Nam");
        double lat = coords != null ? coords[0] : 21.0285;
        double lng = coords != null ? coords[1] : 105.8048;

        String cityKey = place.toLowerCase().contains("hÃ  ná»™i") ? "Hanoi"
                : (place.toLowerCase().contains("há»“ chÃ­ minh") || place.toLowerCase().contains("hcm")) ? "HCMC"
                : place;

        Station created = stationService.createCommunityOrHostStation(
                name,
                address,
                cityKey,
                lat,
                lng,
                Station.SourceType.COMMUNITY,
                support != null ? support : Station.VehicleSupport.BOTH,
                "Nguá»“n tin tá»©c: " + lead.getPublisher(),
                null,
                null,
                3858L,
                0
        );

        lead.setStatus(StationNewsLead.LeadStatus.APPROVED);
        leadRepository.save(lead);
        return created;
    }

    @Transactional
    public void dismissLead(Long leadId) {
        StationNewsLead lead = leadRepository.findById(leadId)
                .orElseThrow(() -> new NoSuchElementException("KhÃ´ng tÃ¬m tháº¥y tin gá»£i Ã½ #" + leadId));
        lead.setStatus(StationNewsLead.LeadStatus.DISMISSED);
        leadRepository.save(lead);
    }

    @Transactional
    public int approveAllPendingLeads() {
        List<StationNewsLead> pending = leadRepository.findTop25ByStatusOrderByCreatedAtDesc(StationNewsLead.LeadStatus.PENDING);
        int count = 0;
        for (StationNewsLead lead : pending) {
            if (isNoiseArticle(lead.getTitle())) {
                lead.setStatus(StationNewsLead.LeadStatus.DISMISSED);
                leadRepository.save(lead);
                continue;
            }
            approveLead(
                    lead.getId(),
                    lead.getTitle().length() > 75 ? lead.getTitle().substring(0, 75) : lead.getTitle(),
                    lead.getDetectedPlace() != null ? lead.getDetectedPlace() : "Viá»‡t Nam",
                    lead.getDetectedPlace(),
                    Station.VehicleSupport.BOTH
            );
            count++;
        }
        return count;
    }

    @Transactional
    public int dismissAllPendingLeads() {
        List<StationNewsLead> pending = leadRepository.findTop25ByStatusOrderByCreatedAtDesc(StationNewsLead.LeadStatus.PENDING);
        for (StationNewsLead lead : pending) {
            lead.setStatus(StationNewsLead.LeadStatus.DISMISSED);
        }
        leadRepository.saveAll(pending);
        return pending.size();
    }

    private boolean isNoiseArticle(String title) {
        String lower = title.toLowerCase();
        return lower.contains("thuáº¿")
                || lower.contains("nháº­p kháº©u")
                || lower.contains("giáº£m giÃ¡")
                || lower.contains("podcast")
                || lower.contains("cá»• phiáº¿u")
                || lower.contains("Ä‘á» xuáº¥t miá»…n phÃ­")
                || lower.contains("tráº­n Ä‘á»‹a");
    }

    private double[] geocodeAddress(String query) {
        try {
            String encoded = URLEncoder.encode(query, StandardCharsets.UTF_8);
            String url = "https://nominatim.openstreetmap.org/search?format=jsonv2&q=" + encoded + "&limit=1&countrycodes=vn";
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(5))
                    .header("User-Agent", "ChargeHub-DailyAgent/0.1")
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 200) {
                JsonNode arr = objectMapper.readTree(res.body());
                if (arr.isArray() && !arr.isEmpty()) {
                    double lat = arr.get(0).path("lat").asDouble(0.0);
                    double lng = arr.get(0).path("lon").asDouble(0.0);
                    if (lat != 0.0 && lng != 0.0) return new double[]{lat, lng};
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private String getTagText(Element parent, String tagName) {
        NodeList list = parent.getElementsByTagName(tagName);
        if (list.getLength() == 0) return "";
        return list.item(0).getTextContent().trim();
    }

    private String detectProvince(String title) {
        String lower = title.toLowerCase();
        for (String p : KNOWN_PROVINCES) {
            if (lower.contains(p.toLowerCase())) {
                return p;
            }
        }
        return "ToÃ n quá»‘c";
    }

    private String detectCategory(String title) {
        String lower = title.toLowerCase();
        if (lower.contains("pin") || lower.contains("Ä‘á»•i pin") || lower.contains("lfp")) {
            return "PIN_CONG_NGHE";
        }
        if (lower.contains("ra máº¯t") || lower.contains("máº«u xe") || lower.contains("vf ")) {
            return "XE_MOI";
        }
        if (lower.contains("chÃ­nh sÃ¡ch") || lower.contains("vÃ¹ng phÃ¡t tháº£i") || lower.contains("vá»‰a hÃ¨")) {
            return "CHINH_SACH";
        }
        return "HA_TANG";
    }
}
