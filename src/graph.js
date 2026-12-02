/* Image graph. Nodes reference stable integer IDs, independent of display order. */
(() => {
  'use strict';
  const types = {
    source:{name:'Generátor', ports:[], out:'image'},
    blend:{name:'Keverés', ports:[['Alap','image'],['Felső','image']], out:'image'},
    luminance:{name:'Fénysűrűség', ports:[['Forrás','image']], out:'mask'},
    mask:{name:'Maszkolás', ports:[['Kép','image'],['Maszk','mask']], out:'image'},
    grade:{name:'Tónus', ports:[['Forrás','image']], out:'image'},
    blur:{name:'Elmosás', ports:[['Forrás','image']], out:'image'},
    output:{name:'Kimenet', ports:[['Kép','image']], out:null}
  };
  const blendModes = ['source-over','multiply','screen','overlay','difference','lighter','darken','lighten','soft-light','hard-light','exclusion','color-dodge','color-burn','hue','saturation','color','luminosity'];
  const labels = ['Normál','Szorzás','Világosítás (Screen)','Átfedés','Különbség','Összeadás','Sötétebb','Világosabb','Lágy fény','Kemény fény','Kizárás','Színfakítás','Színégetés','Színezet','Telítettség','Szín','Fényesség'];
  const storeKey='entropy.studio.graph.v1';
  const model=()=>globalThis.StudioModel;
  const byId=(g,id)=>g.nodes.find(n=>n.id===id);
  const number=(v,min,max)=>typeof v==='number' && Number.isFinite(v) && v>=min && v<=max;
  function makeNode(type,id,x,y,inputs,state) {
    const n={type,id,x,y,inputs};
    if (type==='source') n.state=model().validate(state);
    if (type==='blend') Object.assign(n,{mode:'screen',opacity:.65,enabled:true});
    if (type==='grade') Object.assign(n,{brightness:1,contrast:1,saturation:1});
    if (type==='blur') n.radius=3;
    if (type==='luminance') Object.assign(n,{threshold:.25,softness:.25,invert:false});
    return n;
  }
  function create(state) {
    return {version:1,nodes:[makeNode('source',1,20,48,[],state),makeNode('grade',2,225,48,[1]),makeNode('output',3,430,48,[2])]};
  }
  function validate(raw) {
    if (!raw || raw.version!==1 || !Array.isArray(raw.nodes) || !raw.nodes.length || raw.nodes.length>24) throw Error('A gráf legfeljebb 24 csomópontból állhat (v1).');
    const ids=new Set();
    const nodes=raw.nodes.map(rawNode=>{
      const n=rawNode;
      if (!n || !Object.hasOwn(types,n.type) || !Number.isSafeInteger(n.id) || !number(n.id,1,1e8) || ids.has(n.id)) throw Error('Ismeretlen típus vagy hibás csomópontazonosító.');
      ids.add(n.id);
      if (!number(n.x,0,5000) || !number(n.y,0,5000) || !Array.isArray(n.inputs) || n.inputs.length!==types[n.type].ports.length) throw Error('Hibás elhelyezés vagy bemenet.');
      const out=makeNode(n.type,n.id,n.x,n.y,[...n.inputs],n.state);
      if (n.type==='blend') {
        if (!blendModes.includes(n.mode)|| !number(n.opacity,0,1)) throw Error('Hibás keverési beállítás.');
        if (n.enabled!==undefined && typeof n.enabled!=='boolean') throw Error('Hibás láthatósági állapot.');
        Object.assign(out,{mode:n.mode,opacity:n.opacity,enabled:n.enabled!==false});
      }
      const ranges={grade:[['brightness',0,2],['contrast',0,3],['saturation',0,3]],luminance:[['threshold',0,1],['softness',0,1]],blur:[['radius',0,18]]};
      for (const [k,min,max] of ranges[n.type]||[]) {
        if (!number(n[k],min,max)) throw Error('Érvénytelen node-paraméter.');
        out[k]=n[k];
      }
      if (n.type==='luminance') {
        if (typeof n.invert!=='boolean') throw Error('Érvénytelen maszk.');
        out.invert=n.invert;
      }
      return out;
    });
    const graph={version:1,nodes};
    if (nodes.filter(n=>n.type==='output').length!==1) throw Error('Pontosan egy kimenet szükséges.');
    const seen=new Set(), stack=new Set();
    function visit(n) {
      if (seen.has(n.id)) return;
      if (stack.has(n.id)) throw Error('A kapcsolat körkörös függőséget okozna.');
      stack.add(n.id);
      n.inputs.forEach((id,i)=>{
        const parent=byId(graph,id);
        if (!parent || types[parent.type].out!==types[n.type].ports[i][1]) throw Error('Hiányzó vagy eltérő típusú bemenet.');
        visit(parent);
      });
      stack.delete(n.id); seen.add(n.id);
    }
    nodes.forEach(visit);
    return graph;
  }
  // Also stringified into the export worker; all dependencies are explicit.
  function renderGraph(g,w,h,canvasFactory) {
    const byId=new Map(g.nodes.map(n=>[n.id,n]));
    const out=g.nodes.find(n=>n.type==='output');
    const order=[], seen=new Set(), uses=new Map(), images=new Map();
    function walk(n) {
      if (seen.has(n.id)) return;
      seen.add(n.id);
      for (const id of n.inputs) {uses.set(id,(uses.get(id)||0)+1); walk(byId.get(id));}
      order.push(n);
    }
    walk(out);
    for (const n of order) {
      const inputs=n.inputs.map(id=>images.get(id));
      if (n.type==='output') return inputs[0];
      // Guard workspace memory before the next image allocation, including luma scratch.
      if ((images.size+1+(n.type==='luminance'?1:0))*w*h*4>224*1024*1024) throw Error('Ez a gráf ezen a felbontáson túllépi a képmemória-keretet.');
      const canvas=canvasFactory(w,h);
      const ctx=canvas.getContext('2d',{willReadFrequently:n.type==='luminance'});
      if (!ctx) throw Error('A böngésző nem tudott vásznat létrehozni.');
      if (n.type==='source') {
        const s=n.state;
        globalThis.EntropyGenerators.find(a=>a.id===s.generator).render(ctx,w,h,s.params,s.seed,globalThis.StudioModel.colors(s));
      } else if (n.type==='luminance') {
        ctx.drawImage(inputs[0],0,0);
        const im=ctx.getImageData(0,0,w,h), d=im.data;
        for(let i=0;i<d.length;i+=4) {
          const y=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;
          const t=n.softness ? Math.min(1,Math.max(0,(y-n.threshold)/n.softness+.5)) : Number(y>=n.threshold);
          const coverage=t*t*(3-2*t);
          d[i+3]*=n.invert ? 1-coverage : coverage;
          d[i]=d[i+1]=d[i+2]=255;
        }
        ctx.putImageData(im,0,0);
      } else {
        if (n.type==='grade' || n.type==='blur') {
          if (!('filter' in ctx)) throw Error('A böngésző Canvas2D-szűrője nem elérhető.');
          ctx.filter=n.type==='grade' ? 'brightness('+n.brightness+') contrast('+n.contrast+') saturate('+n.saturation+')' : 'blur('+(n.radius*Math.min(w,h)/540)+'px)';
        }
        ctx.drawImage(inputs[0],0,0);
        if (n.type==='blend' || n.type==='mask') {
          ctx.globalCompositeOperation=n.type==='mask' ? 'destination-in' : n.mode;
          if(n.type==='blend') ctx.globalAlpha=n.enabled===false ? 0 : n.opacity;
          ctx.drawImage(inputs[1],0,0);
        }
      }
      images.set(n.id,canvas);
      n.inputs.forEach(id=>{
        const remaining=uses.get(id)-1; uses.set(id,remaining);
        if (!remaining) {const used=images.get(id); used.width=1; images.delete(id);}
      });
    }
  }
  function factory(w,h) {const c=document.createElement('canvas'); c.width=w;c.height=h;return c;}
  function render(g,w,h) {
    if (!Number.isInteger(w)||!Number.isInteger(h)||!number(w,1,4096)||!number(h,1,4096)||w*h>3840*2160) throw Error('A gráf képmérete túllépi a támogatott tartományt.');
    return renderGraph(validate(g),w,h,factory);
  }
  function readDraft(storage,current) {
    const raw=storage.getItem(storeKey);
    return raw ? validate(JSON.parse(raw)) : create(current);
  }
  globalThis.StudioGraph=Object.freeze({create,validate,render,readDraft});
  function el(tag,txt,cls) {
    const n=document.createElement(tag); if(txt!==undefined)n.textContent=txt;
    if(cls)n.className=cls; return n;
  }
  function btn(label,fn,cls) {const b=el('button',label,cls);b.type='button';b.onclick=fn;return b;}
  function select(options,value) {const n=el('select');options.forEach(([v,l])=>n.add(new Option(l,v)));n.value=value;return n;}
  function field(text,input) {const f=el('label',text);f.append(input);return f;}
  function download(blob,name) {
    const a=el('a'),u=URL.createObjectURL(blob);a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),4000);
  }
  function styles() {
    if(document.getElementById('studio-graph-style'))return;
    const s=el('style');s.id='studio-graph-style';
    s.textContent=`
    .studio-graph{color-scheme:dark;box-sizing:border-box;position:fixed;inset:0;margin:auto;padding:16px;width:min(1240px,97vw);max-height:94dvh;overflow:auto;background:#1b1c1c;color:#f1ece5;border:1px solid #52514c;border-radius:10px;font:14px/1.4 system-ui,sans-serif}.studio-graph::backdrop{background:#090a09bd}.studio-graph *{box-sizing:border-box}
    .g-head,.g-toolbar,.g-files{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:10px}.g-head{justify-content:space-between}.g-head h2{margin:0;font:500 24px Georgia,serif}.studio-graph button,.studio-graph input,.studio-graph select{font:inherit;background:#282a29;color:inherit;padding:5px 8px;border:1px solid #51514b;border-radius:4px;min-height:32px}.studio-graph button{cursor:pointer}.studio-graph :focus-visible{outline:2px solid #ffbc89}
    .g-main{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(255px,.7fr);gap:12px}.g-scroll{overflow:auto;min-width:0;height:380px;border:1px solid #454642;border-radius:5px;background-color:#141616;background-image:radial-gradient(#393b36 1px,transparent 1px);background-size:16px 16px}.g-board{position:relative}.g-board svg{position:absolute;inset:0;pointer-events:none}.studio-graph .g-node{position:absolute;width:154px;height:60px;text-align:left;background:#272b29;padding:7px 12px;touch-action:none;user-select:none;display:flex;flex-direction:column;justify-content:center;gap:3px}.g-node small{color:#babbb3;font:11px monospace;letter-spacing:.02em}.studio-graph .g-node[aria-pressed=true]{border-color:#f1af7a;background:#3a312a}
    .g-socket{position:absolute;left:-4px;width:7px;height:7px;border-radius:50%;background:#dfa87d}.g-socket.out{left:auto;right:-4px}.g-socket.mask{background:#a7c7b1}.g-preview{border:1px solid #454642;border-radius:5px;background:repeating-conic-gradient(#282928 0 25%,#202120 0 50%) 0 0/14px 14px;min-width:0;align-self:start}.g-preview canvas{width:100%;height:auto;display:block}.g-settings{padding:10px 0}.g-settings h3{margin:6px 0}.g-settings label,.g-toolbar label{display:inline-flex;flex-direction:column;gap:3px;font-size:12px;color:#c6c6bd;margin:0 7px 6px 0}.g-settings input[type=number]{width:100px}.g-settings p{margin:6px 0}.g-error{min-height:1.4em;color:#e4b997;display:block}.g-note{font-size:12px;color:#b9bbb2}.g-files{border-top:1px solid #3a3b37;padding-top:10px;margin-bottom:0}
    .g-layers{border-block:1px solid #3f413b;margin:10px 0;padding:8px 0}.g-layers summary{cursor:pointer;font-weight:650;margin-bottom:6px}.g-layer-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap;border-top:1px solid #353733;padding:6px 0}.g-layer-row strong{min-width:135px}.g-layer-row label{display:flex;align-items:center;gap:4px;font-size:12px}.g-layer-row input[type=number]{width:65px}.g-layer-row small{color:#c6c6bd}
    @media(max-width:820px){.g-main{grid-template-columns:minmax(0,1fr)}.g-scroll{height:240px}.g-preview{max-width:500px;width:100%}} `;
    document.head.append(s);
  }
  globalThis.openStudioGraph=(current,apply,draft,onEdit)=>{
    styles();
    let graph=create(current),selected=1,worker=null,workerURL='',renderToken=0;
    let storageError='';
    try {graph=draft ? validate(draft) : readDraft(localStorage,current);}
    catch {storageError='A mentett gráf nem olvasható. A jelenlegi képből indult a szerkesztő.';}
    selected=graph.nodes[0].id;
    const undo=[],redo=[];
    const dialog=el('dialog',undefined,'studio-graph');dialog.setAttribute('aria-label','Node-szerkesztő');
    const heading=el('div',undefined,'g-head');
    heading.append(el('h2','Node-szerkesztő'),btn('Bezárás',()=>dialog.close()));
    const toolbar=el('div',undefined,'g-toolbar'),main=el('div',undefined,'g-main');
    const scroll=el('div',undefined,'g-scroll'),board=el('div',undefined,'g-board'),view=el('div',undefined,'g-preview');
    scroll.append(board);main.append(scroll,view);
    const inspector=el('div',undefined,'g-settings'),files=el('div',undefined,'g-files');
    const status=el('output',undefined,'g-error');status.setAttribute('aria-live','polite');
    const setStatus=msg=>{status.textContent=msg;};
    const layers=el('details'); layers.className='g-layers';layers.append(el('summary','Rétegek'));
    const layerList=el('div');layers.append(layerList);
    const copy=()=>JSON.parse(JSON.stringify(graph));
    async function save() {
      const saved=await onEdit?.(graph);
      if (saved===true) return;
      if (saved===false) {
        setStatus('Az automentés sikertelen. A gráf JSON-fájlba menthető.');
        return;
      }
      try {localStorage.setItem(storeKey,JSON.stringify(graph));}
      catch {setStatus('A helyi tárolás nem sikerült. A gráf JSON-fájlba menthető.');}
    }
    function edit(next,preferred,render=true) {
      try {
        next=validate(next);
        undo.push(graph);if(undo.length>40)undo.shift();redo.length=0;
        graph=next;selected=preferred??selected;
        if(!byId(graph,selected))selected=graph.nodes[0].id;
        setStatus('');save();draw(render);
        return true;
      } catch(e){setStatus(e.message);return false;}
    }
    const addType=select(Object.entries(types).filter(([k])=>k!=='output').map(([k,v])=>[k,v.name]),'source');
    const out=()=>graph.nodes.find(n=>n.type==='output');
    function add() {
      const next=copy(),id=Math.max(...next.nodes.map(n=>n.id))+1,type=addType.value,chosen=byId(graph,selected);
      const viable=next.nodes.filter(n=>types[n.type].out==='image');
      const first=types[chosen.type].out==='image' ? chosen.id : out().inputs[0];
      const second=viable.find(n=>n.id!==first)?.id ?? first;
      const mask=next.nodes.find(n=>types[n.type].out==='mask');
      if(type==='mask' && !mask){setStatus('Maszkoláshoz először adj hozzá egy Fénysűrűség node-ot.');return;}
      const inputs=types[type].ports.map((p,i)=>p[1]==='mask'?mask.id:i===0?first:second);
      const n=makeNode(type,id,20+((next.nodes.length%3)*205),48+Math.floor(next.nodes.length/3)*98,inputs,current);
      next.nodes.push(n);
      // A filter added after the visible image immediately becomes visible.
      if (types[type].out==='image' && type!=='source' && first===out().inputs[0]) byId(next,out().id).inputs=[id];
      edit(next,id);
    }
    function travel(from,to) {
      if(!from.length)return;
      to.push(graph);graph=from.pop();
      if(!byId(graph,selected))selected=graph.nodes[0].id;
      setStatus('');save();draw();
    }
    const back=btn('Visszavonás',()=>travel(undo,redo)),forward=btn('Újra',()=>travel(redo,undo));
    toolbar.append(field('Csomópont típusa',addType),btn('Csomópont hozzáadása',add),back,forward);
    const generatorName=n=>n.type==='source' ? globalThis.EntropyGenerators.find(a=>a.id===n.state.generator).name : types[n.type].name;
    function sockets(b,n) {
      const socket=(out,type,y)=>{const s=el('i',undefined,'g-socket '+(out?'out ':'')+type);s.style.top=(y-3)+'px';b.append(s);};
      types[n.type].ports.forEach(([,type],i)=>socket(false,type,26+12*i));
      if(types[n.type].out)socket(true,types[n.type].out,30);
    }
    function boardDraw() {
      board.replaceChildren();
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const w=Math.max(620,...graph.nodes.map(n=>n.x+180)),h=Math.max(320,...graph.nodes.map(n=>n.y+95));
      board.style.width=w+'px';board.style.height=h+'px';svg.setAttribute('width',w);svg.setAttribute('height',h);
      board.append(svg);
      for(const n of graph.nodes){
        n.inputs.forEach((id,i)=>{
          const src=byId(graph,id),x1=src.x+154,y1=src.y+30,x2=n.x,y2=n.y+26+i*12;
          const path=document.createElementNS(svg.namespaceURI,'path');
          const dx=Math.max(35,Math.abs(x2-x1)*.45);
          path.setAttribute('d','M'+x1+' '+y1+' C'+(x1+dx)+' '+y1+' '+(x2-dx)+' '+y2+' '+x2+' '+y2);
          path.setAttribute('fill','none');path.setAttribute('stroke',types[src.type].out==='mask'?'#9bbba4':'#c48f69');path.setAttribute('stroke-width','2');
          svg.append(path);
        });
      }
      for(const n of graph.nodes) {
        const b=btn('',()=>{selected=n.id;draw(false);board.querySelector('[data-id="'+n.id+'"]')?.focus();},'g-node');
        b.dataset.id=n.id;b.style.left=n.x+'px';b.style.top=n.y+'px';b.setAttribute('aria-pressed',String(n.id===selected));
        b.append(el('small','#'+n.id+' · '+types[n.type].name),el('strong',n.type==='source'?generatorName(n):types[n.type].ports.map(x=>x[0]).join(' + ')));sockets(b,n);
        b.onpointerdown=e=>{
          if(e.button!==0)return;
          const x=e.clientX,y=e.clientY;let moved=false;
          b.setPointerCapture(e.pointerId);
          const move=ev=>{
            const dx=ev.clientX-x,dy=ev.clientY-y;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;
            if(moved){b.style.left=Math.max(0,Math.min(5000,n.x+dx))+'px';b.style.top=Math.max(0,Math.min(5000,n.y+dy))+'px';}
          };
          const cleanup=()=>{b.onpointermove=null;b.onpointerup=null;b.onpointercancel=null;};
          b.onpointermove=move;b.onpointercancel=()=>{cleanup();boardDraw();};
          b.onpointerup=()=>{cleanup();if(!moved)return;const next=copy(),item=byId(next,n.id);
            item.x=Math.round(parseFloat(b.style.left));item.y=Math.round(parseFloat(b.style.top));edit(next,n.id,false);};
        };
        board.append(b);
      }
    }
    function inspect() {
      inspector.replaceChildren();
      const n=byId(graph,selected);
      inspector.append(el('h3','#'+n.id+' · '+types[n.type].name));
      const change=fn=>{const next=copy();fn(byId(next,n.id));return edit(next,n.id);};
      types[n.type].ports.forEach(([label,type],i)=>{
        const options=graph.nodes.filter(q=>q.id!==n.id&&types[q.type].out===type).map(q=>[q.id,'#'+q.id+' '+generatorName(q)]);
        const pick=select(options,n.inputs[i]);
        pick.onchange=()=>{if(!change(s=>s.inputs[i]=Number(pick.value)))pick.value=n.inputs[i];};
        inspector.append(field(label+' · '+(type==='image'?'kép':'maszk'),pick));
      });
      function numeric(label,val,min,max,step,set) {
        const e=el('input');e.type='number';Object.assign(e,{min,max,step,value:val});
        e.onchange=()=>{const v=e.valueAsNumber;if(!e.validity.valid||!Number.isFinite(v)){e.value=val;setStatus('Az érték megengedett tartománya: '+min+'–'+max);return;}change(s=>set(s,v));};
        inspector.append(field(label,e));
      }
      if(n.type==='source') {
        const gs=globalThis.EntropyGenerators;
        const pick=select(gs.map(q=>[q.id,q.name]),n.state.generator);
        pick.onchange=()=>change(s=>s.state=model().selectGenerator(s.state,pick.value));
        inspector.append(field('Algoritmus',pick));
        const opts=model().palettes.map(p=>[p.id,p.name]);
        if(n.state.customColors)opts.push(['custom','Saját paletta']);
        const pal=select(opts,n.state.palette);pal.onchange=()=>change(s=>s.state=model().setPalette(s.state,pal.value));inspector.append(field('Paletta',pal));
        numeric('Seed',n.state.seed,0,4294967295,1,(s,v)=>s.state=model().setSeed(s.state,v));
        for(const p of gs.find(g=>g.id===n.state.generator).params)numeric(p.label,n.state.params[p.key],p.min,p.max,p.step,(s,v)=>s.state=model().setParam(s.state,p.key,v));
        inspector.append(btn('Forrás a műhelybe',()=>{apply(model().validate(n.state));dialog.close();}));
      }
      if(n.type==='blend'){
        const s=select(blendModes.map((m,i)=>[m,labels[i]]),n.mode);s.onchange=()=>change(x=>x.mode=s.value);inspector.append(field('Keverési mód',s));
      }
      const ranges={blend:[['opacity','Fedettség',0,1,.01]],blur:[['radius','Sugár (540 px magasságnál)',0,18,.1]],grade:[['brightness','Fényerő',0,2,.01],['contrast','Kontraszt',0,3,.01],['saturation','Telítettség',0,3,.01]],luminance:[['threshold','Küszöb',0,1,.01],['softness','Lágyítás',0,1,.01]]};
      for(const [k,l,min,max,step] of ranges[n.type]||[])numeric(l,n[k],min,max,step,(s,v)=>s[k]=v);
      if(n.type==='luminance'){
        const b=el('input');b.type='checkbox';b.checked=n.invert;b.onchange=()=>change(s=>s.invert=b.checked);inspector.append(field('Maszk megfordítása',b));
      }
      const row=el('div',undefined,'g-toolbar');
      if(types[n.type].out==='image'&&out().inputs[0]!==n.id)row.append(btn('Kapcsolás a kimenetre',()=>{const next=copy();byId(next,out().id).inputs=[n.id];edit(next,n.id);}));
      if(n.type!=='output'){
        const del=btn('Csomópont törlése',()=>{
          if(graph.nodes.some(q=>q.inputs.includes(n.id))){setStatus('A node még használatban van. Kapcsold át a hozzá csatlakozó bemeneteket.');return;}
          const next=copy();next.nodes=next.nodes.filter(q=>q.id!==n.id);edit(next,out().id);
        });row.append(del);
      }
      inspector.append(row);
    }
    // The blend chain's first port is the composite from lower layers. Other
    // subgraphs are independent layer contents and retain their internal wiring.
    function getLayers() {
      const result=[];
      let n=byId(graph,out().inputs[0]);
      while(n.type==='blend') {
        result.unshift({image:n.inputs[1],mode:n.mode,opacity:n.opacity,enabled:n.enabled,blend:n.id});
        n=byId(graph,n.inputs[0]);
      }
      result.unshift({image:n.id,mode:'source-over',opacity:1,enabled:true});
      return result;
    }
    function addLayer(){
      const next=copy(),n=Math.max(...next.nodes.map(q=>q.id))+1, row=next.nodes.length, y=48+Math.floor(row/3)*98;
      const source=makeNode('source',n,20,y,[],current);
      const blend=makeNode('blend',n+1,225,y,[out().inputs[0],source.id]);
      blend.mode='source-over';blend.opacity=1;
      next.nodes.push(source,blend);byId(next,out().id).inputs=[blend.id];edit(next,source.id);
    }
    function moveLayer(items,from,to){
      if(to<0||to>=items.length)return;
      const next=copy(), ids=items.slice(1).map(l=>l.blend);
      const ordered=[...items];ordered.splice(to,0,ordered.splice(from,1)[0]);
      let below=ordered[0].image;
      for(let i=1;i<ordered.length;i++){
        const layer=ordered[i], node=byId(next,ids[i-1]);
        Object.assign(node,{inputs:[below,layer.image],mode:layer.mode,opacity:layer.opacity,enabled:layer.enabled});
        below=node.id;
      }
      byId(next,out().id).inputs=[below];
      edit(next,ordered[to].image);
    }
    function listLayers(){
      const items=getLayers();
      layerList.replaceChildren(btn('Műhely képe új rétegen',addLayer));
      function layerName(id) {
        let n=byId(graph,id);
        while(['mask','grade','blur'].includes(n.type)) n=byId(graph,n.inputs[0]);
        return generatorName(n);
      }
      for(let i=items.length-1;i>=0;i--){
        const l=items[i],row=el('div',undefined,'g-layer-row'),title=el('strong',(i+1)+'. '+layerName(l.image));
        const up=btn('↑',()=>moveLayer(items,i,i+1)),down=btn('↓',()=>moveLayer(items,i,i-1));
        up.setAttribute('aria-label','Réteg feljebb');down.setAttribute('aria-label','Réteg lejjebb');
        up.disabled=i===items.length-1;down.disabled=i===0;
        row.append(title,up,down);
        if(l.blend){
          const update=delta=>{const next=copy();Object.assign(byId(next,l.blend),delta);edit(next,selected);};
          const visible=el('input');visible.type='checkbox';visible.checked=l.enabled;
          visible.onchange=()=>update({enabled:visible.checked});
          const mode=select(blendModes.map((m,k)=>[m,labels[k]]),l.mode);mode.onchange=()=>update({mode:mode.value});
          const opacity=el('input');Object.assign(opacity,{type:'number',min:0,max:100,step:1,value:Math.round(l.opacity*100)});
          opacity.onchange=()=>{if(!opacity.validity.valid||!Number.isFinite(opacity.valueAsNumber)){opacity.value=Math.round(l.opacity*100);return;}update({opacity:opacity.valueAsNumber/100});};
          row.append(field('Látható',visible),field('Rétegmód',mode),field('Fedettség (%)',opacity));
        }else row.append(el('small','Alapréteg'));
        row.append(btn('Réteg szerkesztése',()=>{selected=l.image;draw(false);}));
        layerList.append(row);
      }
    }
    function draw(updatePreview=true) {
      back.disabled=!undo.length;forward.disabled=!redo.length;boardDraw();inspect();listLayers();
      if(!updatePreview)return;
      const token=++renderToken;
      requestAnimationFrame(()=>{
        if(token!==renderToken||!dialog.open)return;
        try {const c=renderGraph(graph,480,270,factory);c.setAttribute('role','img');c.setAttribute('aria-label','Gráf kimeneti előnézete');view.replaceChildren(c);}
        catch(e){view.replaceChildren();setStatus(e.message);}
      });
    }
    function stopExport(){
      if(worker){worker.terminate();worker=null;}
      if(workerURL){URL.revokeObjectURL(workerURL);workerURL='';}
      exportBtn.disabled=false;cancel.disabled=true;
    }
    const size=select([[960,'960 × 540'],[1920,'1920 × 1080'],[3840,'3840 × 2160 · 4K']],1920);
    const cancel=btn('Megszakítás',()=>{stopExport();setStatus('Az export megszakítva.');});cancel.disabled=true;
    const exportBtn=btn('Kimenet exportálása PNG-be',async()=>{
      if(worker)return;
      const w=Number(size.value),h=w*9/16;
      try {
        const parts=['boot','fields','vectors','model'].map(id=>document.querySelector('script#'+id)?.textContent);
        if(parts.some(p=>!p)||typeof Worker!=='function'||typeof OffscreenCanvas!=='function'){
          if(w>960)throw Error('Ebben a böngészőben a gráfexport 960 × 540 képpontig támogatott.');
          const canvas=renderGraph(graph,w,h,factory);
          canvas.toBlob(b=>{if(!dialog.open)return;if(b){download(b,'entropy-graf.png');setStatus('A PNG elkészült.');}else setStatus('Sikertelen PNG-kódolás.');},'image/png');return;
        }
        const code=parts.join('\n')+'\nconst render='+renderGraph.toString()+';\nonmessage=async({data:{g,w,h}})=>{try {const c=render(g,w,h,(w,h)=>new OffscreenCanvas(w,h)); postMessage({blob:await c.convertToBlob({type:"image/png"})});}catch(e){postMessage({error:e.message});}};';
        workerURL=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
        worker=new Worker(workerURL);
        worker.onmessage=e=>{stopExport();if(e.data.error){setStatus(e.data.error);return;}download(e.data.blob,'entropy-graf.png');setStatus('A PNG elkészült.');};
        worker.onerror=()=>{stopExport();setStatus('A háttérben végzett export hibát jelzett.');};
        exportBtn.disabled=true;cancel.disabled=false;setStatus('A gráf renderelése folyamatban…');worker.postMessage({g:graph,w,h});
      } catch(e){stopExport();setStatus(e.message);}
    });
    const file=el('input');file.type='file';file.accept='.json,application/json';file.hidden=true;
    file.onchange=async()=>{
      const f=file.files[0];file.value='';if(!f)return;
      try {if(f.size>2*1024*1024)throw Error('A fájl meghaladja a 2 MiB-os korlátot.');
        const g=validate(JSON.parse(await f.text()));if(dialog.open)edit(g,g.nodes[0].id);
      } catch(e){setStatus('Sikertelen import. '+e.message);}
    };
    files.append(btn('Új gráf az aktuális képből',()=>edit(create(current),1)),btn('Gráf mentése',()=>download(new Blob([JSON.stringify(graph,null,2)],{type:'application/json'}),'entropy-graf.json')),btn('Gráf megnyitása',()=>file.click()),file,field('PNG mérete',size),exportBtn,cancel);
    dialog.onclose=()=>{++renderToken;stopExport();dialog.remove();};
    dialog.append(heading,toolbar,main,layers,inspector,files,status);
    document.body.append(dialog);dialog.showModal();draw();if(storageError)setStatus(storageError);
    return dialog;
  };
})();
