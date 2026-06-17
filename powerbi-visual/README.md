# Bangladesh Admin Map — Power BI custom visual

An original Power BI custom visual (MIT). Bind a **Location PCODE** field and a
**Value** measure; the Bangladesh geometry (64 districts + 544 upazilas) is built
into the visual, so nothing needs uploading. It auto-detects whether your codes are
district level (`BD01`) or upazila level (`BD0101`) and draws the matching choropleth
with district context borders, tooltips, and cross-filtering.

## Use the prebuilt visual

1. Open **Power BI Desktop**.
2. Visualizations pane → **…** → **Import a visual from a file** → pick
   `BangladeshAdminMap.pbiviz`. (A `.pbiviz` never opens by double-click — it loads
   from inside Power BI.)
3. Load `../data/bd_upazila_data.xlsx` (Get data → Excel → sheet *UpazilaData*).
4. Add the visual, then bind: **Location PCODE** = `ADM2_PCODE` (upazila) or
   `ADM1_PCODE` (district), **Value** = an indicator column (e.g. `PFES`).
5. Style it in the Format pane → **Choropleth** card (low/high color, no-data color,
   borders).

Click a polygon to cross-filter other visuals; Ctrl-click to multi-select; click the
background to clear. Add a slicer on `District` / `Upazila` to filter.

## Build it from source

```bash
npm install -g powerbi-visuals-tools
npm install
pbiviz package      # outputs dist/*.pbiviz
```

`pbiviz start` runs a live dev preview inside Power BI (needs `pbiviz --install-cert`
once). Edit `src/visual.ts` (D3 render), `capabilities.json` (data roles),
`src/settings.ts` (format pane). Swap the geometry by replacing
`src/geometry/bd_admin.json` with any TopoJSON whose objects are `adm1` / `adm2` and
whose features carry `ADM1_PCODE / ADM1_EN / ADM2_PCODE / ADM2_EN`.

## Notes

This is a focused choropleth (one indicator at a time). The multi-indicator glyph
layering and linked panels shown in the HTML atlas are a larger extension of
`src/visual.ts` — the same D3 logic, more render code.
