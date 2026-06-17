# Geometry pipeline

Turns a shapefile or GeoJSON into the fast TopoJSON the maps use.

## Setup

```bash
npm install -g mapshaper
npm install d3-geo
```

(`node` from [nodejs.org](https://nodejs.org), LTS.)

## build-fastmap.js — generic shapefile → TopoJSON

Edit the `CONFIG` block at the top:

- `adm2Input` — your most detailed file (`.shp`, `.geojson`, `.json`, `.topojson`).
  For a shapefile, keep the `.shp/.shx/.dbf/.prj` together and point at the `.shp`.
- `childNameField` / `parentNameField` — the column names in your data
  (run `mapshaper yourfile.shp -info` to list them).
- `simplifyPct` — detail level (8–15% is a good dashboard range).

```bash
node build-fastmap.js
```

What it does: clean slivers/gaps → recover features whose parent is blank via
centroid point-in-polygon → assign hierarchical PCODEs → simplify (Visvalingam) →
derive the parent layer by dissolving children so borders align → emit one
quantized TopoJSON with objects `{ adm1, adm2 }`.

## build-pfes.js — Bangladesh upazila + division

Produces `bd_pfes.topojson` (objects `{ division, upazila }`) used by the atlas.
Run from a folder that contains `upazilas.geojson`.

## No-code alternative

Upload your shapefile to [mapshaper.org](https://mapshaper.org), use **Simplify**
(~12%), then **Export → TopoJSON**. You'd then handle the orphan-parent repair and
PCODE naming by hand — which is the part these scripts automate.
