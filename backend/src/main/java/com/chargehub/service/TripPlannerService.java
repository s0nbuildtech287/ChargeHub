package com.chargehub.service;

import com.chargehub.domain.EvModel;
import com.chargehub.domain.EvVariant;
import com.chargehub.domain.Station;
import com.chargehub.repository.EvModelRepository;
import com.chargehub.repository.StationRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.Duration;
import java.util.*;

@Service
public class TripPlannerService {

    public record CorridorStop(
            Station station,
            double distanceToRouteKm,
            double distanceAlongRouteKm,
            boolean recommended
    ) {}

    public record CorridorTripResult(
            String fromLabel,
            String toLabel,
            double fromLat,
            double fromLng,
            double toLat,
            double toLng,
            String vehicleName,
            int vehicleRangeKm,
            RouteService.RouteResult route,
            List<CorridorStop> stops
    ) {}

    private static final Map<String, double[]> VN_PLACE_CACHE = Map.ofEntries(
            Map.entry("ha noi", new double[]{21.0285, 105.8542}),
            Map.entry("tp hcm", new double[]{10.7769, 106.7009}),
            Map.entry("ho chi minh", new double[]{10.7769, 106.7009}),
            Map.entry("sai gon", new double[]{10.7769, 106.7009}),
            Map.entry("hai phong", new double[]{20.8449, 106.6881}),
            Map.entry("da nang", new double[]{16.0544, 108.2022}),
            Map.entry("nam dinh", new double[]{20.4388, 106.1621}),
            Map.entry("ninh binh", new double[]{20.2506, 105.9745}),
            Map.entry("thanh hoa", new double[]{19.8067, 105.7852}),
            Map.entry("vinh", new double[]{18.6796, 105.6813}),
            Map.entry("hue", new double[]{16.4637, 107.5909}),
            Map.entry("nha trang", new double[]{12.2388, 109.1967}),
            Map.entry("da lat", new double[]{11.9404, 108.4583}),
            Map.entry("can tho", new double[]{10.0452, 105.7469}),
            Map.entry("thai nguyen", new double[]{21.5672, 105.8252}),
            Map.entry("ha long", new double[]{20.9599, 107.0425}),
            Map.entry("quang ninh", new double[]{20.9599, 107.0425}),
            Map.entry("vung tau", new double[]{10.3460, 107.0843}),
            Map.entry("bac ninh", new double[]{21.1861, 106.0763}),
            Map.entry("hai duong", new double[]{20.9373, 106.3146}),
            Map.entry("hung yen", new double[]{20.6464, 106.0511})
    );

