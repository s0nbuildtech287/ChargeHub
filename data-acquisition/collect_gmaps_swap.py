import csv
import http.cookiejar
import json
import os
import re
import subprocess
import sys
import urllib.error
import urllib.parse
import urllib.request

KIT_DIR = r"C:\Users\XUAN SON\Downloads\xu4ns0n\google-maps-scraper-kit"
SCRAPER_URL = "http://localhost:8099"
BACKEND_URL = "http://localhost:8080"
OUT_DIR = os.path.dirname(os.path.abspath(__file__))

CITY_TARGETS = [
    ("HCMC", "Ho Chi Minh City, Vietnam", ["tủ đổi pin VinFast", "trạm đổi pin xe máy điện", "tủ đổi pin Selex"]),
    ("Da Nang", "Da Nang, Vietnam", ["tủ đổi pin VinFast", "trạm đổi pin xe máy điện"]),
    ("Hai Phong", "Hai Phong, Vietnam", ["tủ đổi pin VinFast", "trạm đổi pin xe máy điện"]),
]


def is_battery_swap_row(row: dict) -> bool:
    title = (row.get("title") or "").lower()
    cat = (row.get("category") or "").lower()
    return ("đổi pin" in title or "tủ đổi" in title or "battery swap" in title or "đổi pin" in cat)


def clean_address(addr: str) -> str:
    return re.sub(r"^[A-Z0-9]{4,8}\+[A-Z0-9]{2,4}\s+", "", (addr or "").strip()).strip()


def get_auth_opener():
    cj = http.cookiejar.CookieJar()
    opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))
    idx = [1]

    def login_or_register(i: int):
        cj.clear()
        email = f"importer{i}@chargehub.vn"
        for path, payload in [
            ("/api/auth/login", {"email": email, "password": "Importer2026!"}),
            ("/api/auth/register", {"email": email, "password": "Importer2026!", "displayName": f"ChargeHub Importer {i}"}),
        ]:
            try:
                req = urllib.request.Request(
                    f"{BACKEND_URL}{path}",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                opener.open(req, timeout=10)
                return
            except urllib.error.HTTPError:
                continue

    login_or_register(idx[0])
    return opener, idx, login_or_register


def main():
    all_candidates = []
    seen_coords = set()

    env = os.environ.copy()
    env["SCRAPER_PORT"] = "8099"
    env["SCRAPER_BASE_URL"] = SCRAPER_URL

    for city_code, city_query, keywords in CITY_TARGETS:
        kw_file = os.path.join(OUT_DIR, f"_tmp_{city_code.replace(' ', '_')}.txt")
        out_json = os.path.join(OUT_DIR, f"gmaps_swap_{city_code.replace(' ', '_')}.json")
        with open(kw_file, "w", encoding="utf-8") as f:
            for k in keywords:
                f.write(k + "\n")

        cmd = [
            sys.executable,
            os.path.join(KIT_DIR, "scripts", "scrape.py"),
            "--keywords-file", kw_file,
            "--city", city_query,
            "--grid", "2",
            "--depth", "4",
            "--full",
            "--lang", "vi",
            "--country", "vn",
            "--no-email",
            "--no-socials",
            "--json",
            "--out", out_json,
        ]
        print(f"=== Scraping {city_code} ({city_query}) ===")
        res = subprocess.run(cmd, cwd=KIT_DIR, env=env, text=True)
        if os.path.exists(kw_file):
            os.remove(kw_file)
        if res.returncode != 0 or not os.path.exists(out_json):
            print(f"  [WARN] Scrape returned {res.returncode} for {city_code}")
            continue

        with open(out_json, encoding="utf-8") as f:
            rows = json.load(f)
        print(f"  Raw rows for {city_code}: {len(rows)}")

        for r in rows:
            if not is_battery_swap_row(r):
                continue
            try:
                lat = float(r.get("latitude") or 0)
                lng = float(r.get("longitude") or 0)
            except (ValueError, TypeError):
                continue
            if lat == 0 or lng == 0:
                continue
            key = (round(lat, 4), round(lng, 4))
            if key in seen_coords:
                continue
            seen_coords.add(key)
            all_candidates.append((city_code, r, lat, lng))

    # Save normalized CSV + JSON snapshot
    norm_json = os.path.join(OUT_DIR, "battery_swap_normalized.json")
    norm_csv = os.path.join(OUT_DIR, "battery_swap_normalized.csv")
    with open(norm_json, "w", encoding="utf-8") as f:
        json.dump(
            [
                {
                    "cabinet_name": r.get("title"),
                    "operator": "VinFast · V-Green" if "vinfast" in (r.get("title") or "").lower() else "Chưa rõ hãng",
                    "address": clean_address(r.get("address") or ""),
                    "province": city_code,
                    "latitude": lat,
                    "longitude": lng,
                    "supported_vehicle": "SCOOTER",
                    "status": "UNVERIFIED",
                    "source_url": r.get("link") or "https://maps.google.com",
                }
                for city_code, r, lat, lng in all_candidates
            ],
            f,
            ensure_ascii=False,
            indent=2,
        )

    if all_candidates:
        with open(norm_csv, "w", newline="", encoding="utf-8-sig") as f:
            w = csv.writer(f)
            w.writerow(["cabinet_name", "province", "address", "latitude", "longitude", "status"])
            for city_code, r, lat, lng in all_candidates:
                w.writerow([r.get("title"), city_code, clean_address(r.get("address") or ""), lat, lng, "UNVERIFIED"])

    print(f"Total unique battery swap cabinets across targets: {len(all_candidates)}")
    if not all_candidates:
        return

    opener, idx, login_or_register = get_auth_opener()
    added = 0
    skipped = 0

    for city_code, r, lat, lng in all_candidates:
        delta = 0.0006
        qs = urllib.parse.urlencode(
            {
                "minLat": lat - delta,
                "maxLat": lat + delta,
                "minLng": lng - delta,
                "maxLng": lng + delta,
                "limit": 10,
            }
        )
        with opener.open(f"{BACKEND_URL}/api/stations/viewport?{qs}", timeout=8) as resp:
            existing = json.loads(resp.read().decode("utf-8"))
        if any("đổi pin" in (s.get("name") or "").lower() or s.get("facilityType") == "BATTERY_SWAP" for s in existing):
            skipped += 1
            continue

        title = (r.get("title") or "Tủ đổi pin xe điện").strip()
        is_vinfast = "vinfast" in title.lower()
        payload = {
            "name": title,
            "address": clean_address(r.get("address") or "") or city_code,
            "city": city_code,
            "lat": lat,
            "lng": lng,
            "sourceType": "VGREEN" if is_vinfast else "COMMUNITY",
            "vehicleSupport": "SCOOTER",
            "amenities": "Tủ đổi pin xe máy điện · Nguồn Google Maps",
            "pricePerKwhVnd": 9000,
        }
        for attempt in range(2):
            try:
                req = urllib.request.Request(
                    f"{BACKEND_URL}/api/stations",
                    data=json.dumps(payload).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with opener.open(req, timeout=10) as resp:
                    created = json.loads(resp.read().decode("utf-8"))
                    added += 1
                    print(f"  [ADDED #{created['id']}] {title} ({city_code})")
                break
            except urllib.error.HTTPError as e:
                if e.code == 429 and attempt == 0:
                    idx[0] += 1
                    login_or_register(idx[0])
                    continue
                print(f"  [ERR] {title}: {e}")
                break

    print(f"Sync summary: added={added}, skipped={skipped}")


if __name__ == "__main__":
    main()
