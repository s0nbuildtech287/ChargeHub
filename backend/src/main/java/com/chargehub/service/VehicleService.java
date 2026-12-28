package com.chargehub.service;

import com.chargehub.domain.EvBrand;
import com.chargehub.domain.EvModel;
import com.chargehub.domain.EvVariant;
import com.chargehub.domain.Station;
import com.chargehub.repository.EvBrandRepository;
import com.chargehub.repository.EvModelRepository;
import com.chargehub.repository.StationRepository;
import org.springframework.stereotype.Service;

import java.text.Normalizer;
import java.util.*;

@Service
public class VehicleService {

    public record VehicleDetailResponse(
            EvModel model,
            long compatibleStationsCount
    ) {}

    private final EvBrandRepository brandRepository;
    private final EvModelRepository modelRepository;
    private final StationRepository stationRepository;

    public VehicleService(
            EvBrandRepository brandRepository,
            EvModelRepository modelRepository,
            StationRepository stationRepository
    ) {
        this.brandRepository = brandRepository;
        this.modelRepository = modelRepository;
        this.stationRepository = stationRepository;
    }

    public List<EvBrand> listBrands() {
        return brandRepository.findAll();
    }

    public List<EvModel> listModels(String vehicleType, String brandSlug, Long maxPriceVnd, String q) {
        String normQ = normalize(q);
        return modelRepository.findAll().stream()
                .filter(m -> vehicleType == null || vehicleType.isBlank() || "ALL".equalsIgnoreCase(vehicleType)
                        || m.getVehicleType().name().equalsIgnoreCase(vehicleType))
                .filter(m -> brandSlug == null || brandSlug.isBlank() || "ALL".equalsIgnoreCase(brandSlug)
                        || m.getBrand().getSlug().equalsIgnoreCase(brandSlug))
                .filter(m -> {
                    if (maxPriceVnd == null || maxPriceVnd <= 0) return true;
                    return m.getVariants().stream().anyMatch(v -> v.getPriceVnd() <= maxPriceVnd);
                })
                .filter(m -> {
                    if (normQ.isBlank()) return true;
                    return normalize(m.getName()).contains(normQ)
                            || normalize(m.getBrand().getName()).contains(normQ)
                            || normalize(m.getSegment()).contains(normQ);
                })
                .sorted(Comparator.comparing(m -> m.getVariants().stream()
                        .mapToLong(EvVariant::getPriceVnd)
                        .min()
                        .orElse(Long.MAX_VALUE)))
                .toList();
    }

    public VehicleDetailResponse getModelDetail(String slug) {
        EvModel model = modelRepository.findBySlug(slug)
                .orElseThrow(() -> new NoSuchElementException("Không tìm thấy mẫu xe: " + slug));

        long compatibleCount;
        if (model.getVehicleType() == EvModel.VehicleType.SCOOTER) {
            compatibleCount = stationRepository.count(); // Scooters can use 220V ChargeHub + scooter stations
        } else if ("vinfast".equalsIgnoreCase(model.getBrand().getSlug())) {
            compatibleCount = stationRepository.countBySourceType(Station.SourceType.VGREEN)
                    + stationRepository.countBySourceType(Station.SourceType.PUBLIC_OTHER);
        } else {
            // Non-VinFast cars use third-party public stations (CCS2/Type 2)
            compatibleCount = stationRepository.countBySourceType(Station.SourceType.PUBLIC_OTHER);
        }
        return new VehicleDetailResponse(model, compatibleCount);
    }

    public List<EvModel> compareModels(List<String> slugs) {
        if (slugs == null || slugs.isEmpty()) return List.of();
        List<EvModel> result = new ArrayList<>();
        for (String s : slugs) {
            modelRepository.findBySlug(s.trim()).ifPresent(result::add);
        }
        return result;
    }

    private String normalize(String input) {
        if (input == null) return "";
        String d = Normalizer.normalize(input, Normalizer.Form.NFD);
        return d.replaceAll("\\p{InCombiningDiacriticalMarks}+", "")
                .replace('đ', 'd').replace('Đ', 'D')
                .toLowerCase(Locale.ROOT).trim();
    }
}
