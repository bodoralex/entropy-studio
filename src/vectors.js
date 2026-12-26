/* Native Canvas 2D generators. All geometry is defined in composition coordinates. */
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const {sin, cos, abs, sqrt, exp, floor} = Math;
  const entries = [];
  function randomSource(seed) {
    let n = 2166136261;
    for (const c of String(seed)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
    return () => {
      n = (n + 0x6d2b79f5) >>> 0;
      let h = Math.imul(n ^ (n >>> 15), n | 1);
      h ^= h + Math.imul(h ^ (h >>> 7), h | 61);
      return ((h ^ (h >>> 14)) >>> 0) / 4294967296;
    };
  }
  function parameter(key, label, min, max, value, help, step=1) {
    return {key,label,min,max,step,value,help};
  }
  function polyline(c, count, point, closed=false) {
    c.beginPath();
    for (let i=0; i<=count; i++) {
      const [x,y] = point(i/count,i);
      if (i===0) c.moveTo(x,y); else c.lineTo(x,y);
    }
    if (closed) c.closePath();
    c.stroke();
  }
  function dot(c,x,y,r) {
    c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
  }
  function segment(c,x,y,u,v) {
    c.beginPath(); c.moveTo(x,y); c.lineTo(u,v); c.stroke();
  }
  const register = (id,name,category,description,params,paint) => {
    if(typeof paint!=='function') throw new Error('Missing vector painter: '+id);
    entries.push({id,name,category,description,params,supportsSVG:true,render(ctx,w,h,values,seed,colors,renderOptions={}) {
      const rng=randomSource(seed), unit=Math.min(w,h)/720;
      const W=w/unit,H=h/unit;
      ctx.save();
      try {
        if (!renderOptions.transparent) { ctx.fillStyle=colors[0]; ctx.fillRect(0,0,w,h); }
        ctx.translate(w/2,h/2); ctx.scale(unit,unit);
        ctx.lineJoin='round'; ctx.lineCap='round';
        const options=params.map(p => {
          const n=Number(values?.[p.key] ?? p.value);
          return Number.isFinite(n) ? Math.min(p.max,Math.max(p.min,n)) : p.value;
        });
        // Legacy saved drawings lack framing and retain their original coordinates.
        if(values?.framing!==undefined){
          const k=values.framing;
          ctx.scale(k*W/720,k*H/720);
        }
        paint(ctx,W,H,rng,colors,...options,values?.framing);
      } finally {ctx.restore();}
    }});
  };
  const G='Geometry', F='Flow', S='Structure', K='Chaos', N='Nature';
  const p=parameter;
  // These distances accept subpixel animation even when the editor uses whole-unit steps.
  const distanceParam=(...args)=>({...parameter(...args),continuous:true});
  register('silk','Silk Stream',F,'Overlapping ribbons with individually drawn silk fibers.',[
    p('threads','Threads',35,220,138,'Number of fibers across the ribbon.'),
    p('fold','Twist',0.4,2.4,1.18,'Number of ribbon turns.',0.01),
    distanceParam('spread','Fan spread',45,190,126,'How far the ribbon spreads at bends.')
  ],(c,w,h,r,col,threads,fold,spread)=>{
    const phase=r()*TAU, lean=(r()-.5)*.24;
    c.rotate(-.16+lean);
    for(let k=0;k<3;k++){
      const offset=(k-1)*94, bend=phase+k*.78;
      for(let j=0;j<threads;j++){
        const s=j/(threads-1)*2-1;
        const light=.5+.5*cos(s*3.1+k*.7+phase*.18);
        c.strokeStyle=col[light>.94?4:light>.65?3:light>.25?2:1];
        c.globalAlpha=.4+light*.43;
        c.lineWidth=.55+.65*light;
        polyline(c,170,(u)=>{
          const a=(u-.5)*TAU, t=a*fold+bend;
          const envelope=.70+.30*cos(a*.8);
          const twist=t+.42*sin(a*1.35+s*.32);
          return [(u-.5)*w*1.56+sin(twist)*s*64*envelope,
            offset+sin(a*.88+bend*.55)*h*.17+sin(a*1.7+bend)*43+
            s*spread*cos(twist)*envelope+sin(s*2.7+t*.74)*31*envelope];
        });
      }
    }
  });
  register('guilloche-lines','Guilloché',G,'Interwoven periodic lines form a security engraving.',[
    p('petals','Lobes',3,28,13,'Waves per revolution.'),p('layers','Engraved lines',8,115,73,'Number of concentric lines.')
  ],(c,w,h,r,col,n,l)=>{
    const phase=r()*TAU; c.lineWidth=.9;
    for(let j=0;j<l;j++){
      c.strokeStyle=col[1+floor(3.99*j/l)];
      polyline(c,Math.max(500,n*45),u=>{
        const a=u*TAU+phase,b=124+86*j/l+61*cos(n*a+j/l*4.4);
        return [cos(a)*b,sin(a)*b];
      },true);
    }
  });
  register('sunflower-disc','Sunflower Disc',N,'Golden-angle seed placement with scales that change with radius.',[
    p('count','Seeds',100,3200,1270,'Number of visible scales.'),p('angle','Rotation angle',134,141,137.51,'Angular step between successive seeds in degrees.',.01)
  ],(c,w,h,r,col,n,angle)=>{
    const phase=r()*TAU;
    for(let i=1;i<=n;i++){
      const t=sqrt(i/n),a=i*angle*Math.PI/180+phase,rr=t*307;
      c.save(); c.translate(rr*cos(a),rr*sin(a)); c.rotate(a);
      c.fillStyle=col[1+Math.min(3,floor((.56*t+.44*(1+sin(a*4+t*8))/2)*4))];
      c.beginPath(); c.ellipse(0,0,325/sqrt(n)*(.55+.6*t),154/sqrt(n),0,0,TAU); c.fill(); c.restore();
    }
  });
  register('truchet-arcs','Truchet Tiles',G,'Randomly rotated quarter circles join into continuous paths.',[
    p('tiles','Tile rows',3,35,11,'Approximate tile count along the shorter side.'),p('bands','Parallel arcs',1,12,5,'Number of stripes in each quarter circle.')
  ],(c,w,h,r,col,n,b)=>{
    const size=720/n;
    for(let y=-Math.ceil(h/size/2);y<h/size/2;y++) for(let x=-Math.ceil(w/size/2);x<w/size/2;x++){
      const flip=r()>.5;c.save(); c.translate((x+.5)*size,(y+.5)*size); if(flip)c.rotate(Math.PI/2);
      for(let j=0;j<b;j++){
        c.strokeStyle=col[1+j%4];c.lineWidth=size*.35/b;
        const radius=size*(.29+(j+.5)/b*.42);
        c.beginPath();c.arc(-size/2,-size/2,radius,0,Math.PI/2);c.stroke();
        c.beginPath();c.arc(size/2,size/2,size-radius,Math.PI,Math.PI*1.5);c.stroke();
      } c.restore();
    }
  });
  register('moire-plates','Interference Plates',G,'Two offset concentric grids produce optical interference.',[
    p('rings','Ring count',14,170,84,'Rings per plate.'),distanceParam('offset','Center spacing',16,300,142,'Distance between ring centers.')
  ],(c,w,h,r,col,n,offset)=>{
    const a=r()*TAU,R=Math.hypot(w,h)*.7+offset;
    for(let k=0;k<2;k++){
      c.strokeStyle=col[k?4:2];c.globalAlpha=.8;c.lineWidth=Math.max(.6,R/n*.26);
      for(let i=1;i<=n;i++){c.beginPath();c.arc((k-.5)*offset*cos(a),(k-.5)*offset*sin(a),i*R/n,0,TAU);c.stroke();}
    }
  });
  register('harmonograph-damped','Harmonograph',G,'Superimposed damped oscillations trace a curve.',[
    p('ratio','Frequency ratio',1.2,4,2.013,'Ratio between the oscillation frequencies of the two axes.',.001),p('damping','Damping',0.002,0.034,.009,'Exponential decay of the amplitude.',.001)
  ],(c,w,h,r,col,f,d,framing)=>{
    const a=r()*TAU,b=r()*TAU; c.lineWidth=framing ? 1.05 : .9;
    const point=t=>{
      const e=exp(-d*t);
      return [(sin(t+a)*.76+sin(1.015*t+b)*.24)*320*e,(sin(f*t+b)*.79+sin((f+.027)*t+a)*.21)*310*e];
    };
    if(framing){
      const samples=Array.from({length:2001},(_,i)=>point(i*.1));
      const xs=samples.map(p=>p[0]),ys=samples.map(p=>p[1]);
      ctxFit(c,Math.min(...xs),Math.max(...xs),Math.min(...ys),Math.max(...ys));
    }
    for(let j=0;j<80;j++){
      c.strokeStyle=col[framing?2+floor(j*3/80):1+floor(j/20)];c.globalAlpha=framing ? .88 : .75;
      polyline(c,180,u=>point((j+u)*2.5));
    }
  });
  register('packing-discs','Disc Colony',S,'Random sampling packs discs until their edges touch.',[
    p('attempts','Samples',150,4500,2000,'Number of candidate disc centers.'),distanceParam('cap','Maximum radius',14,100,62,'Largest disc that can form in an empty space.')
  ],(c,w,h,r,col,n,cap)=>{
    const cells=new Map(),cell=cap*2,key=(x,y)=>x+','+y;
    for(let i=0;i<n;i++){
      const x=(r()-.5)*w,y=(r()-.5)*h,gx=floor(x/cell),gy=floor(y/cell);
      let rad=cap;for(let v=gy-1;v<=gy+1;v++)for(let u=gx-1;u<=gx+1;u++){
        for(const [a,b,size] of cells.get(key(u,v))??[])rad=Math.min(rad,Math.hypot(x-a,y-b)-size-1.6);
      }
      if(rad<2)continue;
      const id=key(gx,gy);if(!cells.has(id))cells.set(id,[]);cells.get(id).push([x,y,rad]);
      c.fillStyle=col[1+floor(r()*4)];dot(c,x,y,rad);
      if(rad>8){c.fillStyle=col[0];dot(c,x,y,rad*.81);c.fillStyle=col[2];dot(c,x,y,rad*.26);}
    }
  });
  register('division-print','Divided Space',S,'Weighted subdivisions cut the plane into geometric color blocks.',[
    p('levels','Subdivision depth',2,9,7,'Maximum number of nested cuts.'),distanceParam('gap','Joint width',1,18,6,'Gap between blocks.')
  ],(c,w,h,r,col,level,gap)=>{
    function split(x,y,a,b,d){
      if(d>0&&Math.min(a,b)>gap*3&&(d>2||r()>.17)){
        const f=.28+r()*.44;
        if(a/b>(.7+r()*.6)){split(x,y,a*f,b,d-1);split(x+a*f,y,a*(1-f),b,d-1);}
        else{split(x,y,a,b*f,d-1);split(x,y+b*f,a,b*(1-f),d-1);}return;
      }
      c.fillStyle=col[1+floor(r()*4)];c.fillRect(x+gap/2,y+gap/2,Math.max(1,a-gap),Math.max(1,b-gap));
      if(r()>.65&&Math.min(a,b)>32){c.fillStyle=col[0];dot(c,x+a/2,y+b/2,Math.min(a,b)*.24);}
    }
    split(-w/2,-h/2,w,h,level);
  });
  function ctxFit(c,left,right,top,base){
    c.scale(700/(right-left),700/(base-top));
    c.translate(-(left+right)/2,-(top+base)/2);
  }
  register('branch-crown','Branching Canopy',N,'A tree of recursively splitting, tapering branches.',[
    p('depth','Branch levels',4,12,10,'Branching depth from the trunk.'),p('angle','Branch angle',.2,1.1,.56,'Angle between lateral branches in radians.',.01)
  ],(c,w,h,r,col,depth,angle,framing)=>{
    const branches=[];
    function branch(x,y,a,len,d){
      const X=x+cos(a)*len,Y=y+sin(a)*len;
      branches.push([x,y,X,Y,d]);if(d<=1)return;
      branch(X,Y,a-angle*(.65+r()*.75),len*(.66+r()*.12),d-1);
      branch(X,Y,a+angle*(.65+r()*.75),len*(.68+r()*.12),d-1);
    }
    branch(0,306,-Math.PI/2+(r()-.5)*.11,150,depth);
    if(framing){
      const xs=branches.map(b=>b[2]),ys=branches.map(b=>b[3]);
      const left=Math.min(0,...xs),right=Math.max(0,...xs),top=Math.min(...ys),base=Math.max(306,...ys);
      ctxFit(c,left,right,top,base);
    }
    for(const [x,y,X,Y,d] of branches){
      c.strokeStyle=col[d>depth*.65?1:d>depth*.4?2:d>2?3:4];c.lineWidth=Math.max(framing?1.12:.7,12*(d/depth)**2);
      segment(c,x,y,X,Y);
    }
  });
  register('dragon-fold','Dragon Fold',G,'A paper-folding sequence directs a path of right-angle turns.',[
    p('order','Folds',5,15,12,'Number of dragon curve iterations.'),p('width','Line width',.15,1.1,.67,'Line width relative to the step length.',.01)
  ],(c,w,h,r,col,order,thick)=>{
    let x=0,y=0,d=floor(r()*4);
    const points=[[0,0]],xmin=[0,0],xmax=[0,0],dirs=[[1,0],[0,1],[-1,0],[0,-1]];
    for(let i=1;i<=2**order;i++){
      x+=dirs[d][0];y+=dirs[d][1];points.push([x,y]);
      xmin[0]=Math.min(xmin[0],x);xmin[1]=Math.min(xmin[1],y);xmax[0]=Math.max(xmax[0],x);xmax[1]=Math.max(xmax[1],y);
      d=(d+(((i&-i)<<1)&i?3:1))%4;
    }
    c.rotate((r()-.5)*.24);
    const scale=Math.min(w*.82/(xmax[0]-xmin[0]),h*.82/(xmax[1]-xmin[1]));
    c.scale(scale,scale);c.translate(-(xmin[0]+xmax[0])/2,-(xmin[1]+xmax[1])/2);c.lineWidth=thick;
    for(let j=0;j<4;j++){c.strokeStyle=col[j+1];const l=(points.length-1)/4;polyline(c,l,(_,i)=>points[j*l+i]);}
  });
  register('rose-window','Rose Window',G,'Bundles of chords around a circle trace curves from a multiplication table.',[
    p('points','Pins',50,1100,420,'Number of points around the circle.'),p('factor','Multiplier',2,24,7,'Multiplier for each chord endpoint index.')
  ],(c,w,h,r,col,n,f)=>{
    const phase=r()*TAU;c.lineWidth=.8;c.globalAlpha=.55;
    for(let i=0;i<n;i++){const a=i/n*TAU+phase,b=i*f/n*TAU+phase;c.strokeStyle=col[1+floor(i/n*4)];
      segment(c,cos(a)*310,sin(a)*310,cos(b)*310,sin(b)*310);}
  });
  register('hilbert-track','Hilbert Maze',G,'Recursive quadrant rotations form a space-filling path.',[
    p('order','Order',2,7,5,'Number of subdivisions of the Hilbert grid.'),p('weight','Band width',.1,.92,.52,'Path width relative to grid spacing.',.01)
  ],(c,w,h,r,col,d,weight)=>{
    const n=2**d,spacing=585/(n-1);c.rotate(floor(r()*4)*Math.PI/2+(r()-.5)*.14);c.lineWidth=spacing*weight;
    function pt(i){let x=0,y=0,t=i;for(let s=1;s<n;s*=2){
      const a=1&(t>>1),b=1&(t^a);if(b===0){if(a){x=s-1-x;y=s-1-y;}[x,y]=[y,x];}
      x+=s*a;y+=s*b;t>>=2;}return [(x-(n-1)/2)*spacing,(y-(n-1)/2)*spacing];}
    const shift=floor(r()*4);
    for(let i=1;i<n*n;i++){c.strokeStyle=col[1+(floor(4*i/(n*n))+shift)%4];segment(c,...pt(i-1),...pt(i));}
  });
  register('pendant-orbits','Lunar Orbits',S,'Keplerian ellipses share a focus with randomized orbital phases.',[
    p('orbits','Orbits',4,110,36,'Number of orbits around the shared focus.'),p('ecc','Eccentricity',.05,.83,.47,'Controls the elongation and focus of the ellipses.',.01)
  ],(c,w,h,r,col,n,e)=>{
    const phi=r()*TAU;c.lineWidth=.9;
    for(let i=0;i<n;i++){const q=(i+1)/n,a=45+200*q, b=a*sqrt(1-e*e),f=a*e;
      c.save();c.rotate(phi+q*TAU*.86);c.strokeStyle=col[1+i%3];c.beginPath();c.ellipse(-f,0,a,b,0,0,TAU);c.stroke();
      const M=r()*TAU;let E=M;for(let j=0;j<6;j++)E-=(E-e*sin(E)-M)/(1-e*cos(E));
      c.fillStyle=col[4];dot(c,a*cos(E)-f,b*sin(E),2.5+q*3);c.restore();
    } c.fillStyle=col[4];dot(c,0,0,8);
  });
  register('clifford-cloud','Clifford Cloud',K,'Repeated iterations of a two-dimensional sine map concentrate into a point cloud.',[
    p('samples','Points',3000,120000,56000,'Number of samples drawn after the initial transient.',1000),p('curl','Curvature',1.25,1.73,1.54,'Horizontal feedback frequency.',.01)
  ],(c,w,h,r,col,n,k,framing)=>{
    let x=.2,y=.1;const a=-k,b=1.6+r()*.08,v=.99+r()*.05,phase=r()*TAU;c.rotate(.10*sin(phase));
    c.globalAlpha=framing ? .6 : .27;
    for(let i=0;i<n+90;i++){const X=sin(a*y)+v*cos(a*x),Y=sin(b*x)+.7*cos(b*y);x=X;y=Y;if(i<90)continue;
      c.fillStyle=col[framing?2+Math.min(2,floor(abs(x+y)*1.4)):1+Math.min(3,floor(abs(x+y)*1.6))];c.fillRect(x*143,y*159,1.35,1.35);}
  });
  register('lorenz-ribbon','Lorenz Wings',K,'Planar projection of a trajectory from a system of three differential equations.',[
    p('rho','Rayleigh parameter',21,36,28,'Coefficient representing the vertical temperature difference.',.1),p('time','Path length',1500,17000,7300,'Number of integrated time steps.',100)
  ],(c,w,h,r,col,rho,n)=>{
    let x=1+r()*.3,y=1,z=1;const dt=.006,az=(r()-.5)*.4;
    for(let i=0;i<n;i++){
      const X=x+10*(y-x)*dt,Y=y+(x*(rho-z)-y)*dt,Z=z+(x*y-8*z/3)*dt;
      c.strokeStyle=col[2+Math.min(2,floor(abs(y)/7))];c.lineWidth=1.28;c.globalAlpha=.86;
      segment(c,(x*cos(az)+y*sin(az))*14,(rho-z)*11,(X*cos(az)+Y*sin(az))*14,(rho-Z)*11);
      x=X;y=Y;z=Z;
    }
  });
  register('fern-ifs','Fern Print',N,'Four weighted affine transformations generate a point cloud.',[
    p('samples','Spores',3000,96000,42000,'Number of fern points plotted.',1000),
    p('slope','Leaf bend',-.085,.12,.04,'Shear of the transform along the main stem.',.001)
  ],(c,w,h,r,col,n,skew)=>{
    let x=0,y=0; c.rotate((r()-.5)*.36);c.globalAlpha=.72;
    for(let i=0;i<n;i++){
      const v=r();let X,Y;
      if(v<.01){X=0;Y=.16*y;}
      else if(v<.86){X=.85*x+skew*y;Y=-.04*x+.85*y+1.6;}
      else if(v<.93){X=.2*x-.26*y;Y=.23*x+.22*y+1.6;}
      else{X=-.15*x+.28*y;Y=.26*x+.24*y+.44;}
      x=X;y=Y;c.fillStyle=col[1+Math.min(3,Math.max(0,floor(y/2.5)))];c.fillRect(x*64,315-y*65,1.45,1.45);
    }
  });
  register('wavefront-score','Wave Score',F,'Stacked wavefronts with local Gaussian envelopes.',[
    p('rows','Wavefronts',14,100,55,'Number of height slices.'),p('peaks','Peak density',1,12,5,'Spatial frequency of the oscillations.',.1)
  ],(c,w,h,r,col,rows,k)=>{
    const phase=r()*TAU, center=(r()-.5)*.4;
    for(let j=0;j<rows;j++){
      const v=j/(rows-1),base=(v-.5)*h*.72;
      c.fillStyle=col[0];c.strokeStyle=col[2+Math.min(2,floor(sin(v*Math.PI)*3))];c.lineWidth=1.65;
      const front=[];for(let i=0;i<=260;i++){
        const u=(i/260-.5)*2, bell=exp(-5*(u-center+.18*cos(v*5))**2-3*(v-.5)**2);
        const freq=k*2.7;
        const height=bell*(69+39*cos(u*freq+sin(v*8)+phase)+21*sin(u*freq*2.49-v*5)+9*sin(u*freq*5+v));
        const x=u*w*.43,y=base-height+30;front.push([x,y]);
      }
      c.beginPath();c.moveTo(...front[0]);for(const point of front.slice(1))c.lineTo(...point);
      c.lineTo(w*.43,base+33);c.lineTo(-w*.43,base+33);c.closePath();c.fill();
      polyline(c,260,(_,i)=>front[i]);
    }
  });
  register('braided-stream','Braided River',F,'Streamlines split from a meandering channel.',[
    p('lanes','Branches',4,28,12,'Number of parallel branches in the channel.'),p('meander','Meander',.4,3.8,1.75,'Lateral displacement of the channel.',.01)
  ],(c,w,h,r,col,n,meander)=>{
    const phase=r()*TAU; c.rotate(-.08);
    for(let j=0;j<n;j++){
      const a=j/(n-1)-.5,delta=r()*.22;
      for(let s=0;s<8;s++){
        const off=(s/7-.5)*3;c.lineWidth=.9;c.strokeStyle=col[1+(j+s)%4];c.globalAlpha=.72;
        polyline(c,220,u=>{const t=u*TAU;return [(u-.5)*w*1.14,(sin(t*meander+phase)*76+cos(t*2.9)*24)+(a*330+off)*(0.17+.83*sin(t*1.08+delta)**2)+off];});
      }
    }
  });
  register('contour-mesh','Terrain Mesh',N,'An axonometric grid traces a harmonic height field.',[
    p('grid','Grid resolution',9,89,48,'Sampling resolution along both grid axes.'),distanceParam('relief','Relief',10,170,91,'Vertical exaggeration of the surface.')
  ],(c,w,h,r,col,n,height,framing)=>{
    const a=r()*TAU,b=r()*TAU,scale=framing?1:Math.min(w/1040,h/720);
    function P(x,y){const z=height*(.45*cos(x*3.1+a)*sin(y*4.2+b)+.58*sin(x*2.1-y*2.6+a)+.2*cos(x*7+y*5+b));return [(x-y)*(framing?174:215)*scale,(x+y)*(framing?144:91)*scale-z];}
    c.lineWidth=.95;
    for(let j=0;j<=n;j++){const v=j/n*2-1;
      c.strokeStyle=col[2+j%3];polyline(c,n,u=>P(v,u*2-1));
      c.strokeStyle=col[1+j%2];polyline(c,n,u=>P(u*2-1,v));
    }
  });
  register('aperture-weave','Woven Fabric',S,'Warp and weft cross at right angles and overlap periodically.',[
    distanceParam('spacing','Thread spacing',11,58,27,'Center-to-center distance between threads.'),p('repeat','Weave rhythm',2,9,4,'Step between crossings in the weave.')
  ],(c,w,h,r,col,gap,repeat)=>{
    const shift=floor(r()*repeat),cols=Math.ceil(w/gap/2),rows=Math.ceil(h/gap/2);
    const warp=Array.from({length:cols*2+1},()=>col[1+floor(r()*3)]);
    c.lineCap='butt';
    for(let X=-cols;X<=cols;X++){c.strokeStyle=warp[X+cols];c.lineWidth=gap*.66;segment(c,X*gap,-h/2,X*gap,h/2);}
    for(let Y=-rows;Y<=rows;Y++){
      const fill=col[1+floor(r()*4)];c.strokeStyle=fill;c.lineWidth=gap*.67;segment(c,-w/2,Y*gap,w/2,Y*gap);
      for(let X=-cols;X<=cols;X++)if(((X+Y+shift)%repeat+repeat)%repeat<Math.ceil(repeat/2)){
        c.strokeStyle=warp[X+cols];segment(c,X*gap,(Y-.48)*gap,X*gap,(Y+.48)*gap);
      }
    }
  });
  register('stars-depth','Star Trails',N,'Perspective star trails span a wide range of depths.',[
    p('stars','Stars',100,4000,1550,'Number of foreground and background star samples.'),p('trail','Exposure',.015,.5,.16,'Perspective length of the motion trails.',.005)
  ],(c,w,h,r,col,n,trail)=>{
    const x0=(r()-.5)*w*.36,y0=(r()-.5)*h*.4;
    for(let i=0;i<n;i++){
      const x=(r()-.5)*w,y=(r()-.5)*h,z=r()**2,dx=(x-x0)*trail*z,dy=(y-y0)*trail*z;
      c.strokeStyle=col[1+Math.min(3,floor(z*4))];c.lineWidth=.5+2*z;c.globalAlpha=.36+.64*z;
      segment(c,x,y,x+dx,y+dy);
    }
  });
  register('magnet-stream','Dipole Field',F,'Integrated field lines trace the normalized force field of two opposite charges.',[
    p('flux','Field lines',10,125,55,'Number of curves starting near the charges.'),distanceParam('sep','Pole spacing',85,400,225,'Distance between the opposite charges.')
  ],(c,w,h,r,col,n,sep)=>{
    c.rotate((r()-.5)*.9);const phase=r()*TAU,a=-sep/2,b=sep/2;
    for(let i=0;i<n;i++){
      let x=a+cos(i/n*TAU+phase)*8,y=sin(i/n*TAU+phase)*8;
      c.strokeStyle=col[1+i%4];c.lineWidth=1.25;c.beginPath();c.moveTo(x,y);
      for(let j=0;j<880;j++){
        const da=Math.max(2,Math.hypot(x-a,y))**3,db=Math.max(2,Math.hypot(x-b,y))**3;
        const U=(x-a)/da-(x-b)/db,V=y/da-y/db,s=3.1/(Math.hypot(U,V)||1);x+=U*s;y+=V*s;
        c.lineTo(x,y);if(Math.hypot(x-b,y)<8||abs(x)>w*.66||abs(y)>h*.7)break;
      }c.stroke();
    }
    c.fillStyle=col[4];dot(c,a,0,9);c.fillStyle=col[2];dot(c,b,0,9);
  });
  register('dla-crystal','Dendritic Crystal',N,'Random walkers stick to a growing crystal in six sectors.',[
    p('walkers','Particles',40,1000,460,'Number of walkers attempting to attach.'),p('drift','Inward drift',.12,.84,.44,'Probability of stepping toward the center.',.01)
  ],(c,w,h,r,col,n,bias)=>{
    const occupied=new Set(['0,0']),pts=[[0,0]],dirs=[[1,0],[1,-1],[0,-1],[-1,0],[-1,1],[0,1]];
    let extent=1;
    for(let i=0;i<n;i++){
      const rad=extent+5;let x=rad,y=-floor(r()*(rad+1));
      for(let j=0;j<700;j++){
        if(dirs.some(([a,b])=>occupied.has((x+a)+','+(y+b)))){
          const id=x+','+y;if(!occupied.has(id)){occupied.add(id);pts.push([x,y]);extent=Math.max(extent,x,-y);}break;
        }
        let [a,b]=dirs[floor(r()*6)];if(r()<bias){a=-1;b=y<0&&r()<.5?1:0;}
        x=Math.min(rad+3,Math.max(0,x+a));y=Math.min(0,Math.max(-x,y+b));
      }
    }
    const scale=285/extent;c.rotate(r()*TAU);
    for(let k=0;k<6;k++){for(let i=0;i<pts.length;i++){
      const [x,y]=pts[i];c.fillStyle=col[1+Math.min(3,floor(i/pts.length*4))];dot(c,(x+y*.5)*scale,y*.866*scale,scale*.65);
    }c.rotate(Math.PI/3);}
  });
  register('radial-loom','Radial Loom',G,'Broken ring segments of varying widths form a woven disc.',[
    p('layers','Rings',4,58,27,'Number of layers in the woven disc.'),p('breaks','Break density',2,24,9,'Density of the segments dividing each ring.')
  ],(c,w,h,r,col,n,b)=>{
    const dr=299/n;c.lineCap='butt';c.lineWidth=dr*.84;
    for(let j=1;j<=n;j++){
      const radius=j*dr,off=r()*TAU,parts=2+floor(b*(.25+.75*j/n));
      for(let i=0;i<parts;i++){c.strokeStyle=col[1+floor(r()*4)];c.beginPath();
        c.arc(0,0,radius,off+(i+.04)*TAU/parts,off+(i+.84+r()*.13)*TAU/parts);c.stroke();}
    }
  });
  function tangentPacking(split,depth) {
    // Negative curvature represents the enclosing unit circle.
    const outer={k:-1,x:0,y:0};
    const left={k:1/split,x:split-1,y:0};
    const right={k:1/(1-split),x:split,y:0};
    const k=left.k+right.k-1;
    const d1=split+1/k, d2=1-split+1/k;
    const offset=(d1*d1-d2*d2+1)/2;
    const top={k,x:left.x+offset,y:sqrt(d1*d1-offset*offset)};
    const circles=[left,right,top];
    let gaps=[{group:[outer,left,right,top],previous:-1}];
    for(let level=0;level<Math.round(depth);level++){
      const nextGaps=[];
      for(const {group,previous} of gaps){
        for(let replace=0;replace<4;replace++){
          if(replace===previous) continue;
          const old=group[replace];
          let bend=0, bx=0, by=0;
          for(let i=0;i<4;i++) if(i!==replace){
            const c=group[i]; bend+=c.k; bx+=c.k*c.x; by+=c.k*c.y;
          }
          // Descartes reflection exchanges the two circles tangent to the other three.
          const k=2*bend-old.k;
          const circle={k,x:(2*bx-old.k*old.x)/k,y:(2*by-old.k*old.y)/k};
          circles.push(circle);
          const child=group.slice(); child[replace]=circle;
          nextGaps.push({group:child,previous:replace});
        }
      }
      gaps=nextGaps;
    }
    return circles;
  }
  register('apollonian-medallion','Apollonian Medallion',G,
    'Tangent circles fill a round medallion. Each smaller seal fits between three neighbors.',[
      p('balance','Circle balance',.24,.76,.42,'Adjust the relative radii of the two founding circles.',.01),
      p('depth','Packing depth',1,5,3,'Add successively smaller circles in the remaining gaps.'),
      p('engraving','Engraved rings',1,7,3,'Set the number of engraved rings inside each seal.')
    ],(c,w,h,r,col,balance,depth,engraving)=>{
      c.rotate(r()*TAU);
      const size=330, rings=Math.round(engraving);
      c.strokeStyle=col[3];c.lineWidth=2;
      c.beginPath();c.arc(0,0,size+3,0,TAU);c.stroke();
      for(const seal of tangentPacking(balance,depth)){
        const radius=size/seal.k, x=size*seal.x, y=size*seal.y;
        const color=1+floor(r()*4);
        c.fillStyle=col[color];dot(c,x,y,radius*.98);
        if(radius<2) continue;
        c.strokeStyle=col[0];c.lineWidth=Math.max(.4,radius*.027);
        for(let i=0;i<rings;i++){
          c.beginPath();c.arc(x,y,radius*(.90-.63*i/Math.max(1,rings-1)),0,TAU);c.stroke();
        }
      }
    });
  for(const [id,value] of [['harmonograph-damped',1.14],['branch-crown',1.1],['contour-mesh',1.54],['clifford-cloud',1.12]]){
    const g=entries.find(item=>item.id===id);
    g.originalParams=g.params;
    g.params=[...g.params,p('framing','Framing',.95,2.1,value,'Fill the canvas or crop into the composition.',.01)];
  }
  entries.find(g=>g.id==='braided-stream').retired=true;
  Object.assign(entries.find(g=>g.id==='branch-crown'),{retired:true,retiredSince:5});
  globalThis.registerEntropyGenerators(entries);
  if(typeof module!=='undefined' && module.exports) module.exports={tangentPacking};
})();
