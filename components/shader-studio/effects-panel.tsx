import { ArrowDown, ArrowUp, ChevronDown, Eye, EyeOff, GripVertical, Info, Plus, Shuffle, Trash2, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type DragEvent } from "react";
import { effectDefaults, effectKinds, MAX_SHADER_EFFECTS, randomizeShaderEffect, shaderEffects, type EffectKind, type ShaderEffect } from "./shader-effects";
import { Slider } from "./slider";

export function EffectsPanel({ effects, source, onChange, onUseShader }: {
  effects: ShaderEffect[];
  source: "shader" | "other";
  onChange: (effects: ShaderEffect[]) => void;
  onUseShader: () => void;
}) {
  const [pickerShown, setPickerShown] = useState<boolean | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [dragged, setDragged] = useState<string | null>(null);
  const selected = effects.find(({ id }) => id === selectedId) ?? effects[effects.length - 1];
  const pickerOpen = pickerShown ?? effects.length === 0;
  const full = effects.length >= MAX_SHADER_EFFECTS;
  const prefix = useId();
  const addButton = useRef<HTMLButtonElement>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const pendingFocus = useRef<string | null>(null);

  useEffect(() => {
    const id = pendingFocus.current;
    if (!id) return;
    pendingFocus.current = null;
    if (id === "library") addButton.current?.focus();
    else triggers.current.get(id)?.focus();
  }, [effects]);

  function add(kind: EffectKind) {
    if (full) return;
    const id = crypto.randomUUID();
    onChange([...effects, { id, kind, enabled: true, values: effectDefaults(kind) }]);
    setPickerShown(false);
    pendingFocus.current = id;
    setSelectedId(id);
    setCollapsed(false);
  }

  function update(id: string, apply: (effect: ShaderEffect) => ShaderEffect) {
    onChange(effects.map((effect) => effect.id === id ? apply(effect) : effect));
  }

  function move(from: number, to: number) {
    if (from < 0 || from === to || to < 0 || to >= effects.length) return;
    const next = [...effects];
    const [effect] = next.splice(from, 1);
    next.splice(to, 0, effect);
    onChange(next);
  }

  function drop(event: DragEvent<HTMLElement>, to: number) {
    if (!dragged) return;
    event.preventDefault();
    move(effects.findIndex(({ id }) => id === dragged), to);
    setDragged(null);
  }

  function remove(id: string) {
    const next = effects.filter((effect) => effect.id !== id);
    onChange(next);
    const nearest = next[Math.min(effects.findIndex((effect) => effect.id === id), next.length - 1)];
    setSelectedId(nearest?.id ?? null);
    pendingFocus.current = nearest?.id ?? "library";
    setCollapsed(false);
    if (!next.length) setPickerShown(true);
  }

  return (
    <section className="visuals-accordion effects-inspector scroll-fade scroll-fade-y scroll-fade-6 no-scrollbar" aria-label="Shader effects">
      {source !== "shader" && (
        <div className="callout effects-compatibility">
          <Info aria-hidden="true" />
          <div>
            <strong>Effects layer onto a shader</strong>
            <p>Your current Media or ASCII look stays in its own editor. Switch back to your shader to edit its effects.</p>
            <button className="button compact ghost" type="button" onClick={onUseShader}>Back to shader preview</button>
          </div>
        </div>
      )}
      <div className="effects-toolbar">
        <div><h3 className="section-label">Stack</h3><p className="helper">{effects.length}/{MAX_SHADER_EFFECTS} · Applied top to bottom</p></div>
        {source === "shader" && (
          <button ref={addButton} className="button compact ghost" type="button" disabled={full} aria-expanded={pickerOpen && !full} aria-controls={`${prefix}-library`} onClick={() => setPickerShown(!pickerOpen)}>
            {pickerOpen && !full ? <X aria-hidden="true" /> : <Plus aria-hidden="true" />}
            {pickerOpen && !full ? "Close library" : "Add effect"}
          </button>
        )}
      </div>
      {full && source === "shader" && <p className="helper effects-limit">Remove a layer to add another effect.</p>}
      {!effects.length && !pickerOpen && source === "shader" && <p className="helper">Pick an effect to change the output of the shader.</p>}
      {pickerOpen && !full && source === "shader" && (
        <section className="panel-content preset-group effects-library" id={`${prefix}-library`} aria-label="Effect library">
          <h3>Effect library</h3>
          <div className="preset-grid">
            {effectKinds.map((kind) => {
              const { name, description } = shaderEffects[kind];
              return (
                <button key={kind} type="button" className="preset-card media-filter-card" aria-label={`Add ${name}`} title={description} onClick={() => add(kind)}>
                  <img src={`/effect-previews/${kind}.webp`} alt="" className="shader-thumbnail media-thumbnail" decoding="async" />
                  <span>{name}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}
      {effects.length > 0 && <ol className="effects-layer-list" aria-label="Effect rendering order">
        {effects.map((effect, index) => {
          const config = shaderEffects[effect.kind];
          const open = source === "shader" && !collapsed && selected?.id === effect.id;
          const controlId = `${prefix}-layer-${index}`;
          return (
            <li key={effect.id} className={`bg-accordion effects-layer ${open ? "open" : "collapsed"}${effect.enabled && source === "shader" ? "" : " effects-layer-off"}`} onDragOver={(event) => { if (dragged) { event.preventDefault(); event.dataTransfer.dropEffect = "move"; } }} onDrop={(event) => drop(event, index)}>
              <div className="effects-layer-row">
                <span className="effects-grip" aria-hidden="true" draggable={source === "shader" && effects.length > 1} onDragStart={(event) => { event.dataTransfer.effectAllowed = "move"; event.dataTransfer.setData("text/plain", effect.id); setDragged(effect.id); }} onDragEnd={() => setDragged(null)}><GripVertical /></span>
                <button ref={(node) => { if (node) triggers.current.set(effect.id, node); else triggers.current.delete(effect.id); }} className={`bg-accordion-trigger${open ? " active" : ""}`} type="button" disabled={source !== "shader"} aria-expanded={open} aria-controls={controlId} onClick={() => { setSelectedId(effect.id); setCollapsed(open); }}>
                  <span className="bg-accordion-preview" aria-hidden="true"><span className="style-chip"><img src={`/effect-previews/${effect.kind}.webp`} className="shader-thumbnail" alt="" /></span></span>
                  <span className="bg-accordion-copy"><strong>{config.name}</strong><span className="bg-accordion-summary">{source !== "shader" ? "Paused" : effect.enabled ? `Layer ${index + 1}` : "Bypassed"}</span></span>
                  <ChevronDown className="bg-accordion-chevron" aria-hidden="true" />
                </button>
                <button className="icon-button ghost" type="button" title={effect.enabled ? "Bypass effect" : "Enable effect"} aria-label={`${effect.enabled ? "Bypass" : "Enable"} ${config.name}, layer ${index + 1}`} disabled={source !== "shader"} onClick={() => update(effect.id, (current) => ({ ...current, enabled: !current.enabled }))}>{effect.enabled ? <Eye /> : <EyeOff />}</button>
              </div>
              <div id={controlId} hidden={!open} className="effects-layer-settings">
                {open && <>
                  <p className="helper">{config.description}</p>
                  <div className="effects-selected-actions">
                    <button type="button" className="button compact ghost" aria-label={`Randomize ${config.name} only`} title="Only changes this layer’s controls" onClick={() => update(effect.id, (current) => ({ ...current, values: randomizeShaderEffect(current) }))}><Shuffle aria-hidden="true" /> Randomize effect</button>
                    <div className="effects-order-actions" aria-label="Reorder effect">
                      <button type="button" className="icon-button ghost" title="Move up" aria-label={`Move ${config.name} up`} disabled={index === 0} onClick={() => move(index, index - 1)}><ArrowUp /></button>
                      <button type="button" className="icon-button ghost" title="Move down" aria-label={`Move ${config.name} down`} disabled={index === effects.length - 1} onClick={() => move(index, index + 1)}><ArrowDown /></button>
                    </div>
                  </div>
                  {config.controls.map(({ key, label, min, max, step, unit, options }) => {
                    const value = effect.values[key] ?? effectDefaults(effect.kind)[key];
                    const set = (nextValue: number) => update(effect.id, (current) => ({ ...current, values: { ...current.values, [key]: nextValue } }));
                    return options ? (
                      <label key={key} className="effects-option-select">
                        <span className="section-label">{label}</span>
                        <select className="ascii-select" value={value} onChange={(event) => set(Number(event.target.value))}>
                          {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                        </select>
                      </label>
                    ) : <Slider key={key} label={label} min={min} max={max} step={step} unit={unit} value={value} onChange={set} />;
                  })}
                  <button className="button compact ghost effects-remove" type="button" aria-label={`Remove ${config.name}`} onClick={() => remove(effect.id)}><Trash2 aria-hidden="true" /> Remove</button>
                </>}
              </div>
            </li>
          );
        })}
      </ol>}
    </section>
  );
}
