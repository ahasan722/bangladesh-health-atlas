# Using the Bangladesh map with YOUR OWN data

The visual draws Bangladesh from built-in geometry. To colour it with your numbers,
your data must share **one key** with the map. This guide shows how to get there,
whatever shape your data is in.

---

## The one rule

The map joins on a **PCODE**, not on names:

- District (Admin1) codes look like **`BD01`, `BD02` … `BD64`**
- Upazila (Admin2) codes look like **`BD0101`, `BD0102` …`**

So your table needs, at minimum:

| a PCODE column | a value column |
|---|---|
| `BD0101` | 73 |
| `BD0102` | 58 |

Plus the value(s) you want to map. Names (Dhaka, Jashore…) are for reading and
slicers — the **map matches on the PCODE**.

The file `data/bd_upazila_data.xlsx` is your **key table**: it already lists every
district and upazila with the correct `ADM1_PCODE`, `District`, `ADM2_PCODE`,
`Upazila`, `Division`. You will attach those codes to your data.

---

## Which situation are you in?

### A. Your data already has the PCODEs
Easiest. Just load it (skip to [Load & build](#load-and-build)). Make sure the codes
are formatted exactly like the map's (`BD0101`).

### B. Your data has upazila / district NAMES (most common)
You need to attach the matching PCODE by joining on the name. Two ways below —
**Power Query** (inside Power BI, recommended) or **Excel VLOOKUP**.

### C. Your data uses your own codes (BBS, project codes, etc.)
Build a one-time mapping table (your code → the map's PCODE), then join as in B.

---

## B1 — Attach PCODEs with Power Query (recommended)

This happens inside Power BI; nothing is hand-typed per row.

1. **Load both tables.** Home → Get data → Excel → load **your file**, and also load
   `bd_upazila_data.xlsx` (sheet *UpazilaData*) as the key table.
2. Home → **Transform data** to open Power Query.
3. Select **your query** in the left list. Home → **Merge queries**.
4. In the dialog:
   - Top table = your data; click your **upazila-name column** to select it.
   - Bottom table = **UpazilaData**; click its **`Upazila`** column.
   - Join kind = **Left Outer** (keep all your rows).
   - **OK**.
5. A new column appears (named *UpazilaData*). Click the little **expand** icon (two
   arrows) in its header and tick **`ADM2_PCODE`**, **`ADM1_PCODE`**, **`Division`**
   → OK. Those columns are now on your rows.
6. **Check for blanks** in the new `ADM2_PCODE` column — any blank means a name
   didn't match (see [Name matching](#name-matching)). Fix the names and the merge
   re-runs automatically.
7. Home → **Close & Apply**.

Your data now carries `ADM2_PCODE` — the key the map needs.

> Joining by **district**? Merge on your district-name column against the `District`
> column instead, and expand `ADM1_PCODE`.

## B2 — Attach PCODEs with Excel VLOOKUP (no Power Query)

1. Open `bd_upazila_data.xlsx` and your file.
2. In your sheet, add a column `ADM2_PCODE`. Assuming your upazila names are in
   column A and the key table's *Upazila* / *ADM2_PCODE* are columns D / C:
   ```
   =VLOOKUP(A2, '[bd_upazila_data.xlsx]UpazilaData'!$D:$C, ... )
   ```
   Easier: put the key table's `Upazila` column to the **left** of `ADM2_PCODE`, then
   `=VLOOKUP(A2, KeyRange, 2, FALSE)`. Or use `XLOOKUP`:
   ```
   =XLOOKUP(A2, KeyTable!Upazila, KeyTable!ADM2_PCODE, "NO MATCH")
   ```
3. Cells showing `#N/A` or `NO MATCH` are name mismatches — fix those names.
4. Save. Load this file into Power BI.

---

## Name matching

Names must match for the join to work, and Bangladesh place names have many
spellings. Standardise **your** names to the key table's spelling. Common ones:

| Key table uses | Also seen as |
|---|---|
| Chattogram | Chittagong |
| Barishal | Barisal |
| Jashore | Jessore |
| Bogura | Bogra |
| Cumilla | Comilla |
| Cox's Bazar | Coxsbazar, Cox Bazar |

Tips:
- Trim spaces and fix capitalisation (Power Query: Transform → Format → **Trim** /
  **Capitalize Each Word**).
- The same upazila name can exist in two districts — if you join on upazila name
  alone you may mis-match. Safer: join on **district + upazila** together, or build
  your table at district level first.
- Anything that won't match cleanly: add it to a small manual mapping table and
  merge that too.

---

## Load and build

Once your data has a PCODE column:

1. Import the visual: Visualizations → **…** → **Import a visual from a file** →
   `powerbi-visual/BangladeshAdminMap.pbiviz`. (Never double-click the file.)
2. Add the visual to the canvas.
3. Drag your **PCODE column** → **Location PCODE** well, and your **value column** →
   **Value** well.
4. The choropleth renders. Format pane → **Choropleth** card for colours.
5. Add **Slicer** visuals on your District / Upazila columns to filter; clear them
   for the whole country.

Use `ADM2_PCODE` for an upazila map or `ADM1_PCODE` for a district map — the visual
detects the level automatically.

---

## When your data changes

- **Same file, new numbers:** overwrite the values, save, then Power BI **Home →
  Refresh**.
- **New indicator:** add a column, Refresh, then drag it into the **Value** well (or
  swap what's there).
- **Monthly data:** keep one row per area per period with a `Month` column, add a
  Month slicer, and the map updates as you change the month.

---

## Troubleshooting

| Symptom | Cause / fix |
|---|---|
| Map is grey / "No PCODE matched" | Your Location field isn't real PCODEs. Join to the key table first (Part B). |
| Some areas grey, others coloured | Those names didn't match during the merge — check the blank PCODEs and fix spellings. |
| Wrong upazila highlighted | Duplicate upazila name across districts; join on district + upazila. |
| Numbers look wrong per area | Your value column may be text — set its data type to a number in Power Query. |
| "Unable to open" the .pbiviz | Import it from inside Power BI, don't double-click. If "couldn't import," right-click the file → Properties → **Unblock**, and update Power BI. |

If you send me a sample of your data (a few rows: the name column + your value
column), I'll tell you exactly which join to use and hand back a ready table.
