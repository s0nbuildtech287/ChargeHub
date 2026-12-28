package com.chargehub.sync;

import com.chargehub.domain.EvBrand;
import com.chargehub.domain.EvModel;
import com.chargehub.domain.EvVariant;
import com.chargehub.repository.EvBrandRepository;
import com.chargehub.repository.EvModelRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.*;

/**
 * Syncs structured EV technical specs from the open-source OpenEV Data dataset
 * (https://github.com/open-ev-data/open-ev-data-dataset).
 * Preserves any curated Vietnam VNĐ pricing already seeded in ChargeHub.
 */
@Service
public class VehicleSyncService {

    private static final Logger log = LoggerFactory.getLogger(VehicleSyncService.class);
    private static final String LATEST_RELEASE_API =
            "https://api.github.com/repos/open-ev-data/open-ev-data-dataset/releases/latest";
    private static final String FALLBACK_JSON_URL =
            "https://github.com/open-ev-data/open-ev-data-dataset/releases/download/v1.24.0/open-ev-data-v1.24.0.json";

    private static final Set<String> VIETNAM_RELEVANT_MAKES = Set.of(
            "vinfast", "byd", "hyundai", "kia", "mg-motor", "volvo",
            "porsche", "mercedes-benz", "bmw", "audi", "zeekr"
    );

    private static final Map<String, String> BRAND_COUNTRIES = Map.ofEntries(
            Map.entry("vinfast", "Việt Nam"),
            Map.entry("byd", "Trung Quốc"),
            Map.entry("hyundai", "Hàn Quốc"),
            Map.entry("kia", "Hàn Quốc"),
            Map.entry("mg-motor", "Anh / Trung Quốc"),
            Map.entry("volvo", "Thụy Điển"),
            Map.entry("porsche", "Đức"),
            Map.entry("mercedes-benz", "Đức"),
            Map.entry("bmw", "Đức"),
            Map.entry("audi", "Đức"),
            Map.entry("zeekr", "Trung Quốc")
    );

