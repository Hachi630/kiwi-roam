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

from build_photos import CACHE, GENERIC, PLACES, log, norm, osm_tags, session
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

DULL = re.compile(
    r"\b(memorial|pump|reservoir|cemetery|substation|observation post|carpark|car park|toilets?|depot|quarry|"
    r"tours?|cruises?|hire|rentals?|ltd|limited|cafe|shop|store|motel|lodge|holiday park)\b"
)

GUIDE_POINTS = {1: 6, 2: 10, 3: 14}
# listed by both the English and the Chinese lists
GUIDE_BOTH = 4

# a region always gets a few top picks, so drawing there still feels curated
TOP_SCORE = 22
REC_SCORE = 12
TWIN_KM = 3.0  # entries this close that share a guide entry or article are one attraction
TOP_PER_REGION_MIN = 8


def dist_km(a: dict, b: dict) -> float:
    dx = (a["lng"] - b["lng"]) * math.cos(math.radians((a["lat"] + b["lat"]) / 2))
    return 111.2 * math.hypot(a["lat"] - b["lat"], dx)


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


DIRECTIONS = {"north", "south", "east", "west", "upper", "lower", "inner", "outer"}


def name_keys(name: str) -> set[frozenset[str]]:
    """Distinctive-word sets of a name and of each part of a dual name
    ("Te Henga / Bethells Beach"). Type words, directions and short words
    are left out, so "Kitekite Falls" ~ "Kitekite Track"."""
    parts = [name, *re.split(r"\s*/\s*|\s+-\s+|\s*\(", name)]
    keys = set()
    for part in parts:
        words = frozenset(
            w for w in norm(part.replace(")", "")).split() if len(w) >= 3 and w not in GENERIC and w not in DIRECTIONS
        )
        if words:
            keys.add(words)
    return keys


def match_forum(entries: list[dict], places: list[dict]) -> dict[str, list[dict]]:
    """place id -> forum entries that name it (same region first, else anywhere)."""
    by_region: dict[str, list[dict]] = defaultdict(list)
    for p in places:
        by_region[p["region"]].append(p)
    hits: dict[str, list[dict]] = defaultdict(list)
    unmatched = []
    for e in entries:
        wants = name_keys(e["name"])

        def find(pool, loose=True):
            # exact name first, else the same distinctive words ("Piha Beach" ~ "North Piha Beach")
            # exact, or a te reo name in front of the English one ("Mautohe Cathedral Cove")
            tail = " " + norm(e["name"]).strip()
            exact = [
                p
                for p in pool
                if title_score(e["name"], p["name"]) == 3
                or (not DULL.search(norm(p["name"])) and (" " + norm(p["name"]).strip()).endswith(tail))
            ]
            if exact or not loose:
                return exact
            # every distinctive word of the list's name appears in the place's name
            # ("Cathedral Cove" ~ "Mautohe Cathedral Cove Track"), but not for
            # commercial spots, and not when the name fits too many places
            got = [
                p
                for p in pool
                if not DULL.search(norm(p["name"]))
                # a single word ("Pukaki", "Cave") is too loose to be found inside a longer name:
                # then the distinctive words must be exactly the same
                and any((w <= k if len(w) > 1 else w == k) for w in wants for k in name_keys(p["name"]))
            ]
            same_type = [p for p in got if p["type"] == e.get("type")]
            got = same_type or got
            return got if len(got) <= 3 else []

        found = find(by_region.get(e.get("region", ""), []))
        if not found:
            # the list may file a place under a neighbouring region; only trust a unique name
            anywhere = find(places, loose=False)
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

        if n in GREAT_WALKS and p["type"] == "hike":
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
        if p.get("source") == "osm" and p["name"] == p["name"].lower():
            s -= 10  # all-lower-case OSM names are usually signs or stray tags

        scores[pid] = max(0, min(100, round(s)))
        whys[pid] = why

    # tiers
    tier: dict[str, str] = {}
    by_region: dict[str, list[dict]] = defaultdict(list)
    for p in places:
        by_region[p["region"]].append(p)
    def same_spot(a: dict, b: dict) -> bool:
        """Two entries for one attraction (a beach and its lookout, an OSM
        node and the DOC walk): close together and sharing a guide entry or a
        Wikipedia article."""
        if dist_km(a, b) > TWIN_KM:
            return False
        ga = {w.get("en") for w in whys[a["id"]] if w["k"] == "guide"}
        gb = {w.get("en") for w in whys[b["id"]] if w["k"] == "guide"}
        ta, tb = titles.get(a["id"]), titles.get(b["id"])
        na, nb = norm(a["name"]).strip(), norm(b["name"]).strip()
        named_alike = bool(na and nb) and (na in nb or nb in na)
        return bool(ga & gb) or (ta is not None and ta == tb) or named_alike

    twins = 0
    for pool in by_region.values():
        ranked = sorted(pool, key=lambda p: -scores[p["id"]])
        tops: list[dict] = []
        for i, p in enumerate(ranked):
            sc = scores[p["id"]]
            # a top pick must have something to say on its card
            if whys[p["id"]] and (sc >= TOP_SCORE or (i < TOP_PER_REGION_MIN and sc >= REC_SCORE)):
                # the same attraction is drawn once: only its best entry is top
                if any(same_spot(p, q) for q in tops):
                    tier[p["id"]] = "rec"
                    twins += 1
                    continue
                tops.append(p)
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
    log(f"duplicate top picks demoted: {twins}")
    for r in sorted(counts):
        c = counts[r]
        log(f"  {r:20} top {c['top']:4}  rec {c['rec']:4}  other {c['all']:4}")
    top = sorted(places, key=lambda p: -scores[p["id"]])[:25]
    log("highest: " + "; ".join(f"{p['name']} ({scores[p['id']]})" for p in top))


if __name__ == "__main__":
    main()
