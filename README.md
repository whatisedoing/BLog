# BeerLog

A personal beer check-in log, installable on a phone home screen.

## What it does
- Check-ins with quarter-star ratings, serving style, flavours, venue and photo
- Barcode scanning and brewery lookup
- Log of beers, breweries and venues, with editing and merging
- Stats, taste grid, year in review, badges and a map
- Import from Untappd and CSV backup

## Files
### The app
| File | What it is |
|---|---|
| `index.html` | Main page: styles, screens and most of the logic |
| `js/app-map.js` | Map tab |
| `js/app-places.js` | Fill in the gaps, and brewery and venue pages |
| `js/app-badges.js` | Badges |
| `js/stats.js` | Statistics |
| `js/config.js` | Supabase URL and publishable key |
| `sw.js`, `manifest.webmanifest`, `icons/` | Install and offline support |
| `breweries-ca.json` | Canadian brewery list used by lookup |

The scripts share globals and load in this order: map, places, badges, stats.

### One-off tools (in `tools/`, opened directly by address)
| File | What it is |
|---|---|
| `tools/import.html` | Import an Untappd CSV export |
| `tools/photos.html` | Copy Untappd photos into private storage |
| `tools/places.html` | Look up map coordinates for venues and breweries |
| `tools/brewery-index.html` | Rebuild `breweries-ca.json` |

## Backend and services
- Database setup is saved in [`supabase/`](supabase/)
- Supabase project: **My Apps** (`wupafyrlpzxbvhpvpfvg`), shared with the other personal apps
- Tables: `beers`, `checkins`, `venues`, `user_badges`; storage bucket: `photos`
- Lookups: Open Brewery DB, Open Food Facts, OpenStreetMap (Nominatim, Overpass, map tiles)

## Updating
Upload the changed files to `main`; GitHub Pages republishes on its own. Bump the version shown on the home screen (search `verTag` in `index.html`) with each new build.
