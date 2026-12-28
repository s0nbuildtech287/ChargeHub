package com.chargehub.sync;

import com.chargehub.domain.Station;
import com.chargehub.repository.StationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Normalizes existing station operator/source metadata on startup and runs
 * a rate-limited background Nominatim reverse-geocoding job (<= 1 req/sec)
 * to fill in missing street addresses and cache them in the database.
 */
@Service
public class ReverseGeocodeJob {

    private static final Logger log = LoggerFactory.getLogger(ReverseGeocodeJob.class);

    private final StationRepository stationRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    public ReverseGeocodeJob(StationRepository stationRepository, ObjectMapper objectMapper) {
        this.stationRepository = stationRepository;
        this.objectMapper = objectMapper;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void normalizeExistingMetadataAsync() {
        Thread worker = new Thread(() -> {
            try {
                normalizeAllMetadata();
            } catch (Exception e) {
                log.warn("Metadata normalization warning: {}", e.getMessage());
            }
        }, "chargehub-metadata-normalizer");
        worker.setDaemon(true);
        worker.start();
    }

    @Transactional
    public void normalizeAllMetadata() {
        List<Station> all = stationRepository.findAll();
        List<Station> changed = new ArrayList<>();
        for (Station s : all) {
            boolean dirty = false;

            if (s.getOperatorName() == null || s.getOperatorName().isBlank()) {
                s.setOperatorName(inferOperatorName(s));
                dirty = true;
            }
            if (s.getDataSource() == null || s.getDataSource().isBlank()) {
                s.setDataSource(inferDataSource(s));
                dirty = true;
            }
            if (s.getPriceEstimated() == null) {
                s.setPriceEstimated(s.getSourceType() != Station.SourceType.CHARGEHUB);
                dirty = true;
            }
            if (s.getAddressResolved() == null) {
                boolean hasRealAddr = s.getAddress() != null
                        && !s.getAddress().isBlank()
                        && !s.getAddress().contains("(OpenStreetMap)")
                        && !s.getAddress().equalsIgnoreCase("Toàn quốc")
                        && !s.getAddress().equalsIgnoreCase("Việt Nam");
                s.setAddressResolved(hasRealAddr);
                dirty = true;
            }

            if (dirty) {
                changed.add(s);
            }
        }
        if (!changed.isEmpty()) {
            stationRepository.saveAll(changed);
            log.info("Normalized metadata for {} stations", changed.size());
        }
    }

    @Scheduled(fixedDelay = 15000, initialDelay = 12000)
    public void resolveMissingAddressesBatch() {
        List<Station> pending = stationRepository.findTop10ByAddressResolvedFalseOrAddressResolvedIsNullOrderByIdAsc();
        if (pending.isEmpty()) return;

        int processed = 0;
        for (Station s : pending) {
            if (processed >= 5) break; // Small batch per cycle to stay polite to Nominatim
            try {
                if (Boolean.TRUE.equals(s.getAddressResolved())) continue;
                String resolved = reverseGeocode(s.getLat(), s.getLng());
                if (resolved != null && !resolved.isBlank()) {
                    s.setAddress(resolved);
                    if (isGenericName(s.getName())) {
                        String op = s.getOperatorName() != null ? s.getOperatorName() : inferOperatorName(s);
                        String shortPlace = resolved.split(",")[0].trim();
                        s.setName(op + " – " + shortPlace);
                    }
                }
                s.setAddressResolved(true);
                stationRepository.save(s);
                processed++;
                Thread.sleep(1150); // Strictly <= 1 request/sec per Nominatim policy
            } catch (InterruptedException ie) {
                Thread.currentThread().interrupt();
                break;
            } catch (Exception e) {
                s.setAddressResolved(true);
                stationRepository.save(s);
            }
        }
    }

    private String reverseGeocode(double lat, double lng) {
        try {
            String url = String.format(
                    Locale.US,
                    "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=%.6f&lon=%.6f&zoom=18&addressdetails=1&accept-language=vi",
                    lat, lng
            );
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(5))
                    .header("User-Agent", "ChargeHub-Vietnam/1.0 (contact@chargehub.vn)")
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 200) {
                JsonNode root = objectMapper.readTree(res.body());
                String display = root.path("display_name").asText("");
                if (!display.isBlank()) {
                    return display.replaceAll(",\\s*\\d{5,6},\\s*Việt Nam$", "")
                            .replaceAll(",\\s*Việt Nam$", "")
                            .trim();
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    public static String inferOperatorName(Station s) {
        if (s.getSourceType() == Station.SourceType.VGREEN) {
            return "VinFast · V-Green";
        }
        if (s.getSourceType() == Station.SourceType.CHARGEHUB) {
            return "Đối tác ChargeHub";
        }
        String text = ((s.getName() != null ? s.getName() : "") + " " +
                (s.getAmenities() != null ? s.getAmenities() : "")).toLowerCase(Locale.ROOT);
        if (text.contains("vinfast") || text.contains("v-green") || text.contains("vgreen")) return "VinFast · V-Green";
        if (text.contains("charge+")) return "Charge+";
        if (text.contains("ev one") || text.contains("evone")) return "EV One";
        if (text.contains("evercharge")) return "EverCharge";
        if (text.contains("eboost")) return "EBoost";
        if (text.contains("evn")) return "EVN";
        if (text.contains("shell")) return "Shell Recharge";
        if (text.contains("dat bike")) return "Dat Bike";
        if (text.contains("evgo")) return "Evgo";
        return "Chưa xác định hãng";
    }

    private String inferDataSource(Station s) {
        if (s.getExternalOsmId() != null && !s.getExternalOsmId().isBlank()) return "OSM";
        if (s.getAmenities() != null && s.getAmenities().contains("Google Maps")) return "GOOGLE_MAPS";
        if (s.getSourceType() == Station.SourceType.CHARGEHUB) return "CHARGEHUB";
        if (s.getSourceType() == Station.SourceType.COMMUNITY) return "COMMUNITY";
        return "DILAB";
    }

    private boolean isGenericName(String name) {
        if (name == null || name.isBlank()) return true;
        String low = name.toLowerCase(Locale.ROOT);
        return low.startsWith("trạm sạc công cộng") || low.equals("trạm sạc vinfast");
    }
}
