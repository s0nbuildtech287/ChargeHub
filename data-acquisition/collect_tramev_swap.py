import concurrent.futures
import http.cookiejar
import json
import os
import re
import time
import urllib.error
import urllib.parse
import urllib.request

BASE = "https://tramev.vn"
BACKEND_URL = "http://localhost:8080"
OUT_DIR = os.path.dirname(os.path.abspath(__file__))
HEADERS = {"User-Agent": "ChargeHub-DataAcquisition/1.0 (+https://github.com/s0nbuildtech287/ChargeHub)"}


def fetch_text(url: str) -> str:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=15) as resp:
        return resp.read().decode("utf-8", "ignore")


def parse_jsonld_items(html: str):
    lds = re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', html, re.S)
    for ld in lds:
        try:
            obj = json.loads(ld)
            for g in obj.get("@graph", []):
                if g.get("@type") == "ItemList":
                    return g.get("numberOfItems", 0), g.get("itemListElement", [])
        except Exception:
            continue
    return 0, []


def parse_place_detail(url: str):
    try:
        time.sleep(0.2)
        html = fetch_text(url)
        lds = re.findall(r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>', html, re.S)
        for ld in lds:
            obj = json.loads(ld)
            for g in obj.get("@graph", []):
                if g.get("@type") == "Place":
                    addr = g.get("address") or {}
                    geo = g.get("geo") or {}
                    lat = float(geo.get("latitude") or 0)
                    lng = float(geo.get("longitude") or 0)
                    if lat == 0 or lng == 0:
                        return None
                    return {
                        "name": (g.get("name") or "").strip(),
                        "address": (addr.get("streetAddress") or "").strip(),
                        "region": (addr.get("addressRegion") or "").strip(),
                        "lat": lat,
                        "lng": lng,
                        "openingHours": (g.get("openingHours") or "").strip(),
                        "sourceUrl": g.get("url") or url,
                    }
    except Exception:
        return None
    return None


def map_city(region: str) -> str:
    low = (region or "").lower()
    if "hà nội" in low:
        return "Hanoi"
    if "hồ chí minh" in low:
        return "HCMC"
    return region or "Việt Nam"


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
    index_html = fetch_text(f"{BASE}/tram-doi-pin")
    provinces = sorted(set(re.findall(r'href="(/tram-doi-pin/[a-z0-9-]+)"', index_html)))
    print(f"Found {len(provinces)} provinces on {BASE}/tram-doi-pin")

    detail_urls = []
    seen_urls = set()

    for prov in provinces:
        page = 1
        while True:
            page_url = f"{BASE}{prov}" if page == 1 else f"{BASE}{prov}?page={page}"
            try:
                html = fetch_text(page_url)
            except Exception:
                break
            total, items = parse_jsonld_items(html)
            if not items:
                break
            new_in_page = 0
            for it in items:
                u = it.get("url")
                if u and u not in seen_urls:
                    seen_urls.add(u)
                    detail_urls.append(u)
                    new_in_page += 1
            if new_in_page == 0 or len(items) < 60 or page * 60 >= total:
                break
            page += 1
            time.sleep(0.15)

    print(f"Collected {len(detail_urls)} unique battery swap detail URLs across {len(provinces)} provinces.")

    places = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        for res in pool.map(parse_place_detail, detail_urls):
            if res:
                places.append(res)

    out_path = os.path.join(OUT_DIR, "tramev_swap_stations.json")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(places, f, ensure_ascii=False, indent=2)
    print(f"Extracted {len(places)} battery swap stations with coordinates -> {out_path}")

    # Import into ChargeHub DB
    opener, idx, login_or_register = get_auth_opener()
    added = 0
    skipped = 0

    for p in places:
        lat, lng = p["lat"], p["lng"]
        qs = urllib.parse.urlencode({
            "minLat": lat - 0.0005,
            "maxLat": lat + 0.0005,
            "minLng": lng - 0.0005,
            "maxLng": lng + 0.0005,
            "limit": 10,
        })
        try:
            with opener.open(f"{BACKEND_URL}/api/stations/viewport?{qs}", timeout=8) as resp:
                existing = json.loads(resp.read().decode("utf-8"))
            if any("đổi pin" in (s.get("name") or "").lower() or s.get("facilityType") == "BATTERY_SWAP" for s in existing):
                skipped += 1
                continue
        except Exception:
            pass

        title = p["name"] or "Tủ đổi pin xe điện"
        is_vinfast = "vinfast" in title.lower() or "v-green" in title.lower()
        payload = {
            "name": title,
            "address": p["address"] or p["region"] or "Việt Nam",
            "city": map_city(p["region"]),
            "lat": lat,
            "lng": lng,
            "sourceType": "VGREEN" if is_vinfast else "COMMUNITY",
            "vehicleSupport": "SCOOTER",
            "amenities": "Tủ đổi pin xe máy điện · Nguồn tramev.vn",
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
                    resp.read()
                    added += 1
                break
            except urllib.error.HTTPError as e:
                if e.code == 429 and attempt == 0:
                    idx[0] += 1
                    login_or_register(idx[0])
                    continue
                break
            except Exception:
                break

    print(f"Import finished: added={added}, skipped={skipped}")


if __name__ == "__main__":
    main()
