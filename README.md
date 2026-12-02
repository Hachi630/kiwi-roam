# Kiwi Roam

Random place picker for Aotearoa New Zealand - draw a hike, beach, park, sight or waterfall you haven't been to, then check in, rate it and fill your dex. See `CLAUDE.md` for the full spec.

**Live:** https://kiwi-roam.xingyuan0630.workers.dev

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
scripts/.venv/Scripts/python scripts/build_places.py            # all 16 regions
scripts/.venv/Scripts/python scripts/build_places.py --regions auckland canterbury otago --refresh
```

Downloads are cached in `scripts/cache/` (git-ignored); `--refresh` re-downloads. Output goes to `public/places/`.

## Deploy (Cloudflare Workers)

The site is served as Workers static assets (`wrangler.jsonc` points at `dist`).
In the Cloudflare dashboard: Compute -> Workers & Pages -> Create -> Import a repository:

| Setting | Value |
| --- | --- |
| Project name | `kiwi-roam` (must match `name` in `wrangler.jsonc`) |
| Build command | `npm run build` |
| Deploy command | `npx wrangler deploy` |
| Build variable (Advanced settings) | `VITE_LINZ_KEY` (optional) |

`VITE_LINZ_KEY` is read by Vite at build time, so it must be a build variable,
not a runtime variable or secret. Changing it needs a redeploy.
Node version comes from `.node-version`. Cache headers are in `public/_headers`.

## Attribution

© OpenStreetMap contributors · OpenFreeMap · LINZ (CC BY 4.0) · DOC
