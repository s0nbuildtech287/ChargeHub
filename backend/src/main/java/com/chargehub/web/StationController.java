package com.chargehub.web;

import com.chargehub.domain.Station;
import com.chargehub.domain.StatusReport;
import com.chargehub.service.OsmSyncService;
import com.chargehub.service.StationService;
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

    private final StationService stationService;
    private final OsmSyncService osmSyncService;

    public StationController(StationService stationService, OsmSyncService osmSyncService) {
        this.stationService = stationService;
        this.osmSyncService = osmSyncService;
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
            @RequestParam(required = false) String vehicleSupport,
            @RequestParam(defaultValue = "400") int limit
    ) {
        return stationService.listInViewport(minLat, maxLat, minLng, maxLng, sourceType, vehicleSupport, limit);
    }

    @GetMapping("/{id}")
    public Station getById(@PathVariable Long id) {
        return stationService.resolveAddressIfGeneric(id);
    }

    @GetMapping("/{id}/reports")
    public List<StatusReport> reports(@PathVariable Long id) {
        return stationService.getRecentReports(id);
    }

    @PostMapping("/{id}/reports")
    public StatusReport submitReport(@PathVariable Long id, @Valid @RequestBody ReportRequest req) {
        return stationService.submitStatusReport(id, req.status(), req.note(), req.reporterPhone());
    }

    @PostMapping
    public Station create(@Valid @RequestBody CreateStationRequest req) {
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
}
