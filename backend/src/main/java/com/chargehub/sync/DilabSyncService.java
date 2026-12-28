package com.chargehub.sync;

import com.chargehub.domain.Station;
import com.chargehub.repository.StationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.*;

@Service
public class DilabSyncService {

    private static final Logger log = LoggerFactory.getLogger(DilabSyncService.class);

    // Representative centers across all regions of Vietnam (North, Central, Highlands, South, Mekong)
    private static final List<double[]> VIETNAM_REGION_CENTERS = List.of(
            // Northern Vietnam
            new double[]{21.0285, 105.8542}, // Hanoi
            new double[]{20.8449, 106.6881}, // Hai Phong
            new double[]{20.9599, 107.0425}, // Ha Long / Quang Ninh
            new double[]{21.1861, 106.0763}, // Bac Ninh
            new double[]{21.2731, 106.1946}, // Bac Giang
            new double[]{20.9373, 106.3146}, // Hai Duong
            new double[]{20.6464, 106.0511}, // Hung Yen
            new double[]{20.4463, 106.3366}, // Thai Binh
            new double[]{20.4388, 106.1621}, // Nam Dinh
            new double[]{20.2506, 105.9745}, // Ninh Binh
            new double[]{20.5835, 105.9230}, // Ha Nam
            new double[]{21.3097, 105.6050}, // Vinh Phuc
            new double[]{21.3227, 105.4020}, // Phu Tho
            new double[]{21.5672, 105.8252}, // Thai Nguyen
            new double[]{21.8537, 106.7615}, // Lang Son
            new double[]{22.4856, 103.9707}, // Lao Cai
            new double[]{21.3256, 103.9188}, // Son La
            new double[]{19.8067, 105.7852}, // Thanh Hoa
            new double[]{18.6796, 105.6813}, // Vinh / Nghe An
            new double[]{18.3428, 105.9057}, // Ha Tinh
            // Central & Highlands
            new double[]{17.4689, 106.6223}, // Dong Hoi / Quang Binh
            new double[]{16.4637, 107.5909}, // Hue
            new double[]{16.0544, 108.2022}, // Da Nang
            new double[]{15.5736, 108.4740}, // Tam Ky / Quang Nam
            new double[]{15.1214, 108.8044}, // Quang Ngai
            new double[]{13.7829, 109.2197}, // Quy Nhon / Binh Dinh
            new double[]{12.2388, 109.1967}, // Nha Trang
            new double[]{13.9833, 108.0000}, // Gia Lai
            new double[]{12.6667, 108.0500}, // Buon Ma Thuot / Dak Lak
            new double[]{11.9404, 108.4583}, // Da Lat / Lam Dong
            // Southern Vietnam & Mekong
            new double[]{10.7769, 106.7009}, // HCMC
            new double[]{10.9804, 106.6519}, // Binh Duong
            new double[]{10.9465, 106.8427}, // Bien Hoa / Dong Nai
            new double[]{10.3460, 107.0843}, // Vung Tau
            new double[]{11.3100, 106.0983}, // Tay Ninh
            new double[]{10.3600, 106.3600}, // My Tho / Tien Giang
            new double[]{10.0452, 105.7469}, // Can Tho
            new double[]{10.3864, 105.4352}, // Long Xuyen / An Giang
            new double[]{10.0125, 105.0809}, // Rach Gia / Kien Giang
            new double[]{9.1768, 105.1524}   // Ca Mau
    );

    private final StationRepository stationRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    @Value("${chargehub.dilab.api-key:}")
    private String apiKey;

    @Value("${chargehub.dilab.base-url:https://api.dilab.vn/v1/open/stations}")
    private String baseUrl;

