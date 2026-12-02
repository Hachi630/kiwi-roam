"""Score how worth visiting each place is, and say why.

Run last, after build_places, build_wildlife, build_photos and build_wiki.
Signals (all free, computed offline):

- Wikipedia: yearly page views of the place's English article
- travel guides: hand-made lists of places English and Chinese travel
  guides keep recommending (scripts/data/forum/*.json, matched by name).
  Reddit and Xiaohongshu could not be read from the build environment, so
  these lists come from tourism sites (newzealand.com, DOC, Ctrip...) plus
  editorial judgement. They are a softer signal and weigh less than real
  forum counts would.
- DOC: Great Walks, and walks DOC took the trouble to photograph
- richness: a real photo, a Wikipedia intro, sights inside a park,
  OSM tourism=attraction / wikidata tags
- small penalties for names that are rarely a day out (memorials, pump
  stations...)

Writes `score` (0-100) and `tier` ('top' | 'rec', absent = everything else)
to the region files and index.geojson, and `why` (reasons for the card) to
the region files.

    scripts/.venv/Scripts/python scripts/build_score.py
"""

from __future__ import annotations

import json
import math
import re
import sys
import urllib.parse
from collections import defaultdict
from pathlib import Path

from build_photos import CACHE, PLACES, log, norm, osm_tags, session
from build_wiki import geosearch as wiki_geosearch
from build_wiki import title_score

FORUM_DIR = Path(__file__).resolve().parent / "data" / "forum"
TITLES_CACHE = CACHE / "score-titles.json"
VIEWS_CACHE = CACHE / "pageviews.json"
PV_API = "https://wikimedia.org/api/rest_v1/metrics/pageviews/per-article/en.wikipedia/all-access/user"
PV_RANGE = ("20251101", "20261031")

GREAT_WALKS = {
    norm(n).strip()
    for n in """Lake Waikaremoana Great Walk|Lake Waikaremoana Track|Tongariro Northern Circuit|Whanganui Journey|
    Abel Tasman Coast Track|Heaphy Track|Paparoa Track|Routeburn Track|Milford Track|Kepler Track|Rakiura Track|
    Hump Ridge Track|Tuatapere Hump Ridge Track""".split("|")
}

DULL = re.compile(r"\b(memorial|pump|reservoir|cemetery|substation|observation post|carpark|car park|toilets?|depot|quarry)\b")

GUIDE_POINTS = {1: 6, 2: 10, 3: 14}
# listed by both the English and the Chinese lists
GUIDE_BOTH = 4

# a region always gets a few top picks, so drawing there still feels curated
TOP_SCORE = 30
REC_SCORE = 12
TOP_PER_REGION_MIN = 6


def load_json(path: Path, default):
    return json.loads(path.read_text(encoding="utf-8")) if path.exists() else default


def wiki_title(url: str) -> str:
    return urllib.parse.unquote(url.rsplit("/wiki/", 1)[1]).replace("_", " ")


def pageviews(title: str) -> int:
    t = urllib.parse.quote(title.replace(" ", "_"), safe="")
    for _ in range(3):
        try:
            r = session.get(f"{PV_API}/{t}/monthly/{PV_RANGE[0]}/{PV_RANGE[1]}", timeout=30)
            if r.status_code == 404:
                return 0
            if r.ok:
                return sum(i.get("views", 0) for i in r.json().get("items", []))
        except Exception as e:  # network hiccup, try again
            log(f"  pageviews {title}: {e}")
    return 0


def forum_entries() -> list[dict]:
    out = []
    for f in sorted(FORUM_DIR.glob("*.json")):
        for e in json.loads(f.read_text(encoding="utf-8")):
            if e.get("name") and e.get("source") in ("en", "zh"):
                out.append(e)
    return out


