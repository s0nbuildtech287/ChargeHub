package com.chargehub.service;

import com.chargehub.sync.DilabSyncService;
import com.chargehub.sync.OsmSyncService;

import com.chargehub.domain.Port;
import com.chargehub.domain.Station;
import com.chargehub.domain.StatusReport;
import com.chargehub.repository.PortRepository;
import com.chargehub.repository.StationRepository;
import com.chargehub.repository.StatusReportRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
public class StationService {

    private final StationRepository stationRepository;
    private final PortRepository portRepository;
    private final StatusReportRepository statusReportRepository;
    private final DilabSyncService dilabSyncService;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public StationService(
            StationRepository stationRepository,
            PortRepository portRepository,
            StatusReportRepository statusReportRepository,
            DilabSyncService dilabSyncService,
            ObjectMapper objectMapper
    ) {
        this.stationRepository = stationRepository;
        this.portRepository = portRepository;
        this.statusReportRepository = statusReportRepository;
        this.dilabSyncService = dilabSyncService;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(4))
                .build();
    }

    @Transactional
    public List<Station> listStations(String city, String sourceType, String vehicleSupport, String query) {
        List<Station> all = (city != null && !city.isBlank() && !"ALL".equalsIgnoreCase(city))
                ? stationRepository.findByCityIgnoreCase(city)
                : stationRepository.findAll();

        List<Station> baseFiltered = all.stream()
                .filter(s -> !isNewsHeadlineStation(s))
                .filter(s -> {
                    if (sourceType != null && !sourceType.isBlank() && !"ALL".equalsIgnoreCase(sourceType)) {
                        return s.getSourceType().name().equalsIgnoreCase(sourceType);
                    }
                    return true;
                })
                .filter(s -> {
                    if (vehicleSupport != null && !vehicleSupport.isBlank() && !"ALL".equalsIgnoreCase(vehicleSupport)) {
                        if ("SCOOTER".equalsIgnoreCase(vehicleSupport)) {
                            return s.getVehicleSupport() == Station.VehicleSupport.SCOOTER
                                    || s.getVehicleSupport() == Station.VehicleSupport.BOTH;
                        }
                        if ("CAR".equalsIgnoreCase(vehicleSupport)) {
                            return s.getVehicleSupport() == Station.VehicleSupport.CAR
                                    || s.getVehicleSupport() == Station.VehicleSupport.BOTH;
                        }
                        return s.getVehicleSupport().name().equalsIgnoreCase(vehicleSupport);
                    }
                    return true;
                })
                .toList();

        if (query == null || query.isBlank()) {
            return baseFiltered;
        }

        String normQuery = normalizeVietnamese(query);
        List<Station> textMatches = baseFiltered.stream()
                .filter(s -> normalizeVietnamese(s.getName()).contains(normQuery)
                        || normalizeVietnamese(s.getAddress()).contains(normQuery)
                        || normalizeVietnamese(s.getCity()).contains(normQuery)
                        || (s.getAmenities() != null && normalizeVietnamese(s.getAmenities()).contains(normQuery)))
                .toList();

        if (!textMatches.isEmpty()) {
            return textMatches;
        }

        // Fallback: Geocode place/province name (e.g., "nam định", "đà nẵng") via Nominatim
        double[] geo = geocodeVietnamPlace(query);
        if (geo == null) {
            return List.of();
        }
        double targetLat = geo[0];
        double targetLng = geo[1];
        double south = geo[2] - 0.05;
        double north = geo[3] + 0.05;
        double west = geo[4] - 0.05;
        double east = geo[5] + 0.05;

        if (dilabSyncService.isConfigured()) {
            dilabSyncService.syncAroundPoint(targetLat, targetLng, 25.0);
        }

        List<Station> refreshedAll = (city != null && !city.isBlank() && !"ALL".equalsIgnoreCase(city))
                ? stationRepository.findByCityIgnoreCase(city)
                : stationRepository.findAll();

        List<Station> nearby = refreshedAll.stream()
                .filter(s -> sourceType == null || sourceType.isBlank() || "ALL".equalsIgnoreCase(sourceType)
                        || s.getSourceType().name().equalsIgnoreCase(sourceType))
                .filter(s -> (s.getLat() >= south && s.getLat() <= north && s.getLng() >= west && s.getLng() <= east)
                        || haversineKm(targetLat, targetLng, s.getLat(), s.getLng()) <= 45.0)
                .sorted(Comparator.comparingDouble(s -> haversineKm(targetLat, targetLng, s.getLat(), s.getLng())))
                .toList();

        // Resolve addresses for top 5 nearby results so province/street displays immediately
        int resolvedCount = 0;
        for (Station s : nearby) {
            if (resolvedCount >= 5) break;
            if (s.getAddress() != null && s.getAddress().contains("(OpenStreetMap)")) {
                resolveAddressIfGeneric(s.getId());
                resolvedCount++;
            }
        }
        return nearby;
    }

    private String normalizeVietnamese(String input) {
        if (input == null) return "";
        String decomposed = Normalizer.normalize(input, Normalizer.Form.NFD);
        return decomposed.replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase(Locale.ROOT);
    }

    private double[] geocodeVietnamPlace(String place) {
        try {
            String encoded = URLEncoder.encode(place + ", Việt Nam", StandardCharsets.UTF_8);
            String url = "https://nominatim.openstreetmap.org/search?format=jsonv2&q=" + encoded + "&limit=1&countrycodes=vn";
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(5))
                    .header("User-Agent", "ChargeHub-Vietnam-MVP/0.1")
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 200) {
                JsonNode arr = objectMapper.readTree(res.body());
                if (arr.isArray() && !arr.isEmpty()) {
                    JsonNode first = arr.get(0);
                    double lat = first.path("lat").asDouble(0.0);
                    double lng = first.path("lon").asDouble(0.0);
                    JsonNode bbox = first.path("boundingbox");
                    double s = bbox.isArray() && bbox.size() == 4 ? bbox.get(0).asDouble(lat) : lat;
                    double n = bbox.isArray() && bbox.size() == 4 ? bbox.get(1).asDouble(lat) : lat;
                    double w = bbox.isArray() && bbox.size() == 4 ? bbox.get(2).asDouble(lng) : lng;
                    double e = bbox.isArray() && bbox.size() == 4 ? bbox.get(3).asDouble(lng) : lng;
                    if (lat != 0.0 && lng != 0.0) {
                        return new double[]{lat, lng, s, n, w, e};
                    }
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private double haversineKm(double lat1, double lon1, double lat2, double lon2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLon = Math.toRadians(lon2 - lon1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLon / 2) * Math.sin(dLon / 2);
        return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    public java.util.Map<String, Long> getStats() {
        return java.util.Map.of(
                "total", stationRepository.count(),
                "chargehub", stationRepository.countBySourceType(Station.SourceType.CHARGEHUB),
                "vgreen", stationRepository.countBySourceType(Station.SourceType.VGREEN),
                "publicOther", stationRepository.countBySourceType(Station.SourceType.PUBLIC_OTHER),
                "community", stationRepository.countBySourceType(Station.SourceType.COMMUNITY)
        );
    }

    public List<Station> listInViewport(
            double minLat,
            double maxLat,
            double minLng,
            double maxLng,
            String sourceType,
            String operator,
            String vehicleSupport,
            int limit
    ) {
        int cap = Math.min(Math.max(limit, 50), 1000);
        return stationRepository.findInViewport(minLat, maxLat, minLng, maxLng).stream()
                .filter(s -> !isNewsHeadlineStation(s))
                .filter(s -> sourceType == null || sourceType.isBlank() || "ALL".equalsIgnoreCase(sourceType)
                        || s.getSourceType().name().equalsIgnoreCase(sourceType))
                .filter(s -> matchesOperator(s, operator))
                .filter(s -> matchesVehicle(s, vehicleSupport))
                .sorted(Comparator.comparingInt(s -> hasPoorMetadata(s) ? 1 : 0))
                .limit(cap)
                .toList();
    }

    public List<Station> listNearby(
            double lat,
            double lng,
            double radiusKm,
            String operator,
            String vehicleSupport,
            int limit
    ) {
        double safeRadius = Math.min(Math.max(radiusKm, 0.5), 50.0);
        int cap = Math.min(Math.max(limit, 10), 200);
        double deltaLat = safeRadius / 111.0;
        double deltaLng = safeRadius / (111.0 * Math.max(0.2, Math.cos(Math.toRadians(lat))));

        return stationRepository.findInViewport(lat - deltaLat, lat + deltaLat, lng - deltaLng, lng + deltaLng)
                .stream()
                .filter(s -> !isNewsHeadlineStation(s))
                .filter(s -> matchesOperator(s, operator))
                .filter(s -> matchesVehicle(s, vehicleSupport))
                .map(s -> {
                    double d = haversineKm(lat, lng, s.getLat(), s.getLng());
                    s.setDistanceKm(Math.round(d * 100.0) / 100.0);
                    return s;
                })
                .filter(s -> s.getDistanceKm() <= safeRadius)
                .sorted(Comparator
                        .comparingInt((Station s) -> hasPoorMetadata(s) ? 1 : 0)
                        .thenComparingDouble(Station::getDistanceKm))
                .limit(cap)
                .toList();
    }

    private boolean matchesOperator(Station s, String operator) {
        if (operator == null || operator.isBlank() || "ALL".equalsIgnoreCase(operator)) {
            return true;
        }
        if ("VGREEN".equalsIgnoreCase(operator)) {
            return s.getSourceType() == Station.SourceType.VGREEN;
        }
        if ("OTHER".equalsIgnoreCase(operator)) {
            return s.getSourceType() != Station.SourceType.VGREEN;
        }
        String op = s.getOperatorName() != null ? s.getOperatorName() : "";
        return op.toLowerCase(Locale.ROOT).contains(operator.toLowerCase(Locale.ROOT));
    }

    private boolean matchesVehicle(Station s, String vehicleSupport) {
        if (vehicleSupport == null || vehicleSupport.isBlank() || "ALL".equalsIgnoreCase(vehicleSupport)) {
            return true;
        }
        if ("SCOOTER".equalsIgnoreCase(vehicleSupport)) {
            return s.getVehicleSupport() == Station.VehicleSupport.SCOOTER
                    || s.getVehicleSupport() == Station.VehicleSupport.BOTH;
        }
        if ("CAR".equalsIgnoreCase(vehicleSupport)) {
            return s.getVehicleSupport() == Station.VehicleSupport.CAR
                    || s.getVehicleSupport() == Station.VehicleSupport.BOTH;
        }
        return s.getVehicleSupport().name().equalsIgnoreCase(vehicleSupport);
    }

    private boolean hasPoorMetadata(Station s) {
        String name = s.getName() != null ? s.getName().toLowerCase(Locale.ROOT) : "";
        boolean genericName = name.isBlank() || name.startsWith("trạm sạc công cộng");
        boolean noAddr = Boolean.FALSE.equals(s.getAddressResolved())
                || (s.getAddress() != null && s.getAddress().contains("(OpenStreetMap)"));
        return genericName && noAddr;
    }

    private boolean isNewsHeadlineStation(Station s) {
        String ds = s.getDataSource() != null ? s.getDataSource() : "";
        String am = s.getAmenities() != null ? s.getAmenities().toLowerCase(Locale.ROOT) : "";
        return "COMMUNITY".equalsIgnoreCase(ds) && (am.startsWith("nguồn tin") || am.contains("nguồn tin:"));
    }

    public Station getStation(Long id) {
        return stationRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy trạm sạc #" + id));
    }

    @Transactional
    public Station resolveAddressIfGeneric(Long id) {
        Station station = getStation(id);
        if (station.getAddress() != null && station.getAddress().contains("(OpenStreetMap)")) {
            try {
                String url = String.format(
                        Locale.US,
                        "https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=%.6f&lon=%.6f&accept-language=vi",
                        station.getLat(),
                        station.getLng()
                );
                HttpRequest req = HttpRequest.newBuilder()
                        .uri(URI.create(url))
                        .timeout(Duration.ofSeconds(5))
                        .header("User-Agent", "ChargeHub-Vietnam-MVP/0.1")
                        .GET()
                        .build();
                HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
                if (res.statusCode() == 200) {
                    JsonNode root = objectMapper.readTree(res.body());
                    String displayName = root.path("display_name").asText("");
                    if (!displayName.isBlank()) {
                        // Trim trailing ", Việt Nam" and postal code for cleaner Vietnamese display
                        String cleaned = displayName.replaceAll(",\\s*\\d{5,6},\\s*Việt Nam$", "")
                                .replaceAll(",\\s*Việt Nam$", "");
                        station.setAddress(cleaned);
                        stationRepository.save(station);
                    }
                }
            } catch (Exception ignored) {
                // Keep existing fallback address if Nominatim is unreachable
            }
        }
        return station;
    }

    @Transactional
    public StatusReport submitStatusReport(Long stationId, Station.CrowdStatus status, String note, String reporterPhone) {
        return submitStatusReport(stationId, status, note, reporterPhone, null, null);
    }

    @Transactional
    public StatusReport submitStatusReport(
            Long stationId,
            Station.CrowdStatus status,
            String note,
            String reporterPhone,
            Long userId,
            String userName
    ) {
        Station station = getStation(stationId);
        station.setCrowdStatus(status);
        station.setLastReportedAt(Instant.now());
        stationRepository.save(station);

        StatusReport report = new StatusReport();
        report.setStationId(stationId);
        report.setReportedStatus(status);
        report.setNote(note);
        report.setReporterPhone(reporterPhone);
        report.setUserId(userId);
        report.setUserName(userName);
        return statusReportRepository.save(report);
    }

    public List<StatusReport> getRecentReports(Long stationId) {
        return statusReportRepository.findTop10ByStationIdOrderByCreatedAtDesc(stationId);
    }

    @Transactional
    public Station createCommunityOrHostStation(
            String name,
            String address,
            String city,
            double lat,
            double lng,
            Station.SourceType sourceType,
            Station.VehicleSupport vehicleSupport,
            String amenities,
            String hostName,
            String hostPhone,
            Long pricePerKwhVnd,
            int initialPorts
    ) {
        Station station = new Station();
        station.setName(name);
        station.setAddress(address);
        station.setCity(city == null || city.isBlank() ? "Hanoi" : city);
        station.setLat(lat);
        station.setLng(lng);
        station.setSourceType(sourceType != null ? sourceType : Station.SourceType.COMMUNITY);
        station.setVehicleSupport(vehicleSupport != null ? vehicleSupport : Station.VehicleSupport.SCOOTER);
        station.setCrowdStatus(Station.CrowdStatus.AVAILABLE);
        station.setAmenities(amenities);
        String hay = ((name != null ? name : "") + " " + (amenities != null ? amenities : "")).toLowerCase(Locale.ROOT);
        boolean isSwap = hay.contains("đổi pin") || hay.contains("tủ pin") || hay.contains("battery_swap") || hay.contains("battery swap") || hay.contains("selex");
        station.setFacilityType(isSwap ? Station.FacilityType.BATTERY_SWAP : Station.FacilityType.CHARGING);
        station.setHostName(hostName);
        station.setHostPhone(hostPhone);
        station.setPricePerKwhVnd(pricePerKwhVnd != null ? pricePerKwhVnd : 4000L);
        station.setLastReportedAt(Instant.now());

        Station saved = stationRepository.save(station);

        if (saved.getSourceType() == Station.SourceType.CHARGEHUB && initialPorts > 0) {
            String prefix = "CH-" + saved.getId() + "-";
            for (int i = 1; i <= initialPorts; i++) {
                Port port = new Port();
                port.setStation(saved);
                port.setPortCode(prefix + "P" + i + "-" + UUID.randomUUID().toString().substring(0, 4).toUpperCase());
                port.setLabel("Ổ số " + i + " (220V - 16A)");
                port.setStatus(Port.PortStatus.IDLE);
                portRepository.save(port);
                saved.getPorts().add(port);
            }
        }
        return saved;
    }
}
