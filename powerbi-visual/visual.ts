"use strict";
import powerbi from "powerbi-visuals-api";
import { FormattingSettingsService } from "powerbi-visuals-utils-formattingmodel";
import * as d3 from "d3";
import { feature } from "topojson-client";
import "./../style/visual.less";
import { VisualFormattingSettingsModel } from "./settings";
import bdTopo from "./geometry/bd_admin.json";

import VisualConstructorOptions = powerbi.extensibility.visual.VisualConstructorOptions;
import VisualUpdateOptions = powerbi.extensibility.visual.VisualUpdateOptions;
import IVisual = powerbi.extensibility.visual.IVisual;
import IVisualHost = powerbi.extensibility.visual.IVisualHost;
import ISelectionManager = powerbi.extensibility.ISelectionManager;
import IVisualEventService = powerbi.extensibility.IVisualEventService;

const norm = (s: any) => String(s == null ? "" : s).toUpperCase().replace(/[^A-Z0-9]/g, "");
const GLYPH = ["#d62828", "#6a4c93", "#f4a73b", "#1a7a3a", "#2c7fb8", "#e76f51", "#118ab2"];

export class Visual implements IVisual {
    private host: IVisualHost;
    private events: IVisualEventService;
    private selectionManager: ISelectionManager;
    private svg: d3.Selection<SVGSVGElement, unknown, null, undefined>;
    private gFill: d3.Selection<SVGGElement, unknown, null, undefined>;
    private gBorder: d3.Selection<SVGGElement, unknown, null, undefined>;
    private gGlyph: d3.Selection<SVGGElement, unknown, null, undefined>;
    private gLabel: d3.Selection<SVGGElement, unknown, null, undefined>;
    private msg: d3.Selection<SVGTextElement, unknown, null, undefined>;
    private adm1: any[];
    private adm2: any[];
    private settingsService: FormattingSettingsService;
    private settings: VisualFormattingSettingsModel;
    private selectedKeys = new Set<string>();

    constructor(options: VisualConstructorOptions) {
        this.host = options.host;
        this.events = options.host.eventService;
        this.selectionManager = options.host.createSelectionManager();
        this.settingsService = new FormattingSettingsService();

        const topo: any = bdTopo as any;
        this.adm1 = (feature(topo, topo.objects.adm1) as any).features;
        this.adm2 = (feature(topo, topo.objects.adm2) as any).features;

        this.svg = d3.select(options.element).append("svg").style("width", "100%").style("height", "100%");
        this.gFill = this.svg.append("g");
        this.gBorder = this.svg.append("g");
        this.gGlyph = this.svg.append("g");
        this.gLabel = this.svg.append("g");
        this.msg = this.svg.append("text").attr("x", 12).attr("y", 22)
            .style("font", "13px Segoe UI, sans-serif").attr("fill", "#6c778a");

        this.svg.on("click", () => {
            this.selectionManager.clear();
            this.selectedKeys.clear();
            this.gFill.selectAll<SVGPathElement, any>("path").attr("opacity", 1);
        });
    }

