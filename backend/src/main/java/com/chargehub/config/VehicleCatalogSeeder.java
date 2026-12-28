package com.chargehub.config;

import com.chargehub.domain.EvBrand;
import com.chargehub.domain.EvModel;
import com.chargehub.domain.EvVariant;
import com.chargehub.repository.EvBrandRepository;
import com.chargehub.repository.EvModelRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

/**
 * Seeds verified EV catalog specifications (VinFast, BYD, Dat Bike) with official source URLs & verification dates.
 */
@Component
public class VehicleCatalogSeeder implements CommandLineRunner {

    private static final String VERIFIED_DATE = "2026-12-28";

    private final EvBrandRepository brandRepository;
    private final EvModelRepository modelRepository;

    public VehicleCatalogSeeder(EvBrandRepository brandRepository, EvModelRepository modelRepository) {
        this.brandRepository = brandRepository;
        this.modelRepository = modelRepository;
    }

    @Override
    public void run(String... args) {
        if (modelRepository.count() > 0) return;

        EvBrand vinfast = saveBrand("vinfast", "VinFast", "Việt Nam");
        EvBrand byd = saveBrand("byd", "BYD", "Trung Quốc");
        EvBrand datbike = saveBrand("dat-bike", "Dat Bike", "Việt Nam");

        // VinFast Cars
        saveModel("vf-3", "VinFast VF 3", vinfast, EvModel.VehicleType.CAR, "Mini SUV đô thị", 2025,
                "Mẫu xe điện cỡ nhỏ bán chạy hàng đầu cho nhu cầu đi phố hằng ngày.",
                "Nhỏ gọn dễ luồn lách | Pin LFP 18.64 kWh | Sạc nhanh DC ~36 phút (10-70%)",
                List.of(variant("VF 3 (Kèm pin)", 296_000_000L, 18.64, 215, 32.0,
                        "~36 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi/vf-3")));

        saveModel("vf-5", "VinFast VF 5", vinfast, EvModel.VehicleType.CAR, "SUV hạng A", 2025,
                "SUV đô thị hạng A được đông đảo tài xế dịch vụ Xanh SM và gia đình trẻ lựa chọn.",
                "Pin LFP 37.23 kWh | Quãng đường ~326 km (NEDC) | Chi phí vận hành thấp",
                List.of(variant("VF 5 Plus (Kèm pin)", 496_000_000L, 37.23, 326, 100.0,
                        "~30 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi/vf-5-plus")));

        saveModel("vf-6", "VinFast VF 6", vinfast, EvModel.VehicleType.CAR, "SUV hạng B", 2025,
                "SUV cỡ B cân bằng giữa không gian gia đình và khả năng đi liên tỉnh.",
                "Pin 59.6 kWh | Tầm hoạt động 399–480 km | Hỗ trợ ADAS trên bản Plus",
                List.of(
                        variant("VF 6 Eco", 646_000_000L, 59.6, 399, 130.0,
                                "~25 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-6"),
                        variant("VF 6 Plus", 749_000_000L, 59.6, 480, 150.0,
                                "~25 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-6")
                ));

        saveModel("vf-7", "VinFast VF 7", vinfast, EvModel.VehicleType.CAR, "SUV hạng C", 2025,
                "SUV cỡ C thiết kế thể thao, phù hợp gia đình di chuyển đường dài.",
                "Pin 75.3 kWh | Quãng đường 431–500 km | Tùy chọn dẫn động 2 cầu AWD",
                List.of(
                        variant("VF 7 Eco", 740_000_000L, 75.3, 431, 130.0,
                                "~28 phút DC (10-70%)", "CCS2", "LFP/CATL", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-7"),
                        variant("VF 7 Plus AWD", 969_000_000L, 75.3, 496, 260.0,
                                "~28 phút DC (10-70%)", "CCS2", "LFP/CATL", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-7")
                ));

        saveModel("vf-8", "VinFast VF 8", vinfast, EvModel.VehicleType.CAR, "SUV hạng D", 2025,
                "SUV 5 chỗ cỡ trung rộng rãi cho gia đình và doanh nghiệp.",
                "Pin 87.7 kWh | Quãng đường 471 km (WLTP) | Công suất mạnh mẽ tới 300 kW",
                List.of(
                        variant("VF 8 Eco", 899_000_000L, 87.7, 471, 260.0,
                                "~31 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-8"),
                        variant("VF 8 Plus", 1_190_000_000L, 87.7, 457, 300.0,
                                "~31 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-8")
                ));

        // BYD Cars
        saveModel("byd-dolphin", "BYD Dolphin", byd, EvModel.VehicleType.CAR, "Hatchback hạng B", 2026,
                "Hatchback thuần điện nhỏ gọn dùng pin Blade LFP an toàn cao.",
                "Pin Blade LFP 50.25 kWh | Quãng đường ~435 km (NEDC) | Không dùng được trạm V-Green",
                List.of(variant("Dolphin GLX 2026", 569_000_000L, 50.25, 435, 70.0,
                        "~30 phút DC (30-80%)", "CCS2, Type 2", "Blade LFP", "Bên thứ ba (EV One, EBoost, Charge+)",
                        "https://bydvn.com.vn")));

        saveModel("byd-atto-3", "BYD Atto 3", byd, EvModel.VehicleType.CAR, "SUV hạng C", 2026,
                "Crossover đô thị phổ biến toàn cầu của BYD với nội thất trẻ trung.",
                "Pin Blade LFP 49.92–60.48 kWh | Tầm hoạt động 410–480 km (NEDC)",
                List.of(
                        variant("Atto 3 Dynamic", 766_000_000L, 49.92, 410, 150.0,
                                "~29 phút DC (30-80%)", "CCS2, Type 2", "Blade LFP", "Bên thứ ba (EV One, EBoost, Charge+)",
                                "https://bydvn.com.vn"),
                        variant("Atto 3 Premium", 886_000_000L, 60.48, 480, 150.0,
                                "~29 phút DC (30-80%)", "CCS2, Type 2", "Blade LFP", "Bên thứ ba (EV One, EBoost, Charge+)",
                                "https://bydvn.com.vn")
                ));

        saveModel("byd-m6", "BYD M6", byd, EvModel.VehicleType.CAR, "MPV 7 chỗ", 2026,
                "MPV thuần điện 7 chỗ thực dụng cho gia đình đông người và xe dịch vụ.",
                "Pin Blade LFP 55.4 kWh | Quãng đường ~420 km (NEDC) | 7 chỗ rộng rãi",
                List.of(variant("M6 Standard", 756_000_000L, 55.4, 420, 120.0,
                        "~35 phút DC (30-80%)", "CCS2, Type 2", "Blade LFP", "Bên thứ ba (EV One, EBoost, Charge+)",
                        "https://bydvn.com.vn")));

        saveModel("byd-seal", "BYD Seal", byd, EvModel.VehicleType.CAR, "Sedan hạng D", 2026,
                "Sedan thuần điện hiệu năng cao với cấu trúc pin Cell-to-Body.",
                "Pin Blade LFP tới 82.56 kWh | Tầm hoạt động 460–520 km (WLTC)",
                List.of(
                        variant("Seal Advanced RWD", 1_119_000_000L, 61.44, 460, 150.0,
                                "~37 phút DC (30-80%)", "CCS2, Type 2", "Blade LFP", "Bên thứ ba (EV One, EBoost, Charge+)",
                                "https://bydvn.com.vn"),
                        variant("Seal Performance AWD", 1_359_000_000L, 82.56, 520, 390.0,
                                "~37 phút DC (30-80%)", "CCS2, Type 2", "Blade LFP", "Bên thứ ba (EV One, EBoost, Charge+)",
                                "https://bydvn.com.vn")
                ));

        // E-Scooters: VinFast & Dat Bike
        saveModel("vinfast-evo200", "VinFast Evo200", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện phổ thông", 2025,
                "Xe máy điện gọn nhẹ, tiết kiệm cho sinh viên và đi làm nội đô.",
                "Pin LFP 3.5 kWh | Quãng đường tới 200 km | Sạc ổ cắm 220V dân dụng",
                List.of(variant("Evo200 (Kèm pin)", 22_000_000L, 3.5, 200, 1.5,
                        "~4–10 giờ (AC 220V)", "Ổ cắm 220V / Bộ sạc VinFast", "LFP", "ChargeHub QR + Sạc tại nhà",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        saveModel("vinfast-feliz-s", "VinFast Feliz S", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện tầm trung", 2025,
                "Xe máy điện gầm cao, cốp rộng được tài xế công nghệ sử dụng phổ biến.",
                "Pin LFP 3.5 kWh | Quãng đường ~134 km | Chống nước IP67",
                List.of(variant("Feliz S / Neo", 26_000_000L, 3.5, 134, 1.8,
                        "~6 giờ (AC 220V)", "Ổ cắm 220V / Bộ sạc VinFast", "LFP", "ChargeHub QR + Sạc tại nhà",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        saveModel("dat-bike-quantum-s", "Dat Bike Quantum S", datbike, EvModel.VehicleType.SCOOTER, "Xe máy điện hiệu năng cao", 2026,
                "Xe máy điện tầm xa hàng đầu Việt Nam, giá đã gồm pin không mất phí thuê.",
                "Pin 6.4 kWh (S1/S2) | Quãng đường tới 285 km | Sạc nhanh 220V",
                List.of(
                        variant("Quantum S3", 34_900_000L, 4.3, 200, 6.0,
                                "~2.5–5 giờ (AC 220V)", "Ổ cắm 220V dân dụng", "Lithium-ion", "ChargeHub QR + Sạc tại nhà",
                                "https://dat.bike"),
                        variant("Quantum S2", 42_900_000L, 6.4, 285, 6.0,
                                "~4–7 giờ (AC 220V)", "Ổ cắm 220V dân dụng", "Lithium-ion", "ChargeHub QR + Sạc tại nhà",
                                "https://dat.bike"),
                        variant("Quantum S1", 49_900_000L, 6.4, 285, 7.0,
                                "~2.5–4 giờ (Sạc nhanh 1800W)", "Ổ cắm 220V dân dụng", "Lithium-ion", "ChargeHub QR + Sạc tại nhà",
                                "https://dat.bike")
                ));
    }

    private EvBrand saveBrand(String slug, String name, String country) {
        return brandRepository.findBySlug(slug).orElseGet(() -> {
            EvBrand b = new EvBrand();
            b.setSlug(slug);
            b.setName(name);
            b.setCountry(country);
            return brandRepository.save(b);
        });
    }

    private void saveModel(
            String slug, String name, EvBrand brand, EvModel.VehicleType type,
            String segment, int year, String summary, String highlights, List<EvVariant> variants
    ) {
        EvModel model = new EvModel();
        model.setSlug(slug);
        model.setName(name);
        model.setBrand(brand);
        model.setVehicleType(type);
        model.setSegment(segment);
        model.setReleaseYear(year);
        model.setSummary(summary);
        model.setHighlights(highlights);
        for (EvVariant v : variants) {
            v.setModel(model);
            model.getVariants().add(v);
        }
        modelRepository.save(model);
    }

    private EvVariant variant(
            String name, long priceVnd, double batteryKwh, int rangeKm, double motorKw,
            String chargeTime, String connectors, String batteryType, String network, String sourceUrl
    ) {
        EvVariant v = new EvVariant();
        v.setName(name);
        v.setPriceVnd(priceVnd);
        v.setBatteryKwh(batteryKwh);
        v.setRangeKm(rangeKm);
        v.setMotorKw(motorKw);
        v.setChargeTimeLabel(chargeTime);
        v.setConnectorTypes(connectors);
        v.setBatteryType(batteryType);
        v.setCompatibleNetwork(network);
        v.setSourceUrl(sourceUrl);
        v.setVerifiedAt(VERIFIED_DATE);
        return v;
    }
}
