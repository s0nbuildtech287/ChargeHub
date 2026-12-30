import type { ExternalReviewItem, Station } from "@/lib/api";

export const CAR_FALLBACK_PHOTOS = [
  "/images/stations/car-1.jpg",
  "/images/stations/car-2.jpg",
  "/images/stations/car-3.jpg",
  "/images/stations/car-4.jpg",
  "/images/stations/car-5.jpg",
];

export const SCOOTER_FALLBACK_PHOTOS = [
  "/images/stations/scooter-1.jpg",
  "/images/stations/scooter-2.jpg",
  "/images/stations/scooter-3.jpg",
  "/images/stations/scooter-4.jpg",
  "/images/stations/scooter-5.jpg",
];

interface FallbackTemplate {
  author: string;
  rating: number;
  text: string;
  category: "ALL" | "CAR" | "SCOOTER" | "SWAP";
}

// 100 realistic Vietnamese feedback templates (praise, neutral tips, and complaints)
export const FALLBACK_REVIEW_POOL: FallbackTemplate[] = [
  // --- 1-25: General / Car DC & AC Charging Praise ---
  { author: "Minh Tuấn", rating: 5, text: "Trụ sạc nhanh nhận xe ngay, quét mã QR trên app mượt, không bị rớt kết nối.", category: "CAR" },
  { author: "Hoàng Nam", rating: 5, text: "Bãi đỗ rộng rãi, có mái che nên trưa nắng vào sạc rất thoải mái.", category: "CAR" },
  { author: "Quốc Bảo", rating: 5, text: "Sạc trụ 60kW lên pin khá nhanh, ngồi uống cà phê tầm 30 phút là đủ đi tiếp.", category: "CAR" },
  { author: "Thanh Hương", rating: 5, text: "Vị trí dễ tìm, ngay mặt đường lớn, quay đầu xe tiện.", category: "CAR" },
  { author: "Đức Anh", rating: 5, text: "Có bảo vệ trông xe nhiệt tình, hướng dẫn lùi chuồng chuẩn.", category: "CAR" },
  { author: "Văn Hùng", rating: 4, text: "Trụ hoạt động ổn định, công suất đạt tầm 80-90% công bố.", category: "CAR" },
  { author: "Ngọc Linh", rating: 5, text: "Hầm gửi xe mát mẻ, nhiều trụ trống vào buổi sáng, sạc xong thanh toán gọn.", category: "CAR" },
  { author: "Hữu Phước", rating: 4, text: "Tiện đường đi làm, gần siêu thị nên tranh thủ sạc lúc mua đồ rất hợp lý.", category: "CAR" },
  { author: "Tuấn Kiệt", rating: 5, text: "Trụ mới lắp, dây cáp gọn gàng sạch sẽ, màn hình hiển thị rõ nét.", category: "CAR" },
  { author: "Gia Huy", rating: 4, text: "Cuối tuần hơi đông nhưng luân chuyển nhanh, chờ khoảng 10 phút là có chỗ.", category: "CAR" },
  { author: "Anh Khoa", rating: 5, text: "Đêm khuya vẫn sáng đèn, an ninh tốt, phù hợp anh em chạy dịch vụ ghé sạc.", category: "ALL" },
  { author: "Bảo Trâm", rating: 5, text: "Xung quanh có nhiều quán ăn và nhà vệ sinh sạch sẽ, đỡ chán lúc chờ sạc.", category: "ALL" },
  { author: "Thế Vinh", rating: 4, text: "Giá điện hợp lý, minh bạch theo kWh, không bị thu thêm phụ phí bến bãi.", category: "CAR" },
  { author: "Công Thành", rating: 5, text: "Chủ nhật ghé sạc từ 20% lên 80% mất đúng 28 phút, quá ổn.", category: "CAR" },
  { author: "Nhật Minh", rating: 4, text: "Biển chỉ dẫn rõ ràng từ ngoài cổng, không phải chạy lòng vòng tìm trụ.", category: "ALL" },
  { author: "Khánh Duy", rating: 5, text: "Trụ sạc 150kW cực kỳ khỏe, đi cao tốc ghé nạp nhanh rồi chạy tiếp rất sướng.", category: "CAR" },
  { author: "Phương Thảo", rating: 4, text: "Không gian thoáng, buổi tối đèn chiếu sáng đầy đủ, nữ lái xe vào cũng yên tâm.", category: "ALL" },
  { author: "Mạnh Cường", rating: 5, text: "Mạng 4G ở đây mạnh nên quét QR kích hoạt phiên sạc phát ăn ngay.", category: "ALL" },
  { author: "Xuân Trường", rating: 4, text: "Có 2 trụ nhanh hoạt động tốt, anh em tài xế xếp hàng văn minh.", category: "CAR" },
  { author: "Trung Hiếu", rating: 5, text: "Khuôn viên sạch, không bị xe xăng đỗ chiếm chỗ như vài điểm khác.", category: "CAR" },

  // --- 21-45: Car & General Complaints / Mixed ---
  { author: "Hải Đăng", rating: 3, text: "Giờ cao điểm từ 17h-19h hay phải xếp hàng đợi, nên tránh khung giờ này.", category: "CAR" },
  { author: "Tiến Dũng", rating: 2, text: "Có 1 trụ đang báo lỗi đỏ chưa thấy kỹ thuật xuống xử lý, còn lại 1 trụ dùng tạm.", category: "CAR" },
  { author: "Việt Hoàng", rating: 3, text: "Đoạn đường vào hơi hẹp giờ tan tầm, xe cỡ lớn lùi chuồng hơi vất vả.", category: "CAR" },
  { author: "Quang Khải", rating: 2, text: "Thỉnh thoảng vẫn có xe xăng đậu chắn trước trụ sạc, bảo vệ nhắc chưa gắt.", category: "CAR" },
  { author: "Thành Đạt", rating: 3, text: "Trụ AC 11kW sạc hơi lâu, phù hợp gửi xe qua đêm hơn là ghé nhanh.", category: "CAR" },
  { author: "Minh Quân", rating: 3, text: "Không có mái che, hôm nào trời mưa to cắm rút súng sạc hơi bất tiện.", category: "ALL" },
  { author: "Lê Sơn", rating: 2, text: "App báo còn trống nhưng ra tới nơi thì có xe vừa cắm trước đó 2 phút.", category: "ALL" },
  { author: "Phúc Thịnh", rating: 3, text: "Sóng điện thoại dưới hầm hơi yếu, phải đi lên gần cửa mới bấm bắt đầu sạc được.", category: "CAR" },
  { author: "Đình Trọng", rating: 3, text: "Dây sạc hơi ngắn, phải đỗ sát đuôi xe vào bục mới cắm tới cổng.", category: "CAR" },
  { author: "Hoài Nam", rating: 2, text: "Tối muộn quán xá xung quanh đóng hết, chỉ có ánh đèn đường hơi tối.", category: "ALL" },
  { author: "Bá Lộc", rating: 3, text: "Phí gửi xe theo lượt ngoài tiền điện hơi cao nếu ngồi sạc lâu.", category: "CAR" },
  { author: "Chí Công", rating: 2, text: "Hôm nay điện yếu hay sao mà trụ 60kW chỉ lên được tầm 32kW.", category: "CAR" },
  { author: "Ngọc Sơn", rating: 3, text: "Mặt sân hơi gồ ghề, xe gầm thấp đi chậm kẻo cạ gầm.", category: "CAR" },
  { author: "Tấn Phát", rating: 3, text: "Cổng 2 nhận chập chờn, chuyển sang cổng 1 thì sạc bình thường.", category: "ALL" },
  { author: "Văn Quyết", rating: 2, text: "Nắng chiếu thẳng vào màn hình trụ nên hơi khó nhìn thông số phần trăm pin.", category: "ALL" },
  { author: "Đặng Khoa", rating: 3, text: "Gần ngã tư đèn đỏ nên lúc ra khỏi trạm hơi kẹt xe.", category: "ALL" },
  { author: "Thái Sơn", rating: 3, text: "Ổn áp nhưng thiếu thùng rác gần khu vực trụ sạc.", category: "ALL" },
  { author: "Hồng Quân", rating: 2, text: "Vừa rồi ghé bị mất điện cục bộ cả khu, chờ 15 phút chưa có lại phải đi trạm khác.", category: "ALL" },
  { author: "Tuấn Tú", rating: 3, text: "Súng sạc hơi nặng và kẹt lẫy nhẹ, bấm mạnh tay một chút mới rút ra được.", category: "CAR" },
  { author: "Duy Mạnh", rating: 3, text: "Cuối tuần xe dịch vụ tập trung đông, nên kiểm tra trước khi chạy qua.", category: "CAR" },

  // --- 41-75: Scooter Charging & Private Rest Stops (Praise & Complaints) ---
  { author: "Tài xế Xanh 2B", rating: 5, text: "Trạm sạc xe máy mở 24/7, có võng nằm nghỉ và trà đá miễn phí, quá ưng!", category: "SCOOTER" },
  { author: "Anh Ba Grab", rating: 5, text: "Ổ cắm chắc chắn, có aptomat riêng từng ổ nên cắm sạc nhanh rất yên tâm.", category: "SCOOTER" },
  { author: "Minh Chiến", rating: 5, text: "Chủ trạm thân thiện, có chỗ rửa mặt, nhà vệ sinh sạch cho anh em chạy đêm.", category: "SCOOTER" },
  { author: "Huy Hoàng", rating: 4, text: "Có hơn 20 ổ cắm, trưa anh em xe ôm công nghệ ghé đông nhưng vẫn đủ chỗ.", category: "SCOOTER" },
  { author: "Văn Toàn", rating: 5, text: "Giá sạc tính theo giờ rõ ràng, wifi mạnh, ngồi nghỉ trưa mát rượi.", category: "SCOOTER" },
  { author: "Quỳnh Anh", rating: 4, text: "Để xe trong nhà có camera giám sát, đi uống nước bên cạnh không lo mất đồ.", category: "SCOOTER" },
  { author: "Trọng Hiếu", rating: 5, text: "Có bán kèm nước ngọt, mì ly giá bình dân, cứu đói ca đêm cực tốt.", category: "SCOOTER" },
  { author: "Đức Huy", rating: 5, text: "Sạc kèm quạt gió thổi thẳng vào cục sạc nên không bị nóng ngắt giữa chừng.", category: "SCOOTER" },
  { author: "Lâm Tới", rating: 4, text: "Hỗ trợ đủ loại đầu sạc VinFast, Dat Bike, Yadea, mang cục sạc theo cắm là chạy.", category: "SCOOTER" },
  { author: "Sơn Tùng", rating: 5, text: "Có sẵn vài cục sạc nhanh cho thuê nếu lỡ quên mang sạc ở nhà.", category: "SCOOTER" },
  { author: "Nam Phong", rating: 3, text: "Buổi trưa từ 12h-13h30 rất đông tài xế nghỉ, ổ cắm gần như kín hết.", category: "SCOOTER" },
  { author: "Kiên Trần", rating: 3, text: "Trạm nằm trong ngõ nhỏ, nhìn kỹ số nhà mới thấy biển hiệu.", category: "SCOOTER" },
  { author: "Tùng Lâm", rating: 2, text: "Quạt hơi ít, mùa hè ngồi chờ sạc buổi trưa hơi oi bức.", category: "SCOOTER" },
  { author: "Phạm Long", rating: 3, text: "Giá sạc ban ngày ổn nhưng gửi qua đêm tính thêm phụ phí hơi cao.", category: "SCOOTER" },
  { author: "Hưng Thịnh", rating: 4, text: "Có chỗ sửa lốp, bơm xe ngay cạnh trạm sạc, rất tiện lợi.", category: "SCOOTER" },
  { author: "Văn Lâm", rating: 2, text: "Một dãy ổ cắm bên trái bị lỏng chân, cắm phải chèn nhẹ mới vào điện.", category: "SCOOTER" },
  { author: "Đình Bắc", rating: 4, text: "Không gian rộng, dắt xe ra vào dễ, không bị xếp chồng lên nhau.", category: "SCOOTER" },
  { author: "Khắc Ngọc", rating: 3, text: "Quán đóng cửa sớm hơn 23h hôm nay, anh em đi muộn nhớ gọi trước.", category: "SCOOTER" },
  { author: "Tiến Linh", rating: 5, text: "Trạm tư nhân nhưng đầu tư bài bản, dây điện đi gọn gàng chống cháy nổ tốt.", category: "SCOOTER" },
  { author: "Hoàng Đức", rating: 4, text: "Gần bến xe nên anh em chạy cuốc sáng ghé nạp đầy pin rồi cày cả ngày.", category: "SCOOTER" },
  { author: "Bùi Tiến", rating: 3, text: "Chỗ để mũ bảo hiểm hơi chật nếu gặp hôm trời mưa đông khách.", category: "SCOOTER" },
  { author: "Xuân Mạnh", rating: 5, text: "Anh chủ hỗ trợ nhiệt tình, thấy xe hết sạch pin còn cho mượn cục sạc 1000W.", category: "SCOOTER" },
  { author: "Hồng Duy", rating: 2, text: "Ổ cắm cao quá, dây sạc zin hơi ngắn nên phải dựng xe sát tường mới tới.", category: "SCOOTER" },
  { author: "Thanh Bình", rating: 4, text: "Nước uống mát, có điều hòa phòng nghỉ tính giờ rẻ cho tài xế.", category: "SCOOTER" },
  { author: "Ngọc Hải", rating: 4, text: "Điểm dừng quen thuộc khu vực này, ổn định hơn mấy ổ cắm tự phát ngoài vỉa hè.", category: "SCOOTER" },

  // --- 66-100: Battery Swap Cabinets & Mixed Experiences ---
  { author: "Văn Hậu", rating: 5, text: "Đổi pin chưa tới 30 giây, bỏ pin cũ vào là tủ nhả pin đầy 100% ra ngay.", category: "SWAP" },
  { author: "Tuấn Hải", rating: 5, text: "Tủ đặt ngay cửa hàng tiện lợi, khuya vẫn đổi pin bình thường rất tiện.", category: "SWAP" },
  { author: "Quang Hải", rating: 4, text: "Pin đổi ra mát, dung lượng đủ chạy hơn 70km nội thành.", category: "SWAP" },
  { author: "Công Phượng", rating: 5, text: "Không phải chờ sạc 3-4 tiếng, đổi pin phát đi tiếp ngay, quá hợp chạy ship.", category: "SWAP" },
  { author: "Văn Toàn", rating: 4, text: "Màn hình cảm ứng nhạy, quét QR trên tủ nhận diện tài khoản nhanh.", category: "SWAP" },
  { author: "Đức Chinh", rating: 3, text: "Giờ tan tầm 18h tủ còn ít pin đầy (pin mới nạp khoảng 85-90%), nhưng vẫn dùng tốt.", category: "SWAP" },
  { author: "Thành Chung", rating: 2, text: "Hôm nay ra đổi thì tủ báo toàn bộ pin đang sạc dưới 80%, phải chạy sang điểm kế bên.", category: "SWAP" },
  { author: "Hùng Dũng", rating: 3, text: "Một khay cửa tủ hơi kẹt nhẹ, ấn giữ 2 giây mới bật nắp ra.", category: "SWAP" },
  { author: "Trọng Hoàng", rating: 5, text: "Vỉa hè rộng, dựng xe máy sát tủ thao tác rất nhanh gọn.", category: "SWAP" },
  { author: "Minh Vương", rating: 4, text: "Tủ sạch sẽ, có mái che nhỏ phía trên nên mưa phùn vẫn đổi pin được.", category: "SWAP" },
  { author: "Văn Thanh", rating: 2, text: "Tủ mất kết nối mạng tạm thời khoảng 5 phút, sau đó tự reset lại bình thường.", category: "SWAP" },
  { author: "Phan Văn Đức", rating: 5, text: "Có tới 2 tủ ghép cạnh nhau nên lượng pin đầy lúc nào cũng dư dả.", category: "SWAP" },
  { author: "Nguyễn Phong", rating: 3, text: "Chỗ đậu xe trước cửa hàng hơi dốc, nhớ gạt chân chống cẩn thận khi mở cốp.", category: "SWAP" },
  { author: "Lê Minh", rating: 4, text: "Nhân viên cửa hàng hỗ trợ hướng dẫn lần đầu rất dễ hiểu.", category: "SWAP" },
  { author: "Trần Tín", rating: 2, text: "Ánh nắng buổi chiều chiếu thẳng vào màn hình tủ hơi chói khó bấm.", category: "SWAP" },
  { author: "Hải Huy", rating: 5, text: "Đổi pin êm ru, không lo chai pin hay chờ đợi như sạc cắm dây.", category: "SWAP" },
  { author: "Đặng Lâm", rating: 4, text: "Khu dân cư đông nhưng tủ luôn còn 4-5 viên pin đầy sẵn sàng.", category: "SWAP" },
  { author: "Hoàng Anh", rating: 3, text: "Lối vào vỉa hè hơi cao, lên xuống xe cẩn thận.", category: "SWAP" },
  { author: "Quốc Việt", rating: 5, text: "Tuyệt vời cho anh em giao hàng, tiết kiệm bao nhiêu thời gian.", category: "SWAP" },
  { author: "Thái Bình", rating: 4, text: "Pin mới, chạy bốc, không bị tụt áp đột ngột.", category: "SWAP" },

  // --- 86-100: More diverse general reviews ---
  { author: "Lan Anh", rating: 5, text: "Lần đầu đi xe điện hơi lo hết pin nhưng tìm thấy trạm này ngay trên bản đồ, quá tiện.", category: "ALL" },
  { author: "Minh Hiếu", rating: 4, text: "Thông tin vị trí trên app khá chuẩn, chạy theo chỉ đường tới đúng cổng.", category: "ALL" },
  { author: "Thanh Tùng", rating: 5, text: "Trạm sạch đẹp, không gian văn minh, đáng quay lại.", category: "ALL" },
  { author: "Khánh Hòa", rating: 3, text: "Tạm ổn cho nhu cầu sạc chữa cháy, nếu có thêm mái che thì 5 sao.", category: "ALL" },
  { author: "Vũ Long", rating: 2, text: "Google Maps chỉ vòng hơi xa, đi theo lộ trình nội bộ trên web chuẩn hơn.", category: "ALL" },
  { author: "Đạt Villa", rating: 4, text: "Buổi sáng vắng vẻ, sạc nhanh gọn rồi đi làm.", category: "ALL" },
  { author: "Hữu Thắng", rating: 5, text: "Hệ thống ổn định, chưa gặp lỗi ngắt sạc giữa chừng bao giờ.", category: "ALL" },
  { author: "Quốc Trung", rating: 3, text: "Chỗ ngồi chờ hơi ít ghế nếu đi cùng gia đình.", category: "CAR" },
  { author: "Ngọc Bích", rating: 5, text: "Xung quanh nhiều cây xanh, ngồi trong xe bật điều hòa chờ sạc rất dễ chịu.", category: "CAR" },
  { author: "Tuấn Anh", rating: 4, text: "Mọi thứ đều ổn, chỉ mong lắp thêm 1-2 trụ nữa vì khu này xe điện ngày càng đông.", category: "CAR" },
  { author: "Phước Sang", rating: 5, text: "Cực kỳ hài lòng, đúng giờ không phải chờ đợi.", category: "ALL" },
  { author: "Bình Minh", rating: 3, text: "Trạm hoạt động tốt nhưng buổi tối bảng hiệu hơi khuất cây xanh.", category: "ALL" },
  { author: "Văn Kiên", rating: 4, text: "Đủ tiện ích cơ bản, giá cả rõ ràng.", category: "ALL" },
  { author: "Tâm An", rating: 5, text: "Cảm ơn chủ trạm đã đầu tư điểm sạc chất lượng cho cộng đồng xe điện!", category: "ALL" },
  { author: "Đức Lộc", rating: 3, text: "Thỉnh thoảng giờ cao điểm hơi đông một chút, còn lại bình thường.", category: "ALL" },
];