    private final EvBrandRepository brandRepository;
    private final EvModelRepository modelRepository;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final HttpClient httpClient = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(15))
            .followRedirects(HttpClient.Redirect.NORMAL)
            .build();

    public VehicleSyncService(EvBrandRepository brandRepository, EvModelRepository modelRepository) {
        this.brandRepository = brandRepository;
        this.modelRepository = modelRepository;
    }

    @Transactional
    public Map<String, Object> syncFromOpenEvData(boolean allBrands) {
        int modelsAdded = 0;
        int variantsAdded = 0;
        int totalScanned = 0;

        try {
            String assetUrl = resolveLatestJsonAssetUrl();
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(assetUrl))
                    .timeout(Duration.ofSeconds(40))
                    .header("User-Agent", "ChargeHub-VehicleSync/1.0")
                    .GET()
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() != 200) {
                throw new IllegalStateException("OpenEV Data HTTP " + resp.statusCode());
            }

            JsonNode root = objectMapper.readTree(resp.body());
            JsonNode arr = root.isArray() ? root : root.path("vehicles");
            if (!arr.isArray()) {
                return Map.of("status", "error", "message", "Unexpected OpenEV JSON format");
            }

            Map<String, EvBrand> brandCache = new HashMap<>();
            Map<String, EvModel> modelCache = new HashMap<>();
            modelRepository.findAll().forEach(m -> modelCache.put(m.getSlug(), m));

            for (JsonNode item : arr) {
                totalScanned++;
                String makeSlug = item.path("make").path("slug").asText("").trim().toLowerCase();
                String makeName = item.path("make").path("name").asText("").trim();
                String modelSlugRaw = item.path("model").path("slug").asText("").trim().toLowerCase();
                String modelNameRaw = item.path("model").path("name").asText("").trim();

                if (makeSlug.isEmpty() || modelSlugRaw.isEmpty()) continue;
                if (!allBrands && !VIETNAM_RELEVANT_MAKES.contains(makeSlug)) continue;

                EvBrand brand = brandCache.computeIfAbsent(makeSlug, s ->
                        brandRepository.findBySlug(s).orElseGet(() -> {
                            EvBrand b = new EvBrand();
                            b.setSlug(s);
                            b.setName(makeName.isEmpty() ? s : makeName);
                            b.setCountry(BRAND_COUNTRIES.getOrDefault(s, "Quốc tế"));
                            return brandRepository.save(b);
                        })
                );

                String targetModelSlug = resolveCanonicalModelSlug(makeSlug, modelSlugRaw);
                EvModel model = modelCache.get(targetModelSlug);
                if (model == null) {
                    model = new EvModel();
                    model.setSlug(targetModelSlug);
                    model.setName(makeName + " " + modelNameRaw);
                    model.setBrand(brand);
                    model.setVehicleType(mapVehicleType(item.path("vehicle_type").asText("")));
                    model.setSegment("Ô tô điện");
                    model.setReleaseYear(item.path("year").asInt(2025));
                    model.setSummary("Dữ liệu thông số kỹ thuật chuẩn hóa từ OpenEV Data (" + makeName + " " + modelNameRaw + ").");
                    model.setHighlights("Đồng bộ tự động từ OpenEV Data | Chuẩn quốc tế");
                    model = modelRepository.save(model);
                    modelCache.put(targetModelSlug, model);
                    modelsAdded++;
                }

                String trimName = item.path("trim").path("name").asText("Standard").trim();
                int year = item.path("year").asInt(2025);
                String variantLabel = trimName + " (" + year + ")";

                boolean exists = model.getVariants().stream()
                        .anyMatch(v -> v.getName().equalsIgnoreCase(variantLabel)
                                || v.getName().equalsIgnoreCase(trimName));
                if (exists) continue;

                double batteryKwh = item.path("battery").path("pack_capacity_kwh_net").asDouble(0);
                if (batteryKwh <= 0) {
                    batteryKwh = item.path("battery").path("pack_capacity_kwh_gross").asDouble(0);
                }
                int rangeKm = 0;
                JsonNode rated = item.path("range").path("rated");
                if (rated.isArray() && !rated.isEmpty()) {
                    rangeKm = (int) Math.round(rated.get(0).path("range_km").asDouble(0));
                }
                double motorKw = item.path("powertrain").path("system_power_kw").asDouble(0);
                if (batteryKwh <= 0 && rangeKm <= 0) continue;

                double dcKw = item.path("charging").path("dc").path("max_power_kw").asDouble(0);
                double acKw = item.path("charging").path("ac").path("max_power_kw").asDouble(0);
                String chargeLabel = dcKw > 0
                        ? String.format("DC tối đa %.0f kW • AC %.1f kW", dcKw, acKw > 0 ? acKw : 11.0)
                        : String.format("AC %.1f kW", acKw > 0 ? acKw : 7.4);

                String connectors = extractConnectors(item.path("charge_ports"));
                String chemistry = item.path("battery").path("chemistry").asText("Lithium-ion").toUpperCase();

                String sourceUrl = "";
                String verifiedAt = "2026-12-28";
                JsonNode sources = item.path("sources");
                if (sources.isArray() && !sources.isEmpty()) {
                    sourceUrl = sources.get(0).path("url").asText("");
                    String acc = sources.get(0).path("accessed_at").asText("");
                    if (acc.length() >= 10) verifiedAt = acc.substring(0, 10);
                }
                if (sourceUrl.isEmpty()) {
                    sourceUrl = "https://github.com/open-ev-data/open-ev-data-dataset";
                }

                EvVariant variant = new EvVariant();
                variant.setModel(model);
                variant.setName(variantLabel);
                variant.setPriceVnd(0L);
                variant.setBatteryKwh(Math.round(batteryKwh * 100.0) / 100.0);
                variant.setRangeKm(rangeKm);
                variant.setMotorKw(Math.round(motorKw * 10.0) / 10.0);
                variant.setChargeTimeLabel(chargeLabel);
                variant.setConnectorTypes(connectors);
                variant.setBatteryType(chemistry);
                variant.setCompatibleNetwork("vinfast".equals(makeSlug)
                        ? "V-Green (17.500+ điểm)"
                        : "Trạm công cộng CCS2 / Type 2");
                variant.setSourceUrl(sourceUrl);
                variant.setVerifiedAt(verifiedAt);

                model.getVariants().add(variant);
                modelRepository.save(model);
                variantsAdded++;
            }

            log.info("OpenEV Data sync complete: scanned={}, modelsAdded={}, variantsAdded={}",
                    totalScanned, modelsAdded, variantsAdded);
            return Map.of(
                    "status", "ok",
                    "totalScanned", totalScanned,
                    "modelsAdded", modelsAdded,
                    "variantsAdded", variantsAdded,
                    "totalModels", modelRepository.count()
            );
        } catch (Exception e) {
            log.warn("OpenEV Data sync failed: {}", e.getMessage());
            return Map.of(
                    "status", "error",
                    "message", e.getMessage() != null ? e.getMessage() : "Sync error",
                    "modelsAdded", modelsAdded,
                    "variantsAdded", variantsAdded
            );
        }
    }

    private String resolveLatestJsonAssetUrl() {
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(LATEST_RELEASE_API))
                    .timeout(Duration.ofSeconds(10))
                    .header("User-Agent", "ChargeHub-VehicleSync/1.0")
                    .GET()
                    .build();
            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() == 200) {
                JsonNode assets = objectMapper.readTree(resp.body()).path("assets");
                if (assets.isArray()) {
                    for (JsonNode a : assets) {
                        String dl = a.path("browser_download_url").asText("");
                        if (dl.endsWith(".json")) return dl;
                    }
                }
            }
        } catch (Exception ignored) {
            // Fall back to known release asset
        }
        return FALLBACK_JSON_URL;
    }

    private String resolveCanonicalModelSlug(String makeSlug, String modelSlug) {
        if ("vinfast".equals(makeSlug) && modelSlug.startsWith("vf")) {
            return modelSlug; // e.g. vf-3, vf-5, vf-6, vf-7, vf-8, vf-9
        }
        if ("mg-motor".equals(makeSlug) && "mg4-ev".equals(modelSlug)) {
            return "mg4-ev";
        }
        if (modelSlug.startsWith(makeSlug + "-")) {
            return modelSlug;
        }
        return makeSlug + "-" + modelSlug;
    }

    private EvModel.VehicleType mapVehicleType(String raw) {
        if (raw.contains("motorcycle") || raw.contains("scooter") || raw.contains("moped")) {
            return EvModel.VehicleType.SCOOTER;
        }
        return EvModel.VehicleType.CAR;
    }

    private String extractConnectors(JsonNode ports) {
        if (!ports.isArray() || ports.isEmpty()) return "CCS2 / Type 2";
        Set<String> list = new LinkedHashSet<>();
        for (JsonNode p : ports) {
            String c = p.path("connector").asText("").toUpperCase();
            if (!c.isEmpty()) list.add(c);
        }
        return list.isEmpty() ? "CCS2 / Type 2" : String.join(", ", list);
    }
}
