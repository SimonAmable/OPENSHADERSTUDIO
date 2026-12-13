export type EffectKind = "ascii" | "glass" | "bloom" | "halftone";
export type ShaderEffect = {
  id: string;
  kind: EffectKind;
  enabled: boolean;
  values: Record<string, number>;
};

type Control = { key: string; label: string; default: number; min?: number; max?: number; step?: number; unit?: string };
export const MAX_SHADER_EFFECTS = 5;
export const shaderEffects: Record<EffectKind, { name: string; description: string; controls: Control[] }> = {
  ascii: {
    name: "ASCII",
    description: "Translate light into a live grid of characters.",
    controls: [
      { key: "size", label: "Cell size", default: 12, min: 5, max: 30, step: 1, unit: "px" },
      { key: "contrast", label: "Contrast", default: .53 },
      { key: "color", label: "Source color", default: .75 },
    ],
  },
  glass: {
    name: "Frosted Glass",
    description: "Soften and refract the layer underneath.",
    controls: [
      { key: "blur", label: "Softness", default: .45 },
      { key: "bend", label: "Refraction", default: .48 },
      { key: "grain", label: "Frost", default: .22 },
    ],
  },
  bloom: {
    name: "Bloom",
    description: "Let highlights spill into surrounding color.",
    controls: [
      { key: "threshold", label: "Threshold", default: .58 },
      { key: "radius", label: "Radius", default: .38 },
      { key: "strength", label: "Intensity", default: .45 },
    ],
  },
  halftone: {
    name: "Halftone",
    description: "Print the shader as a screen of ink dots.",
    controls: [
      { key: "size", label: "Dot size", default: 9, min: 3, max: 32, step: 1, unit: "px" },
      { key: "angle", label: "Angle", default: 30, min: 0, max: 180, step: 1, unit: "°" },
      { key: "contrast", label: "Contrast", default: .52 },
    ],
  },
};

export const effectKinds = Object.keys(shaderEffects) as EffectKind[];
export const effectDefaults = (kind: EffectKind) => Object.fromEntries(shaderEffects[kind].controls.map((control) => [control.key, control.default]));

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
        return [control.key, typeof v === "number" && Number.isFinite(v) ? Math.max(control.min ?? 0, Math.min(control.max ?? 1, v)) : control.default];
      })),
    }];
  }).slice(0, MAX_SHADER_EFFECTS);
}
