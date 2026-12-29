import json
import time
import urllib.parse
import urllib.request

BACKEND = "http://localhost:8080"

PRIVATE_STATIONS = [
    # Hà Nội
    ("Trạm sạc dừng nghỉ 396 Kim Giang", "396 Đường Kim Giang, Định Công, Hoàng Mai, Hà Nội", "Hanoi", "Trạm nghỉ sạc tư nhân · Mở 24/7, ăn uống, nghỉ ngơi", "396 Kim Giang, Hoàng Mai, Hà Nội"),
    ("Trạm sạc WinPower 175 Thanh Bình", "175 Thanh Bình, Mộ Lao, Hà Đông, Hà Nội", "Hanoi", "Trạm sạc xe máy điện tư nhân WinPower", "175 Thanh Bình, Hà Đông, Hà Nội"),
    ("Trạm sạc WinPower 12 Học Phi", "12 Học Phi, Yên Hòa, Cầu Giấy, Hà Nội", "Hanoi", "Trạm sạc xe máy điện tư nhân WinPower", "Yên Hòa, Cầu Giấy, Hà Nội"),
    ("Trạm sạc nhanh 80 Ngõ 90 Gia Quất", "80 Ngõ 90 Gia Quất, Thượng Thanh, Long Biên, Hà Nội", "Hanoi", "Trạm sạc nhanh xe máy điện tư nhân", "Ngõ 90 Gia Quất, Long Biên, Hà Nội"),
    ("Trạm sạc 84 Chùa Láng", "84 Chùa Láng, Láng Thượng, Đống Đa, Hà Nội", "Hanoi", "Trạm sạc xe máy điện tư nhân", "84 Chùa Láng, Đống Đa, Hà Nội"),
    ("Trạm nghỉ sạc Xanh Bike - Doctor Pin", "820 Đường Láng, Láng Thượng, Đống Đa, Hà Nội", "Hanoi", "Mở 24/7, sạc nhanh, sửa chữa xe máy điện, khu nghỉ ngơi", "820 Đường Láng, Đống Đa, Hà Nội"),
    ("Trạm sạc xe máy điện Thái Hưng - Phùng Khoang", "Ngõ 67 Đường Phùng Khoang, Đại Mỗ, Nam Từ Liêm, Hà Nội", "Hanoi", "Mở 24/7, không gian rộng, chỗ ngủ nghỉ tài xế công nghệ", "Ngõ 67 Phùng Khoang, Hà Nội"),
    ("Trạm Sạc Và Đổi Pin Xe Máy Điện T-ENERGY", "16 Ngõ 115/4 Phố Định Công, Phương Liệt, Thanh Xuân, Hà Nội", "Hanoi", "00:00–23:00, sạc nhanh, đổi pin, chỗ nghỉ bình dân · Tủ đổi pin", "Phố Định Công, Thanh Xuân, Hà Nội"),
    ("Trạm Sạc SF - Tây Nam Linh Đàm", "Khu đô thị Tây Nam Linh Đàm, Hoàng Liệt, Hoàng Mai, Hà Nội", "Hanoi", "Trạm sạc xe máy điện, có nhà vệ sinh, không gian thoáng mát", "Tây Nam Linh Đàm, Hoàng Mai, Hà Nội"),
    ("Trạm sạc xe máy điện Xanh88 - 01 - Nguyễn Chính", "Ngõ 143 Phố Nguyễn Chính, Hoàng Mai, Hà Nội", "Hanoi", "Mở 24/7, có võng nghỉ và đồ ăn nhẹ", "Phố Nguyễn Chính, Hoàng Mai, Hà Nội"),
    ("Trạm nghỉ sạc 146 Nguyễn Chính - DR.PIN Cơ Sở 4", "146 Phố Nguyễn Chính, Hoàng Mai, Hà Nội", "Hanoi", "Sạc xe, nghỉ ngơi và sửa chữa xe điện", "146 Nguyễn Chính, Hoàng Mai, Hà Nội"),
    ("Tora Cafe - Trạm sạc xe máy điện", "Ngõ 1 Đại học Hà Nội, Thanh Xuân, Hà Nội", "Hanoi", "Quán cafe kết hợp sạc xe máy điện", "Đại học Hà Nội, Nguyễn Trãi, Thanh Xuân, Hà Nội"),
    ("Cafe Muối 194 Hồ Tùng Mậu", "194 Hồ Tùng Mậu, Cầu Diễn, Nam Từ Liêm, Hà Nội", "Hanoi", "Cafe kết hợp điểm sạc xe máy điện", "194 Hồ Tùng Mậu, Nam Từ Liêm, Hà Nội"),
    ("Trạm EVSafe - Mễ Trì Hạ", "144 Ngõ 14 Mễ Trì Hạ, Nam Từ Liêm, Hà Nội", "Hanoi", "Trạm sạc xe máy điện tư nhân EVSafe", "Mễ Trì Hạ, Nam Từ Liêm, Hà Nội"),
    ("Trạm EVSafe - Lê Văn Lương", "43 Lê Văn Lương, Nhân Chính, Thanh Xuân, Hà Nội", "Hanoi", "Trạm sạc xe máy điện tư nhân EVSafe", "43 Lê Văn Lương, Thanh Xuân, Hà Nội"),
    ("Trạm VinBike 218 Trần Cung", "218 Trần Cung, Cổ Nhuế, Bắc Từ Liêm, Hà Nội", "Hanoi", "Trạm sạc xe máy điện tư nhân VinBike", "218 Trần Cung, Bắc Từ Liêm, Hà Nội"),
    ("Trạm sạc Umbala - Vạn Phúc", "Ngõ 35 Ngô Thì Sỹ, Vạn Phúc, Hà Đông, Hà Nội", "Hanoi", "Trạm sạc xe máy điện tư nhân Umbala", "Ngô Thì Sỹ, Vạn Phúc, Hà Đông, Hà Nội"),
    ("Aki Charger - Chung cư Cửu Long", "Chung cư Cửu Long, Ngõ 536 Minh Khai, Vĩnh Tuy, Hai Bà Trưng, Hà Nội", "Hanoi", "Trạm sạc xe máy điện Aki Charger", "536 Minh Khai, Hai Bà Trưng, Hà Nội"),
    # TP.HCM
    ("Phê Trạm Sạc Cà - 96A Phan Huy Ích", "96A Phan Huy Ích, Phường 15, Tân Bình, TP.HCM", "HCMC", "Cafe kết hợp trạm sạc xe máy điện", "96A Phan Huy Ích, Tân Bình, Ho Chi Minh City"),
    ("Trạm sạc Xanh SM 2D - CN1 Hoàng Văn Hợp", "129B Hoàng Văn Hợp, An Lạc, Bình Tân, TP.HCM", "HCMC", "Trạm nghỉ sạc xe máy điện tư nhân Green SM 2D", "Hoàng Văn Hợp, An Lạc, Bình Tân, Ho Chi Minh City"),
    ("Trạm sạc Xanh SM 2D - CN2 Dương Thiệu Tước", "17 Dương Thiệu Tước, Tân Sơn Nhì, Tân Phú, TP.HCM", "HCMC", "Trạm nghỉ sạc xe máy điện tư nhân Green SM 2D", "Dương Thiệu Tước, Tân Phú, Ho Chi Minh City"),
    ("Trạm sạc Xanh SM 2D - CN3 Tân Hoá", "101/50B Tân Hoá, Phú Lâm, Quận 6, TP.HCM", "HCMC", "Trạm nghỉ sạc xe máy điện tư nhân Green SM 2D", "Tân Hoá, Quận 6, Ho Chi Minh City"),
]


