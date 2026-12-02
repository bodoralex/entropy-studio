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
  function labToLinear([light,a,b]) {
    const l = (light + 0.3963377774*a + 0.2158037573*b) ** 3;
    const m = (light - 0.1055613458*a - 0.0638541728*b) ** 3;
    const s = (light - 0.0894841775*a - 1.291485548*b) ** 3;
    return [4.0767416621*l - 3.3077115913*m + 0.2309699292*s,
      -1.2684380046*l + 2.6097574011*m - 0.3413193965*s,
      -0.0041960863*l - 0.7034186147*m + 1.707614701*s];
  }
  function toHex(lab) {
    return '#' + labToLinear(lab).map(c => {
      const value = c <= 0.0031308 ? 12.92*c : 1.055*c**(1/2.4)-0.055;
      return Math.round(255*Math.max(0,Math.min(1,value))).toString(16).padStart(2,'0');
    }).join('');
  }
  function gradient(first,last) {
    const start = toLab(first);
    const end = toLab(last);
    return Array.from({length:5}, (_,i) => toHex(start.map((v,k) => v+(end[k]-v)*i/4)));
  }
  function inGamut(light,chroma,hue) {
    const a=Math.cos(hue), b=Math.sin(hue);
    let lo=0, hi=chroma;
    for(let i=0;i<15;i++) {
      const c=(lo+hi)/2, channels=labToLinear([light,a*c,b*c]);
      if(channels.every(value=>value>=0 && value<=1)) lo=c;
      else hi=c;
    }
    return toHex([light,a*lo,b*lo]);
  }
  const harmonies=Object.freeze({
    analogous:[-.43,-.23,0,.24,.53],
    complementary:[-.15,0,.24,Math.PI,Math.PI+.35],
    triadic:[-.21,0,2*Math.PI/3,4*Math.PI/3,4*Math.PI/3+.26],
    monochrome:[0,0,0,0,0],
  });
  function generate(random, harmony) {
    const offsets=harmonies[harmony];
    if (!Object.hasOwn(harmonies,harmony)) throw new RangeError('Ismeretlen színharmónia.');
    const hue=random()*2*Math.PI;
    return [ .17,.32,.50,.68,.86 ].map((light,i)=>
      inGamut(light+(random()-.5)*.11,.055+.155*random(),hue+offsets[i]));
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
    if(!bins.size) throw new RangeError('A kép nem tartalmaz látható színeket.');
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
  globalThis.StudioColor = Object.freeze({gradient,toLab,toHex,generate,extract});
})();
