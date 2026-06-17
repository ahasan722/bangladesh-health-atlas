#!/usr/bin/env node
// Build bd_pfes.topojson: objects { upazila (544 fills), division (8 boundaries/labels) }
const fs = require("fs");
const mapshaper = require("mapshaper");
const d3geo = require("d3-geo");
const run = (c, i) => new Promise((res, rej) => mapshaper.applyCommands(c, i, (e, o) => e ? rej(e) : res(o)));
const fc = (f) => ({ type: "FeatureCollection", features: f });

(async () => {
  const raw = JSON.parse(fs.readFileSync("upazilas.geojson", "utf8"));
  const labeled = [], orphans = [];
  for (const f of raw.features) {
    (f.properties.district_name && String(f.properties.district_name).trim() ? labeled : orphans).push(f);
  }
  // district -> division lookup from labeled rows
  const distToDiv = new Map();
  for (const f of labeled) distToDiv.set(f.properties.district_name, f.properties.division_name);

  // dissolve labeled -> district polys for centroid recovery
  const parents = JSON.parse((await run("-i l.json -clean -dissolve2 district_name -o p.json", { "l.json": fc(labeled) }))["p.json"]).features;
  for (const o of orphans) {
    const c = d3geo.geoCentroid(o);
    const hit = parents.find((p) => d3geo.geoContains(p, c));
    if (hit) {
      o.properties.district_name = hit.properties.district_name;
      o.properties.division_name = distToDiv.get(hit.properties.district_name) || o.properties.division_name;
    }
  }
  const all = labeled.concat(orphans).filter((f) => f.properties.division_name);

  // normalize props
  const divs = [...new Set(all.map((f) => f.properties.division_name))].sort();
  const divCode = new Map(divs.map((d, i) => [d, `BD${i + 1}`]));
  const seq = new Map();
  for (const f of all) {
    const dv = f.properties.division_name, dc = divCode.get(dv);
    const n = (seq.get(dc) || 0) + 1; seq.set(dc, n);
    f.properties = {
      ISO3: "BGD",
      UP_PCODE: `${dc}-${String(n).padStart(3, "0")}`,
      UP_EN: f.properties.name || "",
      DIST_EN: f.properties.district_name || "",
      DIV_EN: dv,
    };
  }

  const up = JSON.parse((await run("-i a.json -clean -simplify 14% keep-shapes -o a.json", { "a.json": fc(all) }))["a.json"]);
  const div = JSON.parse((await run("-i a.json -dissolve2 DIV_EN -o d.json", { "a.json": up }))["d.json"]);
  const topo = (await run(
    "-i division.json upazila.json combine-files -o target=division,upazila format=topojson quantization=1e4 out.topojson",
    { "division.json": div, "upazila.json": up }
  ))["out.topojson"];

  fs.writeFileSync("bd_pfes.topojson", topo);
  console.log("upazila:", up.features.length, "| division:", div.features.length,
    "| size:", (fs.statSync("bd_pfes.topojson").size / 1024 | 0), "KB");
  console.log("divisions:", divs.join(", "));
})().catch((e) => { console.error("FAIL", e.message); process.exit(1); });
