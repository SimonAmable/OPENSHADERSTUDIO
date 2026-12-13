import type { ShaderEffect } from "./shader-effects";

const vertexSource = "attribute vec2 a_position; void main(){gl_Position=vec4(a_position,0.,1.);}";
const effectSource = `
precision highp float;
uniform sampler2D image, glyphs;
uniform vec2 resolution;
uniform vec3 params;
uniform float mode, density;
vec4 sampleImage(vec2 p){ return texture2D(image, clamp(p,vec2(0.0),vec2(1.0))); }
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 highlight(vec2 p){vec3 c=sampleImage(p).rgb;return c*smoothstep(params.x,min(params.x+.2,1.001),max(c.r,max(c.g,c.b)));}
float hash(vec2 x){return fract(sin(dot(x,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 px=gl_FragCoord.xy, uv=px/resolution;
  vec3 src=sampleImage(uv).rgb;
  if(mode<.5){
    vec2 cell=vec2(params.x*.64,params.x)*density;
    vec2 origin=floor(px/cell)*cell;
    vec3 c=sampleImage((origin+cell*.5)/resolution).rgb;
    float value=clamp((luma(c)-.5)*mix(.65,2.8,params.y)+.52,0.,.999);
    vec2 letter=fract(px/cell);
    float glyph=texture2D(glyphs,vec2((floor(value*12.)+letter.x)/12.,1.-letter.y)).a;
    vec3 ink=mix(vec3(.82,.91,1.),mix(c,vec3(1.),.2),params.z);
    gl_FragColor=vec4(mix(vec3(.018,.022,.032),ink,glyph),1.);
  }else if(mode<1.5){
    vec2 bend=vec2(sin(uv.y*90.)+sin(uv.y*23.),cos(uv.x*78.)+cos(uv.x*20.));
    vec2 q=uv+bend*(params.y*12.*density)/resolution;
    vec2 d=vec2(params.x*15.*density)/resolution;
    vec3 c=sampleImage(q).rgb*.28;
    c+=(sampleImage(q+vec2(d.x,0.)).rgb+sampleImage(q-vec2(d.x,0.)).rgb+sampleImage(q+vec2(0.,d.y)).rgb+sampleImage(q-vec2(0.,d.y)).rgb)*.12;
    c+=(sampleImage(q+d).rgb+sampleImage(q-d).rgb+sampleImage(q+vec2(d.x,-d.y)).rgb+sampleImage(q+vec2(-d.x,d.y)).rgb)*.06;
    float frost=(hash(floor(px/density))-.5)*params.z*.22;
    gl_FragColor=vec4(max(vec3(0.),c+(1.-c)*params.z*.075+frost),1.);
  }else if(mode<2.5){
    vec2 d=vec2((1.+params.y*30.)*density)/resolution;
    vec3 halo=highlight(uv)*.18;
    for(int i=0;i<6;i++){
      float a=float(i)*1.04719755;
      vec2 off=vec2(cos(a),sin(a))*d;
      halo+=highlight(uv+off*.48)*.085;
      halo+=highlight(uv+off)*.052;
    }
    gl_FragColor=vec4(src+halo*(params.z*1.65),1.);
  }else{
    float a=params.y*.01745329252;
    mat2 rotate=mat2(cos(a),sin(a),-sin(a),cos(a));
    mat2 inverseRotate=mat2(cos(a),-sin(a),sin(a),cos(a));
    float spacing=max(2.,params.x*density);
    vec2 grid=rotate*(px-.5*resolution)/spacing;
    vec2 center=floor(grid)+.5;
    vec2 samplePos=(inverseRotate*(center*spacing)+.5*resolution)/resolution;
    float darkness=clamp((1.-luma(sampleImage(samplePos).rgb)-.5)*mix(.65,2.7,params.z)+.5,0.,1.);
    float radius=.7*sqrt(darkness);
    float edge=max(.012,.55/spacing);
    float coverage=smoothstep(0.,.025,darkness)*(1.-smoothstep(radius-edge,radius+edge,length(grid-center)));
    vec3 paper=vec3(.974,.955,.904), ink=vec3(.071,.081,.093);
    gl_FragColor=vec4(mix(paper,ink,coverage),1.);
  }
}`;

