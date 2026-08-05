# RDC VIII — Regional Investment Portal

Public front page for the Regional Development Council VIII (Eastern Visayas),
built around a Leaflet map that plots the full project register — ~10,000
geotagged records — without freezing the browser.

Everything on the page is read from two JSON files. No code changes are needed
to publish new data or new copy.

```bash
npm install
npm run data:generate   # writes a 10,000-record sample dataset
npm run dev             # http://localhost:3000
```

## The data contract

### `public/data/projects.json`

```jsonc
{
  "meta": {
    "region": "Region VIII — Eastern Visayas",
    "source": "RDC 8 Investment Monitoring System",
    "generated_at": "2026-08-05"
  },
  "agency_list": ["DPWH", "DepEd", "NIA"],   // optional — controls filter order
  "projects": [
    {
      "id": "1107",
      "name": "Uep Alumni Complex",
      "agency": "UEP",
      "agency_id": "79",
      "classification": "none",
      "cost": "PHP30,000.00",
      "district": "Northern Samar — 1st District",
      "fiscal_year": "2025",
      "geolocation": "12.501542690990417, 124.6277186391447",
      "status": "Sent to RDC",
      "target_date": "",
      "tier_type": "Tier 2",
      "typology": "Capital Investment",
      "pin_color": "#19b366"
    }
  ]
}
```

The loader in [normalize.ts](src/lib/normalize.ts) is deliberately forgiving, so
a raw IMS export can be dropped in as-is:

| It accepts | Notes |
| --- | --- |
| `projects` as an array | preferred, smallest payload |
| `projects` as a dictionary (`{"14": {...}}`) | the shape the IMS currently emits |
| a bare top-level array | `[ {...}, {...} ]` |
| `cost` as `"PHP30,000.00"`, `"₱ 1,200,000"`, or `30000` | parsed to a number for the totals |
| `geolocation` as `"lat, lng"`, or separate `lat` / `lng` fields | records with no usable coordinates are counted and reported under the map, not silently dropped |
| a missing `agency_list` | agencies are derived from the records |

`divIcon` blobs in the export are ignored — marker icons are built from
`pin_color` in CSS, which is why the payload can shed roughly a third of its
size. `status` drives the map legend, and the first `pin_color` seen for each
status becomes that status's legend swatch.

**Converting a real export:**

```bash
node scripts/convert-export.mjs path/to/raw-export.json
```

It flattens the dictionary, strips `divIcon`, drops records without
coordinates, and writes `public/data/projects.json`.

### `public/data/site.json`

Hero copy, **hero slideshow**, announcements, citizen services, transparency
links, contact block, and footer links. Edit the file, redeploy (or wait for the
hourly revalidate), and the front page updates.

The hero background is a cross-fading photo slideshow driven by `hero.slides`:

```jsonc
{
  "src": "/images/hero/council-session.jpg",
  "alt": "RDC VIII Full Council in session…",   // read by screen readers
  "caption": "Full Council reviews the FY 2026 investment program",
  "position": "50% 45%"                          // CSS object-position
}
```

Add, remove, or reorder entries — the indicator dots follow. `position` is the
focal point of the crop; raise the second value to push the frame lower down the
photograph (useful for portrait shots, where the default centre crop can land on
the wrong part of the scene). Drop new photos in `public/images/hero/`. The
first slide is preloaded with `priority`; the rest load lazily.

> The phone number and email in `site.json` are placeholders. Replace them
> before publishing.

## Filtering

The results panel and the map share one filter set:

| Filter | Source | Notes |
| --- | --- | --- |
| Free text | `name`, `id`, `agency`, `district` | debounced, matched against a precomputed lowercase haystack |
| Implementing agency | `agency` / `agency_list` | |
| Status | `status` | also drives the map legend colours |
| **Budget** | parsed from `cost` | six bands: under ₱10 M, ₱10–50 M, ₱50–200 M, ₱200 M–₱1 B, over ₱1 B, and *no indicated cost* — edit them in [costRanges.ts](src/lib/costRanges.ts) |
| Fiscal year | `fiscal_year` | |
| Typology | `typology` | |
| Province | derived from `district` | splits `"Leyte — 1st District"` on the dash; hidden when no record carries a province |
| Funding tier | `tier_type` | |
| Fund source | `classification` | `"none"` is treated as unset |

