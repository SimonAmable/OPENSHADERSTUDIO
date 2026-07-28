import {
  colorPanelsPresets,
  ditheringPresets,
  dotGridPresets,
  dotOrbitPresets,
  flutedGlassPresets,
  gemSmokePresets,
  godRaysPresets,
  grainGradientPresets,
  halftoneCmykPresets,
  halftoneDotsPresets,
  heatmapPresets,
  imageDitheringPresets,
  liquidMetalPresets,
  meshGradientPresets,
  metaballsPresets,
  neuroNoisePresets,
  paperTexturePresets,
  perlinNoisePresets,
  pulsingBorderPresets,
  simplexNoisePresets,
  smokeRingPresets,
  spiralPresets,
  staticMeshGradientPresets,
  staticRadialGradientPresets,
  swirlPresets,
  voronoiPresets,
  warpPresets,
  waterPresets,
  wavesPresets,
} from "@paper-design/shaders-react";
import type { MediaFilterId, Recipe } from "./types";

export type PaperSurfacePreset = {
  name: string;
  params: Record<string, unknown>;
};

const asPresets = (value: unknown) => value as PaperSurfacePreset[];

const shaderPresets: Record<number, PaperSurfacePreset[]> = {
  14: asPresets(meshGradientPresets),
  15: asPresets(staticMeshGradientPresets),
  16: asPresets(staticRadialGradientPresets),
  17: asPresets(ditheringPresets),
  18: asPresets(grainGradientPresets),
  19: asPresets(dotOrbitPresets),
  20: asPresets(dotGridPresets),
  21: asPresets(warpPresets),
  22: asPresets(spiralPresets),
  23: asPresets(swirlPresets),
  24: asPresets(wavesPresets),
  25: asPresets(neuroNoisePresets),
  26: asPresets(perlinNoisePresets),
  27: asPresets(simplexNoisePresets),
  28: asPresets(voronoiPresets),
  29: asPresets(pulsingBorderPresets),
  30: asPresets(metaballsPresets),
  31: asPresets(colorPanelsPresets),
  32: asPresets(smokeRingPresets),
  33: asPresets(godRaysPresets),
};

const mediaPresets: Partial<Record<MediaFilterId, PaperSurfacePreset[]>> = {
  "paper-water": asPresets(waterPresets),
  "paper-fluted-glass": asPresets(flutedGlassPresets),
  "paper-texture": asPresets(paperTexturePresets),
  "paper-image-dithering": asPresets(imageDitheringPresets),
  "paper-halftone-dots": asPresets(halftoneDotsPresets),
  "paper-halftone-cmyk": asPresets(halftoneCmykPresets),
  "paper-liquid-metal": asPresets(liquidMetalPresets),
  "paper-heatmap": asPresets(heatmapPresets),
  "paper-gem-smoke": asPresets(gemSmokePresets),
};

export function getPaperShaderPresets(style: number) {
  return shaderPresets[style] ?? [];
}

export function getPaperMediaPresets(filter: MediaFilterId) {
  return mediaPresets[filter] ?? [];
}

function finite(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value));
}

function paletteFrom(params: Record<string, unknown>, fallback: string[]) {
  const colors = Array.isArray(params.colors) ? params.colors.filter((value): value is string => typeof value === "string") : [];
  const back = typeof params.colorBack === "string" ? params.colorBack : undefined;
  if (back && colors.length) return [back, ...colors].slice(0, 8);
  if (colors.length >= 2) return colors.slice(0, 8);
  const named = ["colorGap", "colorShadow", "colorTint", "colorMid", "colorFront", "colorHighlight", "colorGlow", "colorBloom", "colorFresh", "colorFill"]
    .map((key) => params[key])
    .filter((value): value is string => typeof value === "string");
  return [...new Set([back, ...named].filter((value): value is string => Boolean(value)))].length >= 2
    ? [...new Set([back, ...named].filter((value): value is string => Boolean(value)))].slice(0, 8)
    : fallback;
}

