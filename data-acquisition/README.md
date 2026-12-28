# ChargeHub Data Acquisition Module

Module thu thập, chuẩn hóa, khử trùng và kiểm duyệt dữ liệu trạm sạc & tủ đổi pin tại Việt Nam.

## Kiến trúc Pipeline

1. **Source Collectors**:
   - `OsmSyncService` (Java, trong `backend/`): Đồng bộ công khai OpenStreetMap (`amenity=charging_station`, `amenity=battery_swap`).
   - `DilabSyncService` (Java, trong `backend/`): Đồng bộ từ Dilab Open API (`DILAB_API_KEY`).
   - `collect_gmaps_swap.py` (Python): Điều khiển `google-maps-scraper-kit` (`--full --grid 2`) thu thập tủ đổi pin theo từng thành phố lớn (Hà Nội, TP.HCM, Đà Nẵng, Hải Phòng).
2. **Normalization & Deduplication**:
   - Chuẩn hóa tên tỉnh/thành (`Hanoi`, `HCMC`, `Đà Nẵng`, `Hải Phòng`, ...), loại bỏ Google Plus Code ở đầu địa chỉ.
   - Khử trùng trong bán kính ~65m qua `/api/stations/viewport`.
3. **Verification States**:
   - `UNVERIFIED`: Mới thu thập từ nguồn công khai, chưa xác minh thực tế.
   - `VERIFIED`: Đã được quản trị viên hoặc đối tác xác nhận.
   - `OPERATIONAL`: Có xác nhận đang hoạt động thực tế.
   - `INACTIVE`: Đã xác nhận ngừng hoạt động.

## Cách chạy thu thập tủ đổi pin từ Google Maps

```powershell
# 1. Khởi động scraper engine trên port 8099 (tránh trùng backend :8080)
cd "C:\Users\XUAN SON\Downloads\xu4ns0n\google-maps-scraper-kit"
$env:SCRAPER_PORT="8099"
python engine/serve.py

# 2. Chạy collector (ở terminal khác)
cd "C:\Users\XUAN SON\Downloads\xu4ns0n\ChargeHub_Project\data-acquisition"
python collect_gmaps_swap.py
```