    private final RouteService routeService;
    private final StationRepository stationRepository;
    private final EvModelRepository evModelRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public TripPlannerService(
            RouteService routeService,
            StationRepository stationRepository,
            EvModelRepository evModelRepository,
            ObjectMapper objectMapper
    ) {
        this.routeService = routeService;
        this.stationRepository = stationRepository;
        this.evModelRepository = evModelRepository;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(6))
                .build();
    }

    public CorridorTripResult planCorridorTrip(
            String from,
            String to,
            Double fromLat,
            Double fromLng,
            Double toLat,
            Double toLng,
            String mode,
            double corridorKm,
            String vehicleSlug
    ) {
        double[] origin = (fromLat != null && fromLng != null)
                ? new double[]{fromLat, fromLng}
                : resolvePlace(from);
        double[] dest = (toLat != null && toLng != null)
                ? new double[]{toLat, toLng}
                : resolvePlace(to);

        if (origin == null) {
            throw new IllegalArgumentException("Không tìm thấy tọa độ điểm xuất phát: " + from);
        }
        if (dest == null) {
            throw new IllegalArgumentException("Không tìm thấy tọa độ điểm đến: " + to);
        }

        boolean isScooter = "SCOOTER".equalsIgnoreCase(mode);
        double safeCorridor = Math.max(0.5, Math.min(15.0, corridorKm));

        RouteService.RouteResult route = routeService.computeRoute(
                origin[0], origin[1], dest[0], dest[1], isScooter ? "SCOOTER" : "CAR"
        );

        String vehicleName = isScooter ? "Xe máy điện VinFast" : "VinFast VF 5";
        int vehicleRangeKm = isScooter ? 120 : 326;
        if (vehicleSlug != null && !vehicleSlug.isBlank()) {
            Optional<EvModel> opt = evModelRepository.findBySlug(vehicleSlug.trim());
            if (opt.isPresent()) {
                EvModel m = opt.get();
                vehicleName = m.getName();
                int maxRange = m.getVariants().stream()
                        .mapToInt(EvVariant::getRangeKm)
                        .max()
                        .orElse(vehicleRangeKm);
                if (maxRange > 0) vehicleRangeKm = maxRange;
            }
        }

        List<double[]> sampled = downsample(route.coordinates(), 120);
        if (sampled.size() < 2) {
            sampled = List.of(origin, dest);
        }

        double[] cumKm = new double[sampled.size()];
        double minLat = Double.MAX_VALUE, maxLat = -Double.MAX_VALUE;
        double minLng = Double.MAX_VALUE, maxLng = -Double.MAX_VALUE;
        for (int i = 0; i < sampled.size(); i++) {
            double[] pt = sampled.get(i);
            minLat = Math.min(minLat, pt[0]);
            maxLat = Math.max(maxLat, pt[0]);
            minLng = Math.min(minLng, pt[1]);
            maxLng = Math.max(maxLng, pt[1]);
            if (i > 0) {
                cumKm[i] = cumKm[i - 1] + haversineKm(sampled.get(i - 1)[0], sampled.get(i - 1)[1], pt[0], pt[1]);
            }
        }
        double padDeg = (safeCorridor / 111.0) + 0.02;

        List<CorridorStop> candidates = new ArrayList<>();
        for (Station s : stationRepository.findAll()) {
            if (s.getLat() < minLat - padDeg || s.getLat() > maxLat + padDeg
                    || s.getLng() < minLng - padDeg || s.getLng() > maxLng + padDeg) {
                continue;
            }
            if (isScooter) {
                if (s.getVehicleSupport() == Station.VehicleSupport.CAR) continue;
            } else {
                if (s.getVehicleSupport() == Station.VehicleSupport.SCOOTER) continue;
            }

            double bestDist = Double.MAX_VALUE;
            double bestAlong = 0.0;
            for (int i = 0; i < sampled.size() - 1; i++) {
                double[] a = sampled.get(i);
                double[] b = sampled.get(i + 1);
                double[] proj = projectPointToSegment(s.getLat(), s.getLng(), a[0], a[1], b[0], b[1]);
                if (proj[0] < bestDist) {
                    bestDist = proj[0];
                    bestAlong = cumKm[i] + proj[1] * (cumKm[i + 1] - cumKm[i]);
                }
            }

            if (bestDist <= safeCorridor) {
                candidates.add(new CorridorStop(
                        s,
                        Math.round(bestDist * 100.0) / 100.0,
                        Math.round(bestAlong * 10.0) / 10.0,
                        false
                ));
            }
        }

        candidates.sort(Comparator.comparingDouble(CorridorStop::distanceAlongRouteKm));

        // Pick recommended charging stops along route every ~65% of vehicle range
        double stepTargetKm = Math.max(40.0, vehicleRangeKm * 0.65);
        Set<Long> recommendedIds = new HashSet<>();
        if (route.distanceKm() > stepTargetKm && !candidates.isEmpty()) {
            double nextStopTarget = stepTargetKm;
            while (nextStopTarget < route.distanceKm() - 15.0) {
                final double target = nextStopTarget;
                candidates.stream()
                        .filter(c -> c.distanceAlongRouteKm() >= target * 0.55 && c.distanceAlongRouteKm() <= target * 1.15)
                        .min(Comparator.comparingDouble(c -> Math.abs(c.distanceAlongRouteKm() - target) + c.distanceToRouteKm() * 5.0))
                        .ifPresent(best -> recommendedIds.add(best.station().getId()));
                nextStopTarget += stepTargetKm;
            }
        }

        // Sample stops evenly along the ENTIRE route so inner-city clusters at km 0 don't crowd out the rest
        int bucketCount = 30;
        double totalLen = Math.max(1.0, route.distanceKm());
        double bucketSize = totalLen / bucketCount;
        Map<Integer, List<CorridorStop>> buckets = new TreeMap<>();
        for (CorridorStop c : candidates) {
            int b = Math.min(bucketCount - 1, Math.max(0, (int) (c.distanceAlongRouteKm() / bucketSize)));
            buckets.computeIfAbsent(b, k -> new ArrayList<>()).add(c);
        }

        List<CorridorStop> sampledStops = new ArrayList<>();
        Set<Long> addedIds = new HashSet<>();
        for (List<CorridorStop> group : buckets.values()) {
            group.sort(Comparator
                    .comparing((CorridorStop c) -> !recommendedIds.contains(c.station().getId()))
                    .thenComparingDouble(CorridorStop::distanceToRouteKm));
            int take = Math.min(2, group.size());
            for (int i = 0; i < take; i++) {
                CorridorStop c = group.get(i);
                if (addedIds.add(c.station().getId())) {
                    sampledStops.add(c);
                }
            }
        }
        // Ensure all recommended stops are included
        for (CorridorStop c : candidates) {
            if (recommendedIds.contains(c.station().getId()) && addedIds.add(c.station().getId())) {
                sampledStops.add(c);
            }
        }

        List<CorridorStop> finalStops = sampledStops.stream()
                .sorted(Comparator.comparingDouble(CorridorStop::distanceAlongRouteKm))
                .map(c -> new CorridorStop(
                        c.station(),
                        c.distanceToRouteKm(),
                        c.distanceAlongRouteKm(),
                        recommendedIds.contains(c.station().getId())
                ))
                .toList();

        return new CorridorTripResult(
                from != null && !from.isBlank() ? from : "Vị trí xuất phát",
                to != null && !to.isBlank() ? to : "Điểm đến",
                origin[0], origin[1], dest[0], dest[1],
                vehicleName,
                vehicleRangeKm,
                route,
                finalStops
        );
    }

    private double[] resolvePlace(String query) {
        if (query == null || query.isBlank()) return null;
        String norm = normalize(query);
        for (Map.Entry<String, double[]> entry : VN_PLACE_CACHE.entrySet()) {
            if (norm.equals(entry.getKey()) || norm.contains(entry.getKey())) {
                return entry.getValue();
            }
        }
        try {
            String url = "https://nominatim.openstreetmap.org/search?format=json&countrycodes=vn&limit=1&q="
                    + URLEncoder.encode(query.trim(), StandardCharsets.UTF_8);
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(6))
                    .header("User-Agent", "ChargeHub-Vietnam/1.0")
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() == 200) {
                JsonNode arr = objectMapper.readTree(res.body());
                if (arr.isArray() && !arr.isEmpty()) {
                    double lat = arr.get(0).path("lat").asDouble();
                    double lon = arr.get(0).path("lon").asDouble();
                    if (lat != 0 && lon != 0) return new double[]{lat, lon};
                }
            }
        } catch (Exception ignored) {
        }
        return null;
    }

    private List<double[]> downsample(List<double[]> coords, int maxPts) {
        if (coords == null || coords.size() <= maxPts) return coords == null ? List.of() : coords;
        List<double[]> out = new ArrayList<>(maxPts);
        double step = (double) (coords.size() - 1) / (maxPts - 1);
        for (int i = 0; i < maxPts; i++) {
            out.add(coords.get((int) Math.round(i * step)));
        }
        return out;
    }

    // Returns [distanceKm, t in 0..1 along segment AB]
    private double[] projectPointToSegment(double pLat, double pLng, double aLat, double aLng, double bLat, double bLng) {
        double dLat = bLat - aLat;
        double dLng = bLng - aLng;
        double lenSq = dLat * dLat + dLng * dLng;
        double t = lenSq > 1e-12 ? ((pLat - aLat) * dLat + (pLng - aLng) * dLng) / lenSq : 0.0;
        t = Math.max(0.0, Math.min(1.0, t));
        double projLat = aLat + t * dLat;
        double projLng = aLng + t * dLng;
        return new double[]{haversineKm(pLat, pLng, projLat, projLng), t};
    }

    private double haversineKm(double lat1, double lng1, double lat2, double lng2) {
        double r = 6371.0;
        double dLat = Math.toRadians(lat2 - lat1);
        double dLng = Math.toRadians(lng2 - lng1);
        double a = Math.sin(dLat / 2) * Math.sin(dLat / 2)
                + Math.cos(Math.toRadians(lat1)) * Math.cos(Math.toRadians(lat2))
                * Math.sin(dLng / 2) * Math.sin(dLng / 2);
        return r * 2.0 * Math.atan2(Math.sqrt(a), Math.sqrt(1.0 - a));
    }

    private String normalize(String input) {
        String d = Normalizer.normalize(input, Normalizer.Form.NFD);
        return d.replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd').replace('Đ', 'D')
                .toLowerCase(Locale.ROOT).trim();
    }
}
