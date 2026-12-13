import type { Recipe } from "./types";
import { hexToRgb, isPaperStyle, paperEffectsStyle, paperProps, paperShaderNames } from "./canvas";
import { createCanvasEffectCompositor, createShaderEffectsRenderer, shaderEffectsRendererSource } from "./shader-effects-render";

export function slugifyRecipeName(name: string) {
  return name.toLowerCase().replaceAll(" ", "-").replace(/[^a-z0-9-_]/g, "") || "shader";
}

export function canvasToPngBlob(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error("Could not encode PNG"));
    }, "image/png");
  });
}

export function scaleCanvasToPngBlob(source: HTMLCanvasElement, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Could not create export canvas");
  context.drawImage(source, 0, 0, width, height);
  return canvasToPngBlob(canvas);
}

// Keep this function self-contained: the React export embeds the same runtime.
function createNativeRendererCore(recipe: Recipe, canvas: HTMLCanvasElement, toRgb: typeof hexToRgb, postProcess: typeof createShaderEffectsRenderer, synchronized: boolean) {
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true });
  if (!gl) throw new Error("WebGL is unavailable in this browser");
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) || "Shader compile failed");
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, "attribute vec2 position; void main(){gl_Position=vec4(position,0.,1.);}");
  const fragment = compile(gl.FRAGMENT_SHADER, recipe.glsl);
  const program = gl.createProgram()!;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "Shader link failed");
  const position = gl.createBuffer()!;
  gl.bindBuffer(gl.ARRAY_BUFFER, position);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);
  const effects = (recipe.effects ?? []).filter(({ enabled }) => enabled);
  const pipeline = effects.length ? postProcess(gl, position) : null;
  const uniforms = Object.fromEntries(["u_resolution", "u_time", "u_pointer", "u_velocity", "u_colors", "u_style", "u_intensity", "u_zoom", "u_warp", "u_contrast", "u_speed", "u_drift", "u_animate", "u_reverse", "u_rotate", "u_seed", "u_smooth_blend", "u_grain", "u_offset", "u_cursor_on", "u_cursor_effect", "u_cursor_strength", "u_cursor_radius"].map((name) => [name, gl.getUniformLocation(program, name)]));
  const attribute = gl.getAttribLocation(program, "position");
  const colors = [...recipe.palette];
  while (colors.length < 8) colors.push(colors.at(-1) || "#000000");
  const rgb = colors.slice(0, 8).map(toRgb).flat();
  const render = (time: number, density?: number) => {
    const { width, height } = canvas;
    pipeline?.begin(width, height);
    gl.bindBuffer(gl.ARRAY_BUFFER, position);
    gl.viewport(0, 0, width, height);
    gl.useProgram(program);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
    const set1 = (name: string, value: number) => gl.uniform1f(uniforms[name], value);
    gl.uniform2f(uniforms.u_resolution, width, height);
    set1("u_time", time);
    gl.uniform2f(uniforms.u_pointer, .5, .5);
    gl.uniform2f(uniforms.u_velocity, 0, 0);
    gl.uniform3fv(uniforms.u_colors, rgb);
    set1("u_style", recipe.style);
    set1("u_intensity", recipe.intensity);
    set1("u_zoom", recipe.zoom);
    set1("u_warp", recipe.warp);
    set1("u_contrast", recipe.contrast);
    set1("u_speed", recipe.speed);
    set1("u_drift", recipe.drift);
    set1("u_animate", recipe.animate ? 1 : 0);
    set1("u_reverse", recipe.reverse ? 1 : 0);
    set1("u_rotate", recipe.rotate);
    set1("u_seed", recipe.seed);
    set1("u_smooth_blend", recipe.smoothBlend ? 1 : 0);
    set1("u_grain", recipe.grain);
    gl.uniform2f(uniforms.u_offset, recipe.offsetX, recipe.offsetY);
    set1("u_cursor_on", 0);
    set1("u_cursor_effect", 0);
    set1("u_cursor_strength", 0);
    set1("u_cursor_radius", 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    pipeline?.finish(effects, width, height, density ?? Math.max(1, height / 1080));
    if (synchronized) gl.finish();
  };
  return {
    render,
    dispose() { pipeline?.dispose(); gl.deleteBuffer(position); gl.deleteProgram(program); },
  };
}

export function createNativeExportRenderer(recipe: Recipe, canvas: HTMLCanvasElement) {
  return createNativeRendererCore(recipe, canvas, hexToRgb, createShaderEffectsRenderer, true);
}

export function createPaperEffectsCompositor(canvas: HTMLCanvasElement, recipe: Recipe) {
  const compositor = createCanvasEffectCompositor(canvas);
  const effects = (recipe.effects ?? []).filter(({ enabled }) => enabled);
  const style = paperEffectsStyle(recipe);
  return {
    render(source: HTMLCanvasElement, density = 1) { compositor.render(source, effects, density, style); },
    dispose: compositor.dispose,
  };
}

