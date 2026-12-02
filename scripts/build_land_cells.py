"""Grid of land cells across New Zealand, for the fog map's "explored %".

Writes public/places/land-cells.json: centres of CELL_DEG grid cells that lie
on land (Natural Earth 1:10m land, public domain). The app counts a cell as
explored when a check-in is within the fog clearing radius of its centre.

    scripts/.venv/Scripts/python scripts/build_land_cells.py
"""

from __future__ import annotations

import io
import json
import sys
import zipfile
from pathlib import Path

import geopandas as gpd
import requests
from shapely.geometry import Point, box
from shapely.prepared import prep

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public" / "places" / "land-cells.json"
CACHE = Path(__file__).resolve().parent / "cache"
LAND_URL = "https://naciscdn.org/naturalearth/10m/physical/ne_10m_land.zip"
HEADERS = {"User-Agent": "kiwi-roam-data-script/0.1"}

# North, South and Stewart islands (Chathams and sub-Antarctic islands left out)
NZ_BOX = box(166.0, -47.6, 179.0, -34.0)
CELL_DEG = 0.1


def land_shapes():
    path = CACHE / "ne_10m_land.zip"
    if not path.exists():
        print("Downloading Natural Earth land ...", flush=True)
        r = requests.get(LAND_URL, headers=HEADERS, timeout=120)
        r.raise_for_status()
        CACHE.mkdir(exist_ok=True)
        path.write_bytes(r.content)
    with zipfile.ZipFile(io.BytesIO(path.read_bytes())) as z:
        shp_dir = CACHE / "ne_10m_land"
        z.extractall(shp_dir)
    land = gpd.read_file(shp_dir / "ne_10m_land.shp")
    return land.geometry.intersection(NZ_BOX).union_all()


def main() -> None:
    nz = prep(land_shapes())
    minx, miny, maxx, maxy = NZ_BOX.bounds
    cells = []
    nx = round((maxx - minx) / CELL_DEG)
    ny = round((maxy - miny) / CELL_DEG)
    for i in range(nx):
        for j in range(ny):
            lng = round(minx + (i + 0.5) * CELL_DEG, 3)
            lat = round(miny + (j + 0.5) * CELL_DEG, 3)
            if nz.contains(Point(lng, lat)):
                cells.append([lng, lat])
    OUT.write_text(json.dumps({"cellDeg": CELL_DEG, "cells": cells}, separators=(",", ":")), encoding="utf-8")
    print(f"Wrote {len(cells)} land cells to {OUT}")


if __name__ == "__main__":
    sys.exit(main())
