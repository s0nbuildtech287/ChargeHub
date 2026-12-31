package com.chargehub.config;

import com.chargehub.domain.EvBrand;
import com.chargehub.domain.EvModel;
import com.chargehub.domain.EvVariant;
import com.chargehub.repository.EvBrandRepository;
import com.chargehub.repository.EvModelRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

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
        // Remove duplicate OpenEV VinFast entries so curated Vietnamese catalog is clean
        for (String dupSlug : List.of("vf_3", "vf_5", "vf_6", "vf_7", "vf_8", "vf_9", "vf_e34")) {
            modelRepository.findBySlug(dupSlug).ifPresent(modelRepository::delete);
        }

        EvBrand vinfast = saveBrand("vinfast", "VinFast", "Việt Nam");
        EvBrand byd = saveBrand("byd", "BYD", "Trung Quốc");
        EvBrand datbike = saveBrand("dat-bike", "Dat Bike", "Việt Nam");
        EvBrand wuling = saveBrand("wuling", "Wuling", "Trung Quốc");
        EvBrand hyundai = saveBrand("hyundai", "Hyundai", "Hàn Quốc");
        EvBrand mg = saveBrand("mg-motor", "MG Motor", "Anh / Trung Quốc");
        EvBrand kia = saveBrand("kia", "Kia", "Hàn Quốc");
        EvBrand yadea = saveBrand("yadea", "Yadea", "Trung Quốc");
        EvBrand honda = saveBrand("honda", "Honda", "Nhật Bản");
        EvBrand selex = saveBrand("selex", "Selex", "Việt Nam");

        // VinFast Cars (full lineup from 2021 to 2026)
        saveModel("vf-e34", "VinFast VF e34", vinfast, EvModel.VehicleType.CAR, "SUV hạng C", 2021,
                "Mẫu ô tô điện đầu tiên của VinFast tại Việt Nam, mở đầu kỷ nguyên xe điện quốc dân.",
                "Pin 42 kWh | Quãng đường ~318.6 km (NEDC) | Sạc nhanh DC ~27 phút",
                "/images/vehicles/vf-e34.jpg",
                List.of(variant("VF e34 (Kèm pin)", 710_000_000L, 42.0, 319, 110.0,
                        "~27 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi/vf-e34")));

        saveModel("vf-3", "VinFast VF 3", vinfast, EvModel.VehicleType.CAR, "Mini SUV đô thị", 2025,
                "Mẫu xe điện cỡ nhỏ bán chạy hàng đầu cho nhu cầu đi phố hằng ngày.",
                "Nhỏ gọn dễ luồn lách | Pin LFP 18.64 kWh | Sạc nhanh DC ~36 phút (10-70%)",
                "/images/vehicles/vf-3.jpg",
                List.of(variant("VF 3 (Kèm pin)", 299_000_000L, 18.64, 215, 32.0,
                        "~36 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi/vf-3")));

        saveModel("vf-5", "VinFast VF 5", vinfast, EvModel.VehicleType.CAR, "SUV hạng A", 2025,
                "SUV đô thị hạng A được đông đảo tài xế dịch vụ Xanh SM và gia đình trẻ lựa chọn.",
                "Pin LFP 37.23 kWh | Quãng đường ~326 km (NEDC) | Chi phí vận hành thấp",
                "/images/vehicles/vf-5.jpg",
                List.of(variant("VF 5 Plus (Kèm pin)", 529_000_000L, 37.23, 326, 100.0,
                        "~30 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi/vf-5-plus")));

        saveModel("vf-6", "VinFast VF 6", vinfast, EvModel.VehicleType.CAR, "SUV hạng B", 2025,
                "SUV cỡ B cân bằng giữa không gian gia đình và khả năng đi liên tỉnh.",
                "Pin 59.6 kWh | Tầm hoạt động 399–480 km | Hỗ trợ ADAS trên bản Plus",
                "/images/vehicles/vf-6.jpg",
                List.of(
                        variant("VF 6 Eco", 689_000_000L, 59.6, 399, 130.0,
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
        saveModel("vinfast-evo200", "VinFast Evo200", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện phổ thông", 2022,
                "Xe máy điện gọn nhẹ, tiết kiệm cho sinh viên và đi làm nội đô.",
                "Pin LFP 3.5 kWh | Quãng đường tới 205 km | Sạc ổ cắm 220V dân dụng",
                "/images/vehicles/vinfast-evo200.jpg",
                List.of(
                        variant("Evo200 (Kèm pin)", 22_000_000L, 3.5, 203, 1.5,
                                "~4–10 giờ (AC 220V)", "Ổ cắm 220V / Bộ sạc VinFast", "LFP", "ChargeHub QR + Sạc tại nhà",
                                "https://vinfastauto.com/vn_vi/xe-may-dien"),
                        variant("Evo200 Lite (49 km/h)", 22_000_000L, 3.5, 205, 1.5,
                                "~4–10 giờ (AC 220V)", "Ổ cắm 220V / Bộ sạc VinFast", "LFP", "ChargeHub QR + Sạc tại nhà",
                                "https://vinfastauto.com/vn_vi/xe-may-dien")
                ));

        saveModel("vinfast-feliz-s", "VinFast Feliz S", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện tầm trung", 2022,
                "Xe máy điện gầm cao, cốp rộng được tài xế công nghệ sử dụng phổ biến.",
                "Pin LFP 3.5 kWh | Quãng đường ~198 km | Chống nước IP67",
                "/images/vehicles/feliz.jpg",
                List.of(variant("Feliz S (Kèm pin)", 27_000_000L, 3.5, 198, 1.8,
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

        // Additional Vietnam VinFast Cars (Green Series & EC Van)
        saveModel("minio-green", "VinFast Minio Green", vinfast, EvModel.VehicleType.CAR, "Mini đô thị dịch vụ", 2025,
                "Xe điện 4 chỗ siêu nhỏ gọn tối ưu cho di chuyển nội đô và kinh doanh vận tải.",
                "Kích thước nhỏ gọn | Tầm chạy ~170 km | Chi phí đầu tư thấp",
                "/images/vehicles/minio-green.jpg",
                List.of(variant("Minio Green", 269_000_000L, 15.2, 170, 20.0,
                        "~35 phút DC", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("herio-green", "VinFast Herio Green", vinfast, EvModel.VehicleType.CAR, "SUV hạng A dịch vụ", 2025,
                "Phiên bản tối ưu cho kinh doanh dịch vụ vận tải từ nền tảng VF 5.",
                "Pin LFP 37.23 kWh | Quãng đường ~326 km | Phù hợp chạy Xanh SM",
                "/images/vehicles/herio-green.jpg",
                List.of(variant("Herio Green", 499_000_000L, 37.23, 326, 100.0,
                        "~33 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("nerio-green", "VinFast Nerio Green", vinfast, EvModel.VehicleType.CAR, "SUV hạng C dịch vụ", 2025,
                "Mẫu SUV hạng C phát triển từ VF e34 chuyên biệt cho dịch vụ vận tải cao cấp.",
                "Pin 42 kWh | Quãng đường ~318.6 km | Khoang sau rộng rãi",
                "/images/vehicles/vf-e34.jpg",
                List.of(variant("Nerio Green", 668_000_000L, 42.0, 319, 110.0,
                        "~27 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("limo-green", "VinFast Limo Green", vinfast, EvModel.VehicleType.CAR, "MPV 7 chỗ dịch vụ", 2025,
                "MPV thuần điện 7 chỗ dành cho gia đình đông người và vận tải hành khách.",
                "Công suất 150 kW | Quãng đường ~450 km | Không gian 7 chỗ rộng rãi",
                "/images/vehicles/limo-green.jpg",
                List.of(variant("Limo Green", 749_000_000L, 60.13, 450, 150.0,
                        "~30 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("vinfast-ec_van", "VinFast EC Van", vinfast, EvModel.VehicleType.CAR, "Xe tải van điện", 2025,
                "Xe tải van thuần điện chở hàng nội đô, tải trọng trên 600 kg, di chuyển 24/24 trong phố.",
                "Pin 17 kWh | Quãng đường ~150 km | Tải trọng >600 kg",
                "/images/vehicles/vinfast-ec_van.jpg",
                List.of(variant("EC Van (Kèm pin)", 285_000_000L, 17.0, 150, 30.0,
                        "~42 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("vf-7", "VinFast VF 7", vinfast, EvModel.VehicleType.CAR, "SUV hạng C", 2025,
                "Crossover điện hạng C phong cách thể thao với tùy chọn dẫn động AWD 349 mã lực.",
                "Pin 59.6–75.3 kWh | Tầm chạy 375–431 km | Bản Plus 2 cầu 260 kW",
                "/images/vehicles/vf-7.jpg",
                List.of(
                        variant("VF 7 Eco", 740_000_000L, 59.6, 375, 130.0,
                                "~25 phút DC (10-70%)", "CCS2", "LFP", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-7"),
                        variant("VF 7 Plus", 850_000_000L, 75.3, 431, 260.0,
                                "~25 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-7")
                ));

        saveModel("vf-8", "VinFast VF 8", vinfast, EvModel.VehicleType.CAR, "SUV hạng D", 2025,
                "SUV điện hạng D dẫn động 4 bánh toàn thời gian AWD phục vụ gia đình và doanh nhân.",
                "Pin 87.7 kWh | Tầm chạy 420–471 km | Dẫn động AWD 260–300 kW",
                "/images/vehicles/vf-8.jpg",
                List.of(
                        variant("VF 8 Eco", 898_000_000L, 87.7, 471, 260.0,
                                "~31 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-8"),
                        variant("VF 8 Plus", 1_079_000_000L, 87.7, 457, 300.0,
                                "~31 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-8")
                ));

        saveModel("vf-9", "VinFast VF 9", vinfast, EvModel.VehicleType.CAR, "SUV hạng E", 2025,
                "SUV điện cỡ lớn 6–7 chỗ đầu bảng với tầm hoạt động tới 626 km.",
                "Pin 123 kWh | Tầm chạy tới 626 km | Công suất 300 kW AWD",
                "/images/vehicles/vf-9.jpg",
                List.of(
                        variant("VF 9 Eco", 1_348_000_000L, 123.0, 626, 300.0,
                                "~35 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-9"),
                        variant("VF 9 Plus", 1_529_000_000L, 123.0, 602, 300.0,
                                "~35 phút DC (10-70%)", "CCS2", "Lithium-ion", "V-Green (17.500+ điểm)",
                                "https://vinfastauto.com/vn_vi/vf-9")
                ));

        // Historical & Current VinFast E-Scooters (2018 -> 2026)
        saveModel("klara-2018", "VinFast Klara (2018)", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện đời đầu", 2018,
                "Mẫu xe máy điện đầu tiên của VinFast ra mắt năm 2018 với 2 bản ắc-quy chì (A2) và Lithium (A1).",
                "Chống nước IP57 | Quãng đường ~80 km | Mở đầu hệ sinh thái xe máy điện VinFast",
                "/images/vehicles/klara-2018.jpg",
                List.of(
                        variant("Klara A2 (Ắc-quy chì)", 34_000_000L, 1.2, 80, 1.2,
                                "~8–12 giờ (220V)", "220V Dân dụng", "Ắc quy chì", "ChargeHub QR + Ổ 220V",
                                "https://vinfastauto.com/vn_vi"),
                        variant("Klara A1 (Lithium-ion)", 50_000_000L, 1.26, 80, 1.2,
                                "~4–7 giờ (220V)", "220V Dân dụng", "Lithium-ion", "ChargeHub QR + Ổ 220V",
                                "https://vinfastauto.com/vn_vi")
                ));

        saveModel("impes", "VinFast Impes", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện thể thao", 2019,
                "Xe máy điện gọn nhẹ ra mắt 2019 dành cho giới trẻ và học sinh, dùng pin Lithium tháo rời.",
                "Tốc độ 49 km/h | Quãng đường ~68 km | Động cơ Bosch 1.200W",
                "/images/vehicles/impes.jpg",
                List.of(variant("Impes (Pin Lithium)", 14_900_000L, 1.1, 68, 1.2,
                        "~4.8 giờ (220V)", "220V Dân dụng", "Lithium-ion", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("ludo", "VinFast Ludo", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện học sinh", 2019,
                "Mẫu xe máy điện nhỏ gọn ra mắt cùng Impes 2019, phù hợp đi học và đi phố ngắn.",
                "Tốc độ 35 km/h | Quãng đường ~75 km | Trọng lượng nhẹ dễ điều khiển",
                "/images/vehicles/ludo.jpg",
                List.of(variant("Ludo (Pin Lithium)", 12_900_000L, 1.1, 75, 0.5,
                        "~4.8 giờ (220V)", "220V Dân dụng", "Lithium-ion", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("feliz", "VinFast Feliz (2021)", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện phổ thông", 2021,
                "Thế hệ Feliz đầu tiên dùng ắc-quy chì, cốp 20 lít và khoảng sáng gầm cao.",
                "Tốc độ 60 km/h | Quãng đường ~90 km | Chống nước IP67",
                "/images/vehicles/feliz.jpg",
                List.of(variant("Feliz (Ắc-quy chì)", 24_900_000L, 1.44, 90, 1.2,
                        "~8–10 giờ (220V)", "220V Dân dụng", "Ắc quy chì", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("tempest", "VinFast Tempest", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện phổ thông", 2021,
                "Mẫu xe máy điện ắc-quy chì ra mắt 2021 hướng tới học sinh, sinh viên với giá dễ tiếp cận.",
                "Tốc độ 49 km/h | Quãng đường ~80 km | Động cơ 1.600W",
                "/images/vehicles/tempest.jpg",
                List.of(variant("Tempest", 19_250_000L, 1.44, 80, 1.6,
                        "~10 giờ (220V)", "220V Dân dụng", "Ắc quy chì", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("theon", "VinFast Theon (2021)", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện cao cấp", 2021,
                "Flagship xe máy điện thế hệ đầu với 2 pack pin Lithium, phanh ABS 2 kênh và PAAK.",
                "Tốc độ 90 km/h | Quãng đường ~101 km | Động cơ đặt giữa 7.100W",
                "/images/vehicles/theon.jpg",
                List.of(variant("Theon (2021)", 63_900_000L, 2.4, 101, 7.1,
                        "~5.5 giờ (220V)", "220V Dân dụng", "Lithium-ion", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("vento", "VinFast Vento (2022)", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện cao cấp", 2022,
                "Thế hệ Vento đầu tiên dùng 2 pin Lithium đặt dưới sàn, công nghệ PAAK không cần chìa khóa.",
                "Tốc độ 80 km/h | Quãng đường ~110 km | Phanh ABS trước",
                "/images/vehicles/vento.jpg",
                List.of(variant("Vento (2022)", 56_350_000L, 2.4, 110, 4.0,
                        "~5.5 giờ (220V)", "220V Dân dụng", "Lithium-ion", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("klara-s", "VinFast Klara S", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện tầm trung", 2022,
                "Thiết kế thanh lịch phong cách Ý, cốp rộng và pin LFP chống nước IP67.",
                "Quãng đường ~194 km | Tốc độ 78 km/h | Cốp 23 lít",
                "/images/vehicles/klara-2018.jpg",
                List.of(variant("Klara S (2022 LFP)", 35_000_000L, 3.5, 194, 3.0,
                        "~6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("vento-s", "VinFast Vento S", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện cao cấp", 2022,
                "Động cơ đặt giữa 5.200W kết hợp phanh ABS an toàn ở tốc độ cao.",
                "Tốc độ 89 km/h | Quãng đường ~160 km | Phanh ABS bánh trước",
                "/images/vehicles/vento-s.jpg",
                List.of(variant("Vento S", 50_000_000L, 3.5, 160, 5.2,
                        "~6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        saveModel("theon-s", "VinFast Theon S", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện hiệu suất cao", 2022,
                "Mẫu xe máy điện đầu bảng của VinFast với công suất 7.100W và phanh ABS 2 kênh.",
                "Tốc độ 99 km/h | Quãng đường ~150 km | Phanh ABS trước sau",
                "/images/vehicles/theon.jpg",
                List.of(variant("Theon S", 63_000_000L, 3.5, 150, 7.1,
                        "~6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi")));

        // Wuling Vietnam
        saveModel("wuling-mini-ev", "Wuling Mini EV", wuling, EvModel.VehicleType.CAR, "Mini đô thị", 2025,
                "Xe điện cỡ siêu nhỏ lắp ráp tại Việt Nam, dễ đỗ xe trong ngõ hẹp.",
                "Pin 9.6–13.9 kWh | Tầm chạy 120–170 km | Sạc điện gia đình 220V",
                List.of(
                        variant("LV2 120 km", 197_000_000L, 9.6, 120, 20.0,
                                "6.5 giờ (AC 220V)", "Type 2 / 220V", "LFP", "Sạc tại nhà + Trạm AC",
                                "https://wuling-ev.vn/"),
                        variant("LV2 170 km", 231_000_000L, 13.9, 170, 20.0,
                                "9 giờ (AC 220V)", "Type 2 / 220V", "LFP", "Sạc tại nhà + Trạm AC",
                                "https://wuling-ev.vn/")
                ));

        saveModel("wuling-bingo", "Wuling Bingo", wuling, EvModel.VehicleType.CAR, "Hatchback hạng A/B", 2025,
                "Hatchback điện 5 cửa rộng rãi hỗ trợ sạc nhanh DC CCS2.",
                "Tầm chạy 333–410 km | Sạc nhanh DC ~35 phút (30-80%) | Màn hình kép",
                List.of(
                        variant("Bingo 333 km", 399_000_000L, 31.9, 333, 50.0,
                                "~35 phút DC (30-80%)", "CCS2", "LFP", "Trạm công cộng (CCS2/Type 2)",
                                "https://wuling-ev.vn/"),
                        variant("Bingo 410 km", 469_000_000L, 37.9, 410, 50.0,
                                "~35 phút DC (30-80%)", "CCS2", "LFP", "Trạm công cộng (CCS2/Type 2)",
                                "https://wuling-ev.vn/")
                ));

        // Hyundai, MG, Kia Vietnam
        saveModel("hyundai-ioniq-5", "Hyundai Ioniq 5", hyundai, EvModel.VehicleType.CAR, "SUV hạng C/D", 2025,
                "Mẫu xe điện kiến trúc 800V lắp ráp tại Việt Nam với tốc độ sạc siêu nhanh.",
                "Kiến trúc 800V | Sạc 10-80% chỉ ~18 phút | Pin 58–72.6 kWh",
                List.of(
                        variant("Exclusive", 1_300_000_000L, 58.0, 384, 125.0,
                                "~18 phút DC 800V (10-80%)", "CCS2", "Lithium-ion", "Trạm công cộng (CCS2/Type 2)",
                                "https://hyundai.thanhcong.vn/"),
                        variant("Prestige", 1_450_000_000L, 72.6, 451, 160.0,
                                "~18 phút DC 800V (10-80%)", "CCS2", "Lithium-ion", "Trạm công cộng (CCS2/Type 2)",
                                "https://hyundai.thanhcong.vn/")
                ));

        saveModel("mg4-ev", "MG4 EV", mg, EvModel.VehicleType.CAR, "Hatchback hạng B/C", 2025,
                "Hatchback dẫn động cầu sau (RWD) cân bằng 50:50 và tầm hoạt động tới 450 km.",
                "Dẫn động RWD | Pin 51–64 kWh | Sạc nhanh DC tới 140 kW",
                List.of(
                        variant("DEL (51 kWh)", 828_000_000L, 51.0, 350, 125.0,
                                "~37 phút DC (10-80%)", "CCS2", "LFP", "Trạm công cộng (CCS2/Type 2)",
                                "https://mgmotor.vn/"),
                        variant("LUX (64 kWh)", 948_000_000L, 64.0, 450, 150.0,
                                "~26 phút DC (10-80%)", "CCS2", "NMC", "Trạm công cộng (CCS2/Type 2)",
                                "https://mgmotor.vn/")
                ));

        saveModel("kia-ev6", "Kia EV6", kia, EvModel.VehicleType.CAR, "Crossover điện", 2025,
                "Crossover coupe thuần điện nền tảng E-GMP 800V.",
                "Kiến trúc 800V | Pin 77.4 kWh | Sạc siêu nhanh DC",
                List.of(variant("EV6 Long Range", 1_350_000_000L, 77.4, 528, 168.0,
                        "~18 phút DC 800V (10-80%)", "CCS2", "Lithium-ion", "Trạm công cộng (CCS2/Type 2)",
                        "https://kiavietnam.com.vn/")));

        // Yadea E-Scooters
        saveModel("yadea-odora-pro", "Yadea Odora Pro", yadea, EvModel.VehicleType.SCOOTER, "Xe máy điện đô thị", 2025,
                "Xe máy điện phong cách châu Âu dùng ắc quy Graphene TTFAR bền bỉ.",
                "Quãng đường ~80 km | Tốc độ 46 km/h | Giá tiếp cận dễ",
                List.of(variant("Odora Pro", 21_990_000L, 1.58, 80, 1.5,
                        "7–8 giờ (220V)", "220V Dân dụng", "Graphene TTFAR", "ChargeHub QR + Ổ 220V",
                        "https://www.yadeavietnam.vn/")));

        saveModel("yadea-volt-guard", "Yadea Volt Guard", yadea, EvModel.VehicleType.SCOOTER, "Xe máy điện tầm trung", 2025,
                "Khung gầm lớn, bánh 14 inch và khả năng di chuyển xa phù hợp đi làm hằng ngày.",
                "Quãng đường ~100 km | Tốc độ 50–80 km/h | Bánh lớn 14 inch",
                List.of(variant("Volt Guard P", 25_990_000L, 2.1, 100, 2.0,
                        "6–7 giờ (220V)", "220V Dân dụng", "Lithium-ion", "ChargeHub QR + Ổ 220V",
                        "https://www.yadeavietnam.vn/")));

        // VinFast Evo Grand & New 2025-2026 E-Scooters
        saveModel("vinfast-evo-grand", "VinFast Evo Grand / Lite / Max", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện pin kép", 2026,
                "Dòng xe máy điện pin LFP cốp rộng 35 lít, hỗ trợ lắp 2 pin cho tầm hoạt động tới 262 km.",
                "Pin kép LFP | Quãng đường tới 262 km | Cốp 35 lít & chống nước IP67",
                "/images/vehicles/vinfast-evo-grand.png",
                List.of(
                        variant("Evo Grand Lite (48 km/h)", 14_500_000L, 1.2, 70, 1.8,
                                "~4–6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                                "https://vinfastauto.com/vn_vi/xe-may-dien"),
                        variant("Evo Grand (1 pin 2.4 kWh)", 21_000_000L, 2.4, 134, 2.25,
                                "~6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                                "https://vinfastauto.com/vn_vi/xe-may-dien"),
                        variant("Evo Grand Max / Limited (2 pin)", 24_900_000L, 4.8, 262, 2.25,
                                "~6–8 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                                "https://vinfastauto.com/vn_vi/xe-may-dien")
                ));

        saveModel("evo-neo", "VinFast Evo Neo", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện phổ thông", 2025,
                "Phiên bản nâng cấp Evo với pin LFP 2.0 kWh tối ưu chi phí cho di chuyển đô thị.",
                "Tốc độ 60 km/h | Quãng đường ~117 km | Pin LFP 2.0 kWh",
                "/images/vehicles/vinfast-evo200.jpg",
                List.of(variant("Evo Neo (Kèm pin)", 17_800_000L, 2.0, 117, 2.4,
                        "~5.5 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        saveModel("vinfast-motio", "VinFast Motio", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện học sinh", 2025,
                "Xe máy điện nhỏ gọn không cần bằng lái, thiết kế trẻ trung cho học sinh, sinh viên.",
                "Không cần bằng lái (49 km/h) | Quãng đường ~82 km | Cốp 22 lít",
                "/images/vehicles/vinfast-motio.webp",
                List.of(variant("Motio (Kèm ắc quy)", 12_000_000L, 1.26, 82, 1.5,
                        "8–10 giờ (220V)", "220V Dân dụng", "Ắc quy chì", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        saveModel("vinfast-flazz", "VinFast Flazz", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện phổ thông", 2026,
                "Xe máy điện nhẹ chỉ 72 kg dùng pin LFP hỗ trợ mở rộng 2 pin.",
                "Trọng lượng nhẹ 72 kg | Tầm chạy 70–135 km | Pin LFP 1.2 kWh",
                "/images/vehicles/vinfast-flazz.png",
                List.of(variant("Flazz (1 pin LFP)", 14_900_000L, 1.2, 70, 1.1,
                        "~5 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        saveModel("vinfast-feliz-neo", "VinFast Feliz Neo", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện tầm trung", 2025,
                "Phiên bản nâng cấp dòng Feliz với pin LFP 2.0 kWh chống nước IP67.",
                "Tốc độ 60 km/h | Quãng đường ~114 km | Cốp 21 lít",
                "/images/vehicles/feliz.jpg",
                List.of(variant("Feliz Neo (Kèm pin)", 22_400_000L, 2.0, 114, 2.5,
                        "~6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        saveModel("vinfast-klara-neo", "VinFast Klara Neo", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện tầm trung", 2025,
                "Kiểu dáng scooter châu Âu thanh lịch kết hợp pin LFP 2.0 kWh.",
                "Tốc độ 60 km/h | Quãng đường ~112 km | Cốp 22 lít",
                "/images/vehicles/klara-2018.jpg",
                List.of(variant("Klara Neo (Kèm pin)", 28_800_000L, 2.0, 112, 2.5,
                        "~6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        saveModel("vento-neo", "VinFast Vento Neo", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện cao cấp", 2025,
                "Phiên bản Vento dùng pin LFP 3.5 kWh cho tầm hoạt động tới 194 km mỗi lần sạc.",
                "Tốc độ 78 km/h | Quãng đường ~194 km | Pin LFP 3.5 kWh",
                "/images/vehicles/vento-s.jpg",
                List.of(variant("Vento Neo (Kèm pin)", 32_000_000L, 3.5, 194, 3.2,
                        "~6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        saveModel("vinfast-vero-x", "VinFast Vero X", vinfast, EvModel.VehicleType.SCOOTER, "Xe máy điện pin kép", 2026,
                "Xe tay ga điện phong cách góc cạnh, hỗ trợ 2 pin LFP cho hành trình tới 262 km.",
                "Hỗ trợ pin kép tới 262 km | Tốc độ 70 km/h | Phanh đĩa trước",
                "/images/vehicles/vinfast-evo-grand.png",
                List.of(variant("Vero X (1 pin 2.4 kWh)", 34_900_000L, 2.4, 134, 2.25,
                        "~6 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                        "https://vinfastauto.com/vn_vi/xe-may-dien")));

        // Honda Vietnam E-Scooters
        saveModel("honda-icon-e", "Honda ICON e:", honda, EvModel.VehicleType.SCOOTER, "Xe máy điện học sinh", 2025,
                "Xe máy điện chính hãng Honda Việt Nam nhỏ gọn, pin tháo rời chống nước IP67.",
                "Không cần bằng lái (48 km/h) | Pin tháo rời IP67 | Cốp 26 lít",
                List.of(variant("ICON e: (Chưa kèm pin)", 20_500_000L, 1.47, 71, 1.81,
                        "~7.5 giờ (220V)", "220V Dân dụng", "Lithium-ion", "ChargeHub QR + Sạc tại nhà",
                        "https://www.honda.com.vn/")));

        saveModel("honda-cuv-e", "Honda CUV e:", honda, EvModel.VehicleType.SCOOTER, "Xe máy điện cao cấp", 2025,
                "Xe tay ga điện tương đương 110cc với 2 pin Honda Mobile Power Pack e: và màn hình TFT 7 inch.",
                "Tốc độ 80 km/h | 2 pin tháo rời | Màn hình TFT & số lùi",
                List.of(
                        variant("CUV e: (Thuê pin)", 45_000_000L, 2.6, 73, 6.0,
                                "~6 giờ (220V)", "220V Dân dụng", "Lithium-ion", "Trạm đổi pin Honda + Ổ 220V",
                                "https://www.honda.com.vn/"),
                        variant("CUV e: (Kèm 2 pin)", 65_000_000L, 2.6, 73, 6.0,
                                "~6 giờ (220V)", "220V Dân dụng", "Lithium-ion", "Trạm đổi pin Honda + Ổ 220V",
                                "https://www.honda.com.vn/")
                ));

        // Selex Motors & Dat Bike Era
        saveModel("selex-camel-2", "Selex Camel 2", selex, EvModel.VehicleType.SCOOTER, "Xe máy điện giao hàng / đô thị", 2025,
                "Xe máy điện bán tải tối ưu cho shipper và di chuyển tải nặng với 3 pack pin đổi nhanh.",
                "Đổi pin 2 phút | Quãng đường tới 150 km | Mô-men xoắn 140 Nm",
                List.of(variant("Camel 2 (Chưa kèm pin)", 28_400_000L, 4.5, 150, 4.0,
                        "Đổi pin 2 phút / Sạc 220V", "220V / Đổi pin Selex", "Lithium-ion", "Trạm đổi pin Selex + ChargeHub QR",
                        "https://selex.vn/")));

        saveModel("dat-bike-era", "Dat Bike Era E1 / E2", datbike, EvModel.VehicleType.SCOOTER, "Xe máy điện đô thị", 2025,
                "Scooter điện đô thị yên thấp 750mm, cốp lớn và tầm hoạt động tới 200 km.",
                "Quãng đường 200 km | Tốc độ 82 km/h | Giá đã gồm pin LFP",
                List.of(
                        variant("Era E2", 29_900_000L, 4.3, 200, 5.0,
                                "~4 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                                "https://dat.bike/"),
                        variant("Era E1", 34_900_000L, 4.3, 200, 5.0,
                                "~4 giờ (220V)", "220V Dân dụng", "LFP", "ChargeHub QR + Ổ 220V",
                                "https://dat.bike/")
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
        saveModel(slug, name, brand, type, segment, year, summary, highlights, null, variants);
    }

    private void saveModel(
            String slug, String name, EvBrand brand, EvModel.VehicleType type,
            String segment, int year, String summary, String highlights, String imageUrl, List<EvVariant> variants
    ) {
        Optional<EvModel> existing = modelRepository.findBySlug(slug);
        if (existing.isPresent()) {
            EvModel m = existing.get();
            if (imageUrl != null && !imageUrl.isBlank()) {
                m.setImageUrl(imageUrl);
                modelRepository.save(m);
            }
            return;
        }
        EvModel model = new EvModel();
        model.setSlug(slug);
        model.setName(name);
        model.setBrand(brand);
        model.setVehicleType(type);
        model.setSegment(segment);
        model.setReleaseYear(year);
        model.setSummary(summary);
        model.setHighlights(highlights);
        model.setImageUrl(imageUrl);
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
