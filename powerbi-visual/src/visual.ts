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

export class Visual implements IVisual {
    private host: IVisualHost;
    private events: IVisualEventService;
    private selectionManager: ISelectionManager;
    private svg: d3.Selection<SVGSVGElement, unknown, null, undefined>;
    private gFill: d3.Selection<SVGGElement, unknown, null, undefined>;
    private gBorder: d3.Selection<SVGGElement, unknown, null, undefined>;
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
            this.msg.text("");

            const dv = options.dataViews && options.dataViews[0];
            const cat = dv && dv.categorical;
            if (!cat || !cat.categories || !cat.categories.length || !cat.values || !cat.values.length) {
                this.msg.text("Add a Location PCODE field and a Value measure.");
                this.events.renderingFinished(options);
                return;
            }

            const catCol = cat.categories[0];
            const valCol = cat.values[0];
            const vals = valCol.values as any[];
            const highlights = (valCol as any).highlights as any[] | undefined;

            // map normalized pcode -> { value, index }
            const data = new Map<string, { value: number, index: number, hi: boolean }>();
            catCol.values.forEach((p, i) => {
                const v = vals[i] == null ? null : Number(vals[i]);
                if (v == null || isNaN(v)) return;
                data.set(norm(p), { value: v, index: i, hi: !highlights || highlights[i] != null });
            });

            // choose level by how many codes match upazila vs district
            const m2 = this.adm2.filter(f => data.has(norm(f.properties.ADM2_PCODE))).length;
            const m1 = this.adm1.filter(f => data.has(norm(f.properties.ADM1_PCODE))).length;
            const level2 = m2 >= m1;
            const features = level2 ? this.adm2 : this.adm1;
            const keyOf = (f: any) => norm(level2 ? f.properties.ADM2_PCODE : f.properties.ADM1_PCODE);
            const nameOf = (f: any) => level2 ? f.properties.ADM2_EN : f.properties.ADM1_EN;

            if (m2 === 0 && m1 === 0) {
                this.msg.text("No PCODE matched the map. Expecting district codes like BD01 or upazila codes like BD0101.");
                this.events.renderingFinished(options);
                return;
            }

            const present = features.map(keyOf).filter(k => data.has(k)).map(k => data.get(k)!.value);
            const ext = d3.extent(present) as [number, number];
            const lo = ext[0] === ext[1] ? ext[0] - 1 : ext[0];
            const interp = d3.interpolateRgb(c.lowColor.value.value, c.highColor.value.value);
            const t = d3.scaleLinear().domain([lo, ext[1]]).range([0, 1]).clamp(true);
            const color = (v: number) => interp(t(v));

            const proj = d3.geoMercator().fitExtent([[6, 6], [Math.max(7, w - 6), Math.max(7, h - 6)]],
                { type: "FeatureCollection", features } as any);
            const path = d3.geoPath(proj);

            const anySel = this.selectedKeys.size > 0;
            const self = this;

            this.gFill.selectAll<SVGPathElement, any>("path").data(features).join("path")
                .attr("d", path as any)
                .attr("stroke", c.borderColor.value.value)
                .attr("stroke-width", 0.4)
                .attr("opacity", (f: any) => anySel ? (self.selectedKeys.has(keyOf(f)) ? 1 : 0.35) : 1)
                .attr("fill", (f: any) => {
                    const d = data.get(keyOf(f));
                    return d ? color(d.value) : c.noDataColor.value.value;
                })
                .style("cursor", "pointer")
                .each(function (f: any) {
                    const d = data.get(keyOf(f));
                    const title = nameOf(f) + (d ? ": " + d.value : ": (no data)");
                    d3.select(this).selectAll("title").remove();
                    d3.select(this).append("title").text(title);
                })
                .on("click", function (event: any, f: any) {
                    event.stopPropagation();
                    const d = data.get(keyOf(f));
                    if (!d) return;
                    const id = self.host.createSelectionIdBuilder().withCategory(catCol, d.index).createSelectionId();
                    const multi = event.ctrlKey || event.metaKey;
                    self.selectionManager.select(id, multi);
                    if (!multi) self.selectedKeys.clear();
                    const k = keyOf(f);
                    self.selectedKeys.has(k) ? self.selectedKeys.delete(k) : self.selectedKeys.add(k);
                    const has = self.selectedKeys.size > 0;
                    self.gFill.selectAll<SVGPathElement, any>("path")
                        .attr("opacity", (g: any) => has ? (self.selectedKeys.has(keyOf(g)) ? 1 : 0.35) : 1);
                });

            // district context borders on top (when viewing upazilas)
            if (c.showDistrictBorders.value && level2) {
                this.gBorder.selectAll<SVGPathElement, any>("path").data(this.adm1).join("path")
                    .attr("d", path as any).attr("fill", "none")
                    .attr("stroke", "#16202e").attr("stroke-width", 0.9).attr("stroke-opacity", 0.55)
                    .style("pointer-events", "none");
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
