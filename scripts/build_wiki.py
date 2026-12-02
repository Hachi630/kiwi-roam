"""Attach a short Wikipedia introduction to each place that has an article.

Run after build_places.py. For each place without a DOC summary it looks
for an English Wikipedia article:

1. through the OSM wikipedia / wikidata tags;
2. else a Wikipedia geosearch near the place, keeping an article whose
   title contains a distinctive word of the place name.

It stores the first sentences of the article's introduction (CC BY-SA) with
a link back. Results are cached in scripts/cache/wiki.json.

    scripts/.venv/Scripts/python scripts/build_wiki.py [--refresh]
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

from build_photos import CACHE, GENERIC, PLACES, WD_API, api, key_words, log, norm, osm_tags

WIKI_CACHE = CACHE / "wiki.json"
WP_API = "https://en.wikipedia.org/w/api.php"
RADIUS_M = {"hike": 1000, "beach": 1500, "park": 1000, "sight": 600, "falls": 800}
MAX_CHARS = 420


def trim(text: str) -> str:
    """First sentences up to MAX_CHARS, without pronunciation brackets."""
    text = re.sub(r"\s*\([^()]*(?:pronounced|Māori:|lit\.)[^()]*\)", "", text)
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= MAX_CHARS:
        return text
    cut = text[:MAX_CHARS]
    end = max(cut.rfind(". "), cut.rfind("! "), cut.rfind("? "))
    return cut[: end + 1] if end > 80 else cut.rsplit(" ", 1)[0] + "..."


def extracts(titles: list[str]) -> dict[str, str]:
    """Intro text per article title (redirects followed), 20 per request."""
    out: dict[str, str] = {}
    for i in range(0, len(titles), 20):
        batch = titles[i : i + 20]
        data = api(
            WP_API,
            {
                "action": "query",
                "prop": "extracts",
                "exintro": 1,
                "explaintext": 1,
                "exsentences": 4,
                "exlimit": 20,
                "redirects": 1,
                "titles": "|".join(batch),
            },
        )
        q = data.get("query", {})
        back: dict[str, str] = {}
        for m in q.get("normalized", []) + q.get("redirects", []):
            back[m["to"]] = back.get(m["from"], m["from"])
        for page in q.get("pages", []):
            text = page.get("extract") or ""
            if page.get("missing") or not text or "may refer to" in text[:200]:
                continue
            out[back.get(page["title"], page["title"])] = text
    return out


def enwiki_titles(qids: list[str]) -> dict[str, str]:
    out: dict[str, str] = {}
    for i in range(0, len(qids), 50):
        data = api(
            WD_API,
            {"action": "wbgetentities", "ids": "|".join(qids[i : i + 50]), "props": "sitelinks", "sitefilter": "enwiki"},
        )
        for qid, ent in (data.get("entities") or {}).items():
            t = (ent.get("sitelinks") or {}).get("enwiki", {}).get("title")
            if t:
                out[qid] = t
    return out


def title_score(name: str, title: str) -> int:
    """3 = same name, 2 = same apart from type words (Piha Beach / Piha), 0 = no match."""
    base = norm(re.split(r"[,(]", title)[0]).split()
    want = norm(name).split()
    if not base or not want:
        return 0
    if base == want:
        return 3
    short, long_ = (base, want) if len(base) < len(want) else (want, base)
    if long_[: len(short)] == short and all(w in GENERIC for w in long_[len(short) :]):
        # the shared part must itself be distinctive ("Bay" alone is not)
        return 2 if any(w not in GENERIC for w in short) else 0
    return 0


def geosearch(p: dict) -> str | None:
    if not key_words(p["name"]):
        return None
    data = api(
        WP_API,
        {
            "action": "query",
            "list": "geosearch",
            "gscoord": f"{p['lat']}|{p['lng']}",
            "gsradius": RADIUS_M.get(p["type"], 1000),
            "gslimit": 50,
        },
    )
    # only exact names: "Bexley Park" must not borrow the article on the suburb Bexley
    for r in data.get("query", {}).get("geosearch", []):
        if title_score(p["name"], r["title"]) == 3:
            return r["title"]
    return None


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    ap = argparse.ArgumentParser()
    ap.add_argument("--refresh", action="store_true")
    args = ap.parse_args()

    cache: dict[str, dict | None] = {}
    if WIKI_CACHE.exists() and not args.refresh:
        cache = json.loads(WIKI_CACHE.read_text(encoding="utf-8"))

    files = sorted(f for f in PLACES.glob("*.geojson") if f.name != "index.geojson")
    regions = {f: json.loads(f.read_text(encoding="utf-8")) for f in files}
    places = []
    for fc in regions.values():
        for feat in fc["features"]:
            lng, lat = feat["geometry"]["coordinates"]
            places.append({**feat["properties"], "lat": lat, "lng": lng})
    todo = [p for p in places if p["id"] not in cache and not (p.get("source") == "doc" and p.get("summary"))]
    log(f"{len(places)} places, {len(todo)} to look up")

    tags = osm_tags()
    title_of: dict[str, str] = {}
    qid_of: dict[str, str] = {}
    for p in todo:
        t = tags.get(p["id"], {})
        wp = t.get("wikipedia", "")
        if wp.startswith("en:"):
            title_of[p["id"]] = wp[3:]
        elif re.fullmatch(r"Q\d+", t.get("wikidata", "")):
            qid_of[p["id"]] = t["wikidata"]
    if qid_of:
        log(f"wikidata sitelinks: {len(qid_of)}")
        en = enwiki_titles(sorted(set(qid_of.values())))
        for pid, q in qid_of.items():
            if q in en:
                title_of[pid] = en[q]

    rest = [p for p in todo if p["id"] not in title_of]
    log(f"geosearch: {len(rest)} places")
    for i, p in enumerate(rest, 1):
        t = geosearch(p)
        if t:
            title_of[p["id"]] = t
        else:
            cache[p["id"]] = None
        if i % 200 == 0:
            WIKI_CACHE.write_text(json.dumps(cache), encoding="utf-8")
            log(f"  {i}/{len(rest)} ({len(title_of)} articles so far)")

    log(f"extracts: {len(set(title_of.values()))} articles")
    texts = extracts(sorted(set(title_of.values())))
    for pid, title in title_of.items():
        text = texts.get(title)
        cache[pid] = (
            {"text": trim(text), "url": f"https://en.wikipedia.org/wiki/{title.replace(' ', '_')}"} if text else None
        )
    WIKI_CACHE.write_text(json.dumps(cache), encoding="utf-8")

    total = with_wiki = 0
    for f, fc in regions.items():
        for feat in fc["features"]:
            total += 1
            w = cache.get(feat["properties"]["id"])
            if w:
                with_wiki += 1
                feat["properties"]["wiki"] = w
            else:
                feat["properties"].pop("wiki", None)
        f.write_text(json.dumps(fc, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    log(f"wiki intros: {with_wiki}/{total} places")


if __name__ == "__main__":
    main()
