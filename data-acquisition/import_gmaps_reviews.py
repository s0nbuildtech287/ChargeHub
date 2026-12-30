import json
import math
import os
import urllib.request

BACKEND = "http://localhost:8080"
SRC_FILE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "gmaps_reviews_photos.json")


def dist_km(lat1, lng1, lat2, lng2):
    r = 6371.0
    dlat = math.radians(lat2 - lat1)
    dlng = math.radians(lng2 - lng1)
    a = (
        math.sin(dlat / 2) ** 2
        + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
    )
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def main():
    if not os.path.exists(SRC_FILE):
        print("Missing:", SRC_FILE)
        return

    with open(SRC_FILE, encoding="utf-8") as f:
        rows = json.load(f)

    # Host login token
    req = urllib.request.Request(
        f"{BACKEND}/api/auth/host/login",
        data=json.dumps({"accessCode": "chargehub2026"}).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=10) as resp:
        token = json.loads(resp.read().decode("utf-8"))["token"]

    with urllib.request.urlopen(f"{BACKEND}/api/stations", timeout=20) as resp:
        stations = json.loads(resp.read().decode("utf-8"))

    enriched = 0
    for r in rows:
        try:
            rlat = float(r.get("latitude") or 0)
            rlng = float(r.get("longitude") or 0)
        except Exception:
            continue
        if rlat == 0 or rlng == 0:
            continue

        # Extract photos
        photos = []
        thumb = r.get("thumbnail")
        if isinstance(thumb, str) and thumb.startswith("http"):
            photos.append(thumb)
        imgs = r.get("images") or []
        if isinstance(imgs, list):
            for im in imgs:
                url = im.get("image") if isinstance(im, dict) else im
                if isinstance(url, str) and url.startswith("http") and url not in photos:
                    photos.append(url)
                if len(photos) >= 5:
                    break

        # Extract reviews
        reviews_out = []
        revs = r.get("user_reviews_extended") or r.get("user_reviews") or []
        if isinstance(revs, list):
            for rv in revs[:5]:
                if not isinstance(rv, dict):
                    continue
                reviews_out.append({
                    "author": rv.get("name") or rv.get("Name") or "Người dùng Google",
                    "rating": int(rv.get("rating") or rv.get("Rating") or 5),
                    "text": (rv.get("description") or rv.get("Description") or rv.get("text") or "").strip(),
                    "relativeTime": rv.get("when") or rv.get("When") or "",
                })

        rating = r.get("review_rating")
        rev_count = r.get("review_count")
        try:
            rating_val = float(rating) if rating not in (None, "") else None
        except Exception:
            rating_val = None
        try:
            count_val = int(rev_count) if rev_count not in (None, "") else None
        except Exception:
            count_val = None

        if not photos and not reviews_out and rating_val is None:
            continue

        # Match nearest ChargeHub station within 350m
        best_st = None
        best_d = 0.35
        for st in stations:
            d = dist_km(rlat, rlng, float(st["lat"]), float(st["lng"]))
            if d < best_d:
                best_d = d
                best_st = st

        if not best_st:
            continue

        payload = {
            "googleRating": rating_val,
            "googleReviewCount": count_val,
            "photosJson": json.dumps(photos, ensure_ascii=False) if photos else None,
            "externalReviewsJson": json.dumps(reviews_out, ensure_ascii=False) if reviews_out else None,
        }
        try:
            er = urllib.request.Request(
                f"{BACKEND}/api/stations/{best_st['id']}/enrich-places",
                data=json.dumps(payload).encode("utf-8"),
                headers={"Content-Type": "application/json", "X-Host-Token": token},
                method="POST",
            )
            with urllib.request.urlopen(er, timeout=10) as resp:
                resp.read()
            enriched += 1
            print(f"  [ENRICHED #{best_st['id']}] {best_st['name']} <- {r.get('title')} (photos={len(photos)}, reviews={len(reviews_out)})")
        except Exception as e:
            print(f"  [ERR #{best_st['id']}] {e}")

    print(f"Enrich complete: updated {enriched} stations.")


if __name__ == "__main__":
    main()
