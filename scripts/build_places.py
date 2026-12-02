"""Build static place GeoJSON for Kiwi Roam.

Sources:
  - DOC Walking and Tramping Experiences (ArcGIS FeatureServer, NZTM -> WGS84)
  - OpenStreetMap via Overpass (beach, park, viewpoint, waterfall, attraction)
  - Region boundaries from OSM (admin_level=4)

Output:
  public/places/<region-slug>.geojson   full properties per region
  public/places/index.geojson           compact national summary (map + draw)

Run (from repo root):
  scripts/.venv/Scripts/python scripts/build_places.py            # default regions
  scripts/.venv/Scripts/python scripts/build_places.py --refresh  # ignore cache

IDs are stable across runs:
  doc-<guid from DOC web page link>
  osm-<node|way|relation>-<osm id>
"""

from __future__ import annotations

import argparse
import json
import math
import random
import re
import sys
import time
import unicodedata
from pathlib import Path

import requests
from pyproj import Transformer
from shapely import STRtree
from shapely.geometry import LineString, MultiPolygon, Point, Polygon, shape
from shapely.ops import linemerge, polygonize, transform, unary_union

ROOT = Path(__file__).resolve().parent.parent
CACHE = Path(__file__).resolve().parent / "cache"
OUT = ROOT / "public" / "places"

OVERPASS_MIRRORS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.private.coffee/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
DOC_WALKS = (
    "https://services1.arcgis.com/3JjYDyG3oajxU6HO/arcgis/rest/services/"
    "DOC_Walking_Experiences/FeatureServer/0/query"
)
HEADERS = {"User-Agent": "kiwi-roam-data-script/0.1"}

# slug -> (display name, OSM relation id, island)
REGIONS: dict[str, tuple[str, int, str]] = {
    "northland": ("Northland", 2133870, "N"),
    "auckland": ("Auckland", 2094141, "N"),
    "waikato": ("Waikato", 2094142, "N"),
    "bay-of-plenty": ("Bay of Plenty", 1790755, "N"),
    "gisborne": ("Gisborne", 2643819, "N"),
    "hawkes-bay": ("Hawke's Bay", 1643811, "N"),
    "taranaki": ("Taranaki", 1643812, "N"),
    "manawatu-whanganui": ("Manawatū-Whanganui", 1638992, "N"),
    "wellington": ("Wellington", 1638991, "N"),
    "tasman": ("Tasman", 4266979, "S"),
    "nelson": ("Nelson", 4266962, "S"),
    "marlborough": ("Marlborough", 4266977, "S"),
    "west-coast": ("West Coast", 1640136, "S"),
    "canterbury": ("Canterbury", 1640137, "S"),
    "otago": ("Otago", 1640138, "S"),
    "southland": ("Southland", 1640159, "S"),
}
DEFAULT_REGIONS = list(REGIONS)  # all 16 regions

MIN_PARK_AREA_M2 = 50_000  # 5 ha; smaller parks are mostly neighbourhood reserves
PARK_TILE_DEG = 1.0  # park queries are split into tiles of at most this size
MERGE_DISTANCE_M = 500
# Sights inside a park up to this size are folded into the park (Auckland
# Domain's Wintergardens are part of the Domain). Bigger parks, like regional
# parks, are too large to treat as one outing, so their sights stay separate.
MAX_HOST_PARK_M2 = 3_000_000  # 300 ha

to_nztm = Transformer.from_crs("EPSG:4326", "EPSG:2193", always_xy=True).transform


# ---------------------------------------------------------------- utilities

def log(msg: str) -> None:
    print(msg, flush=True)


def cached_json(name: str, fetch, refresh: bool):
    CACHE.mkdir(exist_ok=True)
    path = CACHE / name
    if path.exists() and not refresh:
        return json.loads(path.read_text(encoding="utf-8"))
    data = fetch()
    path.write_text(json.dumps(data), encoding="utf-8")
    return data


def overpass(query: str) -> dict:
    """POST to Overpass, rotating through public mirrors on failure."""
    last = None
    for attempt in range(8):
        url = OVERPASS_MIRRORS[attempt % len(OVERPASS_MIRRORS)]
        try:
            r = requests.post(url, data={"data": query}, headers=HEADERS, timeout=360)
            if r.status_code == 200:
                return r.json()
            last = f"{r.status_code}"
        except (requests.RequestException, ValueError) as e:
            last = type(e).__name__
        wait = min(30 * (attempt + 1), 180)
        log(f"  overpass {url} -> {last}, retrying in {wait}s")
        time.sleep(wait)
    raise RuntimeError(f"Overpass failed after retries ({last})")


