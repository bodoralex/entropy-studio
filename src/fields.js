/* Scalar-field generators. Coordinates use the short edge as their shared unit. */
(() => {
  "use strict";
  const tau = 2 * Math.PI;
  const { abs, sin, cos, floor, sqrt, exp, log, atan2, pow } = Math;
  const fract = x => x - floor(x);
  const clamp = x => Math.max(0, Math.min(1, x));
  const wave = x => .5 - .5 * cos(tau * x);
  const smooth = t => t * t * (3 - 2 * t);
  const mix = (a, b, t) => a + (b - a) * t;
  const length = (x, y) => sqrt(x*x + y*y);
  function hash(x, y, seed) {
    let v = Math.imul(x, 1597334677) ^ Math.imul(y, 3812015801) ^ seed;
    v = Math.imul(v ^ v >>> 16, 0x85ebca6b);
    return ((v ^ v >>> 13) >>> 0) / 4294967296;
  }
  function noise(x, y, seed) {
    const ix = floor(x), iy = floor(y), u = smooth(fract(x)), v = smooth(fract(y));
    return mix(mix(hash(ix,iy,seed),hash(ix+1,iy,seed),u),
      mix(hash(ix,iy+1,seed),hash(ix+1,iy+1,seed),u),v);
  }
  function fbm(x,y,s) {
    return .57*noise(x,y,s)+.28*noise(2.07*x,2.07*y,s+11)+.15*noise(4.21*x,4.21*y,s+97);
  }
  function ramp(colors) {
    const rgb = colors.map(color => [1,3,5].map(i => parseInt(color.slice(i,i+2),16)));
    const table = new Uint8ClampedArray(1024*3);
    for(let i=0;i<1024;i++) {
      const t=i/1023*(rgb.length-1), a=floor(t), b=Math.min(a+1,rgb.length-1);
      for(let c=0;c<3;c++) table[3*i+c]=mix(rgb[a][c],rgb[b][c],t-a);
    }
    return table;
  }
  function param(key,label,min,max,value,help,step=.01) {return {key,label,min,max,step,value,help};}
  const scale=(value=3,min=.5,max=9)=>param("scale","Scale",min,max,value,"Size of the pattern along the shorter image edge.");
  const density=(value=8,min=2,max=18)=>param("density","Density",min,max,value,"Number of repeating details.",1);
  const warp=(value=.6)=>param("warp","Distortion",0,1.8,value,"Amplitude of the internal displacement.");
  const band=(value=.16)=>param("width","Band width",.04,.5,value,"Width of the bright region.");
  const entries=[];
  const editions=new Map();
  function register(id,name,category,description,params,factory) {
    if(typeof factory!=='function') throw new Error('Missing field function: '+id);
    function prepare(p,seed,colors) {
      const n = Number(seed) | 0, t = hash(37,71,n)*tau;
      let fn, lastWidth, lastHeight;
      const angle=(hash(293,7,n)-.5)*.8, a=cos(angle), b=sin(angle);
      const ox=(hash(61,1,n)-.5)*.16, oy=(hash(33,79,n)-.5)*.16;
      const lut=ramp(colors);
      return function paint(ctx,w,h,x0=0,y0=0,tw=w,th=h) {
        // A strip uses the full image dimensions. Reuse its simulation across all strips.
        if (w !== lastWidth || h !== lastHeight) {
          const revision=editions.get(id);
          const resolved=revision && p[revision.marker]!==undefined?revision.paint:factory;
          fn = resolved(p,n,t,{w,h,a,b,ox,oy});
          lastWidth = w;
          lastHeight = h;
        }
        const image=ctx.createImageData(tw,th), data=image.data, unit=2/Math.min(w,h);
        // Integrate high-frequency ridges over the pixel footprint in small previews.
        const aa=(p.tension!==undefined && Math.min(w,h)<p.scale*p.density*40) ||
          (p.latewood!==undefined && Math.min(w,h)<p.density*40) ||
          (p.facet!==undefined && Math.min(w,h)<p.scale*p.density*24/(p.zoom??1));
        const dx=(a-b)*unit*.25,dy=(a+b)*unit*.25;
        let cursor=0;
        for(let j=0;j<th;j++) {
          const y=(j+y0+.5-h/2)*unit;
          for(let i=0;i<tw;i++) {
            const x=(i+x0+.5-w/2)*unit, u=a*x-b*y+ox, q=b*x+a*y+oy;
            const v=aa ? .25*(fn(u+dx,q+dy)+fn(u-dx,q-dy)+fn(u-dy,q+dx)+fn(u+dy,q-dx)) : fn(u,q);
            const k=Math.round(clamp(v)*1023)*3;
            data[cursor++]=lut[k];data[cursor++]=lut[k+1];data[cursor++]=lut[k+2];data[cursor++]=255;
          }
        }
        ctx.putImageData(image,x0,y0);
      };
    }
    entries.push({id,name,category,description,params,prepareRaster:prepare,
      render(ctx,w,h,p,seed,colors){prepare(p,seed,colors)(ctx,w,h);}});
  }
  register("veined-marble","Marble Veins","Mineral", "Multiscale noise bends thin layers of sediment.",[scale(2.4),warp(1.15)],(p,s,t)=>(x,y)=>{
    const v=fbm(1.5*x,1.5*y,s), u=p.scale*(x*.6+y*.26+p.warp*v)+t;
    return .12+.46*v+.4*pow(wave(u),12)-.12*pow(wave(u+.13),20);
  });
  register("contour-islands","Contour Islands","Landscapes","Closely spaced contour lines trace a height field built from noise octaves.",[scale(2.15),density(12)],(p,s)=>(x,y)=>{
    const z=fbm(x*p.scale,y*p.scale,s), line=abs(fract(z*p.density)-.5);
    return .07+.64*z+.28*exp(-240*line*line);
  });
  register("timber-rings","Tree Rings","Mineral","Narrow bands of dark latewood follow eccentric rings.",[density(10),warp(.38)],(p,s,t)=>(x,y)=>{
    const n=noise(x*2,y*2,s), r=length(x+.4*cos(t),1.25*y+.4*sin(t));
    if(p.latewood!==undefined){
      // A periodic growth profile has no sawtooth seam. Narrow vessels follow the grain.
      const bend=p.warp*(n-.5+.13*(fbm(6*x,6*y,s+18)-.5));
      const phase=tau*p.density*(r+bend+.002*noise(48*x,48*y,s+35));
      const fiber=noise(12*x+3*y,70*(r+bend),s+9);
      const late=exp((cos(phase)-1)*(3+12*p.latewood));
      return .43+.17*sin(phase-.54)+.12*sin(2*phase-.6)+.14*n+.13*fiber-(.12+.32*p.latewood)*late;
    }
    const u=p.density*(r+p.warp*(n-.5));
    return .21+.57*fract(u)+.14*noise(x*32,y*6,s);
  });
  const duneGrain = {...param("grain","Grain",0,100,20,"Sand texture strength. Set to 0 for smooth dunes or 100 for the original texture.",1),legacyValue:100};
  register("dune-light","Dune Light","Landscapes","Surface slopes catch the light along rolling dune crests.",[scale(3),warp(.7),duneGrain],(p,s,t)=>{
    const strength=(p.grain ?? duneGrain.legacyValue)/100;
    return (x,y)=>{
      const u=(y+.34*x)*p.scale+p.warp*sin(2.7*x+t)+.22*sin(4.9*x-1.6*y);
      // Keep the average sand brightness stable as the noise fades out.
      const texture=strength ? .5*(1-strength)+strength*noise(x*110,y*110,s) : .5;
      return .16+.25*wave(u)+.47*pow(.5+.5*sin(u*tau),3)+.09*texture;
    };
  });
  register("folded-silk","Folded Silk","Optics","Overlapping sine fields create shaded folds.",[scale(2.7),warp(1.05)],(p,s,t)=>(x,y)=>{
    let a=x*p.scale+t, b=y*p.scale-t;
    for(let i=0;i<4;i++){a+=p.warp*sin(b+i);b+=p.warp*cos(a*.93-i);}
    const ridge=.5+.5*sin(a+b);
    return .1+.64*ridge+.25*pow(ridge,10);
  });
  register("fresnel-basin","Diffraction Basin","Optics","Waves from coherent point sources combine into bright and dark interference cells.",[density(10,3,21),param("distance","Source distance",.18,1.3,.65,"Distance from the emitters to the center.")],(p,s,t)=>{
    const sources=Array.from({length:3},(_,i)=>{
      const theta=t+i*tau/3, radius=p.distance*(.8+.4*hash(i,28,s));
      return [cos(theta)*radius,sin(theta)*radius];
    });
    return(x,y)=>{
      let re=0,im=0;
      for(const [a,b] of sources){
        const d=length(x-a,y-b),phase=tau*p.density*d,amp=1/sqrt(.3+d);
        re+=amp*cos(phase);im+=amp*sin(phase);
      }
      return .07+.88*(1-exp(-.22*(re*re+im*im)));
    };
  });
  register("chladni-plate","Resonant Plate","Optics","Nodal lines from two vibration modes of a rectangular plate.",[density(5,2,12),band(.12)],(p,s,t)=>(x,y)=>{
    if(p.overtone!==undefined) {
      const m=p.density, n=m+p.overtone;
      const a=2*x+.7*cos(t)+p.bend*sin(2*y+t), b=2*y+.7*sin(t)+p.bend*cos(2*x-t);
      const z=sin(m*a)*sin(n*b)-(.73+.32*cos(t))*sin(n*a+t)*sin(m*b);
      return .055+.78*exp(-abs(z)/p.width)+.19*abs(z);
    }
    const m=p.density,n=m+1, a=(x+.1*cos(t))*2,b=(y+.1*sin(t))*2;
    const z=sin(m*a)*sin(n*b)-sin(n*a)*sin(m*b);
    return .1+.75*exp(-abs(z)/p.width)+.14*abs(z)/2;
  });
  register("polar-lace","Polar Lace","Geometry","Radial harmonics intersect a logarithmic spiral grid.",[density(9,3,18),param("twist","Twist",-4,4,1.7,"Logarithmic angular offset.")],(p,s,t)=>(x,y)=>{
    const r=length(x,y)+.015, a=atan2(y,x), u=p.density*a/tau+p.twist*log(r)+t;
    return .1+.47*pow(wave(u),4)+.39*pow(wave(log(r)*3-.22*cos(u*tau)),8);
  });
  register("metaball-lagoon","Merging Lagoons","Fields","Contours of overlapping inverse-square fields form soft islands.",[density(7,3,14),param("radius","Source radius",.08,.38,.2,"Relative reach of each point source.")],(p,s)=>{
    const blobs=Array.from({length:p.density},(_,i)=>({
      x:2.5*hash(i,29,s)-1.25,y:1.75*hash(i,41,s)-.875,
      mass:(.45+hash(i,71,s))*p.radius*p.radius
    }));
    return(x,y)=>{
      let field=0;
      for(const blob of blobs){
        const dx=x-blob.x,dy=y-blob.y;
        field+=blob.mass/(.002+dx*dx+dy*dy);
      }
      const level=1-exp(-field);
      return .06+.6*level+.26*exp(-abs(level-.56)*31)+.07*wave(level*4);
    };
  });
  register("glass-cells","Stained Glass","Geometry","Voronoi cell centers set the colors. Distance differences define the edges.",[scale(3.9),band(.12)],(p,s)=>(x,y)=>{
    const u=x*p.scale,v=y*p.scale,i=floor(u),j=floor(v);let first=Infinity,second=Infinity,tone=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const a=i+dx,b=j+dy,ex=a+.13+.74*hash(a,b,s)-u,ey=b+.13+.74*hash(a,b,s+1)-v;
      const d=ex*ex+ey*ey;
      if(d<first){second=first;first=d;tone=hash(a,b,s+7);}else if(d<second)second=d;
    }
    return .04+smooth(clamp((sqrt(second)-sqrt(first))/p.width))*(.22+.58*tone+.12*sqrt(first));
  });
  register("halftone-screen","Halftone Screen","Print","Local noise sets dot size on a rotated screen.",[density(14,4,32),scale(2)],(p,s)=>(x,y)=>{
    const weight=fbm(x*p.scale,y*p.scale,s),dx=fract(x*p.density)-.5,dy=fract(y*p.density)-.5;
    return .08+(.48+.42*weight)*smooth(clamp((.14+.43*weight-length(dx,dy))*22+.5));
  });
  register("caustic-network","Caustic Network","Optics","Two interfering wave surfaces share a network of bright contours.",[scale(3.8),band(.1)],(p,s,t)=>(x,y)=>{
    const a=x*p.scale,b=y*p.scale,v=sin(2.2*a+t+sin(b*1.6))+cos(2*b-t+sin(a*1.7));
    return .08+.66*exp(-abs(v)/p.width)+.21*exp(-abs(v)/(.5+p.width));
  });
  register("gabor-weave","Gabor Weave","Fields","Overlapping waves with compact, curved envelopes form a directional field.",[scale(2.9),density(4,1,10)],(p,s)=>(x,y)=>{
    if(p.tension!==undefined) {
      // Compact kernels vanish with zero slope before the 3x3 neighbourhood changes.
      const u=x*p.scale+.23*sin(y*4),v=y*p.scale+.23*sin(3*x);
      const ix=floor(u),iy=floor(v);
      let energy=0,signal=0;
      for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
        const dx=u-i-.28-.44*hash(i,j,s+1),dy=v-j-.28-.44*hash(i,j,s+2);
        const radial=1-(dx*dx+dy*dy)/1.62;
        if(radial<=0)continue;
        const weight=radial*radial*radial;
        const a=tau*hash(i,j,s),along=dx*cos(a)+dy*sin(a);
        const theta=tau*(p.density*(along+p.tension*(1-radial)*.39)+hash(i,j,s+3));
        signal+=weight*(cos(theta)+.32*sin(theta*2));energy+=weight;
      }
      return .47+.46*Math.tanh(1.65*signal/Math.max(.01,energy));
    }
    const u=x*p.scale,v=y*p.scale,ix=floor(u),iy=floor(v);let z=0;
    for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
      const dx=u-i-.5,dy=v-j-.5,a=hash(i,j,s)*tau;
      z+=exp(-3.1*(dx*dx+dy*dy))*cos(p.density*(dx*cos(a)+dy*sin(a))*tau);
    }return .5+.48*z;
  });
  register("saddle-grid","Saddle Surface","Geometry","A hyperbolic product field and saddle contours form an optical grid.",[scale(4),band(.16)],(p,s,t)=>(x,y)=>{
    const u=(x+.18*cos(t))*(y+.17*sin(t))*p.scale*2, d=abs(fract(u)-.5);
    return .13+.56*exp(-d*d/(p.width*p.width))+.24*wave(x*x-y*y+t);
  });
  register("spiral-galaxy","Spiral Galaxy","Cosmos","Interstellar dust gathers in logarithmic arms around a dense core.",[density(3,2,7),param("twist","Arm twist",1,7,3.8,"Winding angle of the arms around the galactic center.")],(p,s,t)=>(x,y)=>{
    if(p.inclination!==undefined){
      const v=y*p.inclination, r=length(x,v),theta=atan2(v,x);
      const clouds=fbm(5*x,5*v,s), knots=fbm(27*x,27*v,s+71);
      const dust=.6*clouds+.4*knots;
      const phase=(theta*p.density-p.twist*log(.11+r)*2.7+t)/tau+.56*(dust-.5);
      const arms=pow(wave(phase),3), lane=pow(wave(phase-.16),9);
      const light=exp(-1.37*r)*(.22+arms*(.36+1.23*dust)+.3*knots);
      const core=.96*exp(-5*length(x,y*1.15));
      const extinction=1-.89*lane*smooth(clamp(dust*1.6))*(.7-.28*sin(theta));
      const stars=.88*starField(x,y,s)+(.24+1.6*light)*starField(x*3.1,y*3.1,s+6);
      return .024+(light+core)*extinction+stars+.33*light*noise(x*185,y*185,s);
    }
    const r=length(x,y*1.4)+.015,theta=atan2(y*1.4,x), dust=fbm(6*x,6*y,s);
    const arm=pow(wave((theta*p.density-p.twist*log(r)*2+t)/tau+.23*dust),3);
    return .04+.69*exp(-1.6*r)*arm*(.4+dust)+.68*exp(-8*r)+.18*pow(noise(x*270,y*270,s),12);
  });
  register("egg-carton","Relief Print","Geometry","Light on a periodic relief surface brings out its contours.",[scale(2.1),param("height","Relief depth",.2,5,2.2,"Strength of the surface slope.")],(p,s,t)=>(x,y)=>{
    const a=x*p.scale*Math.PI,b=y*p.scale*Math.PI,dx=p.height*cos(a)*sin(b),dy=p.height*sin(a)*cos(b);
    const lit=(.8+dx*cos(t)+dy*sin(t))/sqrt(1+dx*dx+dy*dy);
    return .31+.43*lit+.15*pow(.5+.5*sin(a)*sin(b),5);
  });
  register("quasicrystal","Quasicrystal","Optics","Evenly rotated plane waves build aperiodic rosettes.",[density(5,3,11),scale(4.2)],(p,s,t)=>{
    const axes=Array.from({length:p.density},(_,i)=>[cos(i*Math.PI/p.density),sin(i*Math.PI/p.density)]);
    return(x,y)=>{let z=0;for(const [a,b] of axes)z+=cos((a*x+b*y)*p.scale*tau+t);
      if(p.facet!==undefined){
        const ridge=sin(z*.95);
        return .43+.34*Math.tanh(ridge*p.facet)+.23*exp(-p.facet*6*ridge*ridge)+.08*cos(4*z);
      }
      return .5+.45*sin(z*.95);};
  });
  register("mandelbrot-coast","Mandelbrot Coast","Fractals","Escape times of the z²+c map near the main cardioid.",[param("zoom","Zoom",.65,7,1.1,"Magnification of the complex-plane view."),param("bands","Band spacing",.05,.48,.23,"Period of the escape-time color scale.")],(p,s,t)=>(x,y)=>{
    const cx=-.58+x*1.12/p.zoom+.05*cos(t),cy=y*1.12/p.zoom+.05*sin(t);
    let a=0,b=0,r=0,i=0;
    while(i<58&&r<64){const aa=a*a-b*b+cx;b=2*a*b+cy;a=aa;r=a*a+b*b;i++;}
    return i===58?.045:.2+.76*wave(log(i+2-log(log(r))/Math.LN2)*p.bands*2.7);
  });
  register("julia-filaments","Julia Filaments","Fractals","Escape times for a fixed complex constant reveal colored filaments.",[param("real","Real component",-.92,-.28,-.73,"Real part of the complex constant."),param("imag","Imaginary component",.06,.55,.19,"Imaginary part of the complex constant.")],(p,s,t)=>(x,y)=>{
    let a=x*1.22,b=y*1.22,r=0,i=0,trap=3;
    while(i<46&&r<36){const aa=a*a-b*b+p.real;b=2*a*b+p.imag;a=aa;r=a*a+b*b;trap=Math.min(trap,abs(b));i++;}
    return i===46?.08+.3*exp(-15*trap):.19+.7*wave(log(i+2-log(log(r))/2)*.57+t*.1);
  });
  register("inversion-garden","Inversion Garden","Fractals","Repeated folds and circle inversions build layered floral discs.",[density(5,2,9),param("offset","Offset",.48,1.35,.86,"Axis of the mirror fold.")],(p,s,t)=>(x,y)=>{
    let trap=1;
    for(let i=0;i<p.density;i++){
      const r=Math.max(.07,x*x+y*y),a=abs(x)/r-p.offset,b=abs(y)/r-.66;
      x=a*.94-b*.342;y=a*.342+b*.94;
      trap=Math.min(trap,abs(length(x,y)-.52));
    }return .1+.72*exp(-10*trap)+.13*wave(length(x,y)+t);
  });
  // Explicit Euler step on a square periodic grid. Each pass reads the old
  // concentrations only. The five-point stencil conserves the diffusing mass.
  function stepGrayScott(size, u, v, nextU, nextV, feed, kill) {
    for (let y=0; y<size; y++) {
      const row=y*size, north=((y+size-1)%size)*size, south=((y+1)%size)*size;
      for (let x=0; x<size; x++) {
        const i=row+x, left=x===0 ? row+size-1 : i-1, right=x===size-1 ? row : i+1;
        const a=u[i], b=v[i], reaction=a*b*b;
        const lapU=u[left]+u[right]+u[north+x]+u[south+x]-4*a;
        const lapV=v[left]+v[right]+v[north+x]+v[south+x]-4*b;
        nextU[i]=a+.16*lapU-reaction+feed*(1-a);
        nextV[i]=b+.08*lapV+reaction-(feed+kill)*b;
      }
    }
  }

  // Four-point cardinal spline on a periodic lattice, evaluated before tone mapping.
  function cubic(a,b,c,d,t){
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
  }
  function reconstruct(grid,size){
    const mask=size-1;
    function row(i,x,u){
      const j=(i&mask)*size;
      return cubic(grid[j+((x-1)&mask)],grid[j+(x&mask)],grid[j+((x+1)&mask)],grid[j+((x+2)&mask)],u);
    }
    return (x,y)=>{
      const i=floor(x),j=floor(y),u=x-i;
      return cubic(row(j-1,i,u),row(j,i,u),row(j+1,i,u),row(j+2,i,u),y-j);
    };
  }
  function enamel(value,relief){
    const edge=value-.5;
    return .06+.81*smooth(clamp(value))+relief*(.37*exp(-80*edge*edge)-.22*exp(-40*(edge+.18)**2));
  }
  register("gray-scott","Reaction Garden","Simulation",
    "Two reacting and diffusing substances grow spots, dividing islands and labyrinths.",
    [param("morphology","Reaction balance",0,1,.6,"Adjust feed and decay together."),
     param("steps","Growth time",80,960,480,"Simulation steps since the initial spots.",10),
     scale(1,.55,2)], (p,seed)=>{
      const size=p.reliefDepth===undefined?64:128, mask=size-1;
      let u=new Float32Array(size*size).fill(1), v=new Float32Array(size*size);
      let nextU=new Float32Array(u.length), nextV=new Float32Array(v.length);
      for (let n=0; n<size*size/256; n++) {
        const cx=floor(hash(n,12,seed)*size), cy=floor(hash(n,13,seed)*size);
        const radius=2+floor(hash(n,14,seed)*4);
        for (let dy=-radius; dy<=radius; dy++) for (let dx=-radius; dx<=radius; dx++) {
          if (dx*dx+dy*dy>radius*radius) continue;
          const i=((cy+dy)&mask)*size+((cx+dx)&mask);
          u[i]=.5;
          v[i]=.25+.12*hash(i,n,seed);
        }
      }
      const feed=mix(.025,.046,p.morphology), kill=mix(.054,.064,p.morphology);
      for (let step=0; step<p.steps; step++) {
        stepGrayScott(size,u,v,nextU,nextV,feed,kill);
        [u,nextU]=[nextU,u];
        [v,nextV]=[nextV,v];
      }
      if(p.reliefDepth!==undefined){
        const read=reconstruct(v,size),freq=36*p.scale;
        return (x,y)=>enamel(read(x*freq,y*freq)*2.48,p.reliefDepth);
      }
      const frequency=size*.44*p.scale;
      return (x,y)=>{
        const gx=x*frequency, gy=y*frequency, ix=floor(gx), iy=floor(gy);
        const top=(iy&mask)*size, bottom=((iy+1)&mask)*size;
        const left=ix&mask, right=(ix+1)&mask, tx=gx-ix;
        const b=mix(mix(v[top+left],v[top+right],tx),
                    mix(v[bottom+left],v[bottom+right],tx),gy-iy);
        return .035+.91*smooth(clamp(b*2.35));
      };
    });
  register("moire-grid","Moiré Grid","Optics",
    "Two rotated square grids create broad interference bands from fine lines.",
    [density(12,6,24),
     param("angle","Angle difference",2,22,8,"Angle between the two grid axes in degrees.",.5)],
    (p,seed,phase)=>{
      const angle=p.angle*tau/360, frequency=p.density*tau;
      const u=frequency*cos(angle), v=frequency*sin(angle);
      return (x,y)=>{
        const x1=frequency*x, y1=frequency*y;
        const x2=u*x-v*y+phase, y2=v*x+u*y-phase;
        // The slow difference frequencies control the large pattern.
        const beat=.5+.25*(cos(x1-x2)+cos(y1-y2));
        const grid=.5+.125*(cos(x1)+cos(y1)+cos(x2)+cos(y2));
        return .035+.55*beat*beat+.38*grid;
      };
    });
  function orbitTrapDistance(x,y,radius,straightness) {
    return mix(abs(length(x,y)-radius),abs(y-radius),straightness);
  }
  register("orbit-trap","Orbit Trap","Fractals",
    "Near passes of a complex orbit to a circle or line trace the fractal filaments.",
    [param("radius","Trap position",.12,.9,.42,"Circle radius or vertical offset of the line from the center."),
     param("straightness","Trap shape",0,1,.28,"Zero uses a circle, one uses a horizontal line. Intermediate values blend the distances."),
     param("zoom","Zoom",.75,2.1,1.15,"Magnification of the complex-plane view.")],(p,seed,phase)=>{
      const real=-.76+.06*cos(phase), imag=.14+.055*sin(phase), unit=1.28/p.zoom;
      return (x,y)=>{
        let a=x*unit, b=y*unit, nearest=Infinity, hitStep=0;
        for(let i=0;i<36;i++){
          const distance=orbitTrapDistance(a,b,p.radius,p.straightness);
          if(distance<nearest){nearest=distance;hitStep=i;}
          const aa=a*a, bb=b*b;
          if(aa+bb>64) break;
          b=2*a*b+imag;
          a=aa-bb+real;
        }
        return .055+.9*exp(-9*nearest)*(.53+.47*exp(-.095*hitStep));
      };
    });
  // Bounded simulations are prepared once, then sampled in global raster coordinates.
  function sampleGrid(grid, size, x, y, periodic) {
    const ix=floor(x), iy=floor(y);
    if (!periodic && (ix<0 || iy<0 || ix>=size-1 || iy>=size-1)) return 0;
    const mask=size-1, left=ix&mask, right=(ix+1)&mask;
    const top=(iy&mask)*size, bottom=((iy+1)&mask)*size;
    return mix(mix(grid[top+left],grid[top+right],fract(x)),
      mix(grid[bottom+left],grid[bottom+right],fract(x)),fract(y));
  }
  const spread=(value=.85)=>param('zoom','Zoom',.55,1.8,value,'Magnification of the simulated orbit or grid.');
  const iterations=param('samples','Orbit points',12000,100000,48000,'Base sample budget after warm-up. Large images use additional samples.',1000);
  function legacyOrbitDensity(p,seed,advance,project,kick=0) {
    const size=256, counts=new Float32Array(size*size);
    let point=[.08+.07*hash(1,7,seed),.05+.06*hash(2,7,seed),.09];
    for(let i=0;i<p.samples+800;i++) {
      point=advance(...point);
      if (i<800) continue;
      const [x,y]=project(...point), gx=x*p.zoom*112+128, gy=y*p.zoom*112+128;
      const ix=floor(gx), iy=floor(gy);
      if (!(ix>=0 && iy>=0 && ix<size-1 && iy<size-1)) continue;
      const u=fract(gx), v=fract(gy), at=iy*size+ix;
      const weight=1+kick*hash(i,8,seed);
      counts[at]+=weight*(1-u)*(1-v); counts[at+1]+=weight*u*(1-v);
      counts[at+size]+=weight*(1-u)*v; counts[at+size+1]+=weight*u*v;
    }
    const gain=22000/p.samples;
    if (p.ink !== undefined) {
      // A separable box filter gives thin Hénon branches a controllable exposure radius.
      const radius=Math.round(p.ink), columns=new Float32Array(counts.length);
      const blurred=new Float32Array(counts.length);
      const average=(input,output,major,minor)=>{
        for(let i=0;i<size;i++){
          let sum=0;
          for(let j=-radius;j<=radius;j++) if(j>=0) sum+=input[i*major+j*minor];
          for(let j=0;j<size;j++){
            output[i*major+j*minor]=sum/(2*radius+1);
            if(j>=radius) sum-=input[i*major+(j-radius)*minor];
            if(j+radius+1<size) sum+=input[i*major+(j+radius+1)*minor];
          }
        }
      };
      average(counts,columns,size,1); average(columns,blurred,1,size);
      counts.set(blurred);
    }
    return (x,y)=>.025+.94*(1-exp(-1.16*sqrt(Math.max(0,gain*sampleGrid(counts,size,128+120*x,128+120*y,false)))));
  }
  const orbitDetail = {...param('orbitDetail','Orbit detail',0,100,100,
    'Higher values resolve finer paths at export size. Set to 0 for the original 256 × 256 rendering.',1),legacyValue:0};

  // Use one reusable line buffer, even for wide Hénon strokes.
  function filterOrbit(grid,width,height,radius) {
    const line=new Float32Array(Math.max(width,height));
    function pass(length,lines,step,stride) {
      for(let i=0;i<lines;i++) {
        const start=i*stride;
        for(let j=0;j<length;j++) line[j]=grid[start+j*step];
        let sum=0;
        for(let j=0;j<radius;j++) sum+=line[j];
        for(let j=0;j<length;j++) {
          if(j+radius<length) sum+=line[j+radius];
          if(j>radius) sum-=line[j-radius-1];
          grid[start+j*step]=sum/(2*radius+1);
        }
      }
    }
    pass(width,height,1,width);
    pass(height,width,width,1);
  }

  function densityPlan(w,h,detail,minimum=300) {
    // At most sixteen million float bins and one row of scratch space.
    const short=Math.min(w,h);
    const scale=Math.min(6144/Math.max(w,h),sqrt(16_000_000/(w*h)),
      Math.max(minimum/short,.30+.007*detail));
    const width=Math.max(2,floor(w*scale)), height=Math.max(2,floor(h*scale));
    const unit=short*scale/2;
    return {width,height,unit};
  }

  function orbitPlan(w,h,detail,samples,continuous,current=false) {
    const {width,height,unit}=densityPlan(w,h,detail,current?120+1.8*detail:300);
    const density=unit/120;
    // Bound the multiplier so the Orbit points control remains effective even at 8K.
    const multiplier=continuous ? Math.min(5,density) : Math.min(72,density**1.65);
    const points=Math.round(samples*Math.max(1,multiplier));
    return {width,height,unit,density,points};
  }

  function depositDensity(grid,width,height,x,y,weight) {
    const ix=floor(x), iy=floor(y);
    if(ix<0 || iy<0 || ix>=width-1 || iy>=height-1) return;
    const u=x-ix, v=y-iy, k=iy*width+ix;
    grid[k]+=weight*(1-u)*(1-v);
    grid[k+1]+=weight*u*(1-v);
    grid[k+width]+=weight*(1-u)*v;
    grid[k+width+1]+=weight*u*v;
  }

  function readDensity(grid,width,height,u,v) {
    const ix=Math.max(0,Math.min(width-2,floor(u))), iy=Math.max(0,Math.min(height-2,floor(v)));
    const k=iy*width+ix, fx=clamp(u-ix), fy=clamp(v-iy);
    return mix(mix(grid[k],grid[k+1],fx),mix(grid[k+width],grid[k+width+1],fx),fy);
  }

  function orbitDensity(p,seed,view,advance,project,kick,continuous=false) {
    if(!p.orbitDetail) return legacyOrbitDensity(p,seed,advance,project,kick);
    const {w,h,a,b,ox,oy}=view;
    const improved=p.fan!==undefined||p.refraction!==undefined||p.phaseShift!==undefined;
    const current=p.sweep!==undefined || p.focus!==undefined || p.lens!==undefined || p.elevation!==undefined;
    const plan=orbitPlan(w,h,p.orbitDetail,p.samples,continuous,current);
    const {width,height,unit,density}=plan;
    const points=improved ? Math.min(7800000,Math.round(plan.points*3.5)) : plan.points;
    const grid=new Float32Array(width*height);
    const cx=(width-1)/2, cy=(height-1)/2;
    const zoom=p.zoom*112/120;
    let point=[.08+.07*hash(1,7,seed),.05+.06*hash(2,7,seed),.09];
    let lastX,lastY;
    for(let i=0;i<points+800;i++) {
      point=advance(...point);
      if(i<800) continue;
      const [px,py]=improved ? project(point[0],point[1],point[2],i-800,points) : project(...point);
      // Invert the shared camera before deposition so zoom never clips at a hidden square.
      const x=px*zoom-ox, y=py*zoom-oy;
      const gx=cx+unit*(a*x+b*y), gy=cy+unit*(a*y-b*x);
      const weight=1+kick*hash(i,8,seed);
      if(continuous && i>800) {
        // Only the flow has connecting arcs. Discrete map iterates are isolated samples.
        const dx=gx-lastX, dy=gy-lastY;
        const steps=Math.min(512,Math.max(1,Math.ceil(Math.max(abs(dx),abs(dy)))));
        for(let k=1;k<=steps;k++) depositDensity(grid,width,height,lastX+dx*k/steps,lastY+dy*k/steps,weight/steps);
      } else depositDensity(grid,width,height,gx,gy,weight);
      lastX=gx;
      lastY=gy;
    }
    if(p.sweep!==undefined) {
      const radius=Math.min(8,Math.round(p.ink*(.18+density*.044)));
      if(radius)filterOrbit(grid,width,height,radius);
    }else if(p.ink!==undefined) {
      const radius=Math.max(1,Math.round(p.ink*density*(p.fan!==undefined ? .13 : .22)));
      for(let pass=0;pass<3;pass++) filterOrbit(grid,width,height,radius);
    } else if(p.focus!==undefined) {
      const radius=Math.round((1-p.focus)*Math.min(6,.5+.74*density));
      if(radius)filterOrbit(grid,width,height,radius);
    } else if(p.lens===undefined)filterOrbit(grid,width,height,1);
    const exposure=improved ? .55+.65*sqrt(p.samples/48000) : 1;
    const light=p.sweep!==undefined?19800:p.focus!==undefined?39500:p.lens!==undefined?16400:
      p.refraction!==undefined?16800:improved?46500:22000;
    const gain=light*density*density*exposure/points;
    return (x,y)=>{
      const u=cx+unit*(a*(x-ox)+b*(y-oy)), v=cy+unit*(a*(y-oy)-b*(x-ox));
      const count=readDensity(grid,width,height,u,v);
      if(p.focus!==undefined)return .019+.955*(1-exp(-pow(Math.max(0,count*gain),.38+.33*p.focus)));
      return .025+.94*(1-exp(-1.16*sqrt(Math.max(0,gain*count))));
    };
  }
  register('rossler-coil','Rössler Coil','Simulation','Oblique projection of the spiral trajectory of the Rössler system.',[spread(.81),param('drive','Feedback',4.8,6.2,5.7,'Damping of the third state variable.'),iterations,orbitDetail],(p,s,t,view)=>orbitDensity(p,s,view,
    (x,y,z)=>[x+.035*(-y-z),y+.035*(x+.2*y),z+.035*(.2+z*(x-p.drive))],
    (x,y,z)=>[(x+.15*z)/10,(y-.35*z)/12],1,true));
  function foldedRibbons(p,s,t,view){
    // Accumulate a fan of offset projections. A small seed-dependent displacement
    // separates the leaves in the high-density part of the fold.
    const layers=48;
    const poses=Array.from({length:layers},(_,i)=>{
      const u=i/(layers-1)-.5, angle=p.fan*(u*2.7+.2*sin(t+u*5));
      return [cos(angle),sin(angle),u*p.fan];
    });
    let count=0,fold=1.36;
    return orbitDensity({...p,samples:76000},s,view,(x,y)=>{
      if(++count%2048===1){
        fold=1.32+.08*fract(hash(count,2,s)+p.fold*4);
        return [.08,.05];
      }
      return [1-fold*x*x+y,.3*x];
    },(x,y,z,i,total)=>{
      const [a,b,u]=poses[Math.min(layers-1,floor(i*layers/total))];
      const X=x*.81,Y=-y*1.82+(p.fold-1.3)*x*3;
      return [a*X-b*Y+.62*u,b*X+a*Y+.31*sin(u*6+t)];
    },1.2);
  }
  register('henon-fold','Hénon Fold','Simulation','A fan of projected quadratic orbits traces overlapping ribbons.',[spread(.77),param('fold','Fold',1.25,1.4,1.4,'Coefficient of the quadratic term.'),param('ink','Line width',1,12,4,'Smoothing radius of the density grid.',1),orbitDetail],(p,s,t,view)=>p.fan!==undefined && p.orbitDetail?foldedRibbons(p,s,t,view):orbitDensity({...p,samples:42000},s,view,
    (x,y)=>[1-p.fold*x*x+y,.3*x],(x,y)=>[x*.74,-y*2.35+.23*x],1.7));
  function cavity(p,s,view){
    // Inject closely spaced beams so one periodic orbit cannot dominate the exposure.
    let phase=6, tick=0;
    return orbitDensity(p,s,view,(x,y)=>{
      if(++tick%1024===1 || x*x+y*y>9){
        phase=p.refraction+.088*(hash(tick,4,s)-.5);
        return [.08+.03*hash(tick,5,s),.05+.03*hash(tick,6,s)];
      }
      const a=.4-phase/(1+x*x+y*y);
      return [1+p.drive*(x*cos(a)-y*sin(a)),p.drive*(x*sin(a)+y*cos(a))];
    },(x,y)=>[(x-.53)*.94,(y+.31)*.86],1.4);
  }
  register('ikeda-knot','Ikeda Knot','Simulation','An optical cavity map rotates the field by an intensity-dependent phase.',[spread(.82),param('drive','Feedback',.83,.92,.89,'Amplitude of the returning field.'),iterations,orbitDetail],(p,s,t,view)=>p.refraction!==undefined?cavity(p,s,view):orbitDensity(p,s,view,
    (x,y)=>{
      if(x*x+y*y>9) return [.12,.07,0];
      const a=.4-6/(1+x*x+y*y);
      return [1+p.drive*(x*cos(a)-y*sin(a)),p.drive*(x*sin(a)+y*cos(a)),0];
    },
    (x,y)=>[(x-.53)*.94,(y+.31)*.86],1.4));
  function smokeMap(p,seed){
    // Reject fixed points and short cycles before paying for the full exposure.
    // Probe the same initial conditions and warm-up as the renderer.
    for(let attempt=0;attempt<8;attempt++){
      const b=1.65+1.5*hash(attempt,3,seed),c=1.36+1.8*hash(attempt,7,seed);
      const d=1.3+1.6*hash(attempt,9,seed);
      const map=(x,y)=>[sin(p.twist*y+p.phaseShift)-cos(b*x),sin(c*x)-cos(d*y-p.phaseShift)];
      let x=.08+.07*hash(1,7,seed),y=.05+.06*hash(2,7,seed);
      const occupied=new Set();
      for(let j=0;j<2048;j++){
        [x,y]=map(x,y);
        if(j>=1536)occupied.add(floor(x*8)+32*floor(y*8));
      }
      if(occupied.size>=78)return map;
    }
    return (x,y)=>[sin(2.24*y)-cos(.43*x),sin(2.43*x)-cos(2.33*y)];
  }
  register('dejong-smoke','De Jong Smoke','Simulation','Sine and cosine maps build a dense cloud of orbit points.',[spread(.92),param('twist','Torsion',1.6,2.1,1.83,'Feedback of one sine term.'),iterations,orbitDetail],(p,s,t,view)=>orbitDensity(p,s,view,
    p.phaseShift!==undefined?smokeMap(p,s):(x,y)=>[sin(p.twist*y)-cos(-1.91*x),sin(1.47*x)-cos(1.64*y),0],(x,y)=>[x*.5,y*.5],1));

  const age=(value=180,max=360)=>param('steps','Growth time',40,max,value,'Number of discrete simulation steps.',10);
  function reactionGrid(p,seed,model) {
    const size=p.reliefDepth===undefined?64:128, mask=size-1, length=size*size;
    let u=new Float32Array(length), v=new Float32Array(length);
    let nextU=new Float32Array(length), nextV=new Float32Array(length);
    for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
      const n=noise(x*.21,y*.21,seed)-.5, grain=hash(x,y,seed)-.5, i=y*size+x;
      [u[i],v[i]]=model.start(n,grain,x,y,seed);
    }
    for(let step=0;step<p.steps;step++) {
      for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const i=y*size+x, left=y*size+((x-1)&mask), right=y*size+((x+1)&mask);
        const up=((y-1)&mask)*size+x, down=((y+1)&mask)*size+x;
        const a=u[i], b=v[i], du=u[left]+u[right]+u[up]+u[down]-4*a;
        const dv=v[left]+v[right]+v[up]+v[down]-4*b;
        nextU[i]=model.limit(a+model.du*du+model.activate(a,b));
        nextV[i]=model.limit(b+model.dv*dv+model.inhibit(a,b));
      }
      [u,nextU]=[nextU,u]; [v,nextV]=[nextV,v];
    }
    if(p.reliefDepth!==undefined){
      const readU=reconstruct(u,size), readV=reconstruct(v,size);
      const frequency=(p.recovery===undefined ? 16 : 36)/p.zoom;
      return (x,y)=>{
        // Continuous coordinates break up grid-aligned edges in the cellular models.
        const X=x*frequency+64+.65*sin(4*y)+.21*sin(11*x+9*y);
        const Y=y*frequency+64+.69*cos(3*x)+.23*sin(8*y-7*x);
        // Combine the central concentration with its neighbours to suppress
        // the one-cell stair steps of saturated activator patches.
        const a=p.recovery!==undefined?readU(X,Y):.6*readU(X,Y)+.1*(
          readU(X-.64,Y)+readU(X+.64,Y)+readU(X,Y-.64)+readU(X,Y+.64));
        if(p.recovery!==undefined)return enamel(model.light(a,readV(X,Y)),p.reliefDepth);
        return enamel(p.feed===undefined ? .5+a*1.54 : (a-.55)*1.15,p.reliefDepth);
      };
    }
    for(let i=0;i<length;i++) u[i]=model.light(u[i],v[i]);
    return (x,y)=>sampleGrid(u,size,x*22/p.zoom+32,y*22/p.zoom+32,true);
  }
  const signed=x=>Math.max(-2,Math.min(2,x));
  register('turing-activator','Turing Skin','Simulation','A cubic activator and faster-diffusing inhibitor produce stripes and spots.',[spread(1),param('steps','Growth time',10,600,230,'Number of discrete simulation steps.',10),param('gain','Activation',.67,.85,.77,'Linear self-feedback of the activator.')],(p,s)=>reactionGrid(p,s,{
    start:(n,g)=>[.14*n+.23*g,.08*g],du:.023,dv:.185,limit:signed,
    activate:(a,b)=>.45*(p.gain*a-b-a*a*a+.025),inhibit:(a,b)=>.45*(.55*a-.62*b),
    light:(a)=>.09+.84*smooth(clamp(.5+a*1.6))
  }));
  register('brusselator-cells','Brusselator','Simulation','The autocatalytic A + U²V reaction produces a cellular diffusion pattern.',[spread(1.04),age(420,650),param('feed','Feed',1.74,2.04,1.92,'The B parameter of the Brusselator.')],(p,s)=>reactionGrid(p,s,{
    start:(n,g)=>[1+.23*n+.25*g,p.feed-.13*n],du:.017,dv:.22,limit:x=>Math.max(0,Math.min(5,x)),
    activate:(a,b)=>.2*(1-(p.feed+1)*a+a*a*b),inhibit:(a,b)=>.2*(p.feed*a-a*a*b),
    light:(a)=>.065+.88*smooth(clamp((a-.55)*1.12))
  }));
  register('excitable-waves','Excitable Waves','Simulation','Brief pulses propagate through a FitzHugh–Nagumo excitable medium.',[spread(1),age(80,240),param('recovery','Recovery',.18,.47,.3,'Return rate of the slow variable.')],(p,s)=>reactionGrid(p,s,{
    start:(n,g,x,y,seed)=>[n>.24+.09*sin(y*.3) ? 1.15 : -.98, -.49+.52*(noise(x*.085,y*.085,seed+7)-.5)],
    du:.18,dv:.012,limit:signed,
    activate:(a,b)=>.25*(a-a*a*a/3-b+.17),inhibit:(a,b)=>.105*(a+.58-p.recovery*b),
    light:(a,b)=>.07+.62*smooth(clamp((a+1)*.52))+.28*wave(b*.6+.15)
  }));

  function crystalSurface(grid,size,bevel){
    const read=reconstruct(grid,size);
    return (x,y)=>{
      if(abs(x)>=64||abs(y)>=64)return .025;
      const v=read(64+x,64+y);
      return .025+.94*clamp(v*(1-bevel*.7)+bevel*(.56*smooth(clamp(4*v-.68))+.34*exp(-90*(v-.38)**2)));
    };
  }
  register('snowflake-front','Snowflake Front','Mineral','A six-directional ice front grows on a grid governed by neighborhood thresholds.',[spread(.96),age(60,80),param('branch','Branching',.25,.84,.65,'Growth tendency of isolated edge cells.')],(p,s)=>{
    const size=128, grid=new Float32Array(size*size), next=new Float32Array(size*size);
    const dirs=[[1,0],[0,1],[-1,1],[-1,0],[0,-1],[1,-1]];
    grid[64*size+64]=1;
    for(let t=1;t<=p.steps;t++) {
      next.set(grid);
      const lo=Math.max(2,64-t), hi=Math.min(125,64+t);
      for(let y=lo;y<=hi;y++) for(let x=lo;x<=hi;x++) {
        const i=y*size+x;
        if(grid[i]) continue;
        let neighbors=0;
        for(const [dx,dy] of dirs) neighbors+=Number(grid[i+dx+dy*size]>0);
        const q=x-64,r=y-64;
        const axis=Math.min(abs(q),abs(r),abs(q+r));
        const texture=hash(x,y,s);
        const ray=Math.max(abs(q),abs(r),abs(q+r));
        const side=pow(.5+.5*cos(ray*.71),4);
        const chance=p.branch*(.39+.31*side)+.69/(1+axis*.85);
        if((neighbors===1 && texture<chance) || (neighbors===2 && texture<chance*.32))
          next[i]=.97-.55*t/p.steps;
      }
      grid.set(next);
    }
    if(p.bevel!==undefined){
      const sample=crystalSurface(grid,size,p.bevel);
      return (x,y)=>{
        const r=y*55/p.zoom/.8660254;
        return sample(x*55/p.zoom-.5*r,r);
      };
    }
    return (x,y)=>{
      const r=y*55/p.zoom/.8660254, q=x*55/p.zoom-.5*r;
      return .035+.93*sampleGrid(grid,size,q+64,r+64,false);
    };
  });
  const facets=(value=8)=>param('facets','Crystal directions',4,12,value,'Number of polygon directions.',1);
  register('faceted-nucleation','Crystal Grains','Mineral','Anisotropic growth fronts meet between weighted seeds.',[scale(2.4,1.3,4.2),facets(6)],(p,s)=>{
    const grain=(dx,dy,a)=>{const t=atan2(dy,dx)-a;return length(dx,dy)*cos((fract(t*p.facets/tau+.5)-.5)*tau/p.facets);};
    return (x,y)=>{
      x*=p.scale;y*=p.scale;
      const ix=floor(x),iy=floor(y);let first=Infinity,second=Infinity,angle=0;
      for(let j=-1;j<=1;j++) for(let i=-1;i<=1;i++) {
        const u=ix+i,v=iy+j,a=hash(u,v,s+3)*tau;
        const d=grain(x-u-.15-.7*hash(u,v,s),y-v-.15-.7*hash(u,v,s+1),a);
        if(d<first){second=first;first=d;angle=a;}else if(d<second)second=d;
      }
      return .09+.59*(1-exp(-12*(second-first)))+.29*wave(4*first+.15*sin(angle));
    };
  });
  register('dendritic-front','Dendritic Plate','Mineral','Iterated cell growth sends branching dendrites out from an angular front.',[spread(1.12),age(70,90),param('bias','Directional bias',.22,.85,.62,'Growth advantage along the axes.')],(p,s)=>{
    const size=128, grid=new Float32Array(size*size);let frontier=[64*size+64];grid[frontier[0]]=1;
    for(let t=1;t<=p.steps && frontier.length;t++){
      const grown=[];
      for(const i of frontier) for(const offset of [1,-1,size,-size]){
        const k=i+offset,x=k%size,y=floor(k/size);
        if(x<2||x>=126||y<2||y>=126||grid[k])continue;
        const straight=Math.min(abs(x-64),abs(y-64)), arm=pow(.5+.5*cos(.45*(x+y)),5);
        if(hash(k,t,s)<.24+p.bias/(1+straight*.42)+.27*arm){
          grid[k]=.99-.55*t/p.steps;grown.push(k);
        }
      }
      frontier=grown;
    }
    if(p.bevel!==undefined){
      const sample=crystalSurface(grid,size,p.bevel);
      return (x,y)=>sample(x*55/p.zoom,y*55/p.zoom);
    }
    return (x,y)=>.025+.95*sampleGrid(grid,size,64+x*55/p.zoom,64+y*55/p.zoom,false);
  });

  register('airy-aperture','Airy Disc','Optics','Far-field diffraction from a circular aperture with a central mask.',[density(9,3,16),param('obstruction','Central obstruction',0,.78,.42,'Inner disc radius relative to the aperture.')],(p,s,t)=>{
    function aperture(v) {
      // Angular quadrature of the circular aperture's Fourier transform.
      if(abs(v)<.0001)return 1;
      let sum=0;
      for(let i=0;i<32;i++){const a=(i+.5)*Math.PI/32;sum+=cos(a)*sin(v*cos(a));}
      return 2*sum/(32*v);
    }
    const table=Float32Array.from({length:2048},(_,i)=>{
      const q=i*.065, k=p.obstruction;
      return abs((aperture(q)-k*k*aperture(k*q))/(1-k*k))**.45;
    });
    return (x,y)=>{
      const q=length(x+.18*cos(t),y+.18*sin(t))*p.density*3.2/.065, i=floor(q);
      return .035+.94*(i>=2047?0:mix(table[i],table[i+1],q-i));
    };
  });
  register('newton-film','Newton Rings','Optics','Two reflected waves interfere as a curved thin film changes thickness.',[density(11,4,22),param('tilt','Wedge slope',0,.85,.35,'Linear thickness gradient in addition to the curvature.')],(p,s,t)=>(x,y)=>{
    const h=.68*x*x+1.12*y*y+p.tilt*(x*cos(t)+y*sin(t));
    return .09+.88*(.7*wave(p.density*h)+.3*wave(p.density*h*.82+.13));
  });
  register('talbot-grating','Talbot Weave','Optics','Spatial frequencies combine at the self-imaging distance of a periodic grating.',[density(9,4,16),param('distance','Talbot distance',.12,1.25,.63,'Propagation distance in units of the self-imaging length.')],(p,s,t)=>{
    const phases=Array.from({length:7},(_,i)=>-Math.PI*i*i*p.distance);
    return (x,y)=>{
      let a=.34,b=0;
      const q=(y+.035*sin(8*x+t))*p.density*tau;
      for(let k=1;k<=6;k++){
        const c=sin(k*.31*Math.PI)*cos(k*q)/k, phase=phases[k]*(.52+.44*clamp(x+.5));
        a+=c*cos(phase);b+=c*sin(phase);
      }
      return .055+.9*(1-exp(-1.35*(a*a+b*b)));
    };
  });
  register('moire-zone','Zone Plate Beats','Optics','Two quadratic-phase zone plates produce curved beat bands.',[density(12,5,20),param('offset','Plate offset',.06,.7,.28,'Distance between the centers of the zone plates.')],(p,s,t)=>(x,y)=>{
    const dx=p.offset*cos(t),dy=p.offset*sin(t);
    const a=p.density*(x*x+y*y), b=p.density*(.82*(x-dx)**2+1.2*(y-dy)**2);
    return .06+.66*wave(a-b)+.22*wave(a)*wave(b);
  });
  register('polarized-stress','Photoelastic Stress','Optics','Stress axes and retardation in a loaded sample viewed through crossed polarizers.',[density(9,3,17),param('load','Load spacing',.22,.9,.57,'Half the distance between the positive and negative stress sources.')],(p,s,t)=>(x,y)=>{
    const ax=x-p.load, bx=x+p.load, a=1/(.045+ax*ax+y*y), b=1/(.045+bx*bx+y*y);
    const u=ax*a-bx*b,v=y*(a-b), direction=sin(2*atan2(v,u)+t);
    return .05+.9*direction*direction*wave(p.density*.095*length(u,v));
  });

  function legacyMycelium(p,s) {
    const size=256, grid=new Float32Array(size*size);
    for(let i=0;i<p.trails;i++){
      let x=2.2*(hash(i,1,s)-.5), y=2.2*(hash(i,2,s)-.5);
      for(let k=0;k<52;k++){
        const ix=floor(128+x*115),iy=floor(128+y*115);
        if(ix<1||ix>254||iy<1||iy>254)break;
        const a=x*p.flow,b=y*p.flow;
        const u=noise(a,b+.04,s)-noise(a,b-.04,s);
        const v=noise(a-.04,b,s)-noise(a+.04,b,s);
        grid[iy*size+ix]+=.14;
        x+=.62*u;y+=.62*v;
      }
    }
    return (x,y)=>.035+.92*(1-exp(-1.1*sampleGrid(grid,size,128+115*x/p.zoom,128+115*y/p.zoom,false)));
  }
  // Preserve all 52 original integration steps. Sample the path between them at
  // the output scale, independent of how the image is split into strips.
  function mycelium(p,s,phase,view) {
    if(!p.threadDetail && p.weft===undefined) return legacyMycelium(p,s);
    const {w,h,a,b,ox,oy}=view;
    const {width,height,unit}=densityPlan(w,h,p.threadDetail,p.weft===undefined?300:140+1.6*p.threadDetail);
    const grid=new Float32Array(width*height);
    const cx=(width-1)/2,cy=(height-1)/2;
    const full=p.weft!==undefined, zoom=full?1+(p.zoom-.55)*.76:p.zoom;
    const d=unit*zoom/115;
    const ink=p.drift!==undefined ? .24*pow(d,1.54) : (full ? .48 : .18)*pow(d,1.8);
    const xs=new Float64Array(53),ys=new Float64Array(53);
    // Seed the visible rectangle plus a guard band in camera space. An arbitrary
    // aspect ratio or camera rotation must never expose a square emitter.
    const spanX=width/unit+.86,spanY=height/unit+.86;
    const total=full?Math.ceil(p.trails*Math.min(9,spanX*spanY/3.2)):p.trails;
    for(let i=0;i<total;i++) {
      const X=hash(i,1,s)-.5,Y=hash(i,2,s)-.5;
      let x=full?(a*spanX*X-b*spanY*Y+ox)/zoom:2.2*X;
      let y=full?(b*spanX*X+a*spanY*Y+oy)/zoom:2.2*Y;
      let end=0;
      for(;end<=52;end++) {
        xs[end]=cx+unit*(a*(zoom*x-ox)+b*(zoom*y-oy));
        ys[end]=cy+unit*(a*(zoom*y-oy)-b*(zoom*x-ox));
        if(end===52 || (!full && (abs(x)>=127/115 || abs(y)>=127/115))) break;
        const u=x*p.flow+(full?p.weft*sin(3*y):0),v=y*p.flow+(full?p.weft*cos(3*x):0);
        if(p.drift!==undefined){
          const wind=p.drift*.027,angle=.91*sin(2.6*x+phase)+.63*cos(4*y-phase);
          const A=.34*noise(u+.44*v,v-.38*u,s+87);
          x+=.39*(noise(u,v+.04,s)-noise(u,v-.04,s))+wind*cos(angle+A);
          y+=.39*(noise(u-.04,v,s)-noise(u+.04,v,s))+wind*sin(angle+A);
        }else{
          x+=.62*(noise(u,v+.04,s)-noise(u,v-.04,s));
          y+=.62*(noise(u-.04,v,s)-noise(u+.04,v,s));
        }
      }
      for(let k=0;k<end;k++) {
        const gx=xs[k],gy=ys[k],sx=xs[k+1]-gx,sy=ys[k+1]-gy;
        // Catmull-Rom tangents keep the flow smooth without moving its knots.
        const ax=k ? (xs[k+1]-xs[k-1])/2 : sx;
        const ay=k ? (ys[k+1]-ys[k-1])/2 : sy;
        const bx=k+1<end ? (xs[k+2]-gx)/2 : sx;
        const by=k+1<end ? (ys[k+2]-gy)/2 : sy;
        const steps=Math.max(1,Math.ceil(1.6*Math.max(abs(sx),abs(sy),abs(ax),abs(ay),abs(bx),abs(by))));
        // Conserve ink per integration step. Slow regions collect more light.
        const weight=ink/steps;
        for(let j=0;j<steps;j++) {
          const t=(j+.5)/steps, f=smooth(t), left=t*(1-t)*(1-t), right=t*t*(t-1);
          depositDensity(grid,width,height,gx+f*sx+left*ax+right*bx,gy+f*sy+left*ay+right*by,weight);
        }
      }
    }
    return (x,y)=>{
      const u=cx+unit*(a*(x-ox)+b*(y-oy)), v=cy+unit*(a*(y-oy)-b*(x-ox));
      return .035+.92*(1-exp(-1.1*readDensity(grid,width,height,u,v)));
    };
  }
  const threadDetail={...param('threadDetail','Thread detail',0,100,100,
    'Resolve continuous threads at export size. Lower for faster renders or set to 0 for the original dotted texture.',1),legacyValue:0};
  register('mycelial-flow','Mycelium Flow','Organic','Particles leave threads in a divergence-free flow derived from noise.',[spread(.91),param('flow','Flow scale',1.2,5.4,2.8,'Number of cells in the noise-derived velocity field.'),param('trails','Threads',400,2400,1300,'Number of independent particle trails.',100),threadDetail],mycelium);
  register('leaf-venation','Leaf Veins','Organic','Successively finer veins branch from a curved midrib toward the leaf margin.',[density(8,4,14),warp(.55)],(p,s,t)=>(x,y)=>{
    const yy=y+.12, xx=x+.12*sin(2.4*yy+t), edge=.76*sin(Math.PI*clamp((yy+1)*.49));
    const a=abs(xx), b=yy+.72*a+.19*p.warp*sin(9*a+t);
    const side=abs(fract(b*p.density*.48)-.5);
    const veins=exp(-116*side*side)*exp(-1.7*a)+.53*exp(-1900*xx*xx);
    const mesh=exp(-100*abs(fract((b-.6*a)*p.density*1.8)-.5)**2);
    const inside=smooth(clamp(36*(edge-a)));
    return .035+inside*(.20+.49*veins+.13*mesh+.09*noise(x*32,y*32,s))+.13*exp(-1450*(edge-a)**2);
  });
  register('cell-membranes','Cell Membranes','Organic','Nuclei sit inside soft cell walls separated by thin membranes.',[scale(3,1.7,5.5),warp(.38)],(p,s)=>(x,y)=>{
    const u=x*p.scale+p.warp*(noise(x*2.1,y*2.1,s)-.5),v=y*p.scale+p.warp*(noise(x*2.1,y*2.1,s+1)-.5);
    const ix=floor(u),iy=floor(v);let total=0,strongest=0;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const cx=ix+i,cy=iy+j,dx=u-cx-.19-.62*hash(cx,cy,s+8),dy=v-cy-.19-.62*hash(cx,cy,s+9);
      const q=exp(-7.5*(dx*dx+dy*dy));total+=q;strongest=Math.max(strongest,q);
    }
    const membrane=clamp(2.5*(1-strongest/(total||1)));
    return .065+.59*membrane*membrane+.29*pow(strongest,4);
  });
  register('lichen-colonies','Lichen Colonies','Organic','Thresholded noise at several scales creates colonies with grainy circular margins.',[scale(4.1,1.5,7.5),param('coverage','Coverage',.33,.68,.5,'Lower values allow more colonies.')],(p,s)=>(x,y)=>{
    const z=fbm(x*p.scale,y*p.scale,s), age=z-p.coverage+.085*(noise(x*24,y*24,s+8)-.5);
    const cover=smooth(clamp(age*25));
    return .07+.51*cover+.34*exp(-1600*(age-.025)**2)+.07*noise(x*75,y*75,s);
  });
  register('siphonophore','Siphonophore','Organic','Translucent ribbed chambers follow a curved body axis.',[density(10,4,16),warp(.75)],(p,s,t)=>(x,y)=>{
    const yy=y+.07*cos(t), axis=.26*p.warp*sin(4*yy+t), a=x-axis;
    const q=(yy+.94)*p.density*.53, i=floor(q), dx=a-.10*sin(i*.9+t);
    const outline=(.34+.16*sin(i*.55+t))*Math.max(.18,1-abs(yy*.95));
    const r=length(dx/outline,2.16*(fract(q)-.5)), skin=exp(-95*(r-.76)**2);
    return .04+exp(-pow(yy/.98,10))*(.5*skin+.36*exp(-2.8*r*r)*wave(6*r+.36*i)+.3*exp(-115*a*a));
  });
  if (typeof module!=="undefined" && module.exports) module.exports={orbitPlan,stepGrayScott,orbitTrapDistance,burningShipOrbit,newtonBasin};
  // Scan-convert the foreground leaves in image space so the CPU preview and PNG
  // strips use identical geometry, including the edges of a partially drawn leaf.
  function palmSilhouette(x, y, height, lean, seed) {
    const crownX=x+lean*height, crownY=y-height;
    const polygons=[[[x-.026*height,y],[x+.026*height,y],
      [x+height*(lean*.22+.017),y-height*.48],[crownX+.012*height,crownY],
      [crownX-.012*height,crownY],[x+height*(lean*.22-.021),y-height*.48]]];
    for (let side=-1;side<=1;side+=2) {
      for (let frond=0;frond<5;frond++) {
        const reach=([.16,.41,.62,.66,.48][frond]+.09*hash(frond,side,seed))*height;
        const rise=([.62,.52,.38,.16,-.02][frond]+.11*hash(side,frond,seed))*height;
        const droop=([-.31,-.17,.01,.23,.46][frond]+.10*hash(frond,side+20,seed))*height;
        const upper=[],lower=[];
        for (let k=0;k<=24;k++) {
          const t=k/24;
          const px=crownX+side*reach*t;
          const py=crownY-2*rise*t*(1-t)+droop*t*t;
          const blade=sin(Math.PI*t)*height*(.056+.005*frond);
          upper.push([px,py-blade*.19]);
          lower.push([px+side*(k%2)*blade*.49,py+blade*(k%2?1.72:.19)]);
        }
        polygons.push(upper.concat(lower.reverse()));
      }
    }
    return polygons;
  }
  function prepareOutrun(p,seed,colors) {
    const rgb=colors.map(color=>[1,3,5].map(i=>parseInt(color.slice(i,i+2),16)));
    const [night,violet,pink,laser,gold]=rgb;
    const blend=(a,b,t)=>a.map((value,i)=>mix(value,b[i],t));
    const ink=night.map(value=>value*.32);
    const farRange=blend(violet,pink,.35),nearRange=blend(night,violet,.35);
    const ridge=(x,n)=>{
      const i=floor(x),t=fract(x);
      return mix(hash(i,n,seed),hash(i+1,n,seed),t);
    };
    const sunAnchor=.45+.11*hash(75,12,seed);
    const gridOffset=hash(81,6,seed);
    const horizon=p.horizon;
    let geometry;
    function layout(w,h) {
      const aspect=w/h, sunX=sunAnchor*aspect;
      const radius=p.sun*Math.min(1,aspect);
      const sunY=horizon-.052-radius*.59;
      const far=new Float64Array(w),near=new Float64Array(w);
      for (let i=0;i<w;i++) {
        const x=(i+.5)/h;
        const valley=clamp(abs(x-sunX)/(.4+aspect*.12));
        far[i]=horizon-(.023+.085*ridge(x*4.2,12)+.045*ridge(x*12,24)+.013*ridge(x*41,8))*(.36+1.23*valley);
        near[i]=horizon-(.008+.078*ridge(x*5.7,51)+.028*ridge(x*19,42)+.012*ridge(x*54,19))*(.24+1.58*valley);
      }
      const palms=[];
      if (p.palms>0) {
        for (const [j,anchor,size,lean] of [[0,.13,.48,.20],[1,.89,.41,-.18],[2,.26,.24,-.19],[3,.82,.22,.23]]) {
          const scale=(.26+.74*p.palms)*size*(.92+.17*hash(j,23,seed))*Math.min(1,aspect);
          const x=(anchor+.046*(hash(j,35,seed)-.5))*aspect;
          const y=horizon+(.04+.12*size/.43)*p.palms;
          palms.push(...palmSilhouette(x,y,scale,lean,seed+j*125));
        }
      }
      return {w,h,sunX,sunY,radius,far,near,palms:palms.map(points=>({points,top:Math.min(...points.map(p=>p[1])),bottom:Math.max(...points.map(p=>p[1]))}))};
    }
    return function paint(ctx,w,h,x0=0,y0=0,tw=w,th=h) {
      if (!geometry || geometry.w!==w || geometry.h!==h) geometry=layout(w,h);
      const {sunX,sunY,radius,far,near,palms}=geometry;
      const image=ctx.createImageData(tw,th), data=image.data, aa=.75/h;
      const feather=(distance,edge)=>clamp(.5-distance/(2*edge));
      for (let j=0;j<th;j++) {
        const y=(y0+j+.5)/h, sky=y<horizon;
        const depth=Math.max(.00001,y-horizon),denom=1-horizon;
        const haze=exp(-abs(y-horizon)*11);
        const skyColor=blend(night,violet,.09+.91*clamp(y/horizon)**1.35);
        const back=sky?blend(skyColor,pink,haze*(.41+.36*p.glow)):
          blend(night,violet,.25+.58*exp(-depth*4));
        const sunHeight=clamp((y-sunY+radius)/(2*radius));
        const sunColor=blend(gold,pink,smooth(sunHeight));
        const stripePos=(sunHeight-.32)*9, gap=Math.max(0,(sunHeight-.32)*.65);
        const stripe=sunHeight<.32?1:1-feather((abs(fract(stripePos)-.5)-gap*.5)*2*radius/9,aa);
        const pitch=depth*p.grid;
        const projection=.56+(.64-p.grid)*1.8;
        const rowPhase=projection/depth+gridOffset;
        const rowDist=abs(rowPhase-Math.round(rowPhase))*depth*depth/projection;
        const gridFade=smooth(clamp((depth-.012)/.12));
        const laneWidth=p.road*depth*1.72;
        const sunDY=(y-sunY)/radius;
        const glow=p.glow,core=.0012+.0011*depth, halo=.003+.011*glow;
        for (let i=0;i<tw;i++) {
          const column=x0+i, x=(column+.5)/h, dx=x-sunX;
          let surface=back, accent=pink, light=0;
          if (sky) {
            const sunDist=sqrt((dx/radius)**2+sunDY*sunDY);
            light=glow*.52*exp(-2.95*Math.max(0,sunDist-1))*(.65+.35*sunHeight);
            const starX=x*69,starY=y*69;
            const star=hash(floor(starX),floor(starY),seed+617);
            if (star>.913 && sunDist>1.05) {
              const offsetX=fract(starX)-.2-.60*fract(star*957);
              const offsetY=fract(starY)-.2-.60*fract(star*557);
              const spark=feather((length(offsetX,offsetY)-(.04+.085*fract(star*307)))/69,aa);
              if (spark>0) {accent=gold;light=Math.max(light,spark*(.54+.34*star)*(1-.55*haze));}
            }
            const mask=feather((sunDist-1)*radius,aa)*stripe;
            if (mask>0) {
              surface=blend(back,pink,light);
              accent=sunColor;light=mask;
            }
            if (y>=far[column]) {surface=farRange;accent=pink;light=.20*exp(-(y-far[column])*60);}
            if (y>=near[column]) {surface=nearRange;accent=laser;light=(.14+.26*glow)*exp(-(y-near[column])*440);}
          } else {
            const colPhase=dx/pitch;
            const colDist=abs(colPhase-Math.round(colPhase))*pitch;
            const lineDist=Math.min(rowDist,colDist);
            accent=colDist<rowDist?laser:pink;
            light=gridFade*(.82*feather(lineDist-core,aa)+.49*glow*exp(-lineDist/halo));
            if (laneWidth>0) {
              const curb=abs(dx)-laneWidth;
              const roadMask=feather(curb,aa);
              if (roadMask>0) {
                const shoulder=clamp(1-abs(curb)/(.11*depth));
                surface=blend(back,ink,(.72-.27*shoulder)*roadMask);
                light*=1-roadMask;
                const dash=abs(dx)<.014*depth && fract(.68/depth+gridOffset)<.51;
                if (dash) {accent=gold;light=gridFade*.85;}
              }
              const edge=abs(curb);
              if (edge<halo*5) {
                accent=pink;
                light=Math.max(light,gridFade*(feather(edge-core*1.45,aa)+.48*glow*exp(-edge/halo)));
              }
            }
            if (depth<.025) {accent=pink;light=Math.max(light,(.28+.5*glow)*exp(-depth*170));}
          }
          const offset=(j*tw+i)*4;
          light=clamp(light);
          for (let c=0;c<3;c++) data[offset+c]=mix(surface[c],accent[c],light);
          data[offset+3]=255;
        }
        // Intersections are in absolute image coordinates, even inside a strip.
        for (const silhouette of palms) {
          if (y<silhouette.top || y>=silhouette.bottom) continue;
          const polygon=silhouette.points, cuts=[];
          for (let a=polygon.length-1,b=0;b<polygon.length;a=b++) {
            const [ax,ay]=polygon[a],[bx,by]=polygon[b];
            if ((ay<=y && by>y)||(by<=y && ay>y)) cuts.push(h*(ax+(y-ay)*(bx-ax)/(by-ay)));
          }
          cuts.sort((a,b)=>a-b);
          for (let cut=0;cut+1<cuts.length;cut+=2) {
            const left=cuts[cut],right=cuts[cut+1];
            for (let x=Math.max(x0,floor(left));x<Math.min(x0+tw,Math.ceil(right));x++) {
              const coverage=clamp(Math.min(x+1,right)-Math.max(x,left))*clamp(4*p.palms);
              const o=(j*tw+x-x0)*4;
              for (let c=0;c<3;c++) data[o+c]=mix(data[o+c],ink[c],coverage);
            }
          }
        }
      }
      ctx.putImageData(image,x0,y0);
    };
  }
  entries.push({id:'synthwave-outrun',name:'Synthwave / Outrun',category:'Landscapes',
    defaultPalette:'outrun-sunset',defaultPresetName:'Neon Sunset',
    description:'A striped sun above mountain ridges, a glowing perspective grid and palm silhouettes.',
    params:[
      param('horizon','Horizon',.36,.77,.62,'Horizon position measured from the top of the image.'),
      param('sun','Sun disc',.085,.33,.23,'Solar radius relative to the shorter image edge.',.005),
      param('glow','Glow',0,1,.75,'Intensity of the atmospheric halo and neon lines.'),
      param('grid','Grid spacing',.18,.64,.36,'Longitudinal and transverse divisions of the perspective grid.'),
      param('road','Highway',0,1,.0,'Width of the dark road. At zero the grid runs continuously.'),
      param('palms','Palms',0,1,0,'Silhouette size. At zero the foreground stays open.')
    ],prepareRaster:prepareOutrun,
    render(ctx,w,h,p,seed,colors){prepareOutrun(p,seed,colors)(ctx,w,h);}
  });
  function burningShipOrbit(cx,cy,limit) {
    let x=0, y=0, radiusSquared=0, steps=0;
    while (steps<limit && radiusSquared<=16) {
      const nextX=x*x-y*y+cx;
      y=2*abs(x*y)+cy;
      x=nextX;
      radiusSquared=x*x+y*y;
      steps++;
    }
    return {x,y,radiusSquared,steps};
  }
  register('burning-ship','Burning Ship','Fractals',
    'Folded complex orbits carve dark hulls and branching masts into escape-time contours.',
    [param('zoom','Magnification',.65,7,1.3,'Move from the full hull into the antenna near its bow.'),
     param('bands','Contour frequency',.08,.75,.32,'Set the spacing between escape-time contours.')],
    p=>(x,y)=>{
      const cx=-1.73+(x+.4)/p.zoom, cy=-.045+(y-.34)/p.zoom;
      const orbit=burningShipOrbit(cx,cy,72);
      if (orbit.radiusSquared<=16) return .028;
      const escape=orbit.steps+1-Math.log2(.5*log(orbit.radiusSquared));
      return .12+.58*(1-exp(-escape*.14))+.26*wave(escape*p.bands);
    });

  // One unit interval per cube root; the fraction shades convergence speed.
  function newtonBasin(x,y,relaxation) {
    const third=relaxation/3;
    for (let step=0;step<40;step++) {
      const root=x>abs(y)/Math.sqrt(3) ? 0 : y>=0 ? 1 : 2;
      const dx=x-(root===0 ? 1 : -.5);
      const dy=y-(root===0 ? 0 : root===1 ? Math.sqrt(3)/2 : -Math.sqrt(3)/2);
      if (dx*dx+dy*dy<1e-8) return root+1-exp(-step*.12);
      const squared=x*x+y*y;
      if (squared<1e-16) break;
      const inverse=third/(squared*squared);
      const nextX=(1-third)*x+inverse*(x*x-y*y);
      y=(1-third)*y-inverse*2*x*y;
      x=nextX;
    }
    return -1;
  }
  register('newton-basins','Newton Basins','Fractals',
    'Three cubic roots divide the plane into basins with interlocking boundaries.',
    [param('relaxation','Relaxation',.55,1.6,1,'Scale each Newton step to change the basin boundaries.'),
     param('zoom','Magnification',.55,4,1.1,'Magnify the boundary near the center of the three basins.')],
    p=>(x,y)=>{
      const value=newtonBasin(.055+1.55*x/p.zoom,-.018+1.55*y/p.zoom,p.relaxation);
      return value<0 ? .015 : .05+.31*value;
    });
  // Catalog 3. Keep the introduction version with each world so older jobs
  // can reproduce their exact draw order, including vector worlds.
  const expansionStart=entries.length;
  function starField(x,y,s){
    const u=x*22,v=y*22,i=floor(u),j=floor(v),light=hash(i,j,s);
    if(light<.74)return 0;
    const dx=u-i-.16-.68*hash(i,j,s+1),dy=v-j-.16-.68*hash(i,j,s+2);
    return .82*exp(-(dx*dx+dy*dy)*(38+530*(1-light)));
  }
  register('ringed-giant','Ringed Giant','Space',
    'A grazing light reveals the cloud belts of a planet between the near and far sides of an icy ring.',
    [param('radius','Planet radius',.29,.87,.61,'Size of the planet relative to half the short edge.'),
     param('tilt','Ring opening',.09,.61,.29,'Open the projected ring plane towards the viewer.'),
     param('phase','Light phase',-.78,.95,.42,'Move the terminator across the cloud deck.')],
    (p,s,t)=>{
      const light=sqrt(1-p.phase*p.phase),rise=sqrt(1-p.tilt*p.tilt);
      return (x,y)=>{
        const u=x/p.radius,v=y/p.radius,r2=u*u+v*v,ring=length(u,v/p.tilt);
        if((v>0||r2>1)&&ring>1.31&&ring<2.34&&abs(ring-1.88)>.043&&abs(ring-2.21)>.012){
          const z=v*rise/p.tilt,along=-light*u+p.phase*z;
          const shade=along<0&&ring*ring-along*along<1?.29:1;
          return shade*(.28+.32*noise(ring*16,1,s)+.22*wave(ring*27+t)+.14*wave(ring*4));
        }
        if(r2<=1){
          const z=sqrt(1-r2),lat=v*rise+z*p.tilt;
          const f=lat+.057*fbm(4*u,9*lat,s);
          const bands=.56+.25*noise(f*13,1,s)+.11*wave(16*f)+.08*wave(31*f);
          return .034+bands*sqrt(clamp(-u*light+z*p.phase))+.28*pow(1-z,4);
        }
        return .035+.16*exp(-2.6*(r2-1))+.09*fbm(x,y,s)+starField(x,y,s);
      };
    });
  entries.at(-1).defaultPalette='study-lunar-eclipse';

  register('aurora-fjord','Aurora Fjord','Landscapes',
    'Ribbons of polar light and a distant ridgeline ripple in a dark inlet.',
    [param('folds','Curtain folds',.65,4.2,1.8,'Gather the curtains into tighter folds.'),
     param('horizon','Waterline',.07,.75,.45,'Balance the sky and its reflection.'),
     param('lift','Curtain height',.15,.85,.53,'Extend the rays above the lower rim.')],
    (p,s,t,{a,b,ox,oy})=>(x,y)=>{
      // Keep the horizon level, even when the shared seed transform rotates.
      const u=a*(x-ox)+b*(y-oy),v=-b*(x-ox)+a*(y-oy),d=v-p.horizon;
      const ripple=d>0?noise(u*12/(.22+d),d*145,s)-.5:0;
      const h=abs(d)+ripple*.34,X=u+ripple*.09;
      let sky=.09+.19*exp(-2*h)+starField(X,h,s)*.76;
      for(let j=0;j<2;j++){
        const w=X*p.folds+.26*sin(t+3*X+j*3)+j*21;
        const height=h-.22-.31*j-.36*noise(w,5,s)-.11*sin(w*4+t);
        const intensity=.28+.38*noise(w*12,6,s)+.29*noise(w*56,4,s);
        sky+=intensity*exp(-Math.max(0,height)*1.8/p.lift)*smooth(clamp(1+height*22))*(1-.32*j);
      }
      const peak=fbm(X*3,1,s)*.35+.056*noise(X*34,3,s);
      if(h<peak)sky=.04+.12*h+.12*noise(X*22,h*7,s)*smooth(clamp((h-peak+.07)*14));
      if(h<.12*fbm(X*6,7,s)+.055*noise(95*X,4,s))sky=.022;
      return d>0?.062+.63*sky+.13*ripple:sky;
    });
  entries.at(-1).defaultPalette='study-aurora-arc';

  register('kicked-rotor','Kicked Rotor','Chaos',
    'Repeated momentum kicks reveal stable islands inside a chaotic sea on the phase plane.',
    [param('kick','Kick strength',.28,3.8,1.36,'Control how strongly the rotor changes momentum.'),
     param('turns','Iterations',4,24,14,'Follow each trajectory for this many kicks.',1),
     param('zoom','Magnification',.6,2.4,1.28,'Zoom in around the central stable island.')],
    (p,s,t)=>(x,y)=>{
      let q=Math.PI*(1+x/p.zoom)+.12*sin(t),v=Math.PI*y/p.zoom;
      let dq=1,dv=0;
      // Directional stretching of the standard map, with a bounded iteration count.
      for(let i=0;i<p.turns;i++){
        dv+=p.kick*cos(q)*dq;dq+=dv;
        v+=p.kick*sin(q);q+=v;
      }
      const stretch=log(1+dq*dq+dv*dv);
      // Fade subpixel filaments where nearby trajectories have diverged.
      return .06+.8*(1-exp(-.145*stretch))+.27*wave(.21*stretch)*exp(-.014*stretch*stretch);
    });
  entries.at(-1).defaultPalette='study-malachite';

  register('vortex-hologram','Vortex Hologram','Optics',
    'A tilted reference beam splits into forked fringes around a spiral wavefront.',
    [param('charge','Vortex charge',1,12,5,'Number of extra fringes around the dark core.',1),
     param('fringes','Reference tilt',1,12,4,'Increase the number of interference bands.'),
     param('curvature','Wave curvature',-4,4,1.45,'Bend straight fringes into open or closed rings.')],
    (p,s,t)=>(x,y)=>{
      const r2=x*x+y*y,angle=atan2(y,x);
      const signal=(1-exp(-r2*56/p.charge))*exp(-.51*r2);
      const phase=t+tau*(p.fringes*x+p.curvature*r2)+p.charge*angle;
      return .04+.235*(1+signal*signal+2*signal*cos(phase));
    });
  entries.at(-1).defaultPalette='study-electric-rain';

  register('scallop-brocade','Scallop Brocade','Organic',
    'Overlapping shells carry radiating ribs, growth lines and a pale nacre rim.',
    [scale(3.1,1.3,6),param('ribs','Radial ribs',4,24,12,'Number of ridges across each shell.',1),
     param('flare','Shell flare',.46,.98,.79,'Curve the scalloped lower edges.')],
    (p,s)=>(x,y)=>{
      const u=x*p.scale,v=y*p.scale*1.38;
      // The next row may overlap the current one. Resolve the visible shell
      // before computing the local polar coordinates, so both lips agree.
      let j=floor(v),dy=v-j,dx=fract(u+j*.5)-.5;
      if(dy>p.flare*sqrt(clamp(1-4*dx*dx))){
        j++;dy--;dx=fract(u+j*.5)-.5;
      }
      const r=length(dx*2,(dy+.87)/(p.flare+.87)),angle=atan2(dx,dy+.94);
      const edge=p.flare*sqrt(clamp(1-4*dx*dx))-dy;
      const ridge=wave(p.ribs*angle/Math.PI);
      const tint=hash(floor(u+j*.5),j,s);
      return .09+.29*tint+.25*ridge+.12*wave(r*17)+.29*exp(-23*edge)+.1*dy;
    });
  entries.at(-1).defaultPalette='study-peacock-ink';

  register('prism-steps','Prism Steps','Geometry',
    'Three rhombus faces fold into an isometric grid of stepped reliefs with alternating depths.',
    [scale(2.2,.95,5),param('steps','Terraces',2,10,5,'Carve nested ledges into each diamond.',1),
     param('inset','Recess depth',.05,.96,.68,'Deepen the center and shade the terrace edges.')],
    (p,s)=>(x,y)=>{
      // Nearest center on a triangular lattice. The six-sided Voronoi cell
      // splits into three diamonds in the local 120-degree coordinate frame.
      const u=x*p.scale,v=y*p.scale,k=Math.round(v/1.5);
      let dx=0,dy=0,best=Infinity,cell=0;
      for(let j=k-1;j<=k+1;j++){
        const i=Math.round(u/Math.sqrt(3)-j*.5);
        const X=u-Math.sqrt(3)*(i+.5*j),Y=v-1.5*j,r=X*X+Y*Y;
        if(r<best){best=r;dx=X;dy=Y;cell=hash(i,j,s);}
      }
      const side=abs(dx)/Math.sqrt(3),top=dy<-side;
      const a=top?-dy-side:2*side,b=top?-dy+side:dy+side;
      const d=Math.min(a,b,1-a,1-b);
      const relief=clamp(2*d),step=fract(relief*p.steps);
      const light=top?.74:dx<0?.45:.2;
      return light+.22*(cell-.5)+p.inset*(.28*(.5-relief)+.23*(step-.5));
    });
  entries.at(-1).defaultPalette='study-blue-note';

  register('cathedral-glass','Cathedral Glass','Geometry',
    'Mirror sectors turn offset circles into a rose window with lead seams and jewel-like panes.',
    [param('petals','Rose petals',4,18,9,'Number of mirrored lobes around the center.',1),
     param('lead','Lead width',.004,.045,.014,'Widen the dark outlines of each pane.',.001),
     param('opening','Inner rose',.18,.7,.41,'Move the inner row of circular arches.')],
    (p,s,t)=>(x,y)=>{
      const r=length(x,y),sector=tau/p.petals;
      const phi=abs(fract(atan2(y,x)/sector+.5)-.5)*sector;
      const u=r*cos(phi),v=r*sin(phi);
      const A=length(u-p.opening,v)-.28,B=length(u-.68,v)-.235;
      const C=length(u-.64*cos(sector/2),v-.64*sin(sector/2))-.265;
      const D=length(u-.94,v)-.14;
      const seam=Math.min(abs(A),abs(B),abs(C),abs(D),abs(r-.16),abs(r-.86),abs(r-1),v);
      const pane=(A<0?1:0)+(B<0?2:0)+(C<0?4:0)+(D<0?8:0);
      const glass=.23+.56*hash(pane,r<.86?1:2,s)+.19*fbm(17*x,17*y,s);
      if(r>1)return .05+.14*wave(6*r+t)+.28*pow(wave(2*phi/sector),3);
      if(r<.16)return .08+.9*clamp((.16-r)*14);
      return .025+smooth(clamp(seam/p.lead))*(glass+.26*exp(-70*seam));
    });
  entries.at(-1).defaultPalette='study-ultraviolet-haze';

  register('tidal-press','Tidal Press','Landscapes',
    'Stacked wave profiles break into fine engraved foam lines towards the foreground.',
    [param('rows','Wave rows',4,15,8,'Layer more swells between the top and bottom.',1),
     param('chop','Choppiness',.14,1.3,.83,'Sharpen and lift the windward crests.'),
     param('hatching','Engraved lines',2,11,6,'Cut more fine lines into each wave.',1)],
    (p,s,t,{a,b,ox,oy})=>(x,y)=>{
      const u=a*(x-ox)+b*(y-oy),v=(-b*(x-ox)+a*(y-oy))*p.rows*.5;
      for(let j=floor(v)+2;j>=floor(v)-1;j--){
        const offset=hash(j,1,s),w=u*(3+offset*4)+tau*offset+t;
        const swell=.5+.5*sin(w+.63*sin(w)+.44*sin(w*2.7));
        const d=v-j+p.chop*(.84*swell+.25*noise(7*u,j,s)+.08*sin(w*6));
        if(d<0)continue;
        const foam=exp(-5*d)*(.68+.28*noise(37*u,j,s));
        const lines=pow(wave((d+.12*sin(2*w+d))*p.hatching),5);
        return .055+.31*offset+foam+.23*lines*exp(-.65*d);
      }
      return 0;
    });
  entries.at(-1).defaultPalette='marine';
  for(const entry of entries.slice(expansionStart))entry.catalogVersion=3;
  // Archived projects use the original parameter lists and the corresponding paint paths.
  function revise(id, additions, overrides={}){
    const g=entries.find(item=>item.id===id);
    g.originalParams=g.params;
    g.params=[...g.params.map(spec=>({...spec,...overrides[spec.key]})),...additions];
  }
  revise('timber-rings',[param('latewood','Latewood',.1,1,.68,'Density of dark wood deposited at the end of each season.')]);
  revise('chladni-plate',[param('overtone','Mode separation',1,12,4,'Interval between the two standing waves.',1),
    param('bend','Plate curvature',0,1.35,.31,'Bend the vibrating surface along two axes.')]);
  revise('gabor-weave',[param('tension','Thread curvature',0,1.4,.61,'Bend the local interference bands.')]);
  revise('spiral-galaxy',[param('inclination','Disc inclination',1,3.8,1.76,'View the spiral from above or along its edge.')]);
  revise('quasicrystal',[param('facet','Facet sharpness',1,7,3.4,'Contrast and width of the rosette edges.')]);
  for(const id of ['gray-scott','turing-activator','brusselator-cells','excitable-waves'])
    revise(id,[param('reliefDepth','Edge relief',0,1,.72,'Catch the light along the reaction front.')]);
  for(const id of ['snowflake-front','dendritic-front'])
    revise(id,[param('bevel','Crystal bevel',0,1,.8,'Gloss and edge contrast along crystal branches.')]);
  revise('henon-fold',[param('fan','Fold spread',.22,1.62,1.02,'Open a fan of nested projections.')],{zoom:{value:1.04}});
  revise('ikeda-knot',[param('refraction','Phase depth',5.65,6.55,5.98,'Phase shift of the returning beam.')],{zoom:{value:1.07}});
  revise('dejong-smoke',[param('phaseShift','Phase shift',-1.45,1.45,.24,'Offset the two feedback waves.')],{twist:{min:.45,max:4.7},zoom:{value:1.12}});
  revise('mycelial-flow',[param('weft','Cross flow',0,.76,.27,'Deflect neighboring trails across the current.')],{
    threadDetail:{help:'Resolve finer strands at export size. Lower to reduce render cost.'},
    zoom:{help:'Magnify the full-frame flow. The lowest setting still fills the canvas.'}
  });
  for(const id of ['mandelbrot-coast','siphonophore','burning-ship'])entries.find(g=>g.id===id).retired=true;
  for(const id of ['gabor-weave','orbit-trap']){
    Object.assign(entries.find(g=>g.id===id),{retired:true,retiredSince:6});
  }
  // Current editions
  // Marker controls are serialized with the artwork. Older records have no
  // marker and keep the original paint path even inside workers and strips.
  function edition(id,controls,paint,settings={}){
    const g=entries.find(item=>item.id===id);
    g.v5Params=g.params;
    const overrides={orbitDetail:{help:'Resolve finer paths at export size. Lower to reduce render cost.'},...settings.overrides};
    g.params=[...g.params.map(spec=>({...spec,...overrides[spec.key]})),...controls];
    if(settings.quick)g.quick=settings.quick;
    if(settings.description)g.description=settings.description;
    editions.set(id,{marker:controls[0].key,paint});
  }

  edition('timber-rings',[
    param('cut','Cut offset',0,2.7,1.52,'Move the heart of the trunk across the edge of the frame.'),
    param('pores','Fine grain',0,1,.43,'Reveal fine fibers between growth bands.')
  ],(p,s,t)=>{
    // Accumulate smooth lobes across irregular annual bands, without a sawtooth seam.
    const cx=cos(t)*p.cut,cy=sin(t)*p.cut;
    return (x,y)=>{
      const grain=fbm(1.6*x,1.6*y,s)-.5;
      const X=x-cx+p.warp*.33*grain,Y=y-cy+p.warp*.18*sin(x*2.1+t);
      const r=length(X,Y*1.14);
      const ring=r+p.warp*(.11*grain+.018*sin(6*x+2*y+t))+.028*sin(3*r+t);
      const growth=ring*(2.2+.49*p.density);
      const f=growth+.46*(noise(growth*.44,1,s+21)-.5);
      const fine=noise(36*ring,3*x+2*y,s+38);
      const band=.5+.5*cos(f*tau+.24*fine);
      const shade=.16*sin(ring*4.6+t)+.28*grain+.12*noise(f*.24,1,s+3);
      const fiber=(noise(ring*190,x*10-y*6,s+1)-.5)*.11+.065*sin(49*f+3*fine);
      return .45+shade+.072*sin(f*tau)-(.06+.16*p.latewood)*band**7+
        p.pores*(fiber+.14*(fine-.5));
    };
  },{quick:['cut','density','warp'],overrides:{density:{value:7},warp:{value:.56}},
     description:'Fine fibers and irregular annual bands follow a cross section cut away from the heart of the tree.'});

  edition('spiral-galaxy',[
    param('zoom','Zoom',.38,2.8,1.08,'Move from a distant group of galaxies into a dust lane.'),
    param('galaxies','Galaxies',1,4,1,'Number of luminous disks in the frame.',1),
    param('dust','Dust lanes',0,1,.63,'How much light is absorbed by the dust between arms.'),
    param('stars','Star field',0,1.8,.87,'Brightness of individual stars and stellar clusters.'),
    param('angle','Disc angle',-135,135,-14,'Rotate the primary disk in degrees.',1)
  ],(p,s,t,view)=>{
    const wide=view.w>=view.h,aspect=Math.max(view.w,view.h)/Math.min(view.w,view.h);
    const disks=Array.from({length:p.galaxies},(_,i)=>{
      const fraction=(i+.5)/p.galaxies-.5;
      const along=fraction*Math.min(2.42,1.34*aspect);
      const across=p.galaxies===1?0:(i%2?1:-1)*(.18+.28*hash(i,8,s));
      const X=wide?along:across,Y=wide?across:along;
      const rotation=p.angle*Math.PI/180+(i?3*hash(i,61,s):0);
      const radius=(i?(.63+.3*hash(i,7,s)):1)*p.zoom/(1+.53*(p.galaxies-1));
      return {x:view.a*X-view.b*Y+view.ox,y:view.b*X+view.a*Y+view.oy,
        a:cos(rotation)/radius,b:sin(rotation)/radius,tilt:i?1+2*hash(i,53,s):p.inclination,
        phase:t+i*4.32,sign:i%2?-1:1,seed:s+i*97};
    });
    return (x,y)=>{
      const sky=fbm(1.7*x,1.7*y,s+811);
      let value=.014+.23*sky**3;
      const field=starField(x,y,s)+.61*starField(x*2.5,y*2.5,s+31);
      let birth=0;
      for(const d of disks){
        const dx=x-d.x,dy=y-d.y;
        const u=(d.a*dx+d.b*dy),v=(d.a*dy-d.b*dx);
        const q=v*d.tilt, r=length(u,q);
        if(r>2.65)continue;
        const fog=fbm(u*6,q*6,d.seed), knots=fbm(u*27,q*27,d.seed+71);
        const gas=.57*fog+.43*knots;
        const phase=(atan2(q,u)*p.density-d.sign*p.twist*log(.14+r)*2.65+d.phase)/tau+.66*(gas-.5);
        const arms=wave(phase)**3, lane=wave(phase-.17)**8;
        const disk=exp(-1.69*r)*smooth(clamp(2.65-r));
        const core=exp(-5.1*length(u,1.18*v));
        const glow=arms*(.26+2.72*gas*gas);
        const extinction=1-p.dust*(.9*lane*gas+.4*(1-fog));
        value+=(disk*(.18+glow+.17*knots)+1.22*core)*extinction;
        birth+=disk*(.23+2.2*glow);
      }
      return value+p.stars*(.56*field+birth*(field+.38*noise(310*x,310*y,s)));
    };
  },{quick:['zoom','galaxies','inclination'],overrides:{density:{label:'Spiral arms'}}});

  edition('quasicrystal',[
    param('zoom','Zoom',.24,2.5,.9,'Zoom out for a larger patch of the interference pattern.'),
    param('etch','Edge light',0,1,.57,'Illuminate the fine boundaries between facets.')
  ],(p,s,t,{w,h})=>{
    const freq=tau*p.scale/p.zoom;
    const axes=Array.from({length:p.density},(_,i)=>[freq*cos(i*Math.PI/p.density),freq*sin(i*Math.PI/p.density)]);
    const edgeWidth=Math.max(.012,Math.min(.24,freq/Math.min(w,h)*1.3));
    return (x,y)=>{
      let z=0;
      for(let i=0;i<axes.length;i++)z+=cos(axes[i][0]*x+axes[i][1]*y+t);
      const facet=sin(z*.95);
      const d=abs(facet)/edgeWidth;
      const lit=.47+.31*Math.tanh(facet*p.facet*1.7)+.095*cos(4*z);
      return lit+p.etch*(.45/(1+d*d)-.18*cos(z*2.8));
    };
  },{quick:['zoom','facet','density'],overrides:{facet:{min:1,max:19,value:9.5},scale:{value:2.5}}});
  // v6 uses a 256-square periodic reaction field and an isotropic nine-point
  // stencil. Reconstruct concentration before evaluating the optical surface.
  // Four immutable planes (1 MiB) serve palette swaps, camera moves and crops.
  const reactionCache=new Map();
  function solveReaction(p,s){
    const size=256,len=size*size,mask=size-1;
    const garden=p.morphology!==undefined,waves=p.recovery!==undefined;
    const bruss=p.feed!==undefined;
    let u=new Float32Array(len),v=new Float32Array(len),U=new Float32Array(len),V=new Float32Array(len);
    if(garden){
      u.fill(1);
      for(let j=0;j<320;j++){
        const X=hash(j,12,s)*size,Y=hash(j,13,s)*size,r=3+4*hash(j,14,s);
        for(let y=floor(Y)-7;y<=Y+7;y++)for(let x=floor(X)-7;x<=X+7;x++){
          const i=(y&mask)*size+(x&mask),m=smooth(clamp(r-length(X-x,Y-y)));
          u[i]=1-m*.5;v[i]=m*(.25+.12*hash(i,j,s));
        }
      }
    }else{
      for(let y=0;y<size;y++)for(let x=0;x<size;x++){
        const i=y*size+x;
        const n=fbm(x*.077,y*.077,s)-.5,f=fbm(x*.033,y*.033,s+44)-.5;
        if(waves){
          u[i]=n>.115+.05*sin(y*.13)?1.15:-.98;
          v[i]=-.49+.82*f;
        }else{
          u[i]=(bruss?1:0)+.45*n+.09*(hash(x,y,s)-.5);
          v[i]=(bruss?p.feed:0)-.16*f;
        }
      }
    }
    const feed=mix(.025,.046,p.morphology??0),kill=mix(.054,.064,p.morphology??0);
    // Diffusion measured per integration step. Diagonals have 1/4 of an axial
    // neighbour's weight, reducing preferred growth along the grid axes.
    const da=(garden?.21:waves?.26:bruss?.024:.026)/6;
    const db=(garden?.105:waves?.019:bruss?.245:.265)/6;
    for(let k=0;k<p.steps;k++){
      for(let y=0;y<size;y++){
        const row=y*size,above=(y-1&mask)*size,below=(y+1&mask)*size;
        for(let x=0;x<size;x++){
          const i=row+x,L=x-1&mask,R=x+1&mask;
          const a=u[i],b=v[i];
          const du=4*(u[row+L]+u[row+R]+u[above+x]+u[below+x])+u[above+L]+u[above+R]+u[below+L]+u[below+R]-20*a;
          const dv=4*(v[row+L]+v[row+R]+v[above+x]+v[below+x])+v[above+L]+v[above+R]+v[below+L]+v[below+R]-20*b;
          if(garden){
            const r=a*b*b;
            U[i]=a+da*du-r+feed*(1-a);
            V[i]=b+db*dv+r-(feed+kill)*b;
          }else if(waves){
            U[i]=signed(a+da*du+.205*(a-a*a*a/3-b+.17));
            V[i]=signed(b+db*dv+.085*(a+.58-p.recovery*b));
          }else if(bruss){
            const reaction=a*a*b-p.feed*a;
            U[i]=Math.max(0,Math.min(5,a+da*du+.098*(1-a+reaction)));
            V[i]=Math.max(0,Math.min(5,b+db*dv-.098*reaction));
          }else{
            U[i]=signed(a+da*du+.28*(p.gain*a-b-a*a*a+.025));
            V[i]=signed(b+db*dv+.28*(.55*a-.62*b));
          }
        }
      }
      [u,U]=[U,u];[v,V]=[V,v];
    }
    // A compact separable low pass removes one-cell spikes before resampling.
    // The transfer curve below restores fine highlights at output resolution.
    const grid=garden?v:u;
    if(waves)for(let i=0;i<len;i++)grid[i]+=.65*v[i];
    for(let pass=0;pass<(garden?1:3);pass++){
      for(let i=0;i<len;i++)U[i]=.25*(grid[(i&~mask)|((i-1)&mask)]+2*grid[i]+grid[(i&~mask)|((i+1)&mask)]);
      for(let i=0;i<len;i++)grid[i]=.25*(U[(i-size)&(len-1)]+2*U[i]+U[(i+size)&(len-1)]);
    }
    let mean=0,sq=0;
    for(let i=0;i<len;i++){mean+=grid[i];sq+=grid[i]**2;}
    mean/=len;
    const inv=1/Math.max(.00001,sqrt(Math.max(0,sq/len-mean*mean)));
    return {read:reconstruct(grid,size),mean,inv};
  }
  function reactionSurface(p,s,t){
    const garden=p.morphology!==undefined,waves=p.recovery!==undefined,bruss=p.feed!==undefined;
    const key=[s,p.steps,p.morphology,p.recovery,p.feed,p.gain].join('/');
    if(!reactionCache.has(key)){
      if(reactionCache.size>=4)reactionCache.delete(reactionCache.keys().next().value);
      reactionCache.set(key,solveReaction(p,s));
    }
    const {read,mean,inv}=reactionCache.get(key);
    const freq=garden?51*p.scale:(waves?78:33)/p.zoom;
    const edge=p.reliefDepth,curve=p.curve;
    return (x,y)=>{
      const X=128+freq*x+curve*(6*sin(2.4*y+t)+1.4*cos(6*x+4*y+t));
      const Y=128+freq*y+curve*(5*cos(2.2*x+t)+1.6*sin(5*y-3*x));
      const z=(read(X,Y)-mean)*inv;
      if(waves){
        const r=z*.9+.35;
        return .25+.16*Math.tanh(z)+.39*exp(-5*(r-.46)**2)+
          .18*exp(-32*(r+.24)**2)+edge*(.41*exp(-460*(r-.04)**2)+.34*exp(-220*(r-1.11)**2));
      }
      if(bruss){
        const r=Math.tanh(.94*z);
        return .23+.18*r+.35*exp(-4*(r-.49)**2)+.15*r*r+
          edge*(.34*exp(-110*(r+.05)**2)-.13*exp(-32*(r+.31)**2)+.25*exp(-360*(r-.81)**2));
      }
      const r=z*(garden?1.03:.86);
      const bright=.46+.28*Math.tanh(3*r)+.08*sin(4*r);
      return bright+edge*(.46*exp(-37*(r-.06)**2)-.16*exp(-9*(r+.4)**2)+.15*exp(-72*(r-.64)**2));
    };
  }
  for(const id of ['gray-scott','turing-activator','brusselator-cells','excitable-waves']){
    edition(id,[param('curve','Flow bend',.14,1.22,.58,'Curve the fronts in the image plane without enlarging lattice cells.')],reactionSurface);
  }
  // Tilt a continuous flow about two independent axes before projecting onto
  // the camera. A midpoint step avoids the drift of forward Euler spirals.
  edition('rossler-coil',[
    param('elevation','Elevation',-78,78,32,'Tilt the orbital plane toward or away from the viewer.',1),
    param('rotation','Orbit rotation',-135,135,-34,'Turn the coil around its vertical axis.',1),
    param('opening','Coil opening',.12,1.42,.84,'Stretch the excursion away from the plane.')
  ],(p,s,t,view)=>{
    const az=p.rotation*Math.PI/180, el=p.elevation*Math.PI/180;
    const c=cos(az),d=sin(az),e=cos(el),f=sin(el);
    return orbitDensity({...p,orbitDetail:Math.max(1,p.orbitDetail)},s,view,(x,y,z)=>{
      const X=x-.022*(y+z),Y=y+.022*(x+.2*y),Z=z+.022*(.2+z*(x-p.drive));
      return [x-.044*(Y+Z),y+.044*(X+.2*Y),z+.044*(.2+Z*(X-p.drive))];
    },(x,y,z)=>{
      const a=(x*c-y*d)*.105,b=(x*d+y*c)*.09,h=(z-4)*.071*p.opening;
      return [a+.24*h,b*e-h*f+.07*sin(t)*a];
    },.72,true);
  },{quick:['zoom','elevation','rotation'],overrides:{zoom:{value:1.13}}});

  // Keep the Hénon family of quadratic folds but sweep projections through a
  // continuous arc. Each leaf has a moving center and a separate fold depth.
  edition('henon-fold',[
    param('sweep','Ribbon arc',.35,2.4,1.18,'Bend the stack of folds around its center.'),
    param('roll','Roll',-1.6,1.6,-.38,'Rotate the whole family of ribbons.')
  ],(p,s,t,view)=>{
    const layers=100,poses=Array.from({length:layers},(_,i)=>{
      const u=i/(layers-1)-.5,ang=p.roll+p.sweep*(u*1.72+.54*sin(3.2*u+t));
      return [cos(ang),sin(ang),u*p.fan,u];
    });
    let count=0,fold=1.38;
    return orbitDensity({...p,orbitDetail:Math.max(1,p.orbitDetail),samples:81000},s,view,(x,y)=>{
      if(++count%3072===1){
        fold=1.35+.049*hash(count,7,s);
        return [.08,.05];
      }
      return [1-fold*x*x+y,.3*x];
    },(x,y,z,i,n)=>{
      const [c,d,u,k]=poses[Math.min(layers-1,floor(i*layers/n))];
      const X=x*.96-.18,Y=y*(1.9+u)+(p.fold-1.32)*7*x+.25*sin(2*x+5*k+t);
      return [c*X-d*Y+1.67*u,d*X+c*Y+.42*sin(u*5+t)];
    },1);
  },{quick:['zoom','fan','sweep'],overrides:{zoom:{value:1.18},ink:{value:2,label:'Softness'}}});

  // Search for a broad optical orbit at the selected feedback. A periodic
  // return must not concentrate a whole image into a few saturated pixels.
  edition('ikeda-knot',[
    param('lens','Lens rotation',-1.55,1.55,.29,'Rotate the focal plane of the returning beam.')
  ],(p,s,t,view)=>{
    let best=-1,phase=p.refraction;
    for(let trial=0;trial<14;trial++){
      const q=trial?p.refraction+1.65*(hash(trial,1,s)-.5):p.refraction;
      let x=.11,y=.06;
      const bins=new Set();
      for(let j=0;j<800;j++){
        const a=.4-q/(1+x*x+y*y),u=cos(a),v=sin(a);
        const X=1+p.drive*(x*u-y*v);
        y=p.drive*(x*v+y*u);x=X;
        if(j>=320)bins.add(floor(x*14)+200*floor(y*14));
      }
      if(bins.size>best){best=bins.size;phase=q;}
      if(best>168)break;
    }
    const c=cos(p.lens),d=sin(p.lens);
    let age=0,q=phase;
    return orbitDensity({...p,orbitDetail:Math.max(1,p.orbitDetail)},s,view,(x,y)=>{
      age++;
      if(age%(best>120?2048:93)===1 || x*x+y*y>9){
        q=phase+.013*(hash(age,90,s)-.5);
        return [hash(age,66,s)-.4,hash(age,67,s)-.5];
      }
      const a=.4-q/(1+x*x+y*y);
      return [1+p.drive*(x*cos(a)-y*sin(a)),p.drive*(x*sin(a)+y*cos(a))];
    },(x,y)=>{
      const X=(x-.61)*1.12,Y=(y+.34)*.91;
      return [X*c-Y*d,Y*c+X*d];
    },1.0);
  },{quick:['zoom','drive','lens'],overrides:{zoom:{value:1.2}}});

  edition('dejong-smoke',[
    param('focus','Filament focus',.1,1,.91,'Resolve narrow ridges in the orbit density.')
  ],(p,s,t,view)=>orbitDensity({...p,orbitDetail:Math.max(1,p.orbitDetail)},s,view,
    smokeMap(p,s),(x,y)=>[x*.67,y*.55],.65),
    {quick:['zoom','twist','focus'],overrides:{zoom:{value:1.19},samples:{value:74000}}});

  edition('mycelial-flow',[
    param('drift','Drift',-.98,.98,.46,'Carry the strands across the frame on a curved current.')
  ],mycelium,{quick:['zoom','flow','drift'],overrides:{trails:{value:1700},zoom:{value:1.08}}});
  // Distances are measured in the crystal plane. Integrate thin needles over
  // a pixel at the output size so a zoomed export never reveals a cell grid.
  function frost(d,pixel,bevel){
    const glass=smooth(clamp(.5-d/pixel));
    const rim=exp(-abs(d)/(pixel*.72+.0025));
    return (.30+bevel*.12)*glass+bevel*.36*rim+.18*exp(-Math.max(0,d)*34);
  }
  edition('snowflake-front',[
    param('plates','Plate width',.08,.44,.28,'Grow translucent hexagons around the central star.')
  ],(p,s,t,{w,h})=>{
    const unit=1/(p.zoom*(.68+p.steps*.006)),pixel=2*unit/Math.min(w,h);
    const count=Math.round(5+p.branch*11),angle=t*.41,hex=Math.sqrt(3)/2;
    const arms=Array.from({length:count},(_,i)=>
      (.6+.65*hash(i,8,s))*(.07+.22*sin((i+.15)/count*Math.PI))*(.57+p.branch));
    return (x,y)=>{
      const r=length(x,y)*unit;
      const a=abs(fract((atan2(y,x)+angle)*6/tau+.5)-.5)*tau/6;
      const X=cos(a)*r,Y=sin(a)*r,hx=X*hex+Y*.5;
      const slot=(X-Y*.57735)*count;
      let d=Math.max(Y-.006-.013*(1-X),X-1),vein=Math.max(Y,X-1);
      for(let j=Math.max(1,floor(slot));j<=Math.min(count-1,floor(slot)+1);j++){
        const dx=X-j/count,u=.5*dx+hex*Y,v=abs(hex*dx-.5*Y);
        const size=arms[j],end=Math.max(-u,u-size);
        d=Math.min(d,Math.max(v-.011*(1.3-u/size),end));
        vein=Math.min(vein,Math.max(v,end));
        const cut=abs(fract((u-.58*v)*32+.5)-.5)/32;
        d=Math.min(d,Math.max(cut-.0035,v-.36*(size-u),.045-u));
      }
      const plate=Math.max(hx-p.plates,.28*p.plates-hx);
      const rings=wave(hx*26+.2);
      const light=.5+.5*cos(atan2(y,x)*3+t);
      const mist=fbm(2*x,2*y,s);
      return .035+.16*mist+.08*exp(-r*r)+frost(d,pixel,p.bevel)*(.75+.25*light)
        +(.17+.16*rings+.16*light)*smooth(clamp(.5-plate/pixel))
        +.18*exp(-abs(plate)*112)-.18*exp(-vein/(pixel+.002));
    };
  },{description:'Six radial spines grow cut-glass plates, tapered arms and fine ice needles.',overrides:{
    steps:{help:'Set the length of the central spines.'},branch:{help:'Add branches and extend their tips.'}
  }});

  // Repeated oblique frames, each with a separate taper and branching angle.
  // Descend through the closest branch at each scale, with no raster atlas.
  edition('dendritic-front',[
    param('rake','Frond angle',-.88,.88,-.43,'Rotate the direction of growth across the glass.')
  ],(p,s,t,{w,h})=>{
    const c=cos(p.rake),d=sin(p.rake),px=2/(Math.min(w,h)*p.zoom);
    const step=.065+.084*p.bias,spacing=.91+p.bias*.56;
    return (x,y)=>{
      const a=(x*c-y*d)/p.zoom,b=(x*d+y*c)/p.zoom;
      const X=a+.09*sin(b*3+t)+.026*sin(7*a-4*b+t);
      const row=floor(X/spacing+.5),phase=hash(row,48,s);
      const Y=b+.085*sin(X*4+phase*6)+phase*3;
      let u=Y,v=X-row*spacing,dist=abs(v)-.018,line=abs(v);
      let pitch=step,width=.0095,extent=spacing*(.33+.0039*p.steps),edge=-1;
      for(let k=0;k<3;k++){
        const lean=.34+p.bias*.8+.17*sin(2*Y+phase*5+k);
        const z=u-abs(v)*lean+(v<0?.47:0)*pitch;
        const j=floor(z/pitch+.5),slope=z-j*pitch;
        const size=extent*(.5+.55*hash(j,row*71+k,s));
        const reach=abs(v)/size;
        edge=Math.max(edge,abs(v)-size+.28*abs(slope));
        dist=Math.min(dist,Math.max(abs(slope)-width*(1.1-.85*reach),edge));
        line=Math.min(line,Math.max(abs(slope),edge));
        u=abs(v);v=slope;
        extent=pitch*(.59+.14*sin(Y));pitch*=.249;width*=.37;
      }
      const ice=fbm(a*1.6,b*1.6,s+1);
      const tint=.5+.5*sin(a*2.7-Y*1.8+t);
      return .04+.19*ice+.12*tint+frost(dist,px,p.bevel)*(.49+.38*ice+.16*tint)
        +.13*exp(-line/(px+.0013));
    };
  },{description:'Long currents split into three scales of slanted frost needles on tinted glass.',overrides:{
    steps:{help:'Extend the lateral branches across the glass.'},bias:{help:'Change the spacing and slant of the needles.'}
  }});
  globalThis.registerEntropyGenerators(entries);
})();
