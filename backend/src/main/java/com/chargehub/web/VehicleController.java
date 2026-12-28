package com.chargehub.web;

import com.chargehub.domain.EvBrand;
import com.chargehub.domain.EvModel;
import com.chargehub.service.VehicleService;
import org.springframework.web.bind.annotation.*;

import java.util.Arrays;
import java.util.List;

@RestController
@RequestMapping("/api/vehicles")
public class VehicleController {

    private final VehicleService vehicleService;

    public VehicleController(VehicleService vehicleService) {
        this.vehicleService = vehicleService;
    }

    @GetMapping("/brands")
    public List<EvBrand> brands() {
        return vehicleService.listBrands();
    }

    @GetMapping
    public List<EvModel> list(
            @RequestParam(required = false) String vehicleType,
            @RequestParam(required = false) String brandSlug,
            @RequestParam(required = false) Long maxPriceVnd,
            @RequestParam(required = false) String q
    ) {
        return vehicleService.listModels(vehicleType, brandSlug, maxPriceVnd, q);
    }

    @GetMapping("/compare")
    public List<EvModel> compare(@RequestParam String slugs) {
        List<String> list = Arrays.stream(slugs.split(","))
                .map(String::trim)
                .filter(s -> !s.isEmpty())
                .toList();
        return vehicleService.compareModels(list);
    }

    @GetMapping("/{slug}")
    public VehicleService.VehicleDetailResponse detail(@PathVariable String slug) {
        return vehicleService.getModelDetail(slug);
    }
}