    public update(options: VisualUpdateOptions) {
        this.events.renderingStarted(options);
        try {
            this.settings = this.settingsService.populateFormattingSettingsModel(VisualFormattingSettingsModel, options.dataViews[0]);
            const c = this.settings.choropleth;
            const w = options.viewport.width, h = options.viewport.height;
            this.svg.attr("viewBox", `0 0 ${w} ${h}`);
            this.gFill.selectAll("*").remove();
            this.gBorder.selectAll("*").remove();
            this.gGlyph.selectAll("*").remove();
            this.gLabel.selectAll("*").remove();
            this.msg.text("");

            const dv = options.dataViews && options.dataViews[0];
            const cat = dv && dv.categorical;
            if (!cat || !cat.categories || !cat.categories.length || !cat.values || !cat.values.length) {
                this.msg.text("Add a Location PCODE field and at least one Value measure.");
                this.events.renderingFinished(options); return;
            }

            const catCol = cat.categories[0];
            const measures = cat.values;
            const measureNames = measures.map(m => (m.source && m.source.displayName) || "value");

            const data = new Map<string, { vals: number[], index: number }>();
            catCol.values.forEach((p, i) => {
                const vals = measures.map(m => { const v = (m.values as any[])[i]; return v == null ? NaN : Number(v); });
                if (vals.every(v => isNaN(v))) return;
                data.set(norm(p), { vals, index: i });
            });

            const m2 = this.adm2.filter(f => data.has(norm(f.properties.ADM2_PCODE))).length;
            const m1 = this.adm1.filter(f => data.has(norm(f.properties.ADM1_PCODE))).length;
            const level2 = m2 >= m1;
            const all = level2 ? this.adm2 : this.adm1;
            const keyOf = (f: any) => norm(level2 ? f.properties.ADM2_PCODE : f.properties.ADM1_PCODE);
            const nameOf = (f: any) => level2 ? f.properties.ADM2_EN : f.properties.ADM1_EN;
            if (m2 === 0 && m1 === 0) {
                this.msg.text("No PCODE matched. Use district codes (BD01) or upazila codes (BD0101).");
                this.events.renderingFinished(options); return;
            }

            const present = all.filter(f => data.has(keyOf(f)));
            const feats = present.length ? present : all;

            const proj = d3.geoMercator().fitExtent([[6, 6], [Math.max(7, w - 6), Math.max(7, h - 6)]],
                { type: "FeatureCollection", features: feats } as any);
            const path = d3.geoPath(proj);

            const vals0 = present.map(f => data.get(keyOf(f))!.vals[0]).filter(v => !isNaN(v));
            const ext = d3.extent(vals0) as [number, number];
            const lo = ext[0] === ext[1] ? ext[0] - 1 : ext[0];
            const interp = d3.interpolateRgb(c.lowColor.value.value, c.highColor.value.value);
            const tt = d3.scaleLinear().domain([lo, ext[1]]).range([0, 1]).clamp(true);
            const color = (v: number) => isNaN(v) ? c.noDataColor.value.value : interp(tt(v));

            const self = this;
            const anySel = this.selectedKeys.size > 0;

            this.gFill.style("display", c.showChoropleth.value ? null : "none");
            this.gFill.selectAll<SVGPathElement, any>("path").data(feats).join("path")
                .attr("d", path as any)
                .attr("stroke", c.borderColor.value.value).attr("stroke-width", 0.4)
                .attr("opacity", (f: any) => anySel ? (self.selectedKeys.has(keyOf(f)) ? 1 : 0.35) : 1)
                .attr("fill", (f: any) => { const d = data.get(keyOf(f)); return d ? color(d.vals[0]) : c.noDataColor.value.value; })
                .style("cursor", "pointer")
                .each(function (f: any) {
                    const d = data.get(keyOf(f));
                    let t = nameOf(f);
                    if (d) measureNames.forEach((nm, k) => { t += "\n" + nm + ": " + (isNaN(d.vals[k]) ? "-" : d.vals[k]); });
                    d3.select(this).selectAll("title").remove();
                    d3.select(this).append("title").text(t);
                })
                .on("click", function (event: any, f: any) {
                    event.stopPropagation();
                    const d = data.get(keyOf(f)); if (!d) return;
                    const id = self.host.createSelectionIdBuilder().withCategory(catCol, d.index).createSelectionId();
                    const multi = event.ctrlKey || event.metaKey;
                    self.selectionManager.select(id, multi);
                    if (!multi) self.selectedKeys.clear();
                    const k = keyOf(f); self.selectedKeys.has(k) ? self.selectedKeys.delete(k) : self.selectedKeys.add(k);
                    const has = self.selectedKeys.size > 0;
                    self.gFill.selectAll<SVGPathElement, any>("path").attr("opacity", (g: any) => has ? (self.selectedKeys.has(keyOf(g)) ? 1 : 0.35) : 1);
                });

            this.gBorder.style("display", (c.showDistrictBorders.value && level2) ? null : "none");
            if (c.showDistrictBorders.value && level2) {
                this.gBorder.selectAll<SVGPathElement, any>("path").data(this.adm1).join("path")
                    .attr("d", path as any).attr("fill", "none")
                    .attr("stroke", "#16202e").attr("stroke-width", 0.9).attr("stroke-opacity", 0.5)
                    .style("pointer-events", "none");
            }

            this.gGlyph.style("display", (c.showGlyphs.value && measures.length > 1) ? null : "none");
            if (c.showGlyphs.value && measures.length > 1) {
                const n = feats.length;
                const maxH = n <= 20 ? 46 : n <= 80 ? 20 : 10;
                const bw = n <= 20 ? 6 : n <= 80 ? 3 : 1.4;
                const gap = n <= 20 ? 2 : 0.7;
                const maxByMeasure = measures.map((m, k) => d3.max(present, f => { const v = data.get(keyOf(f))!.vals[k]; return isNaN(v) ? 0 : v; }) || 1);
                const totW = measures.length * bw + (measures.length - 1) * gap;
                const g = this.gGlyph.selectAll("g.gph").data(feats.filter(f => data.has(keyOf(f)))).join("g").attr("class", "gph")
                    .attr("transform", (f: any) => { const ct = path.centroid(f); return `translate(${ct[0] - totW / 2},${ct[1]})`; })
                    .style("pointer-events", "none");
                g.each(function (f: any) {
                    const d = data.get(keyOf(f))!;
                    d3.select(this).selectAll("rect").data(d.vals).join("rect")
                        .attr("x", (v, k) => k * (bw + gap)).attr("width", bw)
                        .attr("y", (v, k) => isNaN(v) ? 0 : -(v / maxByMeasure[k]) * maxH)
                        .attr("height", (v, k) => isNaN(v) ? 0 : (v / maxByMeasure[k]) * maxH)
                        .attr("fill", (v, k) => GLYPH[k % GLYPH.length]).attr("stroke", "#fff").attr("stroke-width", 0.3);
                });
            }

            this.gLabel.style("display", c.showLabels.value ? null : "none");
            if (c.showLabels.value) {
                const labelFeatures = level2 ? this.adm1.filter(d1 => present.some(p => norm(p.properties.ADM1_PCODE) === norm(d1.properties.ADM1_PCODE))) : feats;
                const lf = labelFeatures.length ? labelFeatures : this.adm1;
                const mk = (cls: string, fill: string, stroke: string, sw: number) =>
                    this.gLabel.selectAll("text." + cls).data(lf).join("text").attr("class", cls)
                        .attr("transform", (f: any) => `translate(${path.centroid(f)})`).attr("text-anchor", "middle")
                        .attr("dy", "0.32em").style("font", "600 11px Segoe UI, sans-serif")
                        .attr("fill", fill).attr("stroke", stroke).attr("stroke-width", sw).attr("stroke-linejoin", "round")
                        .style("pointer-events", "none").text((f: any) => level2 ? f.properties.ADM1_EN : nameOf(f));
                mk("halo", "none", "#ffffff", 3);
                mk("ink", "#16202e", "none", 0);
            }

            this.events.renderingFinished(options);
        } catch (e) {
            this.msg.text("Error: " + String(e));
            this.events.renderingFailed(options, String(e));
        }
    }

    public getFormattingModel(): powerbi.visuals.FormattingModel {
        return this.settingsService.buildFormattingModel(this.settings);
    }
}
