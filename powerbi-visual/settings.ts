"use strict";
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";
import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

class ChoroplethCard extends FormattingSettingsCard {
    showChoropleth = new formattingSettings.ToggleSwitch({ name: "showChoropleth", displayName: "Choropleth layer", value: true });
    showGlyphs = new formattingSettings.ToggleSwitch({ name: "showGlyphs", displayName: "Indicator glyphs (2+ values)", value: true });
    showDistrictBorders = new formattingSettings.ToggleSwitch({ name: "showDistrictBorders", displayName: "District borders", value: true });
    showLabels = new formattingSettings.ToggleSwitch({ name: "showLabels", displayName: "District labels", value: false });
    lowColor = new formattingSettings.ColorPicker({ name: "lowColor", displayName: "Low color", value: { value: "#dce6ee" } });
    highColor = new formattingSettings.ColorPicker({ name: "highColor", displayName: "High color", value: { value: "#102341" } });
    noDataColor = new formattingSettings.ColorPicker({ name: "noDataColor", displayName: "No-data color", value: { value: "#eef1f4" } });
    borderColor = new formattingSettings.ColorPicker({ name: "borderColor", displayName: "Border color", value: { value: "#ffffff" } });

    name: string = "choropleth";
    displayName: string = "Map layers";
    slices: Array<FormattingSettingsSlice> = [this.showChoropleth, this.showGlyphs, this.showDistrictBorders, this.showLabels, this.lowColor, this.highColor, this.noDataColor, this.borderColor];
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    choropleth = new ChoroplethCard();
    cards = [this.choropleth];
}
