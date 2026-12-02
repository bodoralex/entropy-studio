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
  const scale=(value=3,min=.5,max=9)=>param("scale","Lépték",min,max,value,"A rövidebb képszélen elférő mintázat mérete.");
  const density=(value=8,min=2,max=18)=>param("density","Sűrűség",min,max,value,"A visszatérő részletek száma.",1);
  const warp=(value=.6)=>param("warp","Torzítás",0,1.8,value,"A belső eltérítés amplitúdója.");
  const band=(value=.16)=>param("width","Sávszélesség",.04,.5,value,"A világos tartomány szélessége.");
  const entries=[];
  function register(id,name,category,description,params,factory) {
    function prepare(p,seed,colors) {
      const n = Number(seed) | 0, t = hash(37,71,n)*tau;
      const fn = factory(p,n,t);
      const angle=(hash(293,7,n)-.5)*.8, a=cos(angle), b=sin(angle);
      const ox=(hash(61,1,n)-.5)*.16, oy=(hash(33,79,n)-.5)*.16;
      const lut=ramp(colors);
      return function paint(ctx,w,h,x0=0,y0=0,tw=w,th=h) {
        const image=ctx.createImageData(tw,th), data=image.data, unit=2/Math.min(w,h);
        let cursor=0;
        for(let j=0;j<th;j++) {
          const y=(j+y0+.5-h/2)*unit;
          for(let i=0;i<tw;i++) {
            const x=(i+x0+.5-w/2)*unit, v=fn(a*x-b*y+ox,b*x+a*y+oy);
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
  register("veined-marble","Márványerek","Ásvány", "Többléptékű zaj hajlítja el a kőzet vékony üledékrétegeit.",[scale(2.4),warp(1.15)],(p,s,t)=>(x,y)=>{
    const v=fbm(1.5*x,1.5*y,s), u=p.scale*(x*.6+y*.26+p.warp*v)+t;
    return .12+.46*v+.4*pow(wave(u),12)-.12*pow(wave(u+.13),20);
  });
  register("contour-islands","Szintvonalszigetek","Tájak","Oktávokból épített magasságmező, sűrűn követett szintvonalakkal.",[scale(2.15),density(12)],(p,s)=>(x,y)=>{
    const z=fbm(x*p.scale,y*p.scale,s), line=abs(fract(z*p.density)-.5);
    return .07+.64*z+.28*exp(-240*line*line);
  });
  register("timber-rings","Évgyűrűk","Ásvány","Excentrikus körhéjak mentén keskeny, sötét késői pászták alakulnak ki.",[density(10),warp(.38)],(p,s,t)=>(x,y)=>{
    const n=noise(x*2,y*2,s), r=length(x+.4*cos(t),1.25*y+.4*sin(t));
    const u=p.density*(r+p.warp*(n-.5));
    return .21+.57*fract(u)+.14*noise(x*32,y*6,s);
  });
  register("dune-light","Dűnefény","Tájak","Hullámzó dűnesorok tetejét a felület meredeksége világítja meg.",[scale(3),warp(.7)],(p,s,t)=>(x,y)=>{
    const u=(y+.34*x)*p.scale+p.warp*sin(2.7*x+t)+.22*sin(4.9*x-1.6*y);
    return .16+.25*wave(u)+.47*pow(.5+.5*sin(u*tau),3)+.09*noise(x*110,y*110,s);
  });
  register("folded-silk","Hajtogatott selyem","Optika","Egymásra hajló szinuszmezők árnyalt redőket rajzolnak.",[scale(2.7),warp(1.05)],(p,s,t)=>(x,y)=>{
    let a=x*p.scale+t, b=y*p.scale-t;
    for(let i=0;i<4;i++){a+=p.warp*sin(b+i);b+=p.warp*cos(a*.93-i);}
    const ridge=.5+.5*sin(a+b);
    return .1+.64*ridge+.25*pow(ridge,10);
  });
  register("fresnel-basin","Diffrakciós medence","Optika","Koherens pontforrások komplex hullámamplitúdóit összegezve sötét és világos interferenciacellák alakulnak ki.",[density(10,3,21),param("distance","Forrástávolság",.18,1.3,.65,"A kibocsátó pontok távolsága a középponttól.")],(p,s,t)=>{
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
  register("chladni-plate","Rezonáns lemez","Optika","Négyszögletes lemez két sajátmódusának csomóvonalai.",[density(5,2,12),band(.12)],(p,s,t)=>(x,y)=>{
    const m=p.density,n=m+1, a=(x+.1*cos(t))*2,b=(y+.1*sin(t))*2;
    const z=sin(m*a)*sin(n*b)-sin(n*a)*sin(m*b);
    return .1+.75*exp(-abs(z)/p.width)+.14*abs(z)/2;
  });
  register("polar-lace","Poláris csipke","Geometria","A sugaras harmonikusok logaritmikus spirálrácsot metszenek.",[density(9,3,18),param("twist","Csavarodás",-4,4,1.7,"A szög logaritmikus eltolása.")],(p,s,t)=>(x,y)=>{
    const r=length(x,y)+.015, a=atan2(y,x), u=p.density*a/tau+p.twist*log(r)+t;
    return .1+.47*pow(wave(u),4)+.39*pow(wave(log(r)*3-.22*cos(u*tau)),8);
  });
  register("metaball-lagoon","Összeolvadó lagúnák","Mezők","Inverz négyzetes pontforrások összegének szintfelületein lágy szigetek születnek.",[density(7,3,14),param("radius","Forrássugár",.08,.38,.2,"A pontforrások relatív vonzástartománya.")],(p,s)=>{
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
  register("glass-cells","Ólomüveg","Geometria","A Voronoi-cellák középpontja színt, két szomszéd távolságkülönbsége élt ad.",[scale(3.9),band(.12)],(p,s)=>(x,y)=>{
    const u=x*p.scale,v=y*p.scale,i=floor(u),j=floor(v);let first=Infinity,second=Infinity,tone=0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      const a=i+dx,b=j+dy,ex=a+.13+.74*hash(a,b,s)-u,ey=b+.13+.74*hash(a,b,s+1)-v;
      const d=ex*ex+ey*ey;
      if(d<first){second=first;first=d;tone=hash(a,b,s+7);}else if(d<second)second=d;
    }
    return .04+smooth(clamp((sqrt(second)-sqrt(first))/p.width))*(.22+.58*tone+.12*sqrt(first));
  });
  register("halftone-screen","Pontszita","Nyomat","Forgatott pontszitán a helyi zaj amplitúdója változtatja a pontméretet.",[density(14,4,32),scale(2)],(p,s)=>(x,y)=>{
    const weight=fbm(x*p.scale,y*p.scale,s),dx=fract(x*p.density)-.5,dy=fract(y*p.density)-.5;
    return .08+(.48+.42*weight)*smooth(clamp((.14+.43*weight-length(dx,dy))*22+.5));
  });
  register("caustic-network","Fényháló","Optika","Két interferáló hullámfelület közös szintvonalai fényhálót alkotnak.",[scale(3.8),band(.1)],(p,s,t)=>(x,y)=>{
    const a=x*p.scale,b=y*p.scale,v=sin(2.2*a+t+sin(b*1.6))+cos(2*b-t+sin(a*1.7));
    return .08+.66*exp(-abs(v)/p.width)+.21*exp(-abs(v)/(.5+p.width));
  });
  register("gabor-weave","Gábor-szövet","Mezők","Lokális, Gauss-burkolójú síkhullámok átlapolt iránymezője.",[scale(2.9),density(4,1,10)],(p,s)=>(x,y)=>{
    const u=x*p.scale,v=y*p.scale,ix=floor(u),iy=floor(v);let z=0;
    for(let j=iy-1;j<=iy+1;j++)for(let i=ix-1;i<=ix+1;i++){
      const dx=u-i-.5,dy=v-j-.5,a=hash(i,j,s)*tau;
      z+=exp(-3.1*(dx*dx+dy*dy))*cos(p.density*(dx*cos(a)+dy*sin(a))*tau);
    }return .5+.48*z;
  });
  register("saddle-grid","Nyeregfelület","Geometria","Hiperbolikus szorzatmező és nyeregvonalak optikai rácsa.",[scale(4),band(.16)],(p,s,t)=>(x,y)=>{
    const u=(x+.18*cos(t))*(y+.17*sin(t))*p.scale*2, d=abs(fract(u)-.5);
    return .13+.56*exp(-d*d/(p.width*p.width))+.24*wave(x*x-y*y+t);
  });
  register("spiral-galaxy","Spirálgalaxis","Kozmosz","Logaritmikus spirálkarokban koncentrálódó csillagközi por, sűrű galaktikus maggal.",[density(3,2,7),param("twist","Kartorzió",1,7,3.8,"A spirálkarok szöge a galaktikus középpont körül.")],(p,s,t)=>(x,y)=>{
    const r=length(x,y*1.4)+.015,theta=atan2(y*1.4,x), dust=fbm(6*x,6*y,s);
    const arm=pow(wave((theta*p.density-p.twist*log(r)*2+t)/tau+.23*dust),3);
    return .04+.69*exp(-1.6*r)*arm*(.4+dust)+.68*exp(-8*r)+.18*pow(noise(x*270,y*270,s),12);
  });
  register("egg-carton","Dombormetszet","Geometria","Periodikus domborzat normálvektorának megvilágítása, kontúrbeütéssel.",[scale(2.1),param("height","Domborítás",.2,5,2.2,"A normál meredekségének erősítése.")],(p,s,t)=>(x,y)=>{
    const a=x*p.scale*Math.PI,b=y*p.scale*Math.PI,dx=p.height*cos(a)*sin(b),dy=p.height*sin(a)*cos(b);
    const lit=(.8+dx*cos(t)+dy*sin(t))/sqrt(1+dx*dx+dy*dy);
    return .31+.43*lit+.15*pow(.5+.5*sin(a)*sin(b),5);
  });
  register("quasicrystal","Kvázikristály","Optika","Egyenletesen forgatott síkhullámok összege aperiodikus rozettákat épít.",[density(5,3,11),scale(4.2)],(p,s,t)=>{
    const axes=Array.from({length:p.density},(_,i)=>[cos(i*Math.PI/p.density),sin(i*Math.PI/p.density)]);
    return(x,y)=>{let z=0;for(const [a,b] of axes)z+=cos((a*x+b*y)*p.scale*tau+t);
      return .5+.45*sin(z*.95);};
  });
  register("mandelbrot-coast","Mandelbrot-partvidék","Fraktál","A z²+c leképezés szökésideje a fő kardioid peremén.",[param("zoom","Nagyítás",.65,7,1.1,"A komplex sík kivágásának nagyítása."),param("bands","Sávritmus",.05,.48,.23,"A szökésidő színskálájának periódusa.")],(p,s,t)=>(x,y)=>{
    const cx=-.58+x*1.12/p.zoom+.05*cos(t),cy=y*1.12/p.zoom+.05*sin(t);
    let a=0,b=0,r=0,i=0;
    while(i<58&&r<64){const aa=a*a-b*b+cx;b=2*a*b+cy;a=aa;r=a*a+b*b;i++;}
    return i===58?.045:.2+.76*wave(log(i+2-log(log(r))/Math.LN2)*p.bands*2.7);
  });
  register("julia-filaments","Julia-szálak","Fraktál","Rögzített komplex állandóhoz tartozó pályák szökésidejéből színezett filamentumok.",[param("real","Valós komponens",-.92,-.28,-.73,"A komplex állandó valós része."),param("imag","Képzetes komponens",.06,.55,.19,"A komplex állandó képzetes része.")],(p,s,t)=>(x,y)=>{
    let a=x*1.22,b=y*1.22,r=0,i=0,trap=3;
    while(i<46&&r<36){const aa=a*a-b*b+p.real;b=2*a*b+p.imag;a=aa;r=a*a+b*b;trap=Math.min(trap,abs(b));i++;}
    return i===46?.08+.3*exp(-15*trap):.19+.7*wave(log(i+2-log(log(r))/2)*.57+t*.1);
  });
  register("inversion-garden","Inverziókert","Fraktál","Hajtások és körinverzió ismétlése többszintű, virágszerű korongokat eredményez.",[density(5,2,9),param("offset","Eltolás",.48,1.35,.86,"A tükröző hajtás tengelye.")],(p,s,t)=>(x,y)=>{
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

  register("gray-scott","Reakciókert","Szimuláció",
    "Két diffundáló anyag reakciója foltokat, osztódó szigeteket és labirintusokat növeszt.",
    [param("morphology","Reakcióarány",0,1,.6,"A betáplálás és a lebomlás együttes változtatása."),
     param("steps","Fejlődési idő",80,960,480,"Az induló foltoktól számított szimulációs lépések száma.",10),
     scale(1,.55,2)], (p,seed)=>{
      const size=64, mask=size-1;
      let u=new Float32Array(size*size).fill(1), v=new Float32Array(size*size);
      let nextU=new Float32Array(u.length), nextV=new Float32Array(v.length);
      for (let n=0; n<16; n++) {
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
  register("moire-grid","Moiré-rács","Optika",
    "Két egymáson elforgatott négyzetrács finom vonalai széles interferenciasávokat rajzolnak.",
    [density(12,6,24),
     param("angle","Szögkülönbség",2,22,8,"A két négyzetrács tengelye közötti szög fokban.",.5)],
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
  register("orbit-trap","Pályacsapda","Fraktál",
    "A komplex pályák körhöz vagy egyeneshez legközelebbi pontjai kirajzolják a fraktál szálait.",
    [param("radius","Csapda helye",.12,.9,.42,"A kör sugara, illetve az egyenes függőleges távolsága a középponttól."),
     param("straightness","Csapda alakja",0,1,.28,"Nullánál kör, egynél vízszintes egyenes, közben a két távolság keveréke."),
     param("zoom","Nagyítás",.75,2.1,1.15,"A komplex sík kivágásának nagyítása.")],(p,seed,phase)=>{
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
  const spread=(value=.85)=>param('zoom','Nagyítás',.55,1.8,value,'A kiszámított pálya vagy rács nagyítása.');
  const iterations=param('samples','Pályapontok',12000,100000,48000,'A tranziens elhagyása után kirajzolt pályapontok száma.',1000);
  function orbitDensity(p,seed,advance,project,kick=0) {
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
  register('rossler-coil','Rössler-tekercs','Szimuláció','A Rössler-rendszer spirális pályájának ferde vetülete.',[spread(.81),param('drive','Visszacsatolás',4.8,6.2,5.7,'A harmadik állapot csillapítása.'),iterations],(p,s)=>orbitDensity(p,s,
    (x,y,z)=>[x+.035*(-y-z),y+.035*(x+.2*y),z+.035*(.2+z*(x-p.drive))],
    (x,y,z)=>[(x+.15*z)/10,(y-.35*z)/12],1));
  register('henon-fold','Hénon-hajtás','Szimuláció','Egy másodfokú diszkrét leképezés egymásba ágyazott pályaágai.',[spread(.77),param('fold','Hajtás',1.25,1.4,1.4,'A négyzetes tag együtthatója.'),param('ink','Vonalvastagság',1,12,4,'A sűrűségi rács simítási sugara.',1)],(p,s)=>orbitDensity({...p,samples:42000},s,
    (x,y)=>[1-p.fold*x*x+y,.3*x],(x,y)=>[x*.74,-y*2.35+.23*x],1.7));
  register('ikeda-knot','Ikeda-csomó','Szimuláció','Intenzitásfüggő fázissal elfordított üregrezonátor-leképezés.',[spread(.82),param('drive','Visszacsatolás',.83,.92,.89,'A visszatérő mező amplitúdója.'),iterations],(p,s)=>orbitDensity(p,s,
    (x,y)=>{
      if(x*x+y*y>9) return [.12,.07,0];
      const a=.4-6/(1+x*x+y*y);
      return [1+p.drive*(x*cos(a)-y*sin(a)),p.drive*(x*sin(a)+y*cos(a)),0];
    },
    (x,y)=>[(x-.53)*.94,(y+.31)*.86],1.4));
  register('dejong-smoke','De Jong-füst','Szimuláció','Szinusz- és koszinuszleképezés sűrű pályafelhője.',[spread(.92),param('twist','Csavarás',1.6,2.1,1.83,'Az egyik szinusz visszacsatolása.'),iterations],(p,s)=>orbitDensity(p,s,
    (x,y)=>[sin(p.twist*y)-cos(-1.91*x),sin(1.47*x)-cos(1.64*y),0],(x,y)=>[x*.5,y*.5],1));

  const age=(value=180,max=360)=>param('steps','Fejlődési idő',40,max,value,'A diszkrét szimuláció lépéseinek száma.',10);
  function reactionGrid(p,seed,model) {
    const size=64, mask=size-1, length=size*size;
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
    for(let i=0;i<length;i++) u[i]=model.light(u[i],v[i]);
    return (x,y)=>sampleGrid(u,size,x*22/p.zoom+32,y*22/p.zoom+32,true);
  }
  const signed=x=>Math.max(-2,Math.min(2,x));
  register('turing-activator','Turing-bőr','Szimuláció','Köbös aktivátor és gyorsabban diffundáló inhibitor alakít ki csíkokat és foltokat.',[spread(1),param('steps','Fejlődési idő',10,600,230,'A diszkrét szimuláció lépéseinek száma.',10),param('gain','Aktiváció',.67,.85,.77,'Az aktivátor lineáris önvisszacsatolása.')],(p,s)=>reactionGrid(p,s,{
    start:(n,g)=>[.14*n+.23*g,.08*g],du:.023,dv:.185,limit:signed,
    activate:(a,b)=>.45*(p.gain*a-b-a*a*a+.025),inhibit:(a,b)=>.45*(.55*a-.62*b),
    light:(a)=>.09+.84*smooth(clamp(.5+a*1.6))
  }));
  register('brusselator-cells','Brüsszelátor','Szimuláció','Autokatalitikus A + U²V reakció által létrehozott diffúziós sejtminta.',[spread(1.04),age(420,650),param('feed','Betáplálás',1.74,2.04,1.92,'A Brüsszelátor B paramétere.')],(p,s)=>reactionGrid(p,s,{
    start:(n,g)=>[1+.23*n+.25*g,p.feed-.13*n],du:.017,dv:.22,limit:x=>Math.max(0,Math.min(5,x)),
    activate:(a,b)=>.2*(1-(p.feed+1)*a+a*a*b),inhibit:(a,b)=>.2*(p.feed*a-a*a*b),
    light:(a)=>.065+.88*smooth(clamp((a-.55)*1.12))
  }));
  register('excitable-waves','Ingerülethullám','Szimuláció','FitzHugh–Nagumo típusú ingerlékeny közeg rövid impulzusokból terjedő frontokkal.',[spread(1),age(80,240),param('recovery','Regeneráció',.18,.47,.3,'A lassú változó visszatérési üteme.')],(p,s)=>reactionGrid(p,s,{
    start:(n,g,x,y,seed)=>[n>.24+.09*sin(y*.3) ? 1.15 : -.98, -.49+.52*(noise(x*.085,y*.085,seed+7)-.5)],
    du:.18,dv:.012,limit:signed,
    activate:(a,b)=>.25*(a-a*a*a/3-b+.17),inhibit:(a,b)=>.105*(a+.58-p.recovery*b),
    light:(a,b)=>.07+.62*smooth(clamp((a+1)*.52))+.28*wave(b*.6+.15)
  }));

  register('snowflake-front','Hókristályfront','Ásvány','Hatirányú jégfront növekszik egy szomszédsági küszöbökkel szabályozott rácson.',[spread(.96),age(60,80),param('branch','Elágazás',.25,.84,.65,'A magányos peremsejtek növekedési hajlama.')],(p,s)=>{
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
    return (x,y)=>{
      const r=y*55/p.zoom/.8660254, q=x*55/p.zoom-.5*r;
      return .035+.93*sampleGrid(grid,size,q+64,r+64,false);
    };
  });
  const facets=(value=8)=>param('facets','Kristályirányok',4,12,value,'A sokszög irányainak száma.',1);
  register('faceted-nucleation','Kristályszemcsék','Ásvány','Anizotrop növekedési frontok találkoznak súlyozott magok között.',[scale(2.4,1.3,4.2),facets(6)],(p,s)=>{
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
  register('dendritic-front','Dendritlemez','Ásvány','Szögletes frontból kinövő elágazó dendritek iterált sejtnövekedéssel.',[spread(1.12),age(70,90),param('bias','Irányultság',.22,.85,.62,'A tengelyirányú növekedés előnye.')],(p,s)=>{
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
    return (x,y)=>.025+.95*sampleGrid(grid,size,64+x*55/p.zoom,64+y*55/p.zoom,false);
  });

  register('airy-aperture','Airy-korong','Optika','Kör alakú nyílás és gyűrűs maszkolás távoli diffrakciós képe.',[density(9,3,16),param('obstruction','Központi takarás',0,.78,.42,'A belső korong sugara a teljes nyílás arányában.')],(p,s,t)=>{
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
  register('newton-film','Newton-gyűrűk','Optika','A görbült vékonyréteg változó vastagsága két visszavert hullámot interferáltat.',[density(11,4,22),param('tilt','Ékesség',0,.85,.35,'A lineáris vastagságváltozás a görbület mellett.')],(p,s,t)=>(x,y)=>{
    const h=.68*x*x+1.12*y*y+p.tilt*(x*cos(t)+y*sin(t));
    return .09+.88*(.7*wave(p.density*h)+.3*wave(p.density*h*.82+.13));
  });
  register('talbot-grating','Talbot-szőttes','Optika','Térfrekvenciák összegzése periodikus rács önleképezési távolságán.',[density(9,4,16),param('distance','Talbot-távolság',.12,1.25,.63,'A terjedési távolság a rács önleképezési hosszában.')],(p,s,t)=>{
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
  register('moire-zone','Zónalemez-verés','Optika','Két négyzetes fázisú zónalemez szorzata hajlított verési sávokat rajzol.',[density(12,5,20),param('offset','Lemezeltolás',.06,.7,.28,'A két zónalemez középpontjának távolsága.')],(p,s,t)=>(x,y)=>{
    const dx=p.offset*cos(t),dy=p.offset*sin(t);
    const a=p.density*(x*x+y*y), b=p.density*(.82*(x-dx)**2+1.2*(y-dy)**2);
    return .06+.66*wave(a-b)+.22*wave(a)*wave(b);
  });
  register('polarized-stress','Feszültségoptika','Optika','Egy terhelt minta feszültségtengelyei és retardációja keresztezett polarizátorok között.',[density(9,3,17),param('load','Terhelési távolság',.22,.9,.57,'A pozitív és negatív feszültségforrás közötti távolság fele.')],(p,s,t)=>(x,y)=>{
    const ax=x-p.load, bx=x+p.load, a=1/(.045+ax*ax+y*y), b=1/(.045+bx*bx+y*y);
    const u=ax*a-bx*b,v=y*(a-b), direction=sin(2*atan2(v,u)+t);
    return .05+.9*direction*direction*wave(p.density*.095*length(u,v));
  });

  register('mycelial-flow','Micéliumáram','Organikus','Keltetett részecskék divergenciamentes, zajból számolt mezőben hagynak szálakat.',[spread(.91),param('flow','Áramlási lépték',1.2,5.4,2.8,'A zajból származtatott sebességmező celláinak száma.'),param('trails','Szálak',400,2400,1300,'Egymástól független részecskenyomok száma.',100)],(p,s)=>{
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
  });
  register('leaf-venation','Levélerezet','Organikus','Hajlított főérből leágazó rekurzívan ritkuló oldalerek és levélszél.',[density(8,4,14),warp(.55)],(p,s,t)=>(x,y)=>{
    const yy=y+.12, xx=x+.12*sin(2.4*yy+t), edge=.76*sin(Math.PI*clamp((yy+1)*.49));
    const a=abs(xx), b=yy+.72*a+.19*p.warp*sin(9*a+t);
    const side=abs(fract(b*p.density*.48)-.5);
    const veins=exp(-116*side*side)*exp(-1.7*a)+.53*exp(-1900*xx*xx);
    const mesh=exp(-100*abs(fract((b-.6*a)*p.density*1.8)-.5)**2);
    const inside=smooth(clamp(36*(edge-a)));
    return .035+inside*(.20+.49*veins+.13*mesh+.09*noise(x*32,y*32,s))+.13*exp(-1450*(edge-a)**2);
  });
  register('cell-membranes','Sejthártyák','Organikus','Lágy minimumot közelítő sejtfalakba ágyazott magok és sejtközötti hártyák.',[scale(3,1.7,5.5),warp(.38)],(p,s)=>(x,y)=>{
    const u=x*p.scale+p.warp*(noise(x*2.1,y*2.1,s)-.5),v=y*p.scale+p.warp*(noise(x*2.1,y*2.1,s+1)-.5);
    const ix=floor(u),iy=floor(v);let total=0,strongest=0;
    for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
      const cx=ix+i,cy=iy+j,dx=u-cx-.19-.62*hash(cx,cy,s+8),dy=v-cy-.19-.62*hash(cx,cy,s+9);
      const q=exp(-7.5*(dx*dx+dy*dy));total+=q;strongest=Math.max(strongest,q);
    }
    const membrane=clamp(2.5*(1-strongest/(total||1)));
    return .065+.59*membrane*membrane+.29*pow(strongest,4);
  });
  register('lichen-colonies','Zuzmótelepek','Organikus','Többléptékű zaj küszöbmezője szemcsés, körben növekvő telepszélekkel.',[scale(4.1,1.5,7.5),param('coverage','Borítottság',.33,.68,.5,'Az alacsonyabb érték több telepet enged meg.')],(p,s)=>(x,y)=>{
    const z=fbm(x*p.scale,y*p.scale,s), age=z-p.coverage+.085*(noise(x*24,y*24,s+8)-.5);
    const cover=smooth(clamp(age*25));
    return .07+.51*cover+.34*exp(-1600*(age-.025)**2)+.07*noise(x*75,y*75,s);
  });
  register('siphonophore','Szifonofóra','Organikus','Ívelt testtengelyre illesztett áttetsző, bordázott kamrák.',[density(10,4,16),warp(.75)],(p,s,t)=>(x,y)=>{
    const yy=y+.07*cos(t), axis=.26*p.warp*sin(4*yy+t), a=x-axis;
    const q=(yy+.94)*p.density*.53, i=floor(q), dx=a-.10*sin(i*.9+t);
    const outline=(.34+.16*sin(i*.55+t))*Math.max(.18,1-abs(yy*.95));
    const r=length(dx/outline,2.16*(fract(q)-.5)), skin=exp(-95*(r-.76)**2);
    return .04+exp(-pow(yy/.98,10))*(.5*skin+.36*exp(-2.8*r*r)*wave(6*r+.36*i)+.3*exp(-115*a*a));
  });
  if (typeof module!=="undefined" && module.exports) module.exports={stepGrayScott,orbitTrapDistance};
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
  entries.push({id:'synthwave-outrun',name:'Synthwave / Outrun',category:'Tájak',
    defaultPalette:'outrun-sunset',defaultPresetName:'Neon Sunset',
    description:'Csíkos napkorong a hegygerincek fölött, izzó perspektívarács és pálmasziluettek.',
    params:[
      param('horizon','Horizont',.36,.77,.62,'A látóhatár helye a kép felső szélétől mérve.'),
      param('sun','Napkorong',.085,.33,.23,'A nap sugara a rövidebb képszélhez arányítva.',.005),
      param('glow','Fénylés',0,1,.75,'A légköri fényudvar és a neonvonalak ragyogása.'),
      param('grid','Rácsosztás',.18,.64,.36,'A perspektívarács hosszirányú és keresztirányú osztása.'),
      param('road','Országút',0,1,.0,'A sötét útpálya szélessége. Nullánál a rács megszakítás nélkül fut.'),
      param('palms','Pálmák',0,1,0,'A sziluettek mérete. Nullánál a kép előtere nyitott.')
    ],prepareRaster:prepareOutrun,
    render(ctx,w,h,p,seed,colors){prepareOutrun(p,seed,colors)(ctx,w,h);}
  });
  globalThis.EntropyGenerators.push(...entries);
})();
