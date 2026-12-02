"""Rebuild public/places/index.geojson from the region files that exist.

build_places.py writes the index itself at the end of a full run; this is
for publishing the regions that are done while others are still downloading.

    scripts/.venv/Scripts/python scripts/build_index.py
"""

import json
import sys

from build_places import OUT, REGIONS

LITE = ("id", "name", "type", "region", "durationMin", "score", "tier")


def main() -> None:
    sys.stdout.reconfigure(encoding="utf-8")
    feats, regions = [], {}
    for slug in REGIONS:  # keep the north-to-south order
        f = OUT / f"{slug}.geojson"
        if not f.exists():
            continue
        fc = json.loads(f.read_text(encoding="utf-8"))
        regions[slug] = {"name": REGIONS[slug][0], "island": REGIONS[slug][2]}
        for feat in fc["features"]:
            props = {k: feat["properties"][k] for k in LITE if k in feat["properties"]}
            feats.append({"type": "Feature", "geometry": feat["geometry"], "properties": props})
    index = {"type": "FeatureCollection", "regions": regions, "features": feats}
    (OUT / "index.geojson").write_text(json.dumps(index, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"index: {len(feats)} places in {len(regions)} regions ({', '.join(regions)})")


if __name__ == "__main__":
    main()
