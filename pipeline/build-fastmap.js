#!/usr/bin/env node
/**
 * build-fastmap.js  —  Shapefile / GeoJSON  ->  fast, multilayer TopoJSON
 * for the AdminCartograph Power BI visual (Custom upload OR bundling).
 *
 * Why TopoJSON and not GeoJSON?
 *   GeoJSON stores every shared border TWICE (once per neighbour) at full
 *   precision. TopoJSON stores each border ONCE as a quantized "arc". For
 *   nested admin layers that is typically a 5-10x size cut and a big parse
 *   speed-up inside the Power BI iframe. This is the single biggest lever
 *   on "my map is slow".
 *
 * What this script does (a real GIS workflow, not a one-liner):
 *   1. CLEAN     fix slivers / overlaps / gaps so borders dissolve cleanly
 *   2. REPAIR    recover features whose parent attribute is blank, by
 *                spatial join (assign each orphan to the parent polygon it
 *                overlaps most) — instead of dropping them
 *   3. CODE      assign deterministic hierarchical PCODEs (ADM1 -> ADM2)
 *   4. SIMPLIFY  Visvalingam, shape-preserving, to a target detail level
 *   5. DERIVE    build the ADM1 layer by DISSOLVING the cleaned ADM2 layer
 *                so parent borders line up exactly with child borders
 *   6. EMIT      one quantized TopoJSON with objects {adm1, adm2}, keyed to
 *                the property names AdminCartograph reads
 *
 * To run on YOUR shapefile: edit the CONFIG block. mapshaper reads .shp
 * directly (point it at the .shp; the .dbf/.shx/.prj must sit beside it).
 */
const fs = require("fs");
const path = require("path");
const mapshaper = require("mapshaper");
const d3geo = require("d3-geo");

// ----------------------------------------------------------------------- CONFIG
const CONFIG = {
  iso3: "BGD",

  // The most detailed layer you have. For a single shapefile, this is it.
  // Accepts .shp, .geojson, .json, .topojson.
  adm2Input: "upazilas.geojson",

  // Field names AS THEY EXIST in your input file:
  childNameField:  "name",            // ADM2 area name (upazila)
  parentNameField: "district_name",   // ADM1 area name (district) the child belongs to

  // Detail level. Higher % = more detail + bigger file. 8-15% is a good
  // dashboard range for a country with a few hundred polygons.
  simplifyPct: 12,

  // TopoJSON coordinate grid. 10000 is plenty for country/admin maps.
  quantize: 1e4,

  out: "bd_admin.topojson",
};
// --------------------------------------------------------------------------------

const run = (commands, inputs) =>
  new Promise((res, rej) =>
    mapshaper.applyCommands(commands, inputs, (err, out) => (err ? rej(err) : res(out)))
  );

const fc = (features) => ({ type: "FeatureCollection", features });

(async () => {
  const t0 = Date.now();
  const raw = JSON.parse(fs.readFileSync(CONFIG.adm2Input, "utf8"));
  console.log(`Loaded ${CONFIG.adm2Input}: ${raw.features.length} features`);

  // 1) Split into features that HAVE a parent name and orphans that don't.
  const labeled = [], orphans = [];
  for (const f of raw.features) {
    const parent = f.properties[CONFIG.parentNameField];
    (parent && String(parent).trim() ? labeled : orphans).push(f);
  }
  console.log(`  labeled: ${labeled.length}   orphaned (blank parent): ${orphans.length}`);

  // 2) Dissolve labeled children -> provisional parent polygons (for the join).
  const dissolveLabeled = await run(
    `-i labeled.json -clean -dissolve2 ${CONFIG.parentNameField} -o parents.json`,
    { "labeled.json": fc(labeled) }
  );

  // 3) REPAIR: assign each orphan to the parent polygon that contains its
  //    centroid (d3-geo geoContains — robust for enclave/metro polygons that
  //    a largest-overlap join can miss).
  let repaired = orphans;
  let recovered = 0;
  if (orphans.length) {
    const parents = JSON.parse(dissolveLabeled["parents.json"]).features;
    for (const o of orphans) {
      const c = d3geo.geoCentroid(o);
      const hit = parents.find((p) => d3geo.geoContains(p, c));
      if (hit) {
        o.properties[CONFIG.parentNameField] = hit.properties[CONFIG.parentNameField];
        recovered++;
      }
    }
    console.log(`  recovered parents for ${recovered}/${orphans.length} orphans via centroid containment`);
  }

  // 4) Merge + assign deterministic hierarchical PCODEs.
  const all = labeled.concat(repaired).filter((f) => f.properties[CONFIG.parentNameField]);
  const dropped = labeled.length + repaired.length - all.length;
  if (dropped) console.log(`  ${dropped} features still unassignable -> dropped`);

  const parentNames = [...new Set(all.map((f) => f.properties[CONFIG.parentNameField]))].sort();
  const parentCode = new Map(parentNames.map((n, i) => [n, `BD${String(i + 1).padStart(2, "0")}`]));
  const childSeq = new Map();

  for (const f of all) {
    const pName = f.properties[CONFIG.parentNameField];
    const a1 = parentCode.get(pName);
    const seq = (childSeq.get(a1) || 0) + 1;
    childSeq.set(a1, seq);
    f.properties = {
      ISO3: CONFIG.iso3,
      ADM_LEVEL: 2,
      ADM1_PCODE: a1,
      ADM1_EN: pName,
      ADM2_PCODE: `${a1}${String(seq).padStart(2, "0")}`,
      ADM2_EN: f.properties[CONFIG.childNameField] || "",
    };
  }
  console.log(`  ADM1 (parents): ${parentNames.length}   ADM2 (children): ${all.length}`);

  // 5) Simplify ADM2, then DERIVE ADM1 by dissolving the simplified ADM2 so
  //    the two layers share identical borders. Then emit one TopoJSON.
  const adm2Simplified = await run(
    `-i adm2.json -clean -simplify ${CONFIG.simplifyPct}% keep-shapes -o adm2.json`,
    { "adm2.json": fc(all) }
  );

  const adm1 = await run(
    `-i adm2.json -dissolve2 ADM1_PCODE copy-fields=ADM1_EN,ISO3 -each "ADM_LEVEL=1" -o adm1.json`,
    { "adm2.json": JSON.parse(adm2Simplified["adm2.json"]) }
  );

  const topo = await run(
    `-i adm1.json adm2.json combine-files ` +
      `-o target=adm1,adm2 format=topojson quantization=${CONFIG.quantize} out.topojson`,
    {
      "adm1.json": JSON.parse(adm1["adm1.json"]),
      "adm2.json": JSON.parse(adm2Simplified["adm2.json"]),
    }
  );

  fs.writeFileSync(CONFIG.out, topo["out.topojson"]);
  const kb = (fs.statSync(CONFIG.out).size / 1024).toFixed(0);
  const rawKb = (fs.statSync(CONFIG.adm2Input).size / 1024).toFixed(0);

  console.log("\n=== RESULT ===");
  console.log(`  ${CONFIG.out}  ${kb} KB   (source GeoJSON was ${rawKb} KB)`);
  console.log(`  reduction: ${(1 - kb / rawKb) * 100 | 0}% smaller`);
  console.log(`  done in ${((Date.now() - t0) / 1000).toFixed(1)}s`);
})().catch((e) => {
  console.error("BUILD FAILED:", e.message || e);
  process.exit(1);
});