// Keep this function self-contained: the React export embeds the same runtime.
function createShaderEffectsRendererCore(gl: WebGLRenderingContext, position: WebGLBuffer, vertexSource: string, effectSource: string) {
  const compile = (stage: number, source: string) => {
    const shader = gl.createShader(stage);
    if (!shader) throw new Error("Could not allocate effect shader");
    gl.shaderSource(shader, source); gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(message || "Effect shader could not compile");
    }
    return shader;
  };
  const vertex = compile(gl.VERTEX_SHADER, vertexSource);
  const fragment = compile(gl.FRAGMENT_SHADER, effectSource);
  const program = gl.createProgram()!;
  gl.attachShader(program, vertex); gl.attachShader(program, fragment); gl.linkProgram(program);
  gl.deleteShader(vertex); gl.deleteShader(fragment);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    const message = gl.getProgramInfoLog(program);
    gl.deleteProgram(program);
    throw new Error(message || "Effect shader could not link");
  }
  const uniform = Object.fromEntries(["image", "glyphs", "resolution", "params", "mode", "density"].map((key) => [key, gl.getUniformLocation(program, key)]));
  const attribute = gl.getAttribLocation(program, "a_position");
  const texture = () => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  };
  gl.activeTexture(gl.TEXTURE0);
  const targets = [0, 1].map(() => ({ tex: texture(), fbo: gl.createFramebuffer()! }));
  const atlas = document.createElement("canvas");
  const characters = " .:-=+*ox%#@";
  atlas.width = 32 * characters.length; atlas.height = 48;
  const ctx = atlas.getContext("2d");
  if (!ctx) throw new Error("Could not create the ASCII glyph atlas");
  ctx.font = "bold 41px monospace"; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  [...characters].forEach((character, index) => ctx.fillText(character, 32 * (index + .5), 25, 28));
  gl.activeTexture(gl.TEXTURE1);
  const glyphTexture = texture();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.activeTexture(gl.TEXTURE0);
  let lastWidth = 0;
  let lastHeight = 0;

  return {
    begin(width: number, height: number) {
      if (width !== lastWidth || height !== lastHeight) {
        gl.activeTexture(gl.TEXTURE0);
        for (const { tex, fbo } of targets) {
          gl.bindTexture(gl.TEXTURE_2D, tex);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
          gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
          if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
            gl.bindFramebuffer(gl.FRAMEBUFFER, null);
            throw new Error("This canvas is too large for the effect stack");
          }
        }
        lastWidth = width; lastHeight = height;
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, targets[0].fbo);
    },
    finish(effects: ShaderEffect[], width: number, height: number, density: number) {
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, position);
      gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(uniform.resolution, width, height);
      gl.uniform1f(uniform.density, density);
      gl.uniform1i(uniform.image, 0); gl.uniform1i(uniform.glyphs, 1);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, glyphTexture);
      gl.activeTexture(gl.TEXTURE0);
      effects.forEach(({ kind, values }, index) => {
        gl.bindFramebuffer(gl.FRAMEBUFFER, index === effects.length - 1 ? null : targets[(index + 1) % 2].fbo);
        gl.bindTexture(gl.TEXTURE_2D, targets[index % 2].tex);
        if (kind === "ascii") { gl.uniform1f(uniform.mode, 0); gl.uniform3f(uniform.params, values.size, values.contrast, values.color); }
        if (kind === "glass") { gl.uniform1f(uniform.mode, 1); gl.uniform3f(uniform.params, values.blur, values.bend, values.grain); }
        if (kind === "bloom") { gl.uniform1f(uniform.mode, 2); gl.uniform3f(uniform.params, values.threshold, values.radius, values.strength); }
        if (kind === "halftone") { gl.uniform1f(uniform.mode, 3); gl.uniform3f(uniform.params, values.size, values.angle, values.contrast); }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    },
    dispose() {
      for (const { tex, fbo } of targets) { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); }
      gl.deleteTexture(glyphTexture); gl.deleteProgram(program);
    },
  };
}


export function createShaderEffectsRenderer(gl: WebGLRenderingContext, position: WebGLBuffer) {
  return createShaderEffectsRendererCore(gl, position, vertexSource, effectSource);
}

export function shaderEffectsRendererSource() {
  return `const createShaderEffectsRendererCore = (${createShaderEffectsRendererCore.toString()});
const createShaderEffectsRenderer = (gl, position) => createShaderEffectsRendererCore(gl, position, ${JSON.stringify(vertexSource)}, ${JSON.stringify(effectSource)});`;
}
