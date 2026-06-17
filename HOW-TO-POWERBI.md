# How to use the map in Power BI — step by step

A plain walkthrough for **Bangladesh Admin Map** (`powerbi-visual/BangladeshAdminMap.pbiviz`).
No coding needed. Takes about 10 minutes.

## What you need

From this repo:
- `powerbi-visual/BangladeshAdminMap.pbiviz` — the visual
- `data/bd_upazila_data.xlsx` — a ready data table (544 upazilas, keyed to the map)

And **Power BI Desktop** installed (free, from Microsoft Store or microsoft.com).

---

## Part 1 — Import the visual

> A `.pbiviz` file does **not** open by double-clicking. Windows will say
> "unable to open." It only loads from *inside* Power BI Desktop. That's normal.

1. Open **Power BI Desktop**.
2. On the right is the **Visualizations** pane (the row of little chart icons).
3. Click the **… (three dots)** at the end of that row.
4. Choose **Import a visual from a file**. Click **OK** on the warning.
5. Browse to `BangladeshAdminMap.pbiviz` and click **Open**.
6. A new icon (a small map) appears in the Visualizations row.

If it refuses to import, see [Troubleshooting](#troubleshooting).

## Part 2 — Load the data

1. On the **Home** ribbon click **Get data** → **Excel workbook**.
2. Pick `bd_upazila_data.xlsx`.
3. In the Navigator, tick the **UpazilaData** sheet.
4. Click **Load**. The columns appear in the **Data** pane on the right
   (ADM1_PCODE, District, ADM2_PCODE, Upazila, Division, PFES, Stunting, …).

## Part 3 — Build the map

1. Click the **Bangladesh Admin Map** icon in the Visualizations pane. An empty
   box appears on the canvas — drag its corner to make it large.
2. With that box selected, look at the field wells below the icons. Drag from the
   Data pane:
   - **`ADM2_PCODE`** → the **Location PCODE** well
   - **`PFES`** (or any indicator) → the **Value** well
3. The choropleth draws — darker = higher value, with white district outlines.

> Want the **district** view instead of upazila? Put **`ADM1_PCODE`** in Location
> PCODE instead. The visual switches automatically.

## Part 4 — Style and interact

- **Colors:** open the **Format** pane (the paint-roller), open the **Choropleth**
  card — set Low color, High color, No-data color, Border color, and toggle
  District borders.
- **Filter by area:** add a **Slicer** (Visualizations pane → slicer icon), drag
  **`District`** onto it. Add a second slicer with **`Upazila`**. Selecting in a
  slicer filters the map. Clear the slicer for the whole country.
- **Cross-filter:** click a polygon to filter your other charts; Ctrl-click to pick
  several; click empty space to clear.
- **Tooltip:** hover a polygon to see its name and value.

## Part 5 — Use your own numbers

1. Open `bd_upazila_data.xlsx`.
2. Replace the values in the indicator columns (PFES, Stunting, …) with yours.
   **Keep the first four columns unchanged** (ADM1_PCODE, District, ADM2_PCODE,
   Upazila) — that's what the map joins on.
3. Save the file. In Power BI click **Home → Refresh**.

To bring in a brand-new indicator, add a column to the sheet, Refresh, then drag the
new column into the **Value** well.

---

## Troubleshooting

| Symptom | Fix |
|---|---|
| "Unable to open this file" when double-clicking the `.pbiviz` | Don't double-click. Import it from inside Power BI (Part 1). |
| "We weren't able to import this visual" | The file may be blocked: in File Explorer right-click it → **Properties** → tick **Unblock** → Apply. Then re-import. Also update Power BI Desktop to the latest version. |
| Map is blank / "Add a Location PCODE field and a Value measure" | You haven't put fields in both wells yet (Part 3). |
| "No PCODE matched the map" | Your Location field's codes don't match. Use `ADM2_PCODE` (upazila, like `BD0101`) or `ADM1_PCODE` (district, like `BD01`) from the provided table — not the names. |
| Custom visuals are disabled | File → Options and settings → Options → **Security** → allow custom visuals; and Report settings may need to permit them. |

If something else happens, copy the exact on-screen message — that's usually enough
to pinpoint the cause.
