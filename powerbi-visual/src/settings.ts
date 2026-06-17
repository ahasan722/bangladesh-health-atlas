"use strict";
import { formattingSettings } from "powerbi-visuals-utils-formattingmodel";
import FormattingSettingsCard = formattingSettings.SimpleCard;
import FormattingSettingsSlice = formattingSettings.Slice;
import FormattingSettingsModel = formattingSettings.Model;

class ChoroplethCard extends FormattingSettingsCard {
    lowColor = new formattingSettings.ColorPicker({ name: "lowColor", displayName: "Low color", value: { value: "#dce6ee" } });
    highColor = new formattingSettings.ColorPicker({ name: "highColor", displayName: "High color", value: { value: "#102341" } });
    noDataColor = new formattingSettings.ColorPicker({ name: "noDataColor", displayName: "No-data color", value: { value: "#eef1f4" } });
    borderColor = new formattingSettings.ColorPicker({ name: "borderColor", displayName: "Border color", value: { value: "#ffffff" } });
    showDistrictBorders = new formattingSettings.ToggleSwitch({ name: "showDistrictBorders", displayName: "District borders", value: true });

    name: string = "choropleth";
    displayName: string = "Choropleth";
    slices: Array<FormattingSettingsSlice> = [this.lowColor, this.highColor, this.noDataColor, this.borderColor, this.showDistrictBorders];
}

export class VisualFormattingSettingsModel extends FormattingSettingsModel {
    choropleth = new ChoroplethCard();
    cards = [this.choropleth];
}
