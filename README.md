# Kiwi Roam

Random place picker for Aotearoa New Zealand - draw a hike, beach, park, sight or waterfall you haven't been to, then check in, rate it and fill your dex. See `CLAUDE.md` for the full spec.

## Develop

```bash
npm install
cp .env.example .env   # optional: add VITE_LINZ_KEY for topo / aerial basemaps
npm run dev
npm test
```

## Place data

```bash
python -m venv scripts/.venv
scripts/.venv/Scripts/pip install -r scripts/requirements.txt   # Windows
scripts/.venv/Scripts/python scripts/build_places.py            # Auckland + Canterbury
scripts/.venv/Scripts/python scripts/build_places.py --regions auckland canterbury otago --refresh
```

Downloads are cached in `scripts/cache/` (git-ignored); `--refresh` re-downloads. Output goes to `public/places/`.

## Deploy (Cloudflare Pages)

Connect the GitHub repo in the Cloudflare dashboard (Workers & Pages -> Create -> Pages -> Connect to Git):

| Setting | Value |
| --- | --- |
| Framework preset | None (or Vite) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Environment variable | `VITE_LINZ_KEY` (optional) |

Node version comes from `.node-version`. Cache headers are in `public/_headers`.

## Attribution

© OpenStreetMap contributors · OpenFreeMap · LINZ (CC BY 4.0) · DOC
