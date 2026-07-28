import { RefreshCcw, WandSparkles } from "lucide-react";
import { defaultRecipe, presetSettings, styleNames } from "./canvas";
import { applyPaperShaderPreset, getPaperShaderPresets } from "./paper-surface-presets";
import { Slider } from "./slider";
import type { Recipe } from "./types";

export function PaperSurfacePanel({ recipe, onChange }: { recipe: Recipe; onChange: (update: Partial<Recipe>) => void }) {
  const presets = getPaperShaderPresets(recipe.style);
  const defaults = presetSettings[recipe.style] ?? defaultRecipe;

  return (
    <div className="panel-content">
      <p className="helper">Start with a material-specific Paper preset, then fine-tune the surface below.</p>
      <div className="media-surface-filter-tag">{styleNames[recipe.style] ?? "Paper shader"}</div>
      <section className="surface-presets" aria-label={`${styleNames[recipe.style] ?? "Paper"} surface presets`}>
        <h3>Presets</h3>
        <div className="surface-preset-grid">
          {presets.map((preset, index) => (
            <button
              key={preset.name}
              type="button"
              className={recipe.paperPreset === index ? "selected" : ""}
              onClick={() => onChange(applyPaperShaderPreset(recipe, index))}
              aria-pressed={recipe.paperPreset === index}
            >
              {preset.name}
            </button>
          ))}
        </div>
      </section>
      <Slider label="Intensity" value={recipe.intensity} onChange={(intensity) => onChange({ intensity })} />
      <Slider label="Zoom" value={recipe.zoom} min={.5} max={2} unit="×" onChange={(zoom) => onChange({ zoom })} />
      <Slider label="Warp" value={recipe.warp} onChange={(warp) => onChange({ warp })} />
      <Slider label="Contrast" value={recipe.contrast} onChange={(contrast) => onChange({ contrast })} />
      <Slider label="Grain" value={recipe.grain} max={.12} onChange={(grain) => onChange({ grain })} />
      <Slider label="Blur" value={recipe.blur ?? 0} max={20} step={.25} unit="px" onChange={(blur) => onChange({ blur })} />
      <section className="control-section">
        <h3>Frame</h3>
        <Slider label="Rotate" value={recipe.rotate} min={-3.14} max={3.14} step={.01} unit=" rad" onChange={(rotate) => onChange({ rotate })} />
        <Slider label="Offset X" value={recipe.offsetX} min={-1} max={1} onChange={(offsetX) => onChange({ offsetX })} />
        <Slider label="Offset Y" value={recipe.offsetY} min={-1} max={1} onChange={(offsetY) => onChange({ offsetY })} />
      </section>
      <section className="control-section">
        <h3>Character</h3>
        <div className="button-pair">
          <button className="button ghost" type="button" onClick={() => onChange({ seed: Math.floor(Math.random() * 100000) })}><WandSparkles /> Reseed</button>
          <button className="button ghost" type="button" onClick={() => onChange({
            intensity: defaults.intensity ?? defaultRecipe.intensity,
            zoom: defaults.zoom ?? defaultRecipe.zoom,
            warp: defaults.warp ?? defaultRecipe.warp,
            contrast: defaults.contrast ?? defaultRecipe.contrast,
            grain: defaults.grain ?? defaultRecipe.grain,
            blur: 0,
            rotate: 0,
            offsetX: 0,
            offsetY: 0,
            seed: defaultRecipe.seed,
            paperPreset: 0,
          })}><RefreshCcw /> Reset</button>
        </div>
      </section>
    </div>
  );
}
