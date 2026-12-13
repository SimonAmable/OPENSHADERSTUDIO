import type { ShaderEffect } from "./shader-effects";

export type CanvasEffectSourceStyle = { contrast: number; opacity: number; blur: number };

const vertexSource = "attribute vec2 a_position; void main(){gl_Position=vec4(a_position,0.,1.);}";
const effectSource = `
precision highp float;
uniform sampler2D image, glyphs;
uniform vec2 resolution;
uniform vec4 params, detail;
uniform float mode, density;

vec4 sampleImage(vec2 p){return texture2D(image,clamp(p,vec2(0.),vec2(1.)));}
float luma(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 highlight(vec2 p){vec3 c=sampleImage(p).rgb;return c*smoothstep(params.x,min(params.x+.2,1.001),max(c.r,max(c.g,c.b)));}
vec3 glyphInk(float n){
  if(n<.5)return vec3(.82,.91,1.);
  if(n<1.5)return vec3(.52,1.,.66);
  if(n<2.5)return vec3(1.,.77,.45);
  if(n<3.5)return vec3(1.,.64,.75);
  return vec3(.08,.10,.15);
}
vec3 glyphPaper(float n){
  if(n<.5)return vec3(.018,.022,.032);
  if(n<1.5)return vec3(.13,.17,.23);
  if(n<2.5)return vec3(.075,.042,.024);
  return vec3(.96,.91,.81);
}
vec3 gradientColor(float t,float n){
  vec3 lo=vec3(.018,.026,.076), mid=vec3(.19,.44,.86), hi=vec3(.88,1.,.98);
  if(n>.5 && n<1.5){lo=vec3(.10,.07,.25);mid=vec3(.93,.25,.37);hi=vec3(1.,.90,.67);}
  if(n>1.5 && n<2.5){lo=vec3(.084,.016,.11);mid=vec3(.94,.25,.10);hi=vec3(1.,.97,.65);}
  if(n>2.5 && n<3.5){lo=vec3(.13,.13,.18);mid=vec3(.62,.58,.69);hi=vec3(1.,.96,.88);}
  if(n>3.5){lo=vec3(.025,.12,.12);mid=vec3(.12,.50,.41);hi=vec3(.91,.87,.56);}
  return t<.5?mix(lo,mid,smoothstep(0.,.5,t)):mix(mid,hi,smoothstep(.5,1.,t));
}

void main(){
  vec2 px=gl_FragCoord.xy, uv=px/resolution;
  vec3 src=sampleImage(uv).rgb;
  if(mode<.5){
    vec2 cell=vec2(params.x*mix(.53,.94,params.w),params.x)*density;
    vec2 origin=floor(px/cell)*cell;
    vec3 c=sampleImage((origin+cell*.5)/resolution).rgb;
    float value=clamp((luma(c)-.5)*mix(.65,2.8,params.y)+.52+(detail.y-.5)*.86,0.,.999);
    value=mix(value,.999-value,detail.z);
    vec2 inCell=fract(px/cell);
    // Stay inside one glyph's slot when filtering the atlas.
    vec2 glyphUv=vec2((floor(value*12.)+mix(.025,.975,inCell.x))/12.,(detail.x+mix(.975,.025,inCell.y))/6.);
    float glyph=texture2D(glyphs,glyphUv).a;
    float inkIndex=mod(detail.w,5.);
    float paperIndex=floor(detail.w/5.);
    vec3 ink=mix(glyphInk(inkIndex),mix(c,inkIndex<3.5?vec3(1.):vec3(.055),.23),params.z);
    gl_FragColor=vec4(mix(glyphPaper(paperIndex),ink,glyph),1.);
  }else if(mode<1.5){
    float a=params.z*.01745329252;
    vec2 axis=vec2(cos(a),sin(a));
    float pitch=max(4.,params.x*density);
    float q=fract(dot(px-.5*resolution,axis)/pitch);
    // Cylindrical lenses sweep across the underlying image once per rib.
    float lens=sin((q-.5)*6.2831853)*.73+(q-.5)*.6;
    vec2 shift=axis*(lens*pitch*params.y*.94)/resolution;
    vec3 c=sampleImage(uv+shift).rgb;
    float reflection=smoothstep(.12,.28,q)*(1.-smoothstep(.28,.50,q));
    float seam=(1.-smoothstep(.015,.095,q))+smoothstep(.93,1.,q);
    float shade=smoothstep(.51,.83,q)*(1.-smoothstep(.83,1.,q));
    c=c*(1.-params.w*(.26*shade+.13*seam));
    c=mix(c,vec3(.86,.92,1.),params.w*(.42*reflection+.08*seam));
    gl_FragColor=vec4(c,1.);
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
  }else if(mode<3.5){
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
    gl_FragColor=vec4(mix(vec3(.974,.955,.904),vec3(.071,.081,.093),coverage),1.);
  }else if(mode<4.5){
    vec2 d=vec2(2.5*density)/resolution;
    float right=luma(sampleImage(uv+d*vec2(1.,.25)).rgb);
    float left=luma(sampleImage(uv-d*vec2(1.,.25)).rgb);
    float top=luma(sampleImage(uv+d*vec2(-.25,1.)).rgb);
    float bottom=luma(sampleImage(uv-d*vec2(-.25,1.)).rgb);
    float L=(right+left+top+bottom)*.25;
    float diffX=abs(right-left), diffY=abs(top-bottom);
    float slope=length(vec2(diffX,diffY));
    float band=abs(fract(L*params.x+.5)-.5);
    float thickness=clamp(slope*params.x*mix(.23,1.05,params.y),.009,.38);
    float line=(1.-smoothstep(thickness*.42,thickness+.017,band))*smoothstep(.008,.032,slope);
    float edge=smoothstep(.16,.38,slope)*.67;
    vec3 ink=params.w<.5?vec3(.06,.082,.11):params.w<1.5?vec3(.11,.19,.42):vec3(.36,.095,.13);
    vec3 paper=mix(src,mix(vec3(.76,.73,.67),vec3(.99,.96,.88),L),params.z);
    gl_FragColor=vec4(mix(paper,ink,max(line,edge)),1.);
  }else if(mode<5.5){
    float a=params.y*.01745329252;
    vec2 off=vec2(cos(a),sin(a))*params.x*density/resolution;
    vec3 leading=sampleImage(uv+off).rgb;
    vec3 trailing=sampleImage(uv-off).rgb;
    vec3 chroma=vec3(leading.r,src.g,trailing.b);
    float spread=max(length(leading-src),length(trailing-src));
    float edge=smoothstep(.015,.24,spread);
    gl_FragColor=vec4(mix(src,chroma,edge*params.z),1.);
  }else if(mode<6.5){
    float t=pow(clamp(luma(src),0.,1.),exp2((.5-params.y)*3.));
    gl_FragColor=vec4(mix(src,gradientColor(t,params.x),params.z),1.);
  }else{
    vec2 p=params.z>0.?((uv-.5)/1.025+.5):uv;
    vec4 c=sampleImage(p);
    if(params.z>0.){
      vec2 d=vec2(params.z*density)/resolution;
      c=c*.4+(sampleImage(p+vec2(d.x,0.))+sampleImage(p-vec2(d.x,0.))+sampleImage(p+vec2(0.,d.y))+sampleImage(p-vec2(0.,d.y)))*.15;
    }
    vec3 adjusted=clamp((c.rgb-.5)*params.x+.5,0.,1.);
    gl_FragColor=vec4(adjusted*c.a*params.y,1.);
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
  const uniform = Object.fromEntries(["image", "glyphs", "resolution", "params", "detail", "mode", "density"].map((key) => [key, gl.getUniformLocation(program, key)]));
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
  let sourceTexture: WebGLTexture | undefined;
  let sourceWidth = 0, sourceHeight = 0;
  const atlas = document.createElement("canvas");
  const ramps = [
    " .:-=+*ox%#@",
    " .:01:101M#@",
    " ░░▒▒▓▓▓▇▇██",
    " ⠁⠂⠃⠇⠏⡇⡏⣇⣧⣷⣿",
    " ·+×○◇◆*●✦★█",
    "  ..::--==##",
  ];
  atlas.width = 32 * 12; atlas.height = 48 * ramps.length;
  const ctx = atlas.getContext("2d");
  if (!ctx) throw new Error("Could not create the ASCII glyph atlas");
  ctx.font = "bold 41px monospace"; ctx.textBaseline = "middle"; ctx.textAlign = "center"; ctx.fillStyle = "#fff";
  ramps.forEach((ramp, row) => [...ramp].forEach((character, column) => ctx.fillText(character, 32 * (column + .5), 48 * row + 25, 28)));
  gl.activeTexture(gl.TEXTURE1);
  const glyphTexture = texture();
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
  gl.activeTexture(gl.TEXTURE0);
  let lastWidth = 0;
  let lastHeight = 0;

  const renderer = {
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
        if (kind === "ascii") {
          gl.uniform1f(uniform.mode, 0);
          gl.uniform4f(uniform.params, values.size, values.contrast, values.color, values.tracking ?? .34);
          gl.uniform4f(uniform.detail, values.glyphs ?? 0, values.exposure ?? .5, values.invert ?? 0, (values.ink ?? 0) + 5 * (values.paper ?? 0));
        }
        if (kind === "glass") { gl.uniform1f(uniform.mode, 1); gl.uniform4f(uniform.params, values.spacing ?? 25, values.bend, values.angle ?? 0, values.highlight ?? .42); }
        if (kind === "bloom") { gl.uniform1f(uniform.mode, 2); gl.uniform4f(uniform.params, values.threshold, values.radius, values.strength, 0); }
        if (kind === "halftone") { gl.uniform1f(uniform.mode, 3); gl.uniform4f(uniform.params, values.size, values.angle, values.contrast, 0); }
        if (kind === "contours") { gl.uniform1f(uniform.mode, 4); gl.uniform4f(uniform.params, values.levels, values.width, values.paper, values.ink); }
        if (kind === "prism") { gl.uniform1f(uniform.mode, 5); gl.uniform4f(uniform.params, values.split, values.angle, values.strength, 0); }
        if (kind === "gradient") { gl.uniform1f(uniform.mode, 6); gl.uniform4f(uniform.params, values.palette, values.bias, values.amount, 0); }
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      });
    },
    drawSource(source: HTMLCanvasElement, effects: ShaderEffect[], width: number, height: number, density: number, style: CanvasEffectSourceStyle) {
      if (!source.width || !source.height || !effects.length) return;
      renderer.begin(width, height);
      gl.viewport(0, 0, width, height);
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, position);
      gl.enableVertexAttribArray(attribute); gl.vertexAttribPointer(attribute, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      sourceTexture ??= texture();
      gl.bindTexture(gl.TEXTURE_2D, sourceTexture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      try {
        if (sourceWidth !== source.width || sourceHeight !== source.height) {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
          sourceWidth = source.width; sourceHeight = source.height;
        } else {
          gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, source);
        }
      } finally {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
      }
      // Samplers of the same type may share the texture unit on the ingest pass.
      gl.uniform1i(uniform.image, 0); gl.uniform1i(uniform.glyphs, 0);
      gl.uniform2f(uniform.resolution, width, height);
      gl.uniform1f(uniform.density, density);
      gl.uniform1f(uniform.mode, 7);
      gl.uniform4f(uniform.params, style.contrast, style.opacity, style.blur, 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      renderer.finish(effects, width, height, density);
    },
    dispose() {
      if (sourceTexture) gl.deleteTexture(sourceTexture);
      for (const { tex, fbo } of targets) { gl.deleteTexture(tex); gl.deleteFramebuffer(fbo); }
      gl.deleteTexture(glyphTexture); gl.deleteProgram(program);
    },
  };
  return renderer;
}


export function createShaderEffectsRenderer(gl: WebGLRenderingContext, position: WebGLBuffer) {
  return createShaderEffectsRendererCore(gl, position, vertexSource, effectSource);
}

// Keep this function self-contained: it is embedded in the Paper React export.
function createCanvasEffectCompositorCore(canvas: HTMLCanvasElement, createRenderer: typeof createShaderEffectsRenderer) {
  const gl = canvas.getContext("webgl", { preserveDrawingBuffer: true, antialias: false });
  if (!gl) throw new Error("WebGL is unavailable for the effect compositor");
  const position = gl.createBuffer();
  if (!position) throw new Error("Could not allocate the effect compositor");
  gl.bindBuffer(gl.ARRAY_BUFFER, position);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  let renderer;
  try {
    renderer = createRenderer(gl, position);
  } catch (error) {
    gl.deleteBuffer(position);
    throw error;
  }
  return {
    render(source: HTMLCanvasElement, effects: ShaderEffect[], density: number, style: CanvasEffectSourceStyle) {
      renderer.drawSource(source, effects, canvas.width, canvas.height, density, style);
    },
    dispose() {
      renderer.dispose();
      gl.deleteBuffer(position);
    },
  };
}

export function createCanvasEffectCompositor(canvas: HTMLCanvasElement) {
  return createCanvasEffectCompositorCore(canvas, createShaderEffectsRenderer);
}

export function shaderEffectsRendererSource(includeCanvasCompositor = false) {
  return `const createShaderEffectsRendererCore = (${createShaderEffectsRendererCore.toString()});
const createShaderEffectsRenderer = (gl, position) => createShaderEffectsRendererCore(gl, position, ${JSON.stringify(vertexSource)}, ${JSON.stringify(effectSource)});${includeCanvasCompositor ? `\nconst createCanvasEffectCompositor = (${createCanvasEffectCompositorCore.toString()});` : ""}`;
}