function buildPaperStackReactExport(recipe: Recipe) {
  const component = paperShaderNames[recipe.style];
  return `"use client";

import { useEffect, useRef, useState } from "react";
import { ${component} as PaperBase } from "@paper-design/shaders-react";

// Generated by Shader Studio. Place inside a container with a height.
export const shaderRecipe = ${JSON.stringify({
    paperProps: paperProps(recipe, false),
    style: paperEffectsStyle(recipe),
    effects: (recipe.effects ?? []).filter(({ enabled }) => enabled),
  }, null, 2)};
${shaderEffectsRendererSource(true)}
const captureContext = { preserveDrawingBuffer: true };

export default function ShaderBackground({ className }) {
  const paper = useRef(null);
  const output = useRef(null);
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const preference = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(preference.matches);
    update();
    preference.addEventListener("change", update);
    return () => preference.removeEventListener("change", update);
  }, []);
  const speed = reduced ? 0 : shaderRecipe.paperProps.speed;
  useEffect(() => {
    const canvas = output.current;
    if (!canvas || !paper.current) return;
    let compositor;
    try {
      compositor = createCanvasEffectCompositor(canvas, createShaderEffectsRenderer);
    } catch (error) {
      console.warn("Shader Studio:", error);
      return;
    }
    let frame = 0, settling = 2;
    const paint = () => {
      frame = 0;
      const source = paper.current?.querySelector("canvas");
      if (!source?.width) { frame = requestAnimationFrame(paint); return; }
      const w = canvas.clientWidth || 1;
      const h = canvas.clientHeight || 1;
      const density = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1920 * 1080 / (w * h)));
      const width = Math.max(1, Math.round(w * density));
      const height = Math.max(1, Math.round(h * density));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      try {
        compositor.render(source, shaderRecipe.effects, density, shaderRecipe.style);
      } catch (error) {
        console.warn("Shader Studio:", error);
        return;
      }
      settling -= 1;
      if (speed !== 0 || settling > 0) frame = requestAnimationFrame(paint);
    };
    const refresh = () => {
      settling = 2;
      if (!frame) frame = requestAnimationFrame(paint);
    };
    const observer = new ResizeObserver(refresh);
    observer.observe(canvas);
    refresh();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      compositor.dispose();
    };
  }, [speed]);
  return (
    <div className={className} aria-hidden="true" style={{ position: "relative", width: "100%", height: "100%" }}>
      <div ref={paper} style={{ position: "absolute", inset: 0, opacity: 0, pointerEvents: "none" }}>
        <PaperBase {...shaderRecipe.paperProps} speed={speed} width="100%" height="100%" webGlContextAttributes={captureContext} />
      </div>
      <canvas ref={output} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: "block" }} />
    </div>
  );
}
`;
}

export function buildStackReactExport(recipe: Recipe) {
  if (isPaperStyle(recipe.style)) return buildPaperStackReactExport(recipe);
  const { palette, glsl, effects, style, intensity, zoom, warp, contrast, speed, drift, animate, reverse, rotate, seed, smoothBlend, grain, offsetX, offsetY, blur } = recipe;
  const snapshot = { palette, glsl, effects, style, intensity, zoom, warp, contrast, speed, drift, animate, reverse, rotate, seed, smoothBlend, grain, offsetX, offsetY, blur };
  return `"use client";

import { useEffect, useRef } from "react";

// Generated by Shader Studio. Place inside a container with a height.
export const shaderRecipe = ${JSON.stringify(snapshot, null, 2)};
${shaderEffectsRendererSource()}
const toRgb = (${hexToRgb.toString()});
const createNativeRenderer = (${createNativeRendererCore.toString()});

export default function ShaderBackground({ className }) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let renderer;
    try {
      renderer = createNativeRenderer(shaderRecipe, canvas, toRgb, createShaderEffectsRenderer, false);
    } catch (error) {
      console.warn("Shader Studio:", error);
      return;
    }
    let frame = 0;
    const start = performance.now();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const paint = (now) => {
      const density = Math.min(devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * density));
      const height = Math.max(1, Math.round(canvas.clientHeight * density));
      if (canvas.width !== width) canvas.width = width;
      if (canvas.height !== height) canvas.height = height;
      renderer.render(shaderRecipe.animate && !motion.matches ? (now - start) / 1000 : 0, density);
    };
    const tick = (now) => { paint(now); frame = requestAnimationFrame(tick); };
    const update = () => {
      cancelAnimationFrame(frame);
      paint(performance.now());
      if (shaderRecipe.animate && !motion.matches) frame = requestAnimationFrame(tick);
    };
    const resize = new ResizeObserver(() => paint(performance.now()));
    resize.observe(canvas);
    motion.addEventListener("change", update);
    update();
    return () => {
      resize.disconnect();
      motion.removeEventListener("change", update);
      cancelAnimationFrame(frame);
      renderer.dispose();
    };
  }, []);
  return (
    <canvas ref={ref} className={className} aria-hidden="true" style={{
      display: "block", width: "100%", height: "100%",
      filter: shaderRecipe.blur ? "blur(" + shaderRecipe.blur + "px)" : undefined,
      transform: shaderRecipe.blur ? "scale(1.025)" : undefined,
    }} />
  );
}
`;
}

export function renderNativeRecipeToCanvas(recipe: Recipe, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const renderer = createNativeExportRenderer(recipe, canvas);
  try { renderer.render(0); } finally { renderer.dispose(); }
  return canvas;
}

export async function renderRecipeToPngBlob(recipe: Recipe, width: number, height: number, paperSource?: HTMLCanvasElement | null) {
  if (recipe.kind === "3d" || recipe.kind === "media" || recipe.kind === "ascii") {
    if (!paperSource) throw new Error("Shader preview is unavailable");
    return scaleCanvasToPngBlob(paperSource, width, height);
  }
  if (isPaperStyle(recipe.style)) {
    if (!paperSource) throw new Error("Shader preview is unavailable");
    return scaleCanvasToPngBlob(paperSource, width, height);
  }
  return canvasToPngBlob(renderNativeRecipeToCanvas(recipe, width, height));
}
