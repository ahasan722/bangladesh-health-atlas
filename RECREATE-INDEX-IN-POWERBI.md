# Recreate the interactive index-page map in Power BI

The `index.html` map is custom D3. To get the same thing inside Power BI you use the
custom visual **`BangladeshMultilayerMap.pbiviz`** (in `powerbi-visual/`), plus a
couple of native Power BI pieces. This shows exactly how each part of the web page
becomes a Power BI step.

## How the web features map to Power BI

| index.html feature | In Power BI |
|---|---|
| Pick multiple indicators | Drag multiple **measures** into the visual's **Values** well |
| Choropleth of the primary indicator | The **first** measure in Values |
| Per-upazila indicator glyphs | Appear automatically when there are **2+** measures |
| Filter by district, then upazila | Two **Slicers** on `District` and `Upazila` |
| Map focuses on the filtered area | The visual auto-zooms to whatever the slicers leave |
| Layer on/off toggles | **Format pane → Map layers** switches |
| Summary panel | Native Power BI **Card / Bar chart** visuals beside the map |
| Indicator dropdown | A **Field parameter** that swaps the choropleth measure |

---

## Step by step

### 1. Import the visual
Visualizations pane → **…** → **Import a visual from a file** →
`powerbi-visual/BangladeshMultilayerMap.pbiviz`.
(Do not double-click the file in Windows; import it from here.)

### 2. Load the data
Home → Get data → Excel → `data/bd_upazila_data.xlsx` → sheet **UpazilaData** → Load.

### 3. Place the map and add indicators
1. Click the **Bangladesh Multilayer Map** icon; drag the box big.
2. Drag **`ADM2_PCODE`** into **Location PCODE**.
3. Drag your indicators into **Values**, in priority order, e.g. `PFES`, then
   `Stunting`, then `Wasting`.
   - The **first** one colours the choropleth.
   - With two or more, a small **bar glyph** is drawn on every upazila, one coloured
     bar per indicator. That is the multi-layer view.

### 4. Filter by district and upazila
1. Add a **Slicer** visual (Visualizations pane → slicer icon) → field **`District`**.
2. Add a second **Slicer** → field **`Upazila`**.
3. Select a district: the map redraws to that district and **zooms in**; the glyphs
   grow large enough to read. Pick an upazila to focus further. Clear the slicers for
   the whole country.

> Tip: set the Upazila slicer to show only items for the chosen district
> (Format → Slicer settings), so it behaves like the cascading dropdown on the web.

### 5. Turn layers on and off
Open the **Format** pane → **Map layers** card. Toggle **Choropleth layer**,
**Indicator glyphs**, **District borders**, **District labels**, and set the
low / high / no-data / border colours.

### 6. Add the summary panel (optional)
The web page's summary is just aggregated values. Recreate it with native visuals
next to the map:
- A **Card** for each indicator (drag the measure in; set aggregation to Average).
- Or a **Clustered bar chart** with `Division` on the axis and your measures as values.
These respond to the same slicers, so they update with the map.

### 7. Add an indicator picker (optional, like the web dropdown)
Modeling → **New parameter** → **Fields** → add `PFES`, `Stunting`, … → Power BI
creates a slicer. Put that parameter field first in the visual's **Values** well so
the choropleth follows the user's choice.

---

## What will and won't match exactly

Matches: the choropleth, the per-area multi-indicator glyphs, district/upazila
filtering with auto-zoom, the layer toggles, tooltips showing every indicator, and
click-to-cross-filter.

Differs slightly: on the web the indicator picker, the filters and the summary live
*inside* one box; in Power BI those are separate slicers / cards / a field parameter
arranged on the page. That is just how Power BI separates filtering from visuals.
Functionally you get the same interactive, multi-layer result.

If anything errors when you import or bind, copy the exact on-screen message and I
can fix the source and repackage.
