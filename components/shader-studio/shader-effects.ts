export type EffectKind = "ascii" | "glass" | "bloom" | "halftone" | "contours" | "prism" | "gradient";
export type ShaderEffect = {
  id: string;
  kind: EffectKind;
  enabled: boolean;
  values: Record<string, number>;
};

export type EffectControl = {
  key: string;
  label: string;
  default: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: { label: string; value: number }[];
  random?: readonly [number, number];
};

const options = (...labels: string[]) => labels.map((label, value) => ({ label, value }));

export const MAX_SHADER_EFFECTS = 3;
export const shaderEffects: Record<EffectKind, { name: string; description: string; controls: EffectControl[] }> = {
  ascii: {
    name: "ASCII",
    description: "Turn the moving shader into live type.",
    controls: [
      { key: "glyphs", label: "Glyph set", default: 0, options: options("Classic", "Terminal", "Blocks", "Braille", "Marks", "Minimal") },
      { key: "size", label: "Cell size", default: 12, min: 5, max: 30, step: 1, unit: "px", random: [8, 18] },
      { key: "tracking", label: "Tracking", default: .34, random: [.19, .52] },
      { key: "contrast", label: "Contrast", default: .53, random: [.4, .7] },
      { key: "exposure", label: "Exposure", default: .5, random: [.37, .65] },
      { key: "invert", label: "Invert", default: 0, options: options("Off", "On") },
      { key: "ink", label: "Glyph color", default: 0, options: options("Ice", "Phosphor", "Amber", "Blush", "Ink") },
      { key: "color", label: "Source color", default: .75, random: [.2, .85] },
      { key: "paper", label: "Background", default: 0, options: options("Ink", "Slate", "Espresso", "Ivory") },
    ],
  },
  glass: {
    name: "Fluted Glass",
    description: "Bend the image through repeating glass ribs.",
    controls: [
      { key: "spacing", label: "Rib spacing", default: 25, min: 6, max: 80, step: 1, unit: "px", random: [14, 42] },
      { key: "bend", label: "Refraction", default: .72, random: [.48, .92] },
      { key: "angle", label: "Angle", default: 0, min: -180, max: 180, step: 1, unit: "°", random: [-42, 42] },
      { key: "highlight", label: "Highlights", default: .42, random: [.24, .66] },
    ],
  },
  bloom: {
    name: "Bloom",
    description: "Let highlights spill into surrounding color.",
    controls: [
      { key: "threshold", label: "Threshold", default: .58, random: [.4, .68] },
      { key: "radius", label: "Radius", default: .38, random: [.24, .65] },
      { key: "strength", label: "Intensity", default: .45, random: [.3, .72] },
    ],
  },
  halftone: {
    name: "Halftone",
    description: "Print the shader as a screen of ink dots.",
    controls: [
      { key: "size", label: "Dot size", default: 9, min: 3, max: 32, step: 1, unit: "px", random: [5, 16] },
      { key: "angle", label: "Angle", default: 30, min: 0, max: 180, step: 1, unit: "°", random: [10, 75] },
      { key: "contrast", label: "Contrast", default: .52, random: [.37, .71] },
    ],
  },
  contours: {
    name: "Ink Contours",
    description: "Trace moving forms in lines of ink.",
    controls: [
      { key: "levels", label: "Contour count", default: 8, min: 2, max: 18, step: 1, unit: "", random: [4, 13] },
      { key: "width", label: "Line weight", default: .29, random: [.17, .5] },
      { key: "paper", label: "Paper mix", default: .65, random: [.38, .85] },
      { key: "ink", label: "Ink", default: 0, options: options("Carbon", "Indigo", "Oxblood") },
    ],
  },
  prism: {
    name: "Prism Edges",
    description: "Split moving edges into a spectral fringe.",
    controls: [
      { key: "split", label: "Separation", default: 7, min: 1, max: 25, step: 1, unit: "px", random: [4, 16] },
      { key: "angle", label: "Angle", default: 15, min: -180, max: 180, step: 1, unit: "°", random: [-75, 85] },
      { key: "strength", label: "Intensity", default: .78, random: [.53, .95] },
    ],
  },
  gradient: {
    name: "Gradient Map",
    description: "Recolor shadows, midtones, and highlights.",
    controls: [
      { key: "palette", label: "Palette", default: 0, options: options("Midnight", "Risograph", "Heat", "Porcelain", "Verdigris") },
      { key: "bias", label: "Tonal bias", default: .5, random: [.33, .68] },
      { key: "amount", label: "Mix", default: 1, random: [.68, 1] },
    ],
  },
};

export const effectKinds = Object.keys(shaderEffects) as EffectKind[];
export const effectDefaults = (kind: EffectKind) => Object.fromEntries(shaderEffects[kind].controls.map((control) => [control.key, control.default]));

/** Generate replacement values only: identity, position, and bypass state stay unchanged. */
export function randomizeShaderEffect(effect: ShaderEffect, random = Math.random): Record<string, number> {
  const safeRandom = () => Math.max(0, Math.min(.999999, random()));
  const values = Object.fromEntries(shaderEffects[effect.kind].controls.map((control) => {
    if (control.options) {
      // Keep inversion explicitly under the user's control, rather than confusing it with styling.
      if (control.key === "invert") return [control.key, effect.values[control.key] ?? control.default];
      return [control.key, control.options[Math.floor(safeRandom() * control.options.length)].value];
    }
    const [min, max] = control.random ?? [control.min ?? 0, control.max ?? 1];
    const step = control.step ?? .01;
    const slots = Math.floor((max - min) / step + 1e-6);
    return [control.key, Number((min + Math.floor(safeRandom() * (slots + 1)) * step).toFixed(4))];
  }));
  // Keep deliberate ink/paper polarity readable.
  if (effect.kind === "ascii" && values.paper === 3) values.ink = 4;
  if (effect.kind === "ascii" && values.paper !== 3 && values.ink === 4) values.ink = 0;
  return values;
}

export function normalizeShaderEffects(input: unknown): ShaderEffect[] {
  if (!Array.isArray(input)) return [];
  const ids = new Set<string>();
  return input.flatMap((item: unknown, index) => {
    if (!item || typeof item !== "object") return [];
    const { kind, enabled, values, id } = item as Partial<ShaderEffect>;
    if (!kind || !effectKinds.includes(kind)) return [];
    let key = typeof id === "string" && id && id.length < 100 ? id : `effect-${index}`;
    while (ids.has(key)) key += "-";
    ids.add(key);
    return [{
      id: key, kind, enabled: enabled !== false,
      values: Object.fromEntries(shaderEffects[kind].controls.map((control) => {
        const v = values?.[control.key];
        if (typeof v !== "number" || !Number.isFinite(v)) return [control.key, control.default];
        if (control.options) return [control.key, control.options.some(({ value }) => value === v) ? v : control.default];
        return [control.key, Math.max(control.min ?? 0, Math.min(control.max ?? 1, v))];
      })),
    }];
  }).slice(0, MAX_SHADER_EFFECTS);
}
