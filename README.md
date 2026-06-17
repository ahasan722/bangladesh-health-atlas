# Bangladesh Health Atlas 🇧🇩

**Interactive, multi-layer thematic maps of Bangladesh — built with D3 + TopoJSON.**
Choropleth fills, per-upazila indicator glyphs, district → upazila filtering, and
linked summary panels, all in a single self-contained HTML file that runs in any
browser with no server and no internet.

![cover](preview.svg)

> ⚠️ The indicator values in this repo (PFES, stunting, wasting, ANC-4+, skilled
> birth attendance) are **seeded demo data** so the maps render out of the box.
> Replace them with your own numbers — see [Using your own data](#using-your-own-data).

---

## ✨ What's inside

| File | What it is |
|------|------------|
| **`index.html`** | The multi-layer map: tick several indicators to layer glyphs, filter by district/upazila, toggle layers, live summary panel. |
| **`atlas.html`** | A publication-style single-indicator atlas (choropleth + division labels + legend + north arrow + scale bar + linked bar charts). |
| **`data/`** | Optimized TopoJSON geometry + a Power BI-ready data table. |
| **`pipeline/`** | Node scripts that turn any shapefile/GeoJSON into fast TopoJSON. |
| **`powerbi-visual/`** | An **original Power BI custom visual** (`.pbiviz` + full source) — bind a PCODE + value, geometry built in. |

## 🚀 Live demo

These are plain HTML files — **double-click `index.html`** to open it locally.

To publish a public link for sharing:

1. Push this repo to GitHub.
2. Repo **Settings → Pages → Source: Deploy from branch → `main` / root → Save**.
3. After a minute your atlas is live at
   `https://<your-handle>.github.io/bangladesh-health-atlas/`.

That URL is what you drop into a LinkedIn post.

## 🗺️ Features

- **Multi-indicator, multi-layer.** One indicator → choropleth. Two or more →
  a small bar-glyph on every upazila, one colored bar per indicator, layered on
  the choropleth base.
- **Admin filtering.** Pick a district, then an upazila; the map zooms and the
  rest dims. No filter = whole country. Clicking a polygon also filters.
- **Layer control.** Independent on/off toggles for choropleth, glyphs, division
  borders, division labels, and the scale-bar / north-arrow.
- **Cartographic furniture.** Latitude-aware scale bar, north arrow, class legend.
- **Linked summary.** Mean of each selected indicator, recomputed for the focused area.
- **Fast.** Geometry is TopoJSON (~200 KB for 544 upazilas), ~94% smaller than the
  source GeoJSON, so it parses and renders quickly.

## 📊 Using your own data

Two ways:

**A — edit the values in the HTML.** In `index.html` / `atlas.html`, the indicator
config and the seeded value generator are in a clearly marked block near the top
of the `<script>`. Replace the generator with a lookup keyed on `UP_PCODE`.

**B — join a table (recommended).** Use `data/bd_upazila_data.xlsx`. It has one row
per upazila already keyed to the geometry (`ADM1_PCODE`, `ADM2_PCODE`, plus names).
Replace the indicator columns with your numbers, keep the key columns unchanged.

## 🛠️ Rebuilding the geometry from a shapefile

See [`pipeline/README.md`](pipeline/README.md). In short:

```bash
npm install -g mapshaper
npm install d3-geo
node pipeline/build-fastmap.js     # edit the CONFIG block for your shapefile
```

The pipeline cleans geometry, recovers features with missing parent codes via
spatial join, assigns hierarchical PCODEs, simplifies, and emits TopoJSON.

## 📈 Power BI custom visual

A working, original custom visual is in [`powerbi-visual/`](powerbi-visual/) —
both the compiled **`BangladeshAdminMap.pbiviz`** and its source. Import the
`.pbiviz`, bind a **Location PCODE** field and a **Value** measure, and the
choropleth renders (geometry is built in). See
[`powerbi-visual/README.md`](powerbi-visual/README.md).

👉 **New to Power BI custom visuals? Follow the plain walkthrough in
[`HOW-TO-POWERBI.md`](HOW-TO-POWERBI.md).**

👉 **Bringing your own numbers? See
[`USING-YOUR-OWN-DATA.md`](USING-YOUR-OWN-DATA.md)** — how to join your data to the map's codes.**

👉 **Want the full interactive map (the `index.html` look) inside Power BI? See
[`RECREATE-INDEX-IN-POWERBI.md`](RECREATE-INDEX-IN-POWERBI.md).**

## 🙏 Data & credits

- Administrative boundaries: OCHA / geoBoundaries (CC BY) — simplified for the web.
- Indicator values: **demo / synthetic** — not real survey estimates.
- Built with [D3](https://d3js.org) and [TopoJSON](https://github.com/topojson/topojson).
- Author: **[ Your Name ]** · [LinkedIn](https://linkedin.com/in/your-handle)

## 📄 License

[MIT](LICENSE) for the code. Boundary data follows its original CC BY terms.
