import { ArrowDown, ArrowUp, ChevronDown, CircleDot, Droplets, Eye, EyeOff, GripVertical, Layers3, Plus, Sparkles, TextCursor, Trash2, X } from "lucide-react";
import { useState, type DragEvent } from "react";
import { effectDefaults, effectKinds, MAX_SHADER_EFFECTS, shaderEffects, type EffectKind, type ShaderEffect } from "./shader-effects";
import { Slider } from "./slider";

const icons = { ascii: TextCursor, glass: Droplets, bloom: Sparkles, halftone: CircleDot };

export function EffectsPanel({ effects, supported, onChange }: {
  effects: ShaderEffect[];
  supported: boolean;
  onChange: (effects: ShaderEffect[]) => void;
}) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [dragged, setDragged] = useState<string | null>(null);
  const full = effects.length >= MAX_SHADER_EFFECTS;
  const add = (kind: EffectKind) => {
    const id = crypto.randomUUID();
    onChange([...effects, { id, kind, enabled: true, values: effectDefaults(kind) }]);
    setPickerOpen(false);
    setExpanded(id);
  };
  const update = (id: string, apply: (effect: ShaderEffect) => ShaderEffect) => {
    onChange(effects.map((effect) => effect.id === id ? apply(effect) : effect));
  };
  const move = (from: number, to: number) => {
    if (from < 0 || from === to || to < 0 || to >= effects.length) return;
    const next = [...effects];
    const [effect] = next.splice(from, 1);
    next.splice(to, 0, effect);
    onChange(next);
  };
  const drop = (event: DragEvent<HTMLElement>, to: number) => {
    if (!dragged) return;
    event.preventDefault();
    move(effects.findIndex(({ id }) => id === dragged), to);
    setDragged(null);
  };
  return (
    <section className="shader-effects" aria-labelledby="shader-effects-title">
      <div className="shader-effects-heading">
        <div><span className="shader-step">02 / FINISH</span><h3 id="shader-effects-title"><Layers3 aria-hidden="true" /> Effects</h3></div>
        <button className="shader-effect-add" type="button" disabled={!supported || full} onClick={() => setPickerOpen(!pickerOpen)} aria-expanded={supported && !full && pickerOpen}>
          {pickerOpen && supported && !full ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />} {pickerOpen && supported && !full ? "Close" : "Add effect"}
        </button>
      </div>
      {!supported ? <p className="shader-effects-help">Switch to a native shader to use effects.{effects.length > 0 && " Your stack is saved and will resume when you switch back."}</p> : <>
        {pickerOpen && !full && <div className="shader-effect-picker" aria-label="Effect library">
          {effectKinds.map((kind) => {
            const Icon = icons[kind];
            return <button key={kind} type="button" className={`shader-effect-option effect-${kind}`} onClick={() => add(kind)}>
              <span className="shader-effect-icon"><Icon aria-hidden="true" /></span>
              <span><strong>{shaderEffects[kind].name}</strong><small>{shaderEffects[kind].description}</small></span>
              <Plus className="shader-effect-option-plus" aria-hidden="true" />
            </button>;
          })}
        </div>}
        {effects.length === 0 && !pickerOpen && <p className="shader-effects-help shader-effects-empty">Give the base a finish. Turn it into type, glass, light, or ink.</p>}
        {effects.length > 0 && <>
          <p className="shader-effects-help">{full ? "Five effects per stack. Remove one to add another." : "Applied from top to bottom."}</p>
          <ol className="shader-effects-list" aria-label="Effect rendering order">
            {effects.map((effect, index) => {
              const Icon = icons[effect.kind];
              const config = shaderEffects[effect.kind];
              const open = expanded === effect.id;
              return <li key={effect.id} className={`shader-effect-card effect-${effect.kind}${effect.enabled ? "" : " is-off"}${open ? " is-open" : ""}`} onDragOver={(event) => { if (dragged) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } }} onDrop={(event) => drop(event, index)}>
                <div className="shader-effect-row">
                  <span className="shader-effect-grip" aria-hidden="true" draggable={effects.length > 1} onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", effect.id); setDragged(effect.id); }} onDragEnd={() => setDragged(null)}><GripVertical /></span>
                  <button type="button" className="shader-effect-disclose" aria-controls={`effect-${effect.id}`} aria-expanded={open} onClick={() => setExpanded(open ? null : effect.id)}>
                    <span className="shader-effect-icon"><Icon aria-hidden="true" /></span>
                    <span>{config.name}</span><ChevronDown className="shader-effect-chevron" aria-hidden="true" />
                  </button>
                  <button className="shader-effect-icon-button" type="button" title={effect.enabled ? "Disable effect" : "Enable effect"} aria-label={`Enable ${config.name} (effect ${index + 1})`} aria-pressed={effect.enabled} onClick={() => update(effect.id, (current) => ({ ...current, enabled: !current.enabled }))}>{effect.enabled ? <Eye /> : <EyeOff />}</button>
                </div>
                {open && <div id={`effect-${effect.id}`} className="shader-effect-settings">
                  {config.controls.map(({ key, label, min, max, step, unit }) => (
                    <Slider key={key} label={label} min={min} max={max} step={step} unit={unit} value={effect.values[key]} onChange={(value) => update(effect.id, (current) => ({ ...current, values: { ...current.values, [key]: value } }))} />
                  ))}
                  <div className="shader-effect-actions">
                    <button type="button" className="shader-effect-icon-button" title="Move up" aria-label={`Move ${config.name} up`} disabled={index === 0} onClick={() => move(index, index - 1)}><ArrowUp /></button>
                    <button type="button" className="shader-effect-icon-button" title="Move down" aria-label={`Move ${config.name} down`} disabled={index === effects.length - 1} onClick={() => move(index, index + 1)}><ArrowDown /></button>
                    <button type="button" className="shader-effect-remove" onClick={() => { onChange(effects.filter(({ id }) => id !== effect.id)); setExpanded(null); }}><Trash2 aria-hidden="true" /> Remove</button>
                  </div>
                </div>}
              </li>;
            })}
          </ol>
        </>}
      </>}
    </section>
  );
}