function commonPresetUpdate(recipe: Recipe, presetIndex: number, params: Record<string, unknown>): Partial<Recipe> {
  const update: Partial<Recipe> = {
    paperPreset: presetIndex,
    palette: paletteFrom(params, recipe.palette),
  };
  const scale = finite(params.scale);
  const rotation = finite(params.rotation);
  const speed = finite(params.speed);
  const frame = finite(params.frame);
  const offsetX = finite(params.offsetX);
  const offsetY = finite(params.offsetY);
  if (scale !== undefined) update.zoom = Math.max(0.5, Math.min(2, scale));
  if (rotation !== undefined) update.rotate = rotation * Math.PI / 180;
  if (speed !== undefined) update.speed = Math.max(0, Math.min(3, Math.abs(speed)));
  if (speed !== undefined) update.reverse = speed < 0;
  if (frame !== undefined) update.seed = Math.round(frame);
  if (offsetX !== undefined) update.offsetX = Math.max(-1, Math.min(1, offsetX));
  if (offsetY !== undefined) update.offsetY = Math.max(-1, Math.min(1, offsetY));
  return update;
}

export function applyPaperShaderPreset(recipe: Recipe, presetIndex: number): Partial<Recipe> {
  const preset = getPaperShaderPresets(recipe.style)[presetIndex];
  if (!preset) return {};
  const p = preset.params;
  const update = commonPresetUpdate(recipe, presetIndex, p);
  const directIntensity = finite(p.intensity);
  const directContrast = finite(p.contrast);
  const softness = finite(p.softness);
  if (directIntensity !== undefined) update.intensity = clamp01(directIntensity);
  if (directContrast !== undefined) update.contrast = clamp01(directContrast);
  if (softness !== undefined) update.smoothBlend = softness >= 0.5;

  const set = (field: keyof Pick<Recipe, "intensity" | "warp" | "contrast" | "grain" | "drift">, value: number | undefined) => {
    if (value !== undefined) update[field] = clamp01(value);
  };

  switch (recipe.style) {
    case 14: set("warp", finite(p.distortion)); set("grain", finite(p.grainOverlay)); break;
    case 15: set("warp", finite(p.waveX) !== undefined ? finite(p.waveX)! / 0.6 : undefined); set("grain", finite(p.grainOverlay)); break;
    case 16: set("warp", finite(p.distortion)); set("grain", finite(p.grainOverlay)); break;
    case 17: set("warp", finite(p.size) !== undefined ? (finite(p.size)! - 1) / 4 : undefined); break;
    case 18: set("warp", finite(p.intensity)); set("grain", finite(p.noise)); break;
    case 19: set("warp", finite(p.spreading) !== undefined ? finite(p.spreading)! / 0.7 : undefined); set("intensity", finite(p.size) !== undefined ? (finite(p.size)! - 0.3) / 0.5 : undefined); break;
    case 20: set("intensity", finite(p.dotSize) !== undefined ? (finite(p.dotSize)! - 4) / 12 : undefined); set("warp", finite(p.sizeRange) !== undefined ? finite(p.sizeRange)! / 0.6 : undefined); set("contrast", finite(p.opacityRange) !== undefined ? finite(p.opacityRange)! / 0.4 : undefined); break;
    case 21: set("warp", finite(p.distortion)); set("drift", finite(p.swirlIterations) !== undefined ? (finite(p.swirlIterations)! - 2) / 10 : undefined); break;
    case 22: set("warp", finite(p.distortion)); set("grain", finite(p.noise)); break;
    case 23: set("warp", finite(p.twist) !== undefined ? finite(p.twist)! / 0.8 : undefined); set("grain", finite(p.noise)); set("drift", finite(p.bandCount) !== undefined ? (finite(p.bandCount)! - 3) / 8 : undefined); break;
    case 24: set("intensity", finite(p.amplitude) !== undefined ? finite(p.amplitude)! / 0.8 : undefined); set("warp", finite(p.frequency) !== undefined ? finite(p.frequency)! - 0.5 : undefined); set("drift", finite(p.spacing) !== undefined ? finite(p.spacing)! - 0.5 : undefined); break;
    case 25: set("intensity", finite(p.brightness) !== undefined ? (finite(p.brightness)! - 0.35) / 0.65 : undefined); set("contrast", finite(p.contrast) !== undefined ? (finite(p.contrast)! - 0.2) / 0.8 : undefined); break;
    case 26: set("intensity", finite(p.proportion) !== undefined ? (finite(p.proportion)! - 0.35) / 0.3 : undefined); set("warp", finite(p.lacunarity) !== undefined ? (finite(p.lacunarity)! - 1.5) / 5 : undefined); set("contrast", finite(p.persistence) !== undefined ? (finite(p.persistence)! - 0.35) / 0.55 : undefined); break;
    case 28: set("warp", finite(p.distortion) !== undefined ? finite(p.distortion)! * 2 : undefined); set("intensity", finite(p.glow) !== undefined ? finite(p.glow)! / 0.8 : undefined); break;
    case 29: set("contrast", finite(p.bloom)); set("grain", finite(p.smoke) !== undefined ? finite(p.smoke)! / 2 : undefined); break;
    case 30: set("intensity", finite(p.size) !== undefined ? (finite(p.size)! - 0.2) / 0.55 : undefined); set("warp", finite(p.count) !== undefined ? (finite(p.count)! - 4) / 12 : undefined); break;
    case 31: set("drift", finite(p.density) !== undefined ? (finite(p.density)! - 1) / 3 : undefined); set("grain", finite(p.blur) !== undefined ? finite(p.blur)! / 2 : undefined); break;
    case 32: set("warp", finite(p.noiseScale) !== undefined ? (finite(p.noiseScale)! - 0.5) / 2 : undefined); set("intensity", finite(p.thickness) !== undefined ? (finite(p.thickness)! - 0.15) / 0.35 : undefined); set("contrast", finite(p.radius) !== undefined ? (finite(p.radius)! - 0.3) / 0.4 : undefined); break;
    case 33: set("contrast", finite(p.bloom)); set("warp", finite(p.density) !== undefined ? (finite(p.density)! - 0.3) / 0.5 : undefined); set("grain", finite(p.spotty) !== undefined ? finite(p.spotty)! / 2 : undefined); break;
  }
  return update;
}