def geocode(query: str):
    qs = urllib.parse.urlencode({"q": query, "format": "json", "limit": 1, "countrycodes": "vn"})
    req = urllib.request.Request(
        f"https://nominatim.openstreetmap.org/search?{qs}",
        headers={"User-Agent": "ChargeHub-Vietnam-Importer/1.0"},
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        arr = json.loads(resp.read().decode("utf-8"))
        if arr:
            return float(arr[0]["lat"]), float(arr[0]["lon"])
    return None


def main():
    req = urllib.request.Request(
        f"{BACKEND}/api/auth/host/login",
        data=json.dumps({"accessCode": "chargehub2026"}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        token = json.loads(resp.read().decode("utf-8"))["token"]

    with urllib.request.urlopen(f"{BACKEND}/api/stations", timeout=20) as resp:
        existing = json.loads(resp.read().decode("utf-8"))

    existing_names = {(s.get("name") or "").strip().lower() for s in existing}

    added = 0
    skipped = 0
    failed = 0

    for name, address, city, amenities, geo_q in PRIVATE_STATIONS:
        if name.lower() in existing_names:
            skipped += 1
            continue

        coords = None
        try:
            coords = geocode(geo_q)
            if not coords and "," in geo_q:
                time.sleep(1.1)
                coords = geocode(", ".join(geo_q.split(",")[1:]).strip())
        except Exception as e:
            print(f"  [GEO ERR] {name}: {e}")
        time.sleep(1.1)

        if not coords:
            print(f"  [NO COORDS] {name} | {geo_q}")
            failed += 1
            continue

        lat, lng = coords
        payload = {
            "name": name,
            "address": address,
            "city": city,
            "lat": lat,
            "lng": lng,
            "sourceType": "COMMUNITY",
            "vehicleSupport": "SCOOTER",
            "amenities": amenities,
            "pricePerKwhVnd": 4000,
        }
        try:
            r = urllib.request.Request(
                f"{BACKEND}/api/stations",
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json", "X-Host-Token": token},
                method="POST",
            )
            with urllib.request.urlopen(r, timeout=10) as resp:
                created = json.loads(resp.read().decode("utf-8"))
                added += 1
                print(f"  [ADDED #{created['id']}] {name} ({city}) @ {lat:.4f},{lng:.4f}")
        except Exception as e:
            print(f"  [POST ERR] {name}: {e}")
            failed += 1

    print(f"Private scooter import summary: added={added}, skipped={skipped}, failed={failed}")


if __name__ == "__main__":
    main()
