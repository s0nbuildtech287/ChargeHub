# ⚡ ChargeHub — Nền tảng Tra cứu Trạm sạc & Hệ sinh thái Xe điện Việt Nam

> **Một nền tảng hợp nhất giúp người lái ô tô & xe máy điện tại Việt Nam tìm đúng điểm sạc, đi đúng tuyến đường, chọn đúng mẫu xe và tối ưu chi phí vận hành.**

ChargeHub được xây dựng từ bài toán thực tế của người dùng xe điện tại Việt Nam: thông tin trạm sạc bị phân mảnh giữa nhiều nguồn, khó phân biệt trạm ô tô / xe máy / tủ đổi pin, thiếu chỉ dẫn đường phù hợp cho xe máy điện (tránh cao tốc), và chưa có nơi kết hợp tra cứu trạm với so sánh xe – tính chi phí – cộng đồng tài xế trên cùng một trải nghiệm liền mạch.

---

## 🌟 Điểm nổi bật của sản phẩm

### 1. Bản đồ & Dữ liệu quy mô lớn, xác thực thực tế
- **20.550+ điểm sạc & tủ đổi pin** phủ khắp **63 tỉnh thành** (hiển thị đầy đủ cả Quần đảo Hoàng Sa & Trường Sa trên bản đồ trang chủ).
- Phân tách rõ ràng theo nhu cầu sử dụng thực tế: **Trạm sạc Ô tô điện**, **Trạm sạc Xe máy điện** (hãng V-Green & trạm tư nhân tự mở), và **Tủ đổi pin**.
- Quy trình thu thập, chuẩn hóa địa chỉ và phát hiện trùng lặp từ nhiều nguồn công khai, kết hợp cơ chế **cộng đồng & chủ đầu tư báo trạm mới / báo trạng thái** có kiểm duyệt.

### 2. Tìm kiếm thông minh & Dẫn đường chuyên biệt cho tài xế Việt
- **Tìm trạm quanh tôi (GPS)**: Tự động định vị, lọc theo bán kính `1 / 3 / 5 / 10 km` và sắp xếp theo khoảng cách thực tế.
- **Dẫn đường theo loại xe**: Tách riêng tuyến đường cho **Ô tô điện** và **Xe máy điện (tự động tránh cao tốc)**, hỗ trợ tìm trạm dọc hành trình dài (VD: Hà Nội – Hải Phòng).
- **Điều hướng rảnh tay**: Theo dõi GPS thời gian thực, cảnh báo khoảng cách tới điểm rẽ tiếp theo, đọc chỉ dẫn rẽ bằng **giọng nói tiếng Việt** và tìm kiếm bằng giọng nói.

### 3. Hệ sinh thái hỗ trợ quyết định trước & sau khi mua xe
- **Danh mục & So sánh Xe điện**: Tổng hợp thông số kỹ thuật (tầm chạy, dung lượng pin, công suất động cơ, chuẩn cổng sạc, giá tham khảo) của các dòng ô tô và xe máy điện phổ biến tại Việt Nam.
- **Công cụ ước tính Điện vs Xăng**: Tính nhanh chi phí vận hành hàng tháng và mức tiết kiệm thực tế theo quãng đường di chuyển.
- **Trợ lý AI ChargeHub**: Tư vấn chọn xe và gợi ý trạm sạc theo tỉnh/tuyến đường dựa trên dữ liệu thật trong hệ thống (không bịa địa điểm).
- **Diễn đàn & Nhắn tin cộng đồng**: Nơi tài xế chia sẻ kinh nghiệm cung đường, đánh giá chất lượng trạm và trao đổi trực tiếp.

### 4. Trải nghiệm đa nền tảng đồng bộ (Web + Mobile App)
- **ChargeHub Web**: Giao diện tối giản, hỗ trợ Sáng/Tối (Dark/Light Mode), tối ưu responsive cho cả desktop lẫn điện thoại.
- **ChargeHub Mobile App**: Ứng dụng di động riêng cho tài xế với bản đồ toàn màn hình, định vị GPS trực tiếp, giọng nói tiếng Việt và xác thực bảo mật đồng bộ tài khoản với Web.

---

## 🏗️ Tổng quan kiến trúc hệ thống

Dự án được tổ chức theo hướng tách biệt rõ ràng giữa giao diện người dùng, dịch vụ lõi và thu thập dữ liệu để dễ mở rộng:

```text
ChargeHub_Project/
├── frontend/          # Web App (Next.js / React / TypeScript / Leaflet)
├── mobile/            # Mobile App (React Native / Expo / Native Maps)
├── backend/           # REST API & Nghiệp vụ trung tâm (Java Spring Boot / PostgreSQL)
├── data-acquisition/  # Thu thập, làm sạch & chuẩn hóa dữ liệu trạm sạc (Python)
└── docs/              # Tài liệu thiết kế & ghi chú phát triển
```

- **Backend dùng chung**: Một hệ thống API trung tâm phục vụ đồng thời cả Web và Mobile (hỗ trợ cả Cookie cho trình duyệt và Bearer Token cho ứng dụng di động, phân quyền 3 vai trò `DRIVER`, `HOST`, `ADMIN`).
- **Tư duy Mobile-first cho tài xế**: Tối ưu thao tác 1 chạm trên bản đồ, hiển thị rõ điểm đến, khoảng cách rẽ và hạn chế rối mắt khi đang di chuyển.

---

## 🚀 Trạng thái hiện tại & Định hướng phát triển

**Đã hoàn thiện:**
- Hoàn chỉnh luồng tra cứu bản đồ, lọc trạm theo loại xe/dịch vụ, tìm kiếm quanh vị trí, dẫn đường ô tô/xe máy và điều hướng giọng nói tiếng Việt.
- Hoàn chỉnh hệ thống tài khoản, diễn đàn cộng đồng, danh mục xe, công cụ tính chi phí và trợ lý AI trên cả **Web** và **Mobile App (Expo)**.

**Định hướng tiếp theo:**
- Tích hợp thông báo đẩy (Push Notification) và lưu cache ngoại tuyến cho tài xế đi qua vùng sóng yếu.
- Mở rộng kết nối dữ liệu trạng thái cổng sạc theo thời gian thực với các đối tác vận hành và nghiên cứu tích hợp **Apple CarPlay / Android Auto**.