def bbox_tiles(bounds, size: float) -> list[str]:
    """Split (minx, miny, maxx, maxy) into Overpass 's,w,n,e' tiles."""
    w, s, e, n = bounds
    nx = max(1, math.ceil((e - w) / size))
    ny = max(1, math.ceil((n - s) / size))
    dx, dy = (e - w) / nx, (n - s) / ny
    return [
        f"{s + j * dy:.4f},{w + i * dx:.4f},{s + (j + 1) * dy:.4f},{w + (i + 1) * dx:.4f}"
        for j in range(ny)
        for i in range(nx)
    ]


def norm_name(name: str) -> str:
    s = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z0-9 ]+", " ", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def dist_m(a: dict, b: dict) -> float:
    # equirectangular is plenty for < 1 km comparisons
    lat = math.radians((a["lat"] + b["lat"]) / 2)
    dx = math.radians(b["lng"] - a["lng"]) * math.cos(lat)
    dy = math.radians(b["lat"] - a["lat"])
    return 6_371_000 * math.hypot(dx, dy)


# ---------------------------------------------------------------- regions

def region_polygon(slug: str, refresh: bool):
    _, rel_id, _ = REGIONS[slug]

    def fetch():
        return overpass(f"[out:json][timeout:180];rel({rel_id});out geom;")

    data = cached_json(f"region-{slug}.json", fetch, refresh)
    rel = data["elements"][0]
    outers = [
        LineString([(p["lon"], p["lat"]) for p in m["geometry"]])
        for m in rel["members"]
        if m["type"] == "way" and m.get("role") in ("outer", "") and m.get("geometry")
    ]
    polys = list(polygonize(linemerge(outers)))
    if not polys:
        raise RuntimeError(f"could not build polygon for {slug}")
    return unary_union(polys)


# ---------------------------------------------------------------- DOC

DIFFICULTY = {
    "easiest": "easy",
    "easy": "easy",
    "intermediate": "medium",
    "advanced": "hard",
    "expert": "hard",
}


def parse_difficulty(raw: str | None) -> str | None:
    if not raw:
        return None
    first = raw.split(",")[0].strip().lower()
    return DIFFICULTY.get(first)


UNIT_MIN = {"day": 1440, "hr": 60, "hour": 60, "min": 1}


def parse_duration(raw: str | None) -> int | None:
    """'1 hr 30 min one way' -> 90, '2-3 days' -> 2880 (lower bound)."""
    if not raw:
        return None
    s = raw.lower()
    s = re.sub(r"[^\x00-\x7f]+", "-", s)  # broken en-dashes
    s = re.sub(r"(\d+(?:\.\d+)?)\s*-\s*\d+(?:\.\d+)?", r"\1", s)  # 2-3 hr -> 2 hr
    s = s.split(" - ")[0].split(" to ")[0]  # 1 hr 30 min - 2 hr -> 1 hr 30 min
    total = 0.0
    for num, unit in re.findall(r"(\d+(?:\.\d+)?)\s*(day|hr|hour|min)", s):
        total += float(num) * UNIT_MIN[unit]
    return round(total) if total > 0 else None


def doc_places(refresh: bool) -> list[dict]:
    def fetch():
        feats, offset = [], 0
        while True:
            r = requests.get(
                DOC_WALKS,
                params={
                    "where": "1=1",
                    "outFields": "*",
                    "outSR": 4326,
                    "f": "geojson",
                    "resultOffset": offset,
                    "resultRecordCount": 2000,
                },
                headers=HEADERS,
                timeout=120,
            )
            r.raise_for_status()
            page = r.json()["features"]
            feats += page
            if len(page) < 2000:
                return feats
            offset += 2000

    feats = cached_json("doc-walks.json", fetch, refresh)
    out = []
    for f in feats:
        p = f["properties"]
        name = (p.get("name") or "").strip()
        url = p.get("walkingAndTrampingWebPage") or ""
        m = re.search(r"/link/([0-9a-f]{32})", url)
        if not name or not m or not f.get("geometry"):
            continue
        lng, lat = f["geometry"]["coordinates"][:2]
        out.append(
            {
                "id": f"doc-{m.group(1)}",
                "name": name,
                "type": "hike",
                "lat": lat,
                "lng": lng,
                "durationMin": parse_duration(p.get("completionTime")),
                "difficulty": parse_difficulty(p.get("difficulty")),
                "summary": (p.get("introduction") or "").strip() or None,
                "source": "doc",
                "sourceUrl": url,
            }
        )
    return out


# ---------------------------------------------------------------- OSM

def classify(tags: dict) -> str | None:
    if tags.get("waterway") == "waterfall" or tags.get("natural") == "waterfall":
        return "falls"
    if tags.get("natural") == "beach":
        return "beach"
    if tags.get("leisure") == "park":
        return "park"
    if tags.get("tourism") in ("viewpoint", "attraction"):
        return "sight"
    return None