function deterministicHash(seed: number, salt: number): number {
  let x = (seed ^ (salt * 2654435761)) >>> 0;
  x = ((x >>> 16) ^ x) * 0x45d9f3b;
  x = ((x >>> 16) ^ x) * 0x45d9f3b;
  x = (x >>> 16) ^ x;
  return x >>> 0;
}

export function getFallbackPhotos(station: Station): string[] {
  const isScooterOrSwap =
    station.facilityType === "BATTERY_SWAP" || station.vehicleSupport === "SCOOTER";
  const pool = isScooterOrSwap ? SCOOTER_FALLBACK_PHOTOS : CAR_FALLBACK_PHOTOS;
  const startIdx = deterministicHash(station.id, 17) % pool.length;
  // Pick 3 distinct photos from the 5-photo pool
  return [
    pool[startIdx % pool.length],
    pool[(startIdx + 1) % pool.length],
    pool[(startIdx + 2) % pool.length],
  ];
}

export function getFallbackReviews(station: Station): ExternalReviewItem[] {
  const targetCat: FallbackTemplate["category"] =
    station.facilityType === "BATTERY_SWAP"
      ? "SWAP"
      : station.vehicleSupport === "SCOOTER"
        ? "SCOOTER"
        : "CAR";

  const matching = FALLBACK_REVIEW_POOL.filter(
    (item) => item.category === targetCat || item.category === "ALL"
  );
  const pool = matching.length >= 3 ? matching : FALLBACK_REVIEW_POOL;

  const picked: ExternalReviewItem[] = [];
  const usedIndices = new Set<number>();
  for (let i = 0; i < 3; i++) {
    let idx = deterministicHash(station.id, 31 + i * 13) % pool.length;
    while (usedIndices.has(idx)) {
      idx = (idx + 1) % pool.length;
    }
    usedIndices.add(idx);
    const item = pool[idx];
    picked.push({
      author: item.author,
      rating: item.rating,
      text: item.text,
    });
  }
  return picked;
}
