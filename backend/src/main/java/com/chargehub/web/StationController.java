package com.chargehub.web;

import com.chargehub.domain.AppUser;
import com.chargehub.domain.Station;
import com.chargehub.domain.StationReview;
import com.chargehub.domain.StatusReport;
import com.chargehub.repository.StationRepository;
import com.chargehub.repository.StationReviewRepository;
import com.chargehub.service.RateLimitService;
import com.chargehub.service.StationService;
import com.chargehub.service.UserAuthService;
import com.chargehub.sync.GooglePlacesService;
import com.chargehub.sync.OsmSyncService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/stations")
public class StationController {

    public record ReportRequest(
            @NotNull Station.CrowdStatus status,
            String note,
            String reporterPhone
    ) {}

    public record CreateStationRequest(
            @NotBlank String name,
            @NotBlank String address,
            String city,
            double lat,
            double lng,
            Station.SourceType sourceType,
            Station.VehicleSupport vehicleSupport,
            String amenities,
            String hostName,
            String hostPhone,
            Long pricePerKwhVnd,
            Integer initialPorts
    ) {}

    public record StationReviewRequest(int rating, String comment) {}

    public record EnrichPlacesRequest(
            Double googleRating,
            Integer googleReviewCount,
            String photosJson,
            String externalReviewsJson
    ) {}

    private final StationService stationService;
    private final OsmSyncService osmSyncService;
    private final GooglePlacesService googlePlacesService;
    private final StationRepository stationRepository;
    private final StationReviewRepository stationReviewRepository;
    private final UserAuthService userAuthService;
    private final RateLimitService rateLimitService;
    private final HostAuthController hostAuthController;

    public StationController(
            StationService stationService,
            OsmSyncService osmSyncService,
            GooglePlacesService googlePlacesService,
            StationRepository stationRepository,
            StationReviewRepository stationReviewRepository,
            UserAuthService userAuthService,
            RateLimitService rateLimitService,
            HostAuthController hostAuthController
    ) {
        this.stationService = stationService;
        this.osmSyncService = osmSyncService;
        this.googlePlacesService = googlePlacesService;
        this.stationRepository = stationRepository;
        this.stationReviewRepository = stationReviewRepository;
        this.userAuthService = userAuthService;
        this.rateLimitService = rateLimitService;
        this.hostAuthController = hostAuthController;
    }

    @GetMapping
    public List<Station> list(
            @RequestParam(required = false) String city,
            @RequestParam(required = false) String sourceType,
            @RequestParam(required = false) String vehicleSupport,
            @RequestParam(required = false) String q
    ) {
        return stationService.listStations(city, sourceType, vehicleSupport, q);
    }

    @GetMapping("/stats")
    public Map<String, Long> stats() {
        return stationService.getStats();
    }

    @GetMapping("/viewport")
    public List<Station> viewport(
            @RequestParam double minLat,
            @RequestParam double maxLat,
            @RequestParam double minLng,
            @RequestParam double maxLng,
            @RequestParam(required = false) String sourceType,
            @RequestParam(required = false) String operator,
            @RequestParam(required = false) String vehicleSupport,
            @RequestParam(defaultValue = "400") int limit
    ) {
        return stationService.listInViewport(minLat, maxLat, minLng, maxLng, sourceType, operator, vehicleSupport, limit);
    }

    @GetMapping("/nearby")
    public List<Station> nearby(
            @RequestParam double lat,
            @RequestParam double lng,
            @RequestParam(defaultValue = "5") double radius,
            @RequestParam(required = false) String operator,
            @RequestParam(required = false) String vehicleSupport,
            @RequestParam(defaultValue = "80") int limit
    ) {
        return stationService.listNearby(lat, lng, radius, operator, vehicleSupport, limit);
    }

    @GetMapping("/{id}")
    public Station getById(@PathVariable Long id) {
        Station resolved = stationService.resolveAddressIfGeneric(id);
        return googlePlacesService.enrichStationOnDemand(resolved);
    }

    @GetMapping("/{id}/reviews")
    public List<StationReview> reviews(@PathVariable Long id) {
        return stationReviewRepository.findTop20ByStationIdOrderByCreatedAtDesc(id);
    }

    @PostMapping("/{id}/reviews")
    public StationReview submitReview(
            @PathVariable Long id,
            @RequestBody StationReviewRequest req,
            HttpServletRequest httpReq
    ) {
        AppUser user = userAuthService.requireUser(httpReq);
        rateLimitService.checkLimit("review:" + user.getId(), 10, 300);
        int clampedRating = Math.max(1, Math.min(5, req != null ? req.rating() : 5));
        String cleanComment = req != null && req.comment() != null ? req.comment().trim() : "";
        if (cleanComment.length() > 600) {
            cleanComment = cleanComment.substring(0, 600);
        }
        StationReview review = new StationReview();
        review.setStationId(id);
        review.setUserId(user.getId());
        review.setAuthorName(user.getDisplayName());
        review.setRating(clampedRating);
        review.setComment(cleanComment);
        return stationReviewRepository.save(review);
    }

    @GetMapping("/{id}/reports")
    public List<StatusReport> reports(@PathVariable Long id) {
        return stationService.getRecentReports(id);
    }

    @PostMapping("/{id}/reports")
    public StatusReport submitReport(
            @PathVariable Long id,
            @Valid @RequestBody ReportRequest req,
            HttpServletRequest httpReq
    ) {
        AppUser user = userAuthService.requireUser(httpReq);
        rateLimitService.checkLimit("report:" + user.getId(), 10, 300);
        return stationService.submitStatusReport(
                id, req.status(), req.note(), req.reporterPhone(), user.getId(), user.getDisplayName()
        );
    }

    @PostMapping
    public Station create(@Valid @RequestBody CreateStationRequest req, HttpServletRequest httpReq) {
        String hostToken = httpReq.getHeader("X-Host-Token");
        boolean isHost = hostAuthController.isValidToken(hostToken);
        if (!isHost) {
            AppUser user = userAuthService.requireUser(httpReq);
            rateLimitService.checkLimit("create_station:" + user.getId(), 5, 600);
        }
        return stationService.createCommunityOrHostStation(
                req.name(),
                req.address(),
                req.city(),
                req.lat(),
                req.lng(),
                req.sourceType(),
                req.vehicleSupport(),
                req.amenities(),
                req.hostName(),
                req.hostPhone(),
                req.pricePerKwhVnd(),
                req.initialPorts() != null ? req.initialPorts() : 2
        );
    }

    @PostMapping("/sync-osm")
    public Map<String, Object> syncOsm() {
        int added = osmSyncService.syncVietnamStations();
        return Map.of("added", added);
    }

    @PostMapping("/{id}/enrich-places")
    public Station enrichPlaces(
            @PathVariable Long id,
            @RequestBody EnrichPlacesRequest req,
            HttpServletRequest httpReq
    ) {
        if (!hostAuthController.isValidToken(httpReq.getHeader("X-Host-Token"))) {
            throw new org.springframework.web.server.ResponseStatusException(
                    org.springframework.http.HttpStatus.UNAUTHORIZED,
                    "Host token required"
            );
        }
        Station st = stationService.getStation(id);
        if (req.googleRating() != null) st.setGoogleRating(req.googleRating());
        if (req.googleReviewCount() != null) st.setGoogleReviewCount(req.googleReviewCount());
        if (req.photosJson() != null) st.setPhotosJson(req.photosJson());
        if (req.externalReviewsJson() != null) st.setExternalReviewsJson(req.externalReviewsJson());
        st.setPlacesSyncedAt(java.time.Instant.now());
        return stationRepository.save(st);
    }
}
