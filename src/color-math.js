/* OKLab under D65, with display conversion to 8-bit sRGB. */
(() => {
  'use strict';
  function linear(channel) {
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }
  function toLab(hex) {
    const [r,g,b] = hex.slice(1).match(/../g).map(pair => linear(parseInt(pair,16) / 255));
    const l = Math.cbrt(0.4122214708*r + 0.5363325363*g + 0.0514459929*b);
    const m = Math.cbrt(0.2119034982*r + 0.6806995451*g + 0.1073969566*b);
    const s = Math.cbrt(0.0883024619*r + 0.2817188376*g + 0.6299787005*b);
    return [0.2104542553*l + 0.793617785*m - 0.0040720468*s,
      1.9779984951*l - 2.428592205*m + 0.4505937099*s,
      0.0259040371*l + 0.7827717662*m - 0.808675766*s];
  }
  function labToLms(light,a,b) {
    return [light+.3963377774*a+.2158037573*b, light-.1055613458*a-.0638541728*b,
      light-.0894841775*a-1.291485548*b];
  }
  function lmsToLinear(l,m,s) {
    return [4.0767416621*l - 3.3077115913*m + 0.2309699292*s,
      -1.2684380046*l + 2.6097574011*m - 0.3413193965*s,
      -0.0041960863*l - 0.7034186147*m + 1.707614701*s];
  }
  function labToLinear([light,a,b]) {
    const [l,m,s]=labToLms(light,a,b);
    return lmsToLinear(l**3,m**3,s**3);
  }
  // On a fixed-lightness, fixed-hue ray, each linear RGB channel is cubic in
  // chroma. Split it at its turning points to find every crossing of a cube face.
  // Near saturated blue the red channel can leave the cube and then re-enter.
  function outerChroma(light,a,b) {
    const direction=labToLms(0,a,b);
    const linear=lmsToLinear(...direction.map(v=>3*light*light*v));
    const quadratic=lmsToLinear(...direction.map(v=>3*light*v*v));
    const cubic=lmsToLinear(...direction.map(v=>v*v*v));
    const constant=lmsToLinear(light**3,light**3,light**3);
    const channel=(i,c)=>((cubic[i]*c+quadratic[i])*c+linear[i])*c+constant[i];
    let outer=0;
    for(let i=0;i<3;i++){
      const cuts=[0,1]; // Unit chroma exceeds the extent of the sRGB cube in OKLab.
      const A=3*cubic[i], B=2*quadratic[i], C=linear[i];
      const addCut=c=>{if(c>0 && c<1) cuts.push(c);};
      if(Math.abs(A)<1e-12) {
        if(Math.abs(B)>1e-12) addCut(-C/B);
      } else {
        const discriminant=B*B-4*A*C;
        if(discriminant>=0) {
          const root=Math.sqrt(discriminant);
          addCut((-B-root)/(2*A));
          addCut((-B+root)/(2*A));
        }
      }
      cuts.sort((x,y)=>x-y);
      for(let j=1;j<cuts.length;j++){
        const start=cuts[j-1], end=cuts[j], first=channel(i,start), last=channel(i,end);
        for(const face of [0,1]){
          if(face<Math.min(first,last) || face>Math.max(first,last)) continue;
          let lo=start,hi=end;
          for(let step=0;step<28;step++){
            const mid=(lo+hi)/2;
            const value=channel(i,mid);
            if(first<last ? value<face : value>face) lo=mid;
            else hi=mid;
          }
          const c=(lo+hi)/2;
          if(c>outer && [0,1,2].every(k=>channel(k,c)>=-1e-7 && channel(k,c)<=1+1e-7)) outer=c;
        }
      }
    }
    return outer;
  }
  function toHex(lab) {
    const [light,a,b]=lab;
    if (light<=0) return '#000000';
    if (light>=1) return '#ffffff';
    const displayable=rgb=>rgb.every(c=>c>=-1e-7 && c<=1+1e-7);
    let rgb=labToLinear(lab);
    if (!displayable(rgb)) {
      const requested=Math.hypot(a,b);
      const maximum=outerChroma(light,a/requested,b/requested);
      const scale=Math.min(1,maximum/requested);
      rgb=labToLinear([light,a*scale,b*scale]);
    }
    return '#' + rgb.map(c => {
      const value = c <= 0.0031308 ? 12.92*c : 1.055*c**(1/2.4)-0.055;
      return Math.round(255*Math.max(0,Math.min(1,value))).toString(16).padStart(2,'0');
    }).join('');
  }
  function gradient(first,last) {
    const start = toLab(first);
    const end = toLab(last);
    return Array.from({length:5}, (_,i) => toHex(start.map((v,k) => v+(end[k]-v)*i/4)));
  }
  // Stops at the same interior position form a hard edge. The earlier stop
  // is the left limit, and the later stop wins exactly at their position.
  // Stable sorting preserves insertion order even when stops cross.
  function gradientSampler(stops) {
    if(!Array.isArray(stops) || stops.length<2 || stops.length>16 ||
       !Array.from(stops).every(s=>s && Number.isInteger(s.position) && s.position>=0 &&
         s.position<=100 && typeof s.color==='string' && /^#[0-9a-f]{6}$/i.test(s.color)))
      throw new RangeError('Use 2–16 gradient stops with positions from 0 to 100 and hex colors.');
    const ordered=stops.map(s=>({position:s.position,color:s.color.toLowerCase(),lab:toLab(s.color)}))
      .sort((a,b)=>a.position-b.position);
    if(ordered[0].position!==0 || ordered.at(-1).position!==100 ||
       ordered[1].position===0 || ordered.at(-2).position===100)
      throw new RangeError('One stop is required at each endpoint.');
    return position=>{
      if(!Number.isFinite(position) || position<0 || position>100)
        throw new RangeError('Gradient sample position must be between 0 and 100.');
      let i=0;
      while(i+1<ordered.length && ordered[i+1].position<=position)i++;
      const a=ordered[i], b=ordered[i+1];
      if(!b || position===a.position)return a.color;
      const t=(position-a.position)/(b.position-a.position);
      return toHex(a.lab.map((v,k)=>v+(b.lab[k]-v)*t));
    };
  }
  function gradientPalette(stops) {
    const sample=gradientSampler(stops);
    return Array.from({length:5},(_,i)=>sample(i*25));
  }
  const harmonies=Object.freeze({
    analogous:[-.43,-.23,0,.24,.53],
    complementary:[-.15,0,.24,Math.PI,Math.PI+.35],
    triadic:[-.21,0,2*Math.PI/3,4*Math.PI/3,4*Math.PI/3+.26],
    tetradic:[0,Math.PI/2,Math.PI,3*Math.PI/2,0],
    monochrome:[0,0,0,0,0],
  });
  function harmonyAngles(harmony,baseDegrees) {
    if (!Object.hasOwn(harmonies,harmony)) throw new RangeError('Unknown color harmony.');
    if (!Number.isFinite(baseDegrees)) throw new RangeError('Invalid base hue.');
    return harmonies[harmony].map(offset=>((baseDegrees+offset*180/Math.PI)%360+360)%360);
  }
  function generate(random,harmony,baseDegrees) {
    const angles=harmonyAngles(harmony,baseDegrees ?? random()*360);
    return [.17,.32,.50,.68,.86].map((light,i)=>{
      const level=light+(random()-.5)*.11, chroma=.055+.155*random();
      const angle=angles[i]*Math.PI/180;
      return toHex([level,chroma*Math.cos(angle),chroma*Math.sin(angle)]);
    });
  }
  function extract(rgba) {
    // A compact weighted histogram limits clustering cost and excludes transparent pixels.
    const bins=new Map();
    for(let i=0;i+3<rgba.length;i+=4) {
      if(rgba[i+3]<32) continue;
      const r=rgba[i], g=rgba[i+1], b=rgba[i+2];
      const key=(r>>4)*256+(g>>4)*16+(b>>4), w=rgba[i+3]/255;
      const bin=bins.get(key) ?? [0,0,0,0];
      bin[0]+=r*w; bin[1]+=g*w; bin[2]+=b*w; bin[3]+=w;
      bins.set(key,bin);
    }
    if(!bins.size) throw new RangeError('The image has no visible colors.');
    const rgbHex=channels=>'#'+channels.map(v=>Math.round(v).toString(16).padStart(2,'0')).join('');
    const points=Array.from(bins.values(), ([r,g,b,w])=>({w,lab:toLab(rgbHex([r/w,g/w,b/w]))}));
    const distance=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;
    let centers=[points.reduce((best,p)=>p.w>best.w ? p : best).lab];
    while(centers.length<Math.min(points.length,5)) {
      let score=-1, next;
      for(const point of points){
        const d=Math.min(...centers.map(center=>distance(point.lab,center)))*Math.sqrt(point.w);
        if(d>score){score=d;next=point.lab;}
      }
      if(score<=0) break;
      centers.push(next);
    }
    for(let pass=0;pass<8;pass++){
      const groups=centers.map(()=>[0,0,0,0]);
      for(const {lab,w} of points){
        let near=0, min=Infinity;
        for(let i=0;i<centers.length;i++){
          const d=distance(lab,centers[i]);
          if(d<min){near=i;min=d;}
        }
        const group=groups[near];
        for(let i=0;i<3;i++) group[i]+=lab[i]*w;
        group[3]+=w;
      }
      centers=groups.map(([l,a,b,w],i)=>w ? [l/w,a/w,b/w] : centers[i]);
    }
    centers.sort((a,b)=>a[0]-b[0]);
    return Array.from({length:5},(_,i)=>{
      const t=i*(centers.length-1)/4, a=centers[Math.floor(t)], b=centers[Math.ceil(t)];
      return toHex(a.map((value,k)=>value+(b[k]-value)*(t%1)));
    });
  }
  const linearBytes=Array.from({length:256},(_,i)=>linear(i/255));
  function toneReport(rgba) {
    const bins=Array(32).fill(0);
    let min=1, max=0, sum=0, weight=0;
    for(let i=0;i<rgba.length;i+=4) {
      const alpha=rgba[i+3]/255;
      if (!alpha) continue;
      const luminance=.2126*linearBytes[rgba[i]]+.7152*linearBytes[rgba[i+1]]+.0722*linearBytes[rgba[i+2]];
      min=Math.min(min,luminance); max=Math.max(max,luminance);
      bins[Math.min(31,Math.floor(luminance*32))]+=alpha;
      sum+=alpha*luminance; weight+=alpha;
    }
    return weight ? {bins,min,max,mean:sum/weight} : null;
  }
  // Visible linear luminance is the mass; pixel centers avoid a bias on odd
  // or even images. Transparent and fully black images have no bright mass.
  function balanceReport(rgba,width,height) {
    if(!Number.isSafeInteger(width) || !Number.isSafeInteger(height) || width<1 ||
       height<1 || rgba.length!==width*height*4)throw new RangeError('Invalid balance image size.');
    let mass=0,x=0,y=0;
    for(let i=0,j=0;i<rgba.length;i+=4,j++){
      const weight=(rgba[i+3]/255)*(.2126*linearBytes[rgba[i]]+.7152*linearBytes[rgba[i+1]]+.0722*linearBytes[rgba[i+2]]);
      mass+=weight;
      x+=weight*(2*(j%width+.5)/width-1);
      y+=weight*(2*(Math.floor(j/width)+.5)/height-1);
    }
    return mass ? {x:x/mass,y:y/mass} : null;
  }
  // Measure variation in premultiplied sRGB and opacity. Ignore hidden RGB;
  // an opaque silhouette on transparent space still has structure.
  function nonFlat(rgba) {
    if(!rgba || !rgba.length || rgba.length%4!==0)return false;
    const sum=[0,0,0,0], squares=[0,0,0,0];
    const n=rgba.length/4;
    for(let i=0;i<rgba.length;i+=4){
      const alpha=rgba[i+3]/255;
      const channels=[rgba[i]*alpha/255,rgba[i+1]*alpha/255,rgba[i+2]*alpha/255,alpha];
      for(let k=0;k<4;k++){sum[k]+=channels[k];squares[k]+=channels[k]**2;}
    }
    // A standard deviation of at least two percentage points in any channel.
    return squares.some((v,k)=>(v/n-(sum[k]/n)**2)>=.02**2);
  }
  function boundedCandidates(count,make,accept,tries=4) {
    if(!Number.isInteger(count) || count<1 || count>12 || !Number.isInteger(tries) || tries<1 || tries>4)
      throw new RangeError('Invalid candidate limit.');
    const items=[];
    let attempts=0;
    while(items.length<count && attempts<count*tries){
      const item=make(attempts++);
      if(accept(item))items.push(item);
    }
    return {items,attempts,rejected:attempts-items.length};
  }
  globalThis.StudioColor = Object.freeze({gradient,gradientSampler,gradientPalette,toLab,toHex,harmonyAngles,generate,extract,toneReport,balanceReport,nonFlat,boundedCandidates});
})();