export function applyPaperMediaPreset(recipe: Recipe, presetIndex: number): Partial<Recipe> {
  const preset = getPaperMediaPresets(recipe.mediaFilter)[presetIndex];
  if (!preset) return {};
  const p = preset.params;
  const update = commonPresetUpdate(recipe, presetIndex, p);
  const mappings: Array<[keyof Pick<Recipe, "intensity" | "warp" | "contrast" | "grain" | "drift" | "blur">, string, (value: number) => number]> = [
    ["intensity", "intensity", (v) => v],
    ["intensity", "highlights", (v) => v],
    ["warp", "waves", (v) => v],
    ["warp", "distortion", (v) => v],
    ["contrast", "edges", (v) => v],
    ["contrast", "contrast", (v) => v],
    ["drift", "layering", (v) => v],
    ["drift", "stretch", (v) => v],
    ["grain", "roughness", (v) => v / 8],
    ["grain", "grainOverlay", (v) => v / 2],
    ["blur", "blur", (v) => v * 20],
  ];
  for (const [field, key, convert] of mappings) {
    const value = finite(p[key]);
    if (value !== undefined) {
      const converted = convert(value);
      update[field] = field === "blur" ? Math.max(0, Math.min(20, converted)) : clamp01(converted);
    }
  }
  const soft = finite(p.soft);
  if (soft !== undefined) update.smoothBlend = soft >= 0.5;
  return update;
}

const passthroughKeys = new Set(["shape", "type", "grid", "aspectRatio", "distortionShape"]);

function presetPassthrough(preset: PaperSurfacePreset | undefined) {
  if (!preset) return {};
  return Object.fromEntries(Object.entries(preset.params).filter(([key]) => passthroughKeys.has(key)));
}

export function paperShaderPresetProps(style: number, presetIndex: number) {
  return presetPassthrough(getPaperShaderPresets(style)[presetIndex]);
}

export function paperMediaPresetProps(filter: MediaFilterId, presetIndex: number) {
  return presetPassthrough(getPaperMediaPresets(filter)[presetIndex]);
}