Fiscal year, typology, province, tier, and fund source sit behind a **More
filters** disclosure with a count badge, so the panel opens uncluttered. Any
facet with no values in the dataset hides its control rather than rendering an
empty dropdown. The results panel can also be sorted by budget or name — sorting
touches the list only, never the map layer.

`Match map view` narrows the list to what is currently on screen, and
`Download results (CSV)` exports exactly the current selection.

## How it stays fast at 10,000 records

| Concern | Approach |
| --- | --- |
| Markers | Plain Leaflet + `leaflet.markercluster` driven imperatively — React never reconciles 10,000 marker components. Filtering rebuilds the layer with one `clearLayers()` + `addLayers()` batch. |
| Marker icons | One shared `L.DivIcon` per distinct `pin_color` (≈8 objects, not 10,000), styled in CSS. |
| Off-screen markers | `removeOutsideVisibleBounds` plus `chunkedLoading`, so the initial clustering pass never blocks a frame for long. |
| Popups | Built on open via `bindPopup(fn)`, not pre-rendered for every record. |
| Results list | Fixed-height windowing ([useVirtualList](src/hooks/useVirtualList.ts)) — every match is listed and scrollable while ~20 cards exist in the DOM. |
| Search | Debounced 220 ms, matched against a lowercase haystack precomputed once at load. |
| Filtering | Plain indexed loops inside `useMemo`, no intermediate arrays per predicate. |
| Leaflet on the server | Loaded through `next/dynamic` with `ssr: false`; the header, hero, and every other section still render on the server. |
| Headline figures | Computed server-side from the same JSON, so the banner ships with real numbers in the HTML instead of waiting on the client fetch. |

Measured on the sample dataset: **~810 DOM nodes** and **~45 MB heap** with all
10,000 records loaded; worst frame gap ~144 ms in dev while rebuilding the
entire marker set after a filter change.

The map deliberately does **not** capture the scroll wheel — plain scrolling
moves the page, and zooming needs <kbd>Ctrl</kbd>/<kbd>⌘</kbd> + wheel, the
zoom buttons, or pinch on touch.

## Structure

```
public/data/
  projects.json          the project register (generated or converted)
  site.json              front-page copy, hero slides, announcements, contact
public/images/
  rdc8-ims-logo.png      full RDC8 - IMS logo
  rdc8-mark.png          logo mark alone, used in the header and footer
  hero/                  hero slideshow photographs
scripts/
  generate-dataset.mjs   deterministic 10k sample dataset
  convert-export.mjs     raw IMS export -> portal format
src/app/
  layout.tsx             metadata, fonts, skip link
  page.tsx               server shell composing every section
  globals.css            theme + Leaflet skin (pins, clusters, popups)
src/components/
  map/ProjectMap.tsx     Leaflet + cluster engine (client only)
  map/DynamicMap.tsx     ssr:false loader
  explorer/MapExplorer.tsx     data fetch, filter state, live metrics
  explorer/FilterControls.tsx
  explorer/ProjectList.tsx     virtualized results
  site/                  TopBar, Header, Hero, HeroSlideshow, Announcements,
                         Services, Transparency, Footer, Seal
src/hooks/               useDebouncedValue, useVirtualList
src/lib/                 types, normalize, format, costRanges, server-data
```

## Notes for going live

- The sample dataset is synthetic. Names, costs, and coordinates are generated;
  replace it with a real export before publishing.
- Two hero photographs had a DICT regional-office branding bar along the bottom;
  it was cropped off so it would not read as the council's own banner. The
  `public-briefing` photo was shot at a mall venue — the storefront signage
  behind the speaker is cropped down but still faintly visible. Remove that
  entry from `hero.slides` if it should not appear.
- `public/data/projects.json` is ~3.9 MB uncompressed (~500 KB gzipped). If that
  matters on regional connections, serve it compressed, or drop unused fields in
  `convert-export.mjs`.
- Basemap tiles come from CARTO and Esri. Check their attribution and usage
  terms against the office's traffic before launch.