def geom_from_overpass(el: dict):
    """Build a polygon for a way/relation returned with `out geom`."""
    if el["type"] == "way":
        pts = [(p["lon"], p["lat"]) for p in el.get("geometry", [])]
        if len(pts) >= 4 and pts[0] == pts[-1]:
            return Polygon(pts)
        return None
    lines = [
        LineString([(p["lon"], p["lat"]) for p in m["geometry"]])
        for m in el.get("members", [])
        if m["type"] == "way" and m.get("role") in ("outer", "") and m.get("geometry")
    ]
    polys = list(polygonize(linemerge(lines))) if lines else []
    return unary_union(polys) if polys else None


def osm_places(slug: str, bounds: tuple[float, float, float, float], refresh: bool) -> list[dict]:
    """bounds = (minx, miny, maxx, maxy) of the region polygon; results are clipped later."""
    _, rel_id, _ = REGIONS[slug]
    area = 3_600_000_000 + rel_id

    def fetch_points():
        return overpass(
            f"""[out:json][timeout:240];
area(id:{area})->.r;
(
  nwr(area.r)["natural"="beach"]["name"];
  nwr(area.r)["waterway"="waterfall"]["name"];
  nwr(area.r)["natural"="waterfall"]["name"];
  nwr(area.r)["tourism"="viewpoint"]["name"];
  nwr(area.r)["tourism"="attraction"]["name"];
);
out tags center;"""
        )

    def park_query(tile: str) -> str:
        return f"""[out:json][timeout:180][bbox:{tile}];
(
  way["leisure"="park"]["name"];
  rel["leisure"="park"]["name"];
);
out tags geom;"""

    points = cached_json(f"osm-points-{slug}.json", fetch_points, refresh)["elements"]
    # Parks need full geometry (for the area cut). An area filter plus geometry
    # times out on big regions, so fetch in small bbox tiles, each cached.
    parks: list[dict] = []
    seen: set[tuple[str, int]] = set()
    tiles = bbox_tiles(bounds, PARK_TILE_DEG)
    for i, tile in enumerate(tiles):
        els = cached_json(
            f"osm-parks-{slug}-{i:02d}.json", lambda t=tile: overpass(park_query(t)), refresh
        )["elements"]
        for el in els:
            key = (el["type"], el["id"])
            if key not in seen:
                seen.add(key)
                parks.append(el)
    log(f"  {slug}: {len(parks)} named parks from {len(tiles)} tiles")

    out: dict[str, dict] = {}

    def add(el, ptype, lat, lng, poly=None, area=None):
        pid = f"osm-{el['type']}-{el['id']}"
        tags = el.get("tags", {})
        out[pid] = {
            "id": pid,
            "name": tags["name"].strip(),
            "type": ptype,
            "lat": lat,
            "lng": lng,
            "summary": (tags.get("description") or "").strip() or None,
            "source": "osm",
            "sourceUrl": f"https://www.openstreetmap.org/{el['type']}/{el['id']}",
            # build-time only, stripped by clean()
            "_poly": poly,
            "_area": area,
        }

    for el in points:
        ptype = classify(el.get("tags", {}))
        if not ptype or ptype == "park":
            continue
        if el["type"] == "node":
            lat, lng = el["lat"], el["lon"]
        elif "center" in el:
            lat, lng = el["center"]["lat"], el["center"]["lon"]
        else:
            continue
        add(el, ptype, lat, lng)

    small = 0
    for el in parks:
        poly = geom_from_overpass(el)
        if poly is None or poly.is_empty:
            continue
        if not poly.is_valid:
            poly = poly.buffer(0)
        area = transform(to_nztm, poly).area
        if area < MIN_PARK_AREA_M2:
            small += 1
            continue
        c = poly.centroid
        if not poly.contains(c):
            c = poly.representative_point()
        # a park tagged as beach/waterfall keeps the more specific type
        ptype = classify(el.get("tags", {})) or "park"
        add(el, ptype, c.y, c.x, poly, area)
    log(f"  {slug}: dropped {small} parks under {MIN_PARK_AREA_M2 // 10_000} ha")
    return list(out.values())


# ---------------------------------------------------------------- merge

def dedupe(places: list[dict]) -> list[dict]:
    """Merge same-name places within MERGE_DISTANCE_M, DOC first."""
    rank = {"doc": 0, "council": 1, "osm": 2}
    places = sorted(places, key=lambda p: (rank[p["source"]], p["id"]))
    kept: list[dict] = []
    by_name: dict[str, list[dict]] = {}
    for p in places:
        key = norm_name(p["name"])
        if not key:
            continue
        twins = by_name.setdefault(key, [])
        if any(dist_m(p, q) < MERGE_DISTANCE_M for q in twins):
            continue
        twins.append(p)
        kept.append(p)
    return kept


