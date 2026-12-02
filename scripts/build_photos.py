"""Attach a real photo to each place, where a free one exists.

Run after build_places.py (and build_wildlife.py). Sources, in order:

1. DOC walks: the hero image of the walk's page on doc.govt.nz (derived from
   the thumbnail in the DOC open data, no page scraping).
2. Wikimedia Commons, via the OSM wikidata / wikimedia_commons tags.
3. Wikimedia Commons geosearch: photos taken near the place whose file name
   contains a distinctive word from the place name.

Places with no match get no photo; the site then shows a LINZ aerial view.
Results are cached in scripts/cache/photos.json so reruns are quick.

    scripts/.venv/Scripts/python scripts/build_photos.py [--refresh]
"""

from __future__ import annotations

import argparse
import glob
import html
import json
import re
import sys
import time
import unicodedata
from pathlib import Path

import requests

ROOT = Path(__file__).resolve().parent.parent
PLACES = ROOT / "public" / "places"
CACHE = Path(__file__).resolve().parent / "cache"
PHOTO_CACHE = CACHE / "photos.json"

API = "https://commons.wikimedia.org/w/api.php"
WD_API = "https://www.wikidata.org/w/api.php"
HEADERS = {"User-Agent": "KiwiRoam-data-script/0.1 (https://kiwi-roam.xingyuan0630.workers.dev)"}
PAUSE_S = 0.25
THUMB_W = 960
MIN_W = 640

# search radius per type: beaches and parks are big, a waterfall is a point
RADIUS_M = {"hike": 400, "beach": 800, "park": 600, "sight": 300, "falls": 400}

# words that say what a place is, not which one it is
GENERIC = set(
    """beach park reserve track walk walkway falls fall waterfall domain lookout viewpoint the of and
    mount mt road loop scenic regional memorial gardens garden point head headland island river
    stream lake creek recreation ground esplanade summit great little north south east west upper
    lower old new bush forest trail route circuit hill hills valley bay cove spit wharf harbour
    access link path historic heritage site centre center area sports field fields playground
    green common square place street lane drive avenue esp st rd ave te o a nz new zealand
    tramping trig peak saddle hut huts campsite junction carpark car""".split()
)


def log(msg: str) -> None:
    print(msg, flush=True)

# photos of other things that share a place's name
OTHER_THINGS = re.compile(
    r"\b(cemetery|grave|school|church|station|hospital|house|street|road|bridge|motorway|maps?|sign|signage|"
    r"plaque|logo|diagram|board|landsat|satellite|aerial|sentinel|bus|train|ferry|stamp|coin|poster)\b"
)


def norm(s: str) -> str:
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", " ", s)


def key_words(name: str) -> list[str]:
    return [w for w in norm(name).split() if len(w) >= 4 and w not in GENERIC]


def strip_html(s: str) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s or ""))).strip()


session = requests.Session()
session.headers.update(HEADERS)


def api(url: str, params: dict) -> dict:
    params = {"format": "json", "formatversion": 2, "maxlag": 5, **params}
    for attempt in range(8):
        try:
            r = session.get(url, params=params, timeout=40)
            if r.status_code == 200:
                data = r.json()
                if data.get("error", {}).get("code") == "maxlag":
                    # Wikidata's lag can sit above 5 s for hours (query service
                    # lag); we only read, so accept a little more each time
                    params["maxlag"] = min(30, params["maxlag"] + 5)
                    raise RuntimeError("maxlag")
                time.sleep(PAUSE_S)
                return data
            log(f"  HTTP {r.status_code}, retrying")
        except (requests.RequestException, RuntimeError, ValueError) as e:
            log(f"  {e}, retrying")
        time.sleep(5 * (attempt + 1))
    raise RuntimeError(f"Wikimedia API failed: {params}")


II_PROPS = {
    "prop": "imageinfo",
    "iiprop": "url|size|extmetadata|mime",
    "iiurlwidth": THUMB_W,
    "iiextmetadatafilter": "Artist|LicenseShortName",
}


def photo_from_page(page: dict) -> dict | None:
    info = (page.get("imageinfo") or [None])[0]
    if not info or info.get("mime") not in ("image/jpeg", "image/webp"):
        return None
    if info.get("width", 0) < MIN_W:
        return None
    meta = info.get("extmetadata") or {}
    credit = strip_html(meta.get("Artist", {}).get("value", ""))[:80] or "Wikimedia Commons"
    return {
        "url": (info.get("thumburl") or info["url"]).split("?")[0],
        "credit": credit,
        "licence": strip_html(meta.get("LicenseShortName", {}).get("value", "")) or "see source",
        "page": info.get("descriptionurl"),
        "w": info.get("width"),
        "h": info.get("height"),
    }


def file_info(titles: list[str]) -> dict[str, dict]:
    """Photo info for Commons file titles, 50 per request."""
    out: dict[str, dict] = {}
    for i in range(0, len(titles), 50):
        data = api(API, {"action": "query", "titles": "|".join(titles[i : i + 50]), **II_PROPS})
        q = data.get("query", {})
        names = {n["to"]: n["from"] for n in q.get("normalized", [])}
        for page in q.get("pages", []):
            if OTHER_THINGS.search(norm(page.get("title", ""))):
                continue
            ph = photo_from_page(page)
            if ph:
                out[names.get(page["title"], page["title"])] = ph
    return out


