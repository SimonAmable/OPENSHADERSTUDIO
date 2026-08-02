"use client";

import { useEffect, useRef } from "react";
import "./mesh-drift-canvas.css";

const vertex = "attribute vec2 a_position;void main(){gl_Position=vec4(a_position,0.,1.);}";
const fragment = `precision highp float;
uniform vec2 u_resolution,u_pointer,u_velocity,u_offset;uniform float u_time,u_intensity,u_zoom,u_warp,u_contrast,u_speed,u_grain,u_drift,u_animate,u_rotate,u_seed,u_cursor_on,u_cursor_effect,u_cursor_strength,u_cursor_radius;uniform vec3 u_colors[8];
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}float fbm(vec2 p){float v=0.,a=.55;for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+4.1;a*=.5;}return v;}vec3 gradient(float t){t=clamp(t,0.,.999);float x=t*7.;int i=int(floor(x));float f=fract(x);if(i==0)return mix(u_colors[0],u_colors[1],f);if(i==1)return mix(u_colors[1],u_colors[2],f);if(i==2)return mix(u_colors[2],u_colors[3],f);if(i==3)return mix(u_colors[3],u_colors[4],f);if(i==4)return mix(u_colors[4],u_colors[5],f);if(i==5)return mix(u_colors[5],u_colors[6],f);return mix(u_colors[6],u_colors[7],f);}void main(){vec2 uv=(gl_FragCoord.xy-.5*u_resolution.xy)/u_resolution.y;vec2 p=uv*u_zoom+u_offset;float time=u_time*u_speed*.16*u_animate;p+=vec2(sin(time*.7),cos(time*.53))*u_drift*.55+u_seed*.001;p=mat2(cos(u_rotate),-sin(u_rotate),sin(u_rotate),cos(u_rotate))*p;p+=vec2(sin(p.y*3.+time),cos(p.x*3.-time))*u_warp*.16;float d=length(uv-u_pointer);if(u_cursor_on>.5){float influence=smoothstep(u_cursor_radius,0.,d)*u_cursor_strength;vec2 dir=normalize(uv-u_pointer+0.0001);if(u_cursor_effect<.5)p+=u_velocity*influence*1.8;else if(u_cursor_effect<1.5)p+=dir*influence*.65;else if(u_cursor_effect<2.5){float a=influence*4.;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;}else if(u_cursor_effect<3.5)p+=dir*sin(d*32.-time*8.)*influence*.14;}vec2 m=p*1.25+vec2(time*.06,-time*.04);float v=smoothstep(.22,.78,fbm(m*.85));v=mix(v,fbm(m*2.),.24);if(u_cursor_on>.5&&u_cursor_effect>3.5)v+=smoothstep(u_cursor_radius,0.,d)*u_cursor_strength*.75;v=mix(.5,v,u_intensity);v=pow(max(v,.001),1.3-u_contrast*.65);vec3 color=gradient(v);color+=(hash(gl_FragCoord.xy)-.5)*u_grain;gl_FragColor=vec4(color,1.);}`;

export function MeshDriftCanvas() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current; if (!node) return;
    const gl = node.getContext("webgl", { alpha: false, antialias: false }); if (!gl) return;
    const compile = (type: number, source: string) => { const shader = gl.createShader(type)!; gl.shaderSource(shader, source); gl.compileShader(shader); return shader; };
    const program = gl.createProgram()!; gl.attachShader(program, compile(gl.VERTEX_SHADER, vertex)); gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragment)); gl.linkProgram(program); gl.useProgram(program);
    const position = gl.getAttribLocation(program, "a_position"); const buffer = gl.createBuffer()!; gl.bindBuffer(gl.ARRAY_BUFFER, buffer); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(position); gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const uniform = (name: string) => gl.getUniformLocation(program, name); const f = (name: string, value: number) => gl.uniform1f(uniform(name), value); const v2 = (name: string, x: number, y: number) => gl.uniform2f(uniform(name), x, y);
    gl.uniform3fv(uniform("u_colors[0]"), new Float32Array([0,0,0,1,0,0,1,0,0,1,.918,0,0,.827,1,0,.157,1,0,.157,1,0,.157,1])); f("u_intensity",.45);f("u_zoom",.52);f("u_warp",.74);f("u_contrast",.36);f("u_speed",.33);f("u_grain",.083);f("u_drift",.94);f("u_animate",1);f("u_rotate",-39*Math.PI/180);f("u_seed",12.7);v2("u_offset",.25,-.38);f("u_cursor_on",1);f("u_cursor_effect",4);f("u_cursor_strength",.46);f("u_cursor_radius",.88);
    let pointer=[0,0], last=[0,0], velocity=[0,0], frame=0, active=true; const start=performance.now();
    const resize=()=>{const ratio=Math.min(devicePixelRatio||1,2),box=node.getBoundingClientRect();node.width=Math.max(1,Math.round(box.width*ratio));node.height=Math.max(1,Math.round(box.height*ratio));gl.viewport(0,0,node.width,node.height);v2("u_resolution",node.width,node.height);};
    const move=(event:PointerEvent)=>{const box=node.getBoundingClientRect();const next=[(event.clientX-box.left)/box.height-box.width/box.height/2,1-(event.clientY-box.top)/box.height-.5];velocity=[next[0]-last[0],next[1]-last[1]];last=next;pointer=next;};
    const draw=()=>{if(!active)return;f("u_time",(performance.now()-start)/1000);v2("u_pointer",pointer[0],pointer[1]);v2("u_velocity",velocity[0],velocity[1]);velocity=[velocity[0]*.92,velocity[1]*.92];gl.drawArrays(gl.TRIANGLES,0,3);frame=requestAnimationFrame(draw);};
    const visibility=()=>{active=!document.hidden;if(active)draw();else cancelAnimationFrame(frame);}; resize();draw();const observer=new ResizeObserver(resize);observer.observe(node);node.addEventListener("pointermove",move);document.addEventListener("visibilitychange",visibility);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();node.removeEventListener("pointermove",move);document.removeEventListener("visibilitychange",visibility);gl.deleteProgram(program);};
  },[]);
  return <canvas ref={canvas} className="mesh-drift-canvas" aria-hidden="true" />;
}
