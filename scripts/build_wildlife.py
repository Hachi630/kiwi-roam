"""Add "you might meet" animals to each place, from iNaturalist sightings.

Run after build_places.py. For every animal in src/config/animals.json it
downloads research-grade NZ observations since 2015 with open (unobscured)
coordinates, then tags each place in public/places/<region>.geojson with the
animals seen nearby often enough. Threatened species whose locations
iNaturalist obscures are therefore never pinned to a place.

    scripts/.venv/Scripts/python scripts/build_wildlife.py [--refresh]
"""

from __future__ import annotations

import argparse
import json
import math
import sys
import time
from collections import defaultdict
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
ANIMALS = ROOT / "src" / "config" / "animals.json"
PLACES = ROOT / "public" / "places"
CACHE = Path(__file__).resolve().parent / "cache"

API = "https://api.inaturalist.org/v2/observations"
HEADERS = {"User-Agent": "kiwi-roam-data-script/0.1"}
NZ_PLACE_ID = 6803
SINCE = "2015-01-01"
PAGE = 200
PAUSE_S = 1.1  # iNaturalist asks for about one request per second

RADIUS_M = 1500  # land animals
SEA_RADIUS_M = 3000  # sea animals: beaches and headlands are points on a long coast
MIN_SIGHTINGS = 2
MAX_PER_PLACE = 6
# a place lists at most MAX_PER_PLACE animals; without this the everyday
# birds seen everywhere would always crowd out a nearby rarity
RARITY_WEIGHT = {"common": 1.0, "uncommon": 2.0, "rare": 4.0}
CELL_DEG = 0.05


def log(msg: str) -> None:
    print(msg, flush=True)


def get(params: dict) -> dict:
    for attempt in range(6):
        try:
            r = requests.get(API, params=params, headers=HEADERS, timeout=60)
            if r.status_code == 200:
                return r.json()
            err = f"{r.status_code}"
        except requests.RequestException as e:
            err = type(e).__name__
        wait = 10 * (attempt + 1)
        log(f"    iNaturalist {err}, retrying in {wait}s")
        time.sleep(wait)
    raise RuntimeError("iNaturalist failed after retries")


def sightings(sci: str, refresh: bool) -> list[tuple[float, float]]:
    """All usable sightings of one taxon as (lat, lng), cached on disk."""
    path = CACHE / f"inat-{sci.lower().replace(' ', '-')}.json"
    if path.exists() and not refresh:
        return [tuple(p) for p in json.loads(path.read_text(encoding="utf-8"))]
    pts: list[tuple[float, float]] = []
    last_id = 0
    while True:
        data = get(
            {
                "taxon_name": sci,
                "place_id": NZ_PLACE_ID,
                "quality_grade": "research",
                "geoprivacy": "open",
                "taxon_geoprivacy": "open",
                "d1": SINCE,
                "per_page": PAGE,
                "order_by": "id",
                "order": "asc",
                "id_above": last_id,
                "fields": "id,location",
            }
        )
        rows = data.get("results", [])
        for row in rows:
            loc = row.get("location")
            if loc:
                lat, lng = (float(x) for x in loc.split(","))
                pts.append((round(lat, 5), round(lng, 5)))
        if len(rows) < PAGE:
            break
        last_id = rows[-1]["id"]
        if len(pts) % 2000 < PAGE:
            log(f"    {sci}: {len(pts)} of {data.get('total_results')}")
        time.sleep(PAUSE_S)
    CACHE.mkdir(exist_ok=True)
    path.write_text(json.dumps(pts), encoding="utf-8")
    time.sleep(PAUSE_S)
    return pts


def dist_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    k = math.pi / 180
    x = (lng2 - lng1) * k * math.cos((lat1 + lat2) / 2 * k)
    y = (lat2 - lat1) * k
    return 6_371_000 * math.hypot(x, y)


def grid(pts: list[tuple[float, float]]) -> dict[tuple[int, int], list[tuple[float, float]]]:
    g: dict[tuple[int, int], list[tuple[float, float]]] = defaultdict(list)
    for lat, lng in pts:
        g[(math.floor(lat / CELL_DEG), math.floor(lng / CELL_DEG))].append((lat, lng))
    return g


def count_near(g, lat: float, lng: float, radius: float) -> int:
    ci, cj = math.floor(lat / CELL_DEG), math.floor(lng / CELL_DEG)
    n = 0
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            for plat, plng in g.get((ci + di, cj + dj), ()):
                if dist_m(lat, lng, plat, plng) <= radius:
                    n += 1
    return n


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true", help="ignore cached sightings")
    ap.add_argument("--fetch-only", action="store_true", help="download sightings, do not tag places")
    args = ap.parse_args()

    animals = json.loads(ANIMALS.read_text(encoding="utf-8"))
    grids = {}
    for a in animals:
        pts: list[tuple[float, float]] = []
        for sci in a["sci"]:
            pts += sightings(sci, args.refresh)
        log(f"  {a['id']}: {len(pts)} sightings")
        radius = SEA_RADIUS_M if "sea" in a["tags"] else RADIUS_M
        grids[a["id"]] = (grid(pts), radius, RARITY_WEIGHT[a["rarity"]])
    if args.fetch_only:
        return

    region_files = sorted(p for p in PLACES.glob("*.geojson") if p.name != "index.geojson")
    tagged = total = 0
    per_animal: dict[str, int] = defaultdict(int)
    for path in region_files:
        fc = json.loads(path.read_text(encoding="utf-8"))
        for f in fc["features"]:
            lng, lat = f["geometry"]["coordinates"]
            hits = []
            for aid, (g, radius, weight) in grids.items():
                n = count_near(g, lat, lng, radius)
                if n >= MIN_SIGHTINGS:
                    hits.append((n * weight, aid))
            hits.sort(reverse=True)
            ids = [aid for _, aid in hits[:MAX_PER_PLACE]]
            f["properties"].pop("wildlife", None)
            if ids:
                f["properties"]["wildlife"] = ids
                tagged += 1
                for aid in ids:
                    per_animal[aid] += 1
            total += 1
        path.write_text(json.dumps(fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    log(f"Tagged {tagged} of {total} places")
    log("  " + ", ".join(f"{a['id']} {per_animal[a['id']]}" for a in animals))


if __name__ == "__main__":
    sys.exit(main())
