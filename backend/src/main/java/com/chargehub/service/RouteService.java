package com.chargehub.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class RouteService {

    public record RouteStep(String instruction, double distanceKm, int durationMinutes) {}

    public record RouteResult(
            double distanceKm,
            int durationMinutes,
            String mode,
            boolean avoidHighways,
            String provider,
            List<double[]> coordinates,
            List<RouteStep> steps
    ) {}

    private static final String VALHALLA_URL = "https://valhalla1.openstreetmap.de/route";
    private static final String OSRM_BASE = "https://router.project-osrm.org/route/v1";

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public RouteService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(6))
                .build();
    }

    public RouteResult computeRoute(double fromLat, double fromLng, double toLat, double toLng, String mode) {
        boolean isScooter = "SCOOTER".equalsIgnoreCase(mode);
        String normalizedMode = isScooter ? "SCOOTER" : "CAR";

        try {
            return callValhalla(fromLat, fromLng, toLat, toLng, normalizedMode, isScooter);
        } catch (Exception ignored) {
            return callOsrmFallback(fromLat, fromLng, toLat, toLng, normalizedMode, isScooter);
        }
    }

    private RouteResult callValhalla(
            double fromLat,
            double fromLng,
            double toLat,
            double toLng,
            String mode,
            boolean isScooter
    ) throws Exception {
        Map<String, Object> payload = isScooter
                ? Map.of(
                        "locations", List.of(
                                Map.of("lat", fromLat, "lon", fromLng),
                                Map.of("lat", toLat, "lon", toLng)
                        ),
                        "costing", "motor_scooter",
                        "costing_options", Map.of(
                                "motor_scooter", Map.of("use_highways", 0.0, "use_tolls", 0.0)
                        ),
                        "language", "vi-VN",
                        "directions_options", Map.of("units", "kilometers")
                )
                : Map.of(
                        "locations", List.of(
                                Map.of("lat", fromLat, "lon", fromLng),
                                Map.of("lat", toLat, "lon", toLng)
                        ),
                        "costing", "auto",
                        "language", "vi-VN",
                        "directions_options", Map.of("units", "kilometers")
                );

        String jsonBody = objectMapper.writeValueAsString(payload);
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(VALHALLA_URL))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/json")
                .header("User-Agent", "ChargeHub-Vietnam/1.0")
                .POST(HttpRequest.BodyPublishers.ofString(jsonBody))
                .build();

        HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() != 200) {
            throw new IllegalStateException("Valhalla returned " + res.statusCode());
        }

        JsonNode root = objectMapper.readTree(res.body());
        JsonNode trip = root.path("trip");
        JsonNode leg = trip.path("legs").get(0);
        if (leg == null) {
            throw new IllegalStateException("No route leg from Valhalla");
        }

        double distanceKm = Math.round(trip.path("summary").path("length").asDouble(0.0) * 100.0) / 100.0;
        int durationMinutes = Math.max(1, (int) Math.round(trip.path("summary").path("time").asDouble(60.0) / 60.0));
        List<double[]> coords = decodePolyline(leg.path("shape").asText(""), 1e6);

        List<RouteStep> steps = new ArrayList<>();
        for (JsonNode m : leg.path("maneuvers")) {
            String instruction = m.path("instruction").asText("").trim();
            if (instruction.isBlank()) continue;
            JsonNode streets = m.path("street_names");
            if (streets.isArray() && !streets.isEmpty()) {
                String firstStreet = streets.get(0).asText("").trim();
                if (!firstStreet.isEmpty() && !instruction.toLowerCase(Locale.ROOT).contains(firstStreet.toLowerCase(Locale.ROOT))) {
                    String base = instruction.endsWith(".") ? instruction.substring(0, instruction.length() - 1) : instruction;
                    instruction = base + " trên " + firstStreet + ".";
                }
            }
            double lenKm = Math.round(m.path("length").asDouble(0.0) * 100.0) / 100.0;
            int mins = Math.max(0, (int) Math.round(m.path("time").asDouble(0.0) / 60.0));
            steps.add(new RouteStep(instruction, lenKm, mins));
        }

        return new RouteResult(distanceKm, durationMinutes, mode, isScooter, "Valhalla", coords, steps);
    }

    private RouteResult callOsrmFallback(
            double fromLat,
            double fromLng,
            double toLat,
            double toLng,
            String mode,
            boolean isScooter
    ) {
        String profile = isScooter ? "cycling" : "driving";
        String url = String.format(
                Locale.US,
                "%s/%s/%.6f,%.6f;%.6f,%.6f?overview=full&geometries=geojson&steps=true",
                OSRM_BASE, profile, fromLng, fromLat, toLng, toLat
        );
        try {
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(url))
                    .timeout(Duration.ofSeconds(10))
                    .header("User-Agent", "ChargeHub-Vietnam/1.0")
                    .GET()
                    .build();
            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (res.statusCode() != 200) {
                throw new IllegalStateException("OSRM returned " + res.statusCode());
            }
            JsonNode root = objectMapper.readTree(res.body());
            JsonNode route = root.path("routes").get(0);
            if (route == null) {
                throw new IllegalStateException("No route found");
            }
            double distanceKm = Math.round((route.path("distance").asDouble(0.0) / 1000.0) * 100.0) / 100.0;
            int durationMinutes = Math.max(1, (int) Math.round(route.path("duration").asDouble(60.0) / 60.0));

            List<double[]> coords = new ArrayList<>();
            for (JsonNode pt : route.path("geometry").path("coordinates")) {
                coords.add(new double[]{pt.get(1).asDouble(), pt.get(0).asDouble()});
            }

            List<RouteStep> steps = new ArrayList<>();
            JsonNode legs = route.path("legs");
            if (legs.isArray() && !legs.isEmpty()) {
                for (JsonNode st : legs.get(0).path("steps")) {
                    String street = st.path("name").asText("").trim();
                    String type = st.path("maneuver").path("type").asText("continue");
                    String label = street.isBlank() ? type : ("Đi theo " + street);
                    double lenKm = Math.round((st.path("distance").asDouble(0.0) / 1000.0) * 100.0) / 100.0;
                    int mins = Math.max(0, (int) Math.round(st.path("duration").asDouble(0.0) / 60.0));
                    steps.add(new RouteStep(label, lenKm, mins));
                }
            }

            return new RouteResult(distanceKm, durationMinutes, mode, isScooter, "OSRM", coords, steps);
        } catch (Exception ex) {
            throw new IllegalStateException("Không thể tính tuyến đường lúc này: " + ex.getMessage());
        }
    }

    /**
     * Decodes Google/Valhalla encoded polyline with the given precision factor (1e6 for Valhalla, 1e5 for OSRM).
     */
    public List<double[]> decodePolyline(String encoded, double precision) {
        List<double[]> path = new ArrayList<>();
        if (encoded == null || encoded.isEmpty()) {
            return path;
        }
        int index = 0;
        int len = encoded.length();
        int lat = 0;
        int lng = 0;

        while (index < len) {
            int b;
            int shift = 0;
            int result = 0;
            do {
                b = encoded.charAt(index++) - 63;
                result |= (b & 0x1f) << shift;
                shift += 5;
            } while (b >= 0x20 && index < len);
            int dlat = ((result & 1) != 0 ? ~(result >> 1) : (result >> 1));
            lat += dlat;

            shift = 0;
            result = 0;
            do {
                if (index >= len) break;
                b = encoded.charAt(index++) - 63;
                result |= (b & 0x1f) << shift;
                shift += 5;
            } while (b >= 0x20 && index < len);
            int dlng = ((result & 1) != 0 ? ~(result >> 1) : (result >> 1));
            lng += dlng;

            path.add(new double[]{lat / precision, lng / precision});
        }
        return path;
    }
}