def fold_into_parks(places: list[dict]) -> tuple[list[dict], int]:
    """Drop OSM sights that sit inside a park (up to MAX_HOST_PARK_M2) and list
    them as that park's highlights instead. The smallest containing park wins."""
    hosts = [
        p for p in places
        if p["type"] == "park" and p.get("_poly") is not None and p["_area"] <= MAX_HOST_PARK_M2
    ]
    tree = STRtree([p["_poly"] for p in hosts])
    kept: list[dict] = []
    folded = 0
    for p in places:
        if p["type"] == "sight" and p["source"] == "osm":
            pt = Point(p["lng"], p["lat"])
            inside = [hosts[i] for i in tree.query(pt, predicate="within")]
            if inside:
                host = min(inside, key=lambda h: h["_area"])
                names = host.setdefault("highlights", [])
                if p["name"] not in names and norm_name(p["name"]) != norm_name(host["name"]):
                    names.append(p["name"])
                folded += 1
                continue
        kept.append(p)
    for h in hosts:
        if "highlights" in h:
            h["highlights"].sort()
    return kept, folded


def clean(p: dict) -> dict:
    p = {k: v for k, v in p.items() if v is not None and not k.startswith("_")}
    p["lat"] = round(p["lat"], 5)
    p["lng"] = round(p["lng"], 5)
    return p


def feature(p: dict, props: dict) -> dict:
    return {
        "type": "Feature",
        "geometry": {"type": "Point", "coordinates": [p["lng"], p["lat"]]},
        "properties": props,
    }


# ---------------------------------------------------------------- main

def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--regions", nargs="*", default=DEFAULT_REGIONS, choices=list(REGIONS))
    ap.add_argument("--refresh", action="store_true", help="ignore cached downloads")
    ap.add_argument("--sample", type=int, default=20, help="print N random places to spot-check")
    args = ap.parse_args()

    OUT.mkdir(parents=True, exist_ok=True)
    log("Fetching DOC walking experiences ...")
    doc = doc_places(args.refresh)
    log(f"  {len(doc)} DOC walks nationally")

    index_feats = []
    all_places = []
    for slug in args.regions:
        name, _, island = REGIONS[slug]
        log(f"Region {name}")
        poly = region_polygon(slug, args.refresh)
        doc_in = [p for p in doc if poly.contains(Point(p["lng"], p["lat"]))]
        osm_in = osm_places(slug, poly.bounds, args.refresh)
        osm_in = [p for p in osm_in if poly.contains(Point(p["lng"], p["lat"]))]
        merged = dedupe(doc_in + osm_in)
        merged, folded = fold_into_parks(merged)
        log(f"  {slug}: folded {folded} sights into their parks")
        merged = [clean({**p, "region": slug, "island": island}) for p in merged]
        merged.sort(key=lambda p: p["id"])

        counts: dict[str, int] = {}
        for p in merged:
            counts[p["type"]] = counts.get(p["type"], 0) + 1
        log(f"  DOC {len(doc_in)}, OSM {len(osm_in)} -> {len(merged)} after merge {counts}")

        region_fc = {
            "type": "FeatureCollection",
            "features": [
                feature(p, {k: v for k, v in p.items() if k not in ("lat", "lng")})
                for p in merged
            ],
        }
        (OUT / f"{slug}.geojson").write_text(
            json.dumps(region_fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
        )
        for p in merged:
            props = {"id": p["id"], "name": p["name"], "type": p["type"], "region": slug}
            if "durationMin" in p:
                props["durationMin"] = p["durationMin"]
            index_feats.append(feature(p, props))
        all_places += merged

    index = {
        "type": "FeatureCollection",
        "regions": {s: {"name": REGIONS[s][0], "island": REGIONS[s][2]} for s in args.regions},
        "features": index_feats,
    }
    (OUT / "index.geojson").write_text(
        json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8"
    )
    log(f"Wrote {len(index_feats)} places to {OUT}")

    if args.sample:
        rng = random.Random(42)
        log(f"\nSpot-check sample ({args.sample}):")
        for p in rng.sample(all_places, min(args.sample, len(all_places))):
            log(
                f"  [{p['type']:5}] {p['name']} ({p['region']}) "
                f"https://www.openstreetmap.org/?mlat={p['lat']}&mlon={p['lng']}#map=16/{p['lat']}/{p['lng']}"
            )


if __name__ == "__main__":
    sys.exit(main())