def match_forum(entries: list[dict], places: list[dict]) -> dict[str, list[dict]]:
    """place id -> forum entries that name it (same region first, else anywhere)."""
    by_region: dict[str, list[dict]] = defaultdict(list)
    for p in places:
        by_region[p["region"]].append(p)
    hits: dict[str, list[dict]] = defaultdict(list)
    unmatched = []
    for e in entries:
        # "Maungawhau / Mount Eden", "Te Apiti - Manawatu Gorge": try each part too
        names = [e["name"], *(x.strip() for x in re.split(r"\s*/\s*|\s+-\s+", e["name"]) if x.strip())]

        def find(pool):
            for want in (3, 2):
                got = [p for p in pool if any(title_score(n, p["name"]) == want for n in names)]
                if got:
                    return got
            return []

        found = find(by_region.get(e.get("region", ""), []))
        if not found:
            # the list may file a place under a neighbouring region; only trust a unique name
            anywhere = find(places)
            found = anywhere if len({p["region"] for p in anywhere}) == 1 else []
        if not found:
            unmatched.append(f"{e['source']}:{e.get('region')}:{e['name']}")
        for p in found[:3]:
            if e not in hits[p["id"]]:
                hits[p["id"]].append(e)
    log(f"forum: {len(entries)} entries, {len(entries) - len(unmatched)} matched, {len(hits)} places")
    if unmatched:
        log("  unmatched: " + "; ".join(unmatched[:80]) + (" ..." if len(unmatched) > 80 else ""))
    return hits


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    files = sorted(f for f in PLACES.glob("*.geojson") if f.name != "index.geojson")
    regions = {f: json.loads(f.read_text(encoding="utf-8")) for f in files}
    places = []
    for fc in regions.values():
        for feat in fc["features"]:
            lng, lat = feat["geometry"]["coordinates"]
            places.append({**feat["properties"], "lat": lat, "lng": lng})
    log(f"{len(places)} places")

    # Wikipedia titles: from the intro we already attached, else an exact-name geosearch
    titles: dict[str, str | None] = load_json(TITLES_CACHE, {})
    todo = [p for p in places if p["id"] not in titles and not p.get("wiki")]
    log(f"wikipedia titles to look up: {len(todo)}")
    for i, p in enumerate(todo, 1):
        titles[p["id"]] = wiki_geosearch(p)
        if i % 200 == 0:
            TITLES_CACHE.write_text(json.dumps(titles), encoding="utf-8")
            log(f"  {i}/{len(todo)}")
    TITLES_CACHE.write_text(json.dumps(titles), encoding="utf-8")
    for p in places:
        if p.get("wiki"):
            titles[p["id"]] = wiki_title(p["wiki"]["url"])

    views: dict[str, int] = load_json(VIEWS_CACHE, {})
    want = sorted({t for t in titles.values() if t and t not in views})
    log(f"pageviews to fetch: {len(want)}")
    for i, t in enumerate(want, 1):
        views[t] = pageviews(t)
        if i % 100 == 0:
            VIEWS_CACHE.write_text(json.dumps(views), encoding="utf-8")
            log(f"  {i}/{len(want)}")
    VIEWS_CACHE.write_text(json.dumps(views), encoding="utf-8")

    forum = match_forum(forum_entries(), places)
    tags = osm_tags()

    scores: dict[str, int] = {}
    whys: dict[str, list[dict]] = {}
    for p in places:
        pid = p["id"]
        s = 0.0
        why: list[dict] = []
        n = norm(p["name"]).strip()

        if n in GREAT_WALKS:
            s += 30
            why.append({"k": "greatWalk"})

        entries = forum.get(pid, [])
        if entries:
            best = max(entries, key=lambda e: int(e.get("strength", 1)))
            s += GUIDE_POINTS.get(int(best.get("strength", 1)), 6)
            if len({e["source"] for e in entries}) > 1:
                s += GUIDE_BOTH
            # Chinese reason from the Chinese list when there is one, and vice versa
            zh = next((e for e in entries if e["source"] == "zh"), best)
            en = next((e for e in entries if e["source"] == "en"), best)
            why.append({"k": "guide", "zh": zh.get("why_zh", ""), "en": en.get("why_en", "")})

        v = views.get(titles.get(pid) or "", 0)
        if v >= 1000:
            s += min(30, 10 * (math.log10(v) - 2.5))
        if v >= 10000:
            why.append({"k": "wikiViews", "v": round(v, -3)})

        if p.get("source") == "doc":
            s += 4
        if p.get("photo"):
            s += 5 if p["photo"].get("credit") == "DOC" else 4
        if p.get("wiki") or p.get("summary"):
            s += 3
        hl = len(p.get("highlights") or [])
        if hl:
            s += min(8, 2 * hl)
            if hl >= 3:
                why.append({"k": "highlights", "v": hl})
        if len(p.get("wildlife") or []) >= 3:
            s += 2
        t = tags.get(pid, {})
        if t.get("tourism") == "attraction":
            s += 4
        if t.get("wikidata"):
            s += 2
        if DULL.search(norm(p["name"])):
            s -= 8

        scores[pid] = max(0, min(100, round(s)))
        whys[pid] = why

    # tiers
    tier: dict[str, str] = {}
    by_region: dict[str, list[dict]] = defaultdict(list)
    for p in places:
        by_region[p["region"]].append(p)
    for pool in by_region.values():
        ranked = sorted(pool, key=lambda p: -scores[p["id"]])
        for i, p in enumerate(ranked):
            sc = scores[p["id"]]
            if sc >= TOP_SCORE or (i < TOP_PER_REGION_MIN and sc >= REC_SCORE):
                tier[p["id"]] = "top"
            elif sc >= REC_SCORE:
                tier[p["id"]] = "rec"

    for f, fc in regions.items():
        for feat in fc["features"]:
            pr = feat["properties"]
            pid = pr["id"]
            pr["score"] = scores[pid]
            pr.pop("tier", None)
            if pid in tier:
                pr["tier"] = tier[pid]
            pr.pop("why", None)
            if whys[pid]:
                pr["why"] = whys[pid]
        f.write_text(json.dumps(fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    index_path = PLACES / "index.geojson"
    index = json.loads(index_path.read_text(encoding="utf-8"))
    for feat in index["features"]:
        pr = feat["properties"]
        pid = pr["id"]
        if pid in scores:
            pr["score"] = scores[pid]
            pr.pop("tier", None)
            if pid in tier:
                pr["tier"] = tier[pid]
    index_path.write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")

    counts = defaultdict(lambda: defaultdict(int))
    for p in places:
        counts[p["region"]][tier.get(p["id"], "all")] += 1
    for r in sorted(counts):
        c = counts[r]
        log(f"  {r:20} top {c['top']:4}  rec {c['rec']:4}  other {c['all']:4}")
    top = sorted(places, key=lambda p: -scores[p["id"]])[:25]
    log("highest: " + "; ".join(f"{p['name']} ({scores[p['id']]})" for p in top))


if __name__ == "__main__":
    main()