    public DilabSyncService(StationRepository stationRepository, ObjectMapper objectMapper) {
        this.stationRepository = stationRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public int syncAllVietnam() {
        if (!isConfigured()) {
            log.info("DILAB_API_KEY not set, skipping DiLab station sync.");
            return 0;
        }
        Set<String> existingIds = loadExistingExternalIds();
        int totalAdded = 0;
        for (double[] center : VIETNAM_REGION_CENTERS) {
            totalAdded += syncAreaAdaptive(center[0], center[1], 30.0, 0, existingIds);
        }
        log.info("DiLab full Vietnam sync finished: {} new stations added.", totalAdded);
        return totalAdded;
    }

    public int syncAroundPoint(double lat, double lng, double radiusKm) {
        if (!isConfigured()) return 0;
        Set<String> existingIds = loadExistingExternalIds();
        return syncAreaAdaptive(lat, lng, radiusKm, 0, existingIds);
    }

    private Set<String> loadExistingExternalIds() {
        Set<String> ids = new HashSet<>();
        stationRepository.findAll().forEach(s -> {
            if (s.getExternalOsmId() != null) {
                ids.add(s.getExternalOsmId());
            }
        });
        return ids;
    }

    /**
     * Recursively subdivides dense regions when the API indicates `truncated: true` (>200 stations).
     */
    private int syncAreaAdaptive(double lat, double lng, double radiusKm, int depth, Set<String> existingIds) {
        try {
            String url = String.format(
                    Locale.US,
                    "%s?lat=%.6f&lng=%.6f&radius_km=%.1f&type=charging",
                    baseUrl, lat, lng, radiusKm
            );
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(12))
                    .header("X-API-Key", apiKey)
                    .header("User-Agent", "ChargeHub-Vietnam/0.1")
                    .GET()
                    .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200) {
                log.warn("DiLab API returned {} for ({}, {})", res.statusCode(), lat, lng);
                return 0;
            }

            JsonNode root = objectMapper.readTree(res.body());
            JsonNode payload = root.path("payload");
            JsonNode items = payload.path("items");
            boolean truncated = payload.path("truncated").asBoolean(false);

            List<Station> batch = new ArrayList<>();
            for (JsonNode item : items) {
                String extId = "dilab/" + item.path("id").asText();
                if (existingIds.contains(extId)) continue;
                existingIds.add(extId);

                double sLat = item.path("lat").asDouble(0.0);
                double sLng = item.path("lng").asDouble(0.0);
                if (sLat == 0.0 || sLng == 0.0) continue;

                String name = item.path("name").asText("Tráº¡m sáº¡c cÃ´ng cá»™ng");
                String address = item.path("address").asText("");
                String province = item.path("province_name").asText("");
                if (address.isBlank()) {
                    address = province.isBlank() ? "Viá»‡t Nam" : province;
                }

                String city = resolveCityKey(province, sLat, sLng);
                String brand = item.path("brand").asText("");
                String lower = (name + " " + brand + " " + item.path("subtitle").asText("")).toLowerCase();
                Station.SourceType sourceType = (lower.contains("vinfast") || lower.contains("v-green") || lower.contains("vgreen") || lower.contains("tÆ° nhÃ¢n"))
                        ? Station.SourceType.VGREEN
                        : Station.SourceType.PUBLIC_OTHER;

                String vehicleStr = item.path("vehicle").asText("").toLowerCase();
                Station.VehicleSupport vehicleSupport = "car".equals(vehicleStr)
                        ? Station.VehicleSupport.CAR
                        : ("scooter".equals(vehicleStr) || "motorbike".equals(vehicleStr))
                                ? Station.VehicleSupport.SCOOTER
                                : Station.VehicleSupport.BOTH;

                Station.CrowdStatus crowdStatus = item.path("is_available").asBoolean(true)
                        ? Station.CrowdStatus.AVAILABLE
                        : Station.CrowdStatus.BUSY;

                StringBuilder amenities = new StringBuilder();
                String subtitle = item.path("subtitle").asText("");
                String powerLabel = item.path("power_label").asText("");
                String hours = item.path("opening_hours").asText("");
                if (!subtitle.isBlank()) amenities.append(subtitle);
                if (!powerLabel.isBlank()) {
                    if (!amenities.isEmpty()) amenities.append(" â€¢ ");
                    amenities.append(powerLabel);
                }
                if (!hours.isBlank()) {
                    if (!amenities.isEmpty()) amenities.append(" â€¢ ");
                    amenities.append(hours);
                }
                if (amenities.isEmpty()) amenities.append("Dá»¯ liá»‡u DiLab Open API");

                Station st = new Station();
                st.setExternalOsmId(extId);
                st.setName(name);
                st.setAddress(address);
                st.setCity(city);
                st.setLat(sLat);
                st.setLng(sLng);
                st.setSourceType(sourceType);
                st.setVehicleSupport(vehicleSupport);
                st.setCrowdStatus(crowdStatus);
                st.setAmenities(amenities.toString());
                st.setPricePerKwhVnd(3858L);
                st.setLastReportedAt(Instant.now());
                batch.add(st);
            }

            int added = 0;
            if (!batch.isEmpty()) {
                stationRepository.saveAll(batch);
                added += batch.size();
            }

            // Subdivide dense areas (e.g. Hanoi, HCMC, Nam Dinh) up to 2 levels deep
            if (truncated && depth < 2 && radiusKm >= 10.0) {
                double childRadius = radiusKm * 0.55;
                double offsetDeg = (radiusKm * 0.45) / 111.0;
                double[][] subCenters = {
                        {lat + offsetDeg, lng + offsetDeg},
                        {lat + offsetDeg, lng - offsetDeg},
                        {lat - offsetDeg, lng + offsetDeg},
                        {lat - offsetDeg, lng - offsetDeg}
                };
                for (double[] sub : subCenters) {
                    added += syncAreaAdaptive(sub[0], sub[1], childRadius, depth + 1, existingIds);
                }
            }
            return added;
        } catch (Exception ex) {
            log.warn("DiLab sync failed for ({}, {}): {}", lat, lng, ex.getMessage());
            return 0;
        }
    }

    private String resolveCityKey(String province, double lat, double lng) {
        String p = province.toLowerCase();
        if (p.contains("hÃ  ná»™i") || p.contains("hanoi") || (lat >= 20.85 && lat <= 21.25 && lng >= 105.60 && lng <= 106.02)) {
            return "Hanoi";
        }
        if (p.contains("há»“ chÃ­ minh") || p.contains("ho chi minh") || (lat >= 10.60 && lat <= 10.98 && lng >= 106.48 && lng <= 106.92)) {
            return "HCMC";
        }
        return province.isBlank() ? "ToÃ n quá»‘c" : province;
    }
}
