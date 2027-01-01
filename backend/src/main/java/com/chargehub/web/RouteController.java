package com.chargehub.web;

import com.chargehub.service.RouteService;
import com.chargehub.service.TripPlannerService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/route")
public class RouteController {

    private final RouteService routeService;
    private final TripPlannerService tripPlannerService;

    public RouteController(RouteService routeService, TripPlannerService tripPlannerService) {
        this.routeService = routeService;
        this.tripPlannerService = tripPlannerService;
    }

    @GetMapping
    public RouteService.RouteResult route(
            @RequestParam double fromLat,
            @RequestParam double fromLng,
            @RequestParam double toLat,
            @RequestParam double toLng,
            @RequestParam(defaultValue = "CAR") String mode
    ) {
        return routeService.computeRoute(fromLat, fromLng, toLat, toLng, mode);
    }

    @GetMapping("/corridor")
    public TripPlannerService.CorridorTripResult corridor(
            @RequestParam(required = false) String from,
            @RequestParam(required = false) String to,
            @RequestParam(required = false) Double fromLat,
            @RequestParam(required = false) Double fromLng,
            @RequestParam(required = false) Double toLat,
            @RequestParam(required = false) Double toLng,
            @RequestParam(defaultValue = "CAR") String mode,
            @RequestParam(defaultValue = "3") double corridorKm,
            @RequestParam(required = false) String vehicleSlug
    ) {
        return tripPlannerService.planCorridorTrip(
                from, to, fromLat, fromLng, toLat, toLng, mode, corridorKm, vehicleSlug
        );
    }
}