def wikidata_images(qids: list[str]) -> dict[str, str]:
    """Wikidata id -> Commons file title (P18), 50 per request."""
    out: dict[str, str] = {}
    for i in range(0, len(qids), 50):
        data = api(WD_API, {"action": "wbgetentities", "ids": "|".join(qids[i : i + 50]), "props": "claims"})
        for qid, ent in (data.get("entities") or {}).items():
            for c in (ent.get("claims") or {}).get("P18", [])[:1]:
                v = c.get("mainsnak", {}).get("datavalue", {}).get("value")
                if v:
                    out[qid] = f"File:{v}"
    return out


def geosearch(p: dict) -> dict | None:
    words = key_words(p["name"])
    if not words:
        return None
    data = api(
        API,
        {
            "action": "query",
            "generator": "geosearch",
            "ggscoord": f"{p['lat']}|{p['lng']}",
            "ggsradius": RADIUS_M.get(p["type"], 400),
            "ggsnamespace": 6,
            "ggslimit": 40,
            **II_PROPS,
        },
    )
    best, best_score = None, 0.0
    for page in data.get("query", {}).get("pages", []):
        title = norm(page.get("title", ""))
        hits = sum(1 for w in words if re.search(rf"\b{w}", title))
        # every distinctive word must appear, and the photo must not be of
        # some other kind of place that shares the name
        if hits < len(words) or OTHER_THINGS.search(title):
            continue
        ph = photo_from_page(page)
        if not ph:
            continue
        landscape = 1 if ph["w"] >= ph["h"] else 0
        score = hits / len(words) + 0.2 * landscape + min(ph["w"], 4000) / 40000
        if score > best_score:
            best, best_score = ph, score
    return best


def osm_tags() -> dict[str, dict]:
    """OSM place id -> tags, from the Overpass cache written by build_places."""
    out: dict[str, dict] = {}
    for f in glob.glob(str(CACHE / "osm-*.json")):
        data = json.loads(Path(f).read_text(encoding="utf-8"))
        for el in data.get("elements", []) if isinstance(data, dict) else []:
            out[f"osm-{el['type']}-{el['id']}"] = el.get("tags", {})
    return out


def doc_heroes() -> dict[str, str]:
    """DOC place id -> hero image url."""
    out: dict[str, str] = {}
    path = CACHE / "doc-walks.json"
    if not path.exists():
        return out
    for f in json.loads(path.read_text(encoding="utf-8")):
        p = f["properties"]
        m = re.search(r"/link/([0-9a-f]{32})", p.get("walkingAndTrampingWebPage") or "")
        thumb = p.get("introductionThumbnail") or ""
        if m and thumb and "no-photo" not in thumb:
            out[f"doc-{m.group(1)}"] = thumb.replace("/thumbs/large/", "/thumbs/hero/")
    return out


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true", help="ignore cached Commons lookups")
    args = ap.parse_args()

    cache: dict[str, dict | None] = {}
    if PHOTO_CACHE.exists() and not args.refresh:
        cache = json.loads(PHOTO_CACHE.read_text(encoding="utf-8"))

    files = sorted(f for f in PLACES.glob("*.geojson") if f.name != "index.geojson")
    regions = {f: json.loads(f.read_text(encoding="utf-8")) for f in files}
    places = []
    for fc in regions.values():
        for feat in fc["features"]:
            lng, lat = feat["geometry"]["coordinates"]
            places.append({**feat["properties"], "lat": lat, "lng": lng})
    log(f"{len(places)} places in {len(files)} region files")

    heroes = doc_heroes()
    tags = osm_tags()

    # 1 + 2: DOC heroes and tagged Commons images, in batches
    by_title: dict[str, list[str]] = {}
    qid_of: dict[str, str] = {}
    for p in places:
        pid = p["id"]
        if pid in heroes:
            cache[pid] = {
                "url": heroes[pid],
                "credit": "DOC",
                "licence": "CC BY 4.0",
                "page": p.get("sourceUrl"),
            }
            continue
        if pid in cache:
            continue
        t = tags.get(pid, {})
        wc = t.get("wikimedia_commons", "")
        if wc.startswith("File:"):
            by_title.setdefault(wc, []).append(pid)
        elif re.fullmatch(r"Q\d+", t.get("wikidata", "")):
            qid_of[pid] = t["wikidata"]
    if qid_of:
        log(f"wikidata lookups: {len(qid_of)}")
        p18 = wikidata_images(sorted(set(qid_of.values())))
        for pid, q in qid_of.items():
            if q in p18:
                by_title.setdefault(p18[q], []).append(pid)
    if by_title:
        log(f"commons file lookups: {len(by_title)}")
        infos = file_info(sorted(by_title))
        for title, pids in by_title.items():
            for pid in pids:
                if title in infos:
                    cache[pid] = infos[title]

    # 3: geosearch for the rest (one request each, cached, saved as we go)
    todo = [p for p in places if p["id"] not in cache]
    log(f"geosearch: {len(todo)} places")
    for i, p in enumerate(todo, 1):
        cache[p["id"]] = geosearch(p)
        if i % 100 == 0 or i == len(todo):
            PHOTO_CACHE.write_text(json.dumps(cache), encoding="utf-8")
            found = sum(1 for q in todo[:i] if cache.get(q["id"]))
            log(f"  {i}/{len(todo)} ({found} found)")
    PHOTO_CACHE.write_text(json.dumps(cache), encoding="utf-8")

    # write back
    total = with_photo = 0
    for f, fc in regions.items():
        for feat in fc["features"]:
            total += 1
            ph = cache.get(feat["properties"]["id"])
            if ph:
                with_photo += 1
                feat["properties"]["photo"] = {k: ph[k] for k in ("url", "credit", "licence", "page") if ph.get(k)}
            else:
                feat["properties"].pop("photo", None)
        f.write_text(json.dumps(fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    log(f"photos: {with_photo}/{total} places")


if __name__ == "__main__":
    main()
