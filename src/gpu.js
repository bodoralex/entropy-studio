/* Synchronous WebGL2 preview for selected analytic fields. Caller immediately blits the
   returned surface. A null result delegates the frame to the ordinary CPU renderer. */
(() => {
  'use strict';
  const modes = new Map([
    ['chladni-plate',[0,'density','width']],
    ['saddle-grid',[1,'scale','width']],
    ['egg-carton',[2,'scale','height']],
    ['polar-lace',[3,'density','twist']],
    ['caustic-network',[4,'scale','width']],
    ['folded-silk',[5,'scale','warp']]
  ]);
  const vertexSource = `#version 300 es
    void main() {
      vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
      gl_Position = vec4(p * 2.0 - 1.0, 0, 1);
    }`;
  const fragmentSource = `#version 300 es
    precision highp float;
    precision highp int;
    uniform vec2 size, controls, plate;
    uniform vec4 transform;
    uniform float phase;
    uniform int mode;
    uniform sampler2D palette;
    out vec4 pixel;
    const float PI = 3.141592653589793;
    const float TAU = 2.0 * PI;
    float wave(float x) { return .5 - .5 * cos(TAU * x); }
    float field(vec2 pos) {
      float x=pos.x, y=pos.y, a=controls.x, b=controls.y, t=phase;
      if (mode == 0) {
        if(plate.x>0.){
          float n=a+plate.x,u=2.*x+.7*cos(t)+plate.y*sin(2.*y+t),v=2.*y+.7*sin(t)+plate.y*cos(2.*x-t);
          float z=sin(a*u)*sin(n*v)-(.73+.32*cos(t))*sin(n*u+t)*sin(a*v);
          return .055+.78*exp(-abs(z)/b)+.19*abs(z);
        }
        float u=(x+.1*cos(t))*2.0, v=(y+.1*sin(t))*2.0;
        float z=sin(a*u)*sin((a+1.)*v)-sin((a+1.)*u)*sin(a*v);
        return .1+.75*exp(-abs(z)/b)+.07*abs(z);
      }
      if (mode == 1) {
        float u=(x+.18*cos(t))*(y+.17*sin(t))*a*2.0, d=abs(fract(u)-.5);
        return .13+.56*exp(-d*d/(b*b))+.24*wave(x*x-y*y+t);
      }
      if (mode == 2) {
        float u=x*a*PI, v=y*a*PI, dx=b*cos(u)*sin(v), dy=b*sin(u)*cos(v);
        float lit=(.8+dx*cos(t)+dy*sin(t))/sqrt(1.+dx*dx+dy*dy);
        return .31+.43*lit+.15*pow(.5+.5*sin(u)*sin(v),5.);
      }
      if (mode == 3) {
        float r=length(pos)+.015;
        float angle = pos == vec2(0.) ? 0. : atan(y,x);
        float u=a*angle/TAU+b*log(r)+t;
        return .1+.47*pow(wave(u),4.)+.39*pow(wave(log(r)*3.-.22*cos(u*TAU)),8.);
      }
      if (mode == 4) {
        float u=x*a, v=y*a;
        float z=sin(2.2*u+t+sin(1.6*v))+cos(2.*v-t+sin(1.7*u));
        return .08+.66*exp(-abs(z)/b)+.21*exp(-abs(z)/(.5+b));
      }
      float u=x*a+t, v=y*a-t;
      for(int i=0;i<4;i++){u+=b*sin(v+float(i));v+=b*cos(u*.93-float(i));}
      float ridge=.5+.5*sin(u+v);
      return .1+.64*ridge+.25*pow(ridge,10.);
    }
    void main() {
      vec2 point=(vec2(gl_FragCoord.x,size.y-gl_FragCoord.y)-.5*size)*2./min(size.x,size.y);
      vec2 q=vec2(dot(point,vec2(transform.x,-transform.y)),dot(point,transform.yx))+transform.zw;
      float v=clamp(field(q),0.,1.);
      pixel=texelFetch(palette,ivec2(int(floor(v*1023.+.5)),0),0);
    }`;
  let canvas, renderer, unavailable=false;
  function compile(gl,type,source) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) {
      const error=gl.getShaderInfoLog(shader);
      gl.deleteShader(shader);
      throw new Error(error);
    }
    return shader;
  }
  function setup() {
    if (!canvas) {
      canvas=document.createElement('canvas');
      canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        renderer=undefined;
        unavailable=true;
      });
      canvas.addEventListener('webglcontextrestored',()=>{
        unavailable=false;
      });
    }
    const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false});
    if(!gl || gl.isContextLost()) return null;
    const vs=compile(gl,gl.VERTEX_SHADER,vertexSource);
    const fs=compile(gl,gl.FRAGMENT_SHADER,fragmentSource);
    const program=gl.createProgram();
    gl.attachShader(program,vs);gl.attachShader(program,fs);
    gl.linkProgram(program);
    gl.deleteShader(vs);gl.deleteShader(fs);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
      gl.deleteProgram(program);
      return null;
    }
    gl.useProgram(program);
    gl.disable(gl.DITHER);
    const uniforms={};
    for(const key of ['size','controls','plate','transform','phase','mode','palette']){
      uniforms[key]=gl.getUniformLocation(program,key);
    }
    gl.uniform1i(uniforms.palette,0);
    const tex=gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
    return {gl,uniforms,paletteKey:'',max:gl.getParameter(gl.MAX_VIEWPORT_DIMS)};
  }
  function hash(x,y,seed) {
    let v=Math.imul(x,1597334677)^Math.imul(y,3812015801)^seed;
    v=Math.imul(v^v>>>16,0x85ebca6b);
    return ((v^v>>>13)>>>0)/4294967296;
  }
  function uploadPalette(gl,colors) {
    const rgb=colors.map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
    const data=new Uint8ClampedArray(1024*4);
    for(let i=0;i<1024;i++){
      const t=i/1023*(rgb.length-1),lo=Math.floor(t),hi=Math.min(lo+1,rgb.length-1);
      for(let c=0;c<3;c++) data[4*i+c]=rgb[lo][c]+(rgb[hi][c]-rgb[lo][c])*(t-lo);
      data[4*i+3]=255;
    }
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1024,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(data.buffer));
  }
  globalThis.tryStudioGPU = function({generator,params,seed,colors,width,height}) {
    const mode=modes.get(generator);
    if(!mode || unavailable || !Number.isInteger(width) || !Number.isInteger(height) ||
       width<1 || height<1 || width*height>4000000) return null;
    try {
      if(!renderer){
        renderer=setup();
        if(!renderer){unavailable=true;return null;}
      }
      const {gl,uniforms,max}=renderer;
      if(gl.isContextLost() || width>max[0] || height>max[1])return null;
      if(canvas.width!==width)canvas.width=width;
      if(canvas.height!==height)canvas.height=height;
      gl.viewport(0,0,width,height);
      const paletteKey=colors.join(',');
      if(renderer.paletteKey!==paletteKey){uploadPalette(gl,colors);renderer.paletteKey=paletteKey;}
      const n=Number(seed)|0,angle=(hash(293,7,n)-.5)*.8;
      gl.uniform2f(uniforms.size,width,height);
      gl.uniform2f(uniforms.plate,params.overtone??0,params.bend??0);
      gl.uniform2f(uniforms.controls,params[mode[1]],params[mode[2]]);
      gl.uniform4f(uniforms.transform,Math.cos(angle),Math.sin(angle),(hash(61,1,n)-.5)*.16,(hash(33,79,n)-.5)*.16);
      gl.uniform1f(uniforms.phase,hash(37,71,n)*2*Math.PI);
      gl.uniform1i(uniforms.mode,mode[0]);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return !gl.isContextLost() && gl.getError()===gl.NO_ERROR ? canvas : null;
    } catch { unavailable=true;return null; }
  };
})();
