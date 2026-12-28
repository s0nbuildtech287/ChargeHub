package com.chargehub.sync;

import com.chargehub.domain.Station;
import com.chargehub.repository.StationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

@Service
public class OsmSyncService {

    private static final Logger log = LoggerFactory.getLogger(OsmSyncService.class);
    private static final String OVERPASS_URL = "https://overpass-api.de/api/interpreter";

    private final StationRepository stationRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public OsmSyncService(StationRepository stationRepository, ObjectMapper objectMapper) {
        this.stationRepository = stationRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(8))
                .build();
    }

    public int syncVietnamStations() {
        // Strictly within Vietnam national boundary (ISO3166-1 = VN)
        // Include amenity=charging_station plus stations tagged by name/brand (V-Green, Tráº¡m sáº¡c, EBoost, EV One)
        String query = "[out:json][timeout:35];area[\"ISO3166-1\"=\"VN\"]->.vn;("
                + "node[\"amenity\"=\"charging_station\"](area.vn);"
                + "way[\"amenity\"=\"charging_station\"](area.vn);"
                + "node[\"amenity\"=\"battery_swap\"](area.vn);"
                + "way[\"amenity\"=\"battery_swap\"](area.vn);"
                + "node[\"name\"~\"Trạm sạc|V-Green|VGreen|EBoost|EV One|đổi pin|tủ pin|Selex\",i](area.vn);"
                + "way[\"name\"~\"Trạm sạc|V-Green|VGreen|EBoost|EV One|đổi pin|tủ pin|Selex\",i](area.vn);"
                + "node[\"brand\"~\"V-Green|VGreen|EBoost|EV One|Selex\",i](area.vn);"
                + ");out center;";
        try {
            String body = "data=" + URLEncoder.encode(query, StandardCharsets.UTF_8);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(OVERPASS_URL))
                    .timeout(Duration.ofSeconds(35))
                    .header("Content-Type", "application/x-www-form-urlencoded")
                    .header("User-Agent", "ChargeHub-Vietnam-MVP/0.1")
                    .POST(HttpRequest.BodyPublishers.ofString(body))
                    .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200) {
                log.warn("Overpass API returned status {} for Vietnam", res.statusCode());
                return 0;
            }

            Set<String> existingOsmIds = new HashSet<>();
            stationRepository.findAll().forEach(s -> {
                if (s.getExternalOsmId() != null) {
                    existingOsmIds.add(s.getExternalOsmId());
                }
            });

            JsonNode root = objectMapper.readTree(res.body());
            JsonNode elements = root.path("elements");
            List<Station> toSave = new ArrayList<>();

            for (JsonNode el : elements) {
                String osmId = el.path("type").asText() + "/" + el.path("id").asText();
                if (existingOsmIds.contains(osmId)) {
                    continue;
                }
                existingOsmIds.add(osmId);

                double lat = el.has("lat") ? el.path("lat").asDouble() : el.path("center").path("lat").asDouble();
                double lng = el.has("lon") ? el.path("lon").asDouble() : el.path("center").path("lon").asDouble();
                if (lat == 0.0 || lng == 0.0) continue;

                JsonNode tags = el.path("tags");
                String brand = tags.path("brand").asText(tags.path("operator").asText(""));
                String name = tags.path("name").asText("");
                String city = resolveCity(lat, lng, tags);

                if (name.isBlank()) {
                    name = brand.isBlank() ? "Tráº¡m sáº¡c cÃ´ng cá»™ng (" + displayCity(city) + ")" : "Tráº¡m sáº¡c " + brand;
                } else {
                    name = name.replaceAll("(?i)^(Tráº¡m sáº¡c\\s+)+", "Tráº¡m sáº¡c ");
                }

                String street = tags.path("addr:street").asText("");
                String district = tags.path("addr:district").asText("");
                String provinceTag = tags.path("addr:province").asText(tags.path("addr:city").asText(""));
                String address;
                if (!street.isBlank()) {
                    address = street + (district.isBlank() ? "" : ", " + district) + ", " + displayCity(city);
                } else if (!provinceTag.isBlank()) {
                    address = provinceTag + " (OpenStreetMap)";
                } else {
                    address = displayCity(city) + " (OpenStreetMap)";
                }

                String lowerBrand = (brand + " " + name).toLowerCase();
                Station.SourceType sourceType = (lowerBrand.contains("vinfast") || lowerBrand.contains("v-green") || lowerBrand.contains("vgreen"))
                        ? Station.SourceType.VGREEN
                        : Station.SourceType.PUBLIC_OTHER;

                Station st = new Station();
                st.setExternalOsmId(osmId);
                st.setName(name);
                st.setAddress(address);
                st.setDataSource("OSM");
                st.setAddressResolved(!street.isBlank());
                st.setPriceEstimated(true);
                st.setOperatorName(sourceType == Station.SourceType.VGREEN
                        ? "VinFast · V-Green"
                        : (!brand.isBlank() ? brand : "Chưa xác định hãng"));
                String hours = tags.path("opening_hours").asText("");
                if (!hours.isBlank()) st.setOpeningHours(hours);
                st.setCity(city);
                st.setLat(lat);
                st.setLng(lng);
                st.setSourceType(sourceType);
                boolean isSwap = "battery_swap".equalsIgnoreCase(tags.path("amenity").asText(""))
                        || lowerBrand.contains("đổi pin")
                        || lowerBrand.contains("tủ pin")
                        || lowerBrand.contains("selex");
                st.setFacilityType(isSwap ? Station.FacilityType.BATTERY_SWAP : Station.FacilityType.CHARGING);
                st.setVehicleSupport(isSwap ? Station.VehicleSupport.SCOOTER : resolveVehicleSupport(name, tags));
                st.setVerificationStatus(Station.VerificationStatus.UNVERIFIED);
                st.setSourceUrl("https://www.openstreetmap.org/" + osmId);
                st.setCrowdStatus(Station.CrowdStatus.UNKNOWN);
                st.setAmenities(isSwap ? "Tủ đổi pin · Dữ liệu công khai OpenStreetMap" : "Dữ liệu công khai OpenStreetMap");
                st.setPricePerKwhVnd(3858L);
                toSave.add(st);
            }

            if (!toSave.isEmpty()) {
                stationRepository.saveAll(toSave);
            }
            log.info("Synced {} real OSM charging stations across Vietnam.", toSave.size());
            return toSave.size();
        } catch (Exception ex) {
            log.warn("Could not sync full Vietnam OSM stations: {}", ex.getMessage());
            return 0;
        }
    }

    private String resolveCity(double lat, double lng, JsonNode tags) {
        String raw = (tags.path("addr:city").asText("") + " " + tags.path("addr:province").asText("")).toLowerCase();
        if (raw.contains("hÃ  ná»™i") || raw.contains("hanoi") || (lat >= 20.85 && lat <= 21.25 && lng >= 105.60 && lng <= 106.02)) {
            return "Hanoi";
        }
        if (raw.contains("há»“ chÃ­ minh") || raw.contains("ho chi minh") || raw.contains("hcm") || (lat >= 10.60 && lat <= 10.98 && lng >= 106.48 && lng <= 106.92)) {
            return "HCMC";
        }
        String cityTag = tags.path("addr:province").asText(tags.path("addr:city").asText(""));
        return cityTag.isBlank() ? "ToÃ n quá»‘c" : cityTag;
    }

    private String displayCity(String city) {
        if ("Hanoi".equals(city)) return "HÃ  Ná»™i";
        if ("HCMC".equals(city)) return "TP.HCM";
        return city;
    }

    private Station.VehicleSupport resolveVehicleSupport(String name, JsonNode tags) {
        String lower = name.toLowerCase();
        boolean hasScooterTag = "yes".equalsIgnoreCase(tags.path("motorcycle").asText(""))
                || "yes".equalsIgnoreCase(tags.path("scooter").asText(""))
                || "yes".equalsIgnoreCase(tags.path("moped").asText(""))
                || lower.contains("xe mÃ¡y")
                || lower.contains("Ä‘á»•i pin");
        boolean hasCarTag = "yes".equalsIgnoreCase(tags.path("motorcar").asText(""))
                || tags.has("socket:ccs2")
                || tags.has("socket:type2")
                || tags.has("socket:chademo")
                || lower.contains("Ã´ tÃ´")
                || lower.contains("oto");

        if (hasScooterTag && !hasCarTag) return Station.VehicleSupport.SCOOTER;
        if (hasCarTag && !hasScooterTag) return Station.VehicleSupport.CAR;
        return Station.VehicleSupport.BOTH;
    }
}
