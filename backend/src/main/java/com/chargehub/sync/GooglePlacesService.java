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
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class GooglePlacesService {

    private static final Logger log = LoggerFactory.getLogger(GooglePlacesService.class);
    private static final String SEARCH_TEXT_URL = "https://places.googleapis.com/v1/places:searchText";

    private final StationRepository stationRepository;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private final String apiKey;

    public GooglePlacesService(
            StationRepository stationRepository,
            ObjectMapper objectMapper,
            @Value("${GOOGLE_PLACES_API_KEY:}") String apiKey
    ) {
        this.stationRepository = stationRepository;
        this.objectMapper = objectMapper;
        this.apiKey = apiKey != null ? apiKey.trim() : "";
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(4))
                .build();
    }

    public boolean isConfigured() {
        return !apiKey.isBlank();
    }

    /**
     * Lazy-fetches Google Places rating, reviews, and photo references when a station is viewed,
     * caching the result in the database for 7 days.
     */
    public Station enrichStationOnDemand(Station station) {
        if (!isConfigured() || station == null) {
            return station;
        }
        if (station.getPlacesSyncedAt() != null
                && station.getPlacesSyncedAt().isAfter(Instant.now().minus(7, ChronoUnit.DAYS))) {
            return station;
        }

        try {
            String query = (station.getName() != null ? station.getName() : "trạm sạc xe điện")
                    + " "
                    + (station.getCity() != null ? station.getCity() : "Việt Nam");

            Map<String, Object> body = Map.of(
                    "textQuery", query,
                    "languageCode", "vi",
                    "maxResultCount", 1,
                    "locationBias", Map.of(
                            "circle", Map.of(
                                    "center", Map.of(
                                            "latitude", station.getLat(),
                                            "longitude", station.getLng()
                                    ),
                                    "radius", 300.0
                            )
                    )
            );

            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(SEARCH_TEXT_URL))
                    .timeout(Duration.ofSeconds(5))
                    .header("Content-Type", "application/json")
                    .header("X-Goog-Api-Key", apiKey)
                    .header("X-Goog-FieldMask", "places.id,places.rating,places.userRatingCount,places.reviews,places.photos")
                    .POST(HttpRequest.BodyPublishers.ofString(objectMapper.writeValueAsString(body)))
                    .build();

            HttpResponse<String> res = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            station.setPlacesSyncedAt(Instant.now());

            if (res.statusCode() == 200) {
                JsonNode places = objectMapper.readTree(res.body()).path("places");
                if (places.isArray() && !places.isEmpty()) {
                    JsonNode p = places.get(0);
                    station.setGooglePlaceId(p.path("id").asText(null));
                    if (p.has("rating")) {
                        station.setGoogleRating(p.path("rating").asDouble());
                    }
                    if (p.has("userRatingCount")) {
                        station.setGoogleReviewCount(p.path("userRatingCount").asInt());
                    }

                    List<String> photoUrls = new ArrayList<>();
                    for (JsonNode ph : p.path("photos")) {
                        String photoName = ph.path("name").asText("");
                        if (!photoName.isBlank()) {
                            photoUrls.add("https://places.googleapis.com/v1/" + photoName
                                    + "/media?maxWidthPx=800&key=" + apiKey);
                        }
                        if (photoUrls.size() >= 5) break;
                    }
                    if (!photoUrls.isEmpty()) {
                        station.setPhotosJson(objectMapper.writeValueAsString(photoUrls));
                    }

                    List<Map<String, Object>> reviews = new ArrayList<>();
                    for (JsonNode rv : p.path("reviews")) {
                        Map<String, Object> item = new LinkedHashMap<>();
                        item.put("author", rv.path("authorAttribution").path("displayName").asText("Người dùng Google"));
                        item.put("rating", rv.path("rating").asInt(5));
                        item.put("text", rv.path("text").path("text").asText(""));
                        item.put("relativeTime", rv.path("relativePublishTimeDescription").asText(""));
                        reviews.add(item);
                        if (reviews.size() >= 5) break;
                    }
                    if (!reviews.isEmpty()) {
                        station.setExternalReviewsJson(objectMapper.writeValueAsString(reviews));
                    }
                }
            } else {
                log.debug("Google Places API returned {} for station {}", res.statusCode(), station.getId());
            }

            return stationRepository.save(station);
        } catch (Exception ex) {
            log.debug("Google Places enrichment skipped for station {}: {}", station.getId(), ex.getMessage());
            return station;
        }
    }
}
