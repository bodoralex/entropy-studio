/* Deterministic normalized keyframes. Playback scheduling and interactive UI follow the pure model. */
(() => {
  'use strict';
  const M = () => globalThis.StudioModel;
  const genFor = state => globalThis.EntropyGenerators.find(g=>g.id === state.generator);
  const modes = ['loop','pingpong','once'];
  const curves = ['linear','smooth','in','out','hold'];
  const rounded = value => Math.round(value*1e6)/1e6;
  function checked(value, low, high, name) {
    if (!Number.isFinite(value) || value<low || value>high) throw new RangeError(name+' kívül esik a megengedett tartományon.');
    return value;
  }
  function wave(clip,key) {
    const p = genFor(clip.base).params.find(p=>p.key === key);
    if (!p) throw new Error('Ismeretlen animációs sáv.');
    const amplitude=(p.max-p.min)*0.28, center=clip.base.params[key];
    return [center, Math.min(p.max,center+amplitude), center, Math.max(p.min,center-amplitude)].map((value,i)=>({
      time:i/4, value:M().setParam(clip.base,key,value).params[key], ease:'smooth'
    })).concat([{time:1,value:center,ease:'smooth'}]);
  }
  function create(base) {
    const state=M().validate(base);
    const clip={kind:'entropy-animation',version:1,base:state,duration:4,fps:24,mode:'loop',sampling:'continuous',tracks:{}};
    const first=genFor(state).params[0];
    if (first) clip.tracks[first.key]=wave(clip,first.key);
    return clip;
  }
  function validate(raw) {
    if (!raw || raw.kind !== 'entropy-animation' || raw.version !== 1) throw new Error('Ismeretlen animációfájl.');
    const base=M().validate(raw.base);
    const duration=checked(raw.duration,.5,30,'Az időtartam');
    const fps=checked(raw.fps,6,60,'A képkockaszám');
    if (!Number.isInteger(fps) || !modes.includes(raw.mode) || !raw.tracks || typeof raw.tracks!=='object' || Array.isArray(raw.tracks)) throw new Error('Hibás idővonal.');
    const gen=genFor(base), tracks={};
    for (const [key,keys] of Object.entries(raw.tracks)) {
      const spec=gen.params.find(p=>p.key===key);
      if (!spec || !Array.isArray(keys) || keys.length>128) throw new Error('Érvénytelen sáv vagy túl sok kulcskocka.');
      let last=-1;
      const clean=keys.map(frame=>{
        if (!frame || typeof frame !== 'object') throw new Error('Hibás kulcskocka.');
        const time=rounded(checked(frame.time,0,1,'A kulcskocka helye'));
        if (time<=last || !curves.includes(frame.ease)) throw new Error('A kulcskockák sorrendje vagy görbéje hibás.');
        last=time;
        const value=checked(frame.value,spec.min,spec.max,'Az érték');
        return {time,value:M().setParam(base,key,value).params[key],ease:frame.ease};
      });
      if (clean.length) tracks[key]=clean;
    }
    const clip={kind:'entropy-animation',version:1,base,duration,fps,mode:raw.mode,tracks};
    if(raw.sampling!==undefined) {
      if(!['continuous','stepped'].includes(raw.sampling)) throw new Error('Ismeretlen mintavételezés.');
      clip.sampling=raw.sampling;
    }
    if(raw.seam!==undefined) {
      if(!['keys','smooth'].includes(raw.seam)) throw new Error('Ismeretlen hurokzárás.');
      clip.seam=raw.seam;
    }
    return clip;
  }
  function ease(t,curve) {
    if (curve==='hold') return 0;
    if (curve==='in') return t*t;
    if (curve==='out') return 1-(1-t)*(1-t);
    if (curve==='smooth') return t*t*(3-2*t);
    return t;
  }
  function sample(clip,time) {
    const t=checked(time,0,1,'Az időpont');
    const params={...clip.base.params};
    const specs=genFor(clip.base).params;
    const closing=clip.mode==='loop' && clip.seam==='smooth' && t>.85
      ? ease((t-.85)/.15,'smooth') : 0;
    for (const [key,frames] of Object.entries(clip.tracks)) {
      if (!frames.length) continue;
      const end=frames.findIndex(f=>f.time>t);
      let value;
      if (end===0) value=frames[0].value;
      else if (end<0) value=frames[frames.length-1].value;
      else {
        const a=frames[end-1], b=frames[end];
        value=a.value+(b.value-a.value)*ease((t-a.time)/(b.time-a.time),a.ease);
      }
      if(closing) value+=(frames[0].value-value)*closing;
      const spec=specs.find(p=>p.key===key);
      params[key]=clip.sampling==='continuous' && (spec.step<1 || spec.continuous)
        ? Math.max(spec.min,Math.min(spec.max,value))
        : M().setParam(clip.base,key,value).params[key];
    }
    return {...clip.base,params};
  }
  function phase(seconds,duration,mode) {
    const u=Math.max(0,seconds)/duration;
    if (mode==='once') return Math.min(u,1);
    if (mode==='pingpong') return 1-Math.abs(1-u%2);
    return u%1;
  }
  function setFrame(clip,key,time,value,easing) {
    const t=rounded(checked(time,0,1,'Az időpont'));
    const existing=clip.tracks[key] ?? [];
    const others=existing.filter(f=>f.time!==t);
    const frames=[...others,{time:t,value,ease:easing}].sort((a,b)=>a.time-b.time);
    return validate({...clip,tracks:{...clip.tracks,[key]:frames}});
  }
  function parse(text) {
    if(typeof text!=='string' || text.length>1048576) throw new Error('Az animációfájl méretkorlátja 1 MiB.');
    return validate(JSON.parse(text));
  }
  // Round a whole leg once. A ping-pong leg reaches its turning point exactly,
  // even when the requested length is not an integer multiple of a frame.
  const legSize=clip=>Math.max(1,Math.round(clip.duration*clip.fps));
  function framePosition(mode,leg,index) {
    if(mode==='once') return Math.min(1,index/Math.max(1,leg-1));
    if(mode==='pingpong') {
      const i=index%(2*leg);
      return (i<=leg?i:2*leg-i)/leg;
    }
    return (index%leg)/leg;
  }
  function sequencePlan(clip) {
    const leg=legSize(clip),count=clip.mode==='pingpong'?2*leg:leg;
    const frames=Array.from({length:count},(_,index)=>{
      const position=framePosition(clip.mode,leg,index);
      return {file:'frame-'+String(index+1).padStart(4,'0')+'.png',seconds:index/clip.fps,position};
    });
    return {frames,duration:count/clip.fps};
  }
  async function sequenceZIP(input, width, height, signal, progress) {
    const clip = validate(input);
    const plan = sequencePlan(clip);
    const {Zip,getWorker,renderImage,checkSize} = globalThis.StudioExportTools;
    checkSize(width,height,plan.frames.length,false,3600);
    signal.throwIfAborted();
    if (Math.max(width,height)/Math.min(width,height)>8) throw new RangeError('A képsorozat legnagyobb támogatott oldalaránya 8:1.');
    const zip = new Zip();
    const worker = getWorker();
    try {
      for (const [index,frame] of plan.frames.entries()) {
        signal.throwIfAborted();
        progress(index,plan.frames.length);
        const project = sample(clip,frame.position);
        const blob = await renderImage(worker,project,width,height,'image/png',false,signal,()=>{});
        signal.throwIfAborted();
        await zip.add(frame.file,blob,signal);
      }
      const manifest={kind:'entropy-png-sequence',version:1,width,height,fps:clip.fps,
        duration:plan.duration,count:plan.frames.length,animation:clip,frames:plan.frames};
      await zip.add('manifest.json',new Blob([JSON.stringify(manifest)],{type:'application/json'}),signal);
      signal.throwIfAborted();
      return zip.finish();
    } finally { worker?.terminate(); }
  }
  globalThis.StudioAnimation = {create,validate,parse,wave,sample,phase,setFrame,sequencePlan,sequenceZIP,readDraft};
  const getMime=()=>typeof MediaRecorder==='undefined'?'':['video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm'].find(t=>MediaRecorder.isTypeSupported(t));
  function download(blob,name) {
    const url=URL.createObjectURL(blob), a=document.createElement('a');
    a.href=url; a.download=name; a.click();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  function storageKey(state) {
    let n=2166136261;
    const text=JSON.stringify([state.generator,state.seed,state.palette,M().colors(state),state.params]);
    for (let i=0;i<text.length;i++) n=Math.imul(n^text.charCodeAt(i),16777619);
    return 'entropy.animation.1.'+(n>>>0).toString(16);
  }
  function readDraft(storage,state) {
    const key=storageKey(state), raw=storage.getItem(key);
    if (!raw) return null;
    const saved=parse(raw);
    return storageKey(saved.base)===key ? saved : null;
  }
  function openStudioAnimation(current,apply,draft,onEdit) {
    const previous=document.getElementById('animationDialog');
    if(previous?.open) return previous;
    previous?.remove();
    const artwork=typeof current==='function'?current():current;
    let clip=create(artwork);
    let restored=false, key=storageKey(clip.base), brokenDraft=false;
    try {
      const saved=draft ? validate(draft) : readDraft(localStorage,clip.base);
      if(saved){clip=saved;key=storageKey(clip.base);restored=true;}
    } catch { brokenDraft=true; }
    const dialog=document.createElement('dialog');
    dialog.id='animationDialog';
    dialog.setAttribute('aria-labelledby','anim-title');
    dialog.innerHTML=`
      <style>
      #animationDialog{position:fixed;inset:0;margin:auto;padding:0;width:min(940px,94vw);max-height:92dvh;overflow:auto;background:#1a1b1b;color:#f0ede8;border:1px solid #494844;border-radius:10px;color-scheme:dark;box-shadow:0 20px 70px #000b}
      #animationDialog::backdrop{background:#090a0bcc}
      #animationDialog .ah,#animationDialog .at{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
      #animationDialog .ah{justify-content:space-between;border-bottom:1px solid #41403c;padding:15px 20px}
      #animationDialog h2{margin:0;font:500 24px/1.2 Georgia,serif}
      #animationDialog .ab{padding:16px 20px;display:grid;grid-template-columns: minmax(0,1.9fr) minmax(190px,1fr);gap:18px}
      #animationDialog .ac{min-width:0} #animationDialog canvas{display:block;width:100%;height:auto;background:#111;aspect-ratio:16/9}
      #animationDialog .at{margin:10px 0} #animationDialog input[type=range]{width:100%;accent-color:#e4ad85}
      #animationDialog .ay{display:flex;flex-direction:column;gap:3px;margin:9px 0;font-size:12px;color:#c1bdb7}
      #animationDialog input,#animationDialog select,#animationDialog button{font:inherit;padding:5px 8px;min-height:32px;max-width:100%;color:#eeece7;background:#272827;border:1px solid #4d4c47;border-radius:4px}
      #animationDialog button{cursor:pointer} #animationDialog button:disabled{opacity:.48;cursor:default}
      #animationDialog .af{display:flex;gap:4px;flex-wrap:wrap} #animationDialog .af button[aria-current=true]{border-color:#e4ad85}
      #animationDialog footer{padding:0 20px 15px} #animationDialog .an{color:#d1bead;min-height:1.4em;font-size:13px}
      #animationDialog output{color:#d7c3b0;font-variant-numeric:tabular-nums} #animationDialog .sub{color:#b7b2ac;font-size:12px;margin:2px 0}
      @media(max-width:650px){#animationDialog .ab{grid-template-columns:1fr;padding:12px;gap:4px}}
      </style>
      <div class="ah"><h2 id="anim-title">Animációs stúdió</h2><button data-a="close">Bezárás</button></div>
      <div class="ab"><section class="ac">
        <canvas data-a="canvas" width="640" height="360" role="img" aria-label="Animációs előnézet"></canvas>
        <div class="at"><button data-a="play">▶ Lejátszás</button><button data-a="prev" aria-label="Előző képkocka">◀</button><button data-a="next" aria-label="Következő képkocka">▶</button><output data-a="time"></output></div>
        <label class="ay">Idővonal<input data-a="scrub" type="range" min="0" max="1" step="0.000001" value="0"></label>
        <p class="sub">A kiválasztott sáv kulcskockái</p><div class="af" data-a="markers"></div>
        <div class="at"><button data-a="apply">Képkocka a műhelybe</button></div>
      </section><section>
        <label class="ay">Paramétersáv<select data-a="track"></select></label>
        <label class="ay">Kulcskocka értéke<input type="number" data-a="value"></label>
        <label class="ay">Átmenet a következő kulcsig<select data-a="ease"><option value="smooth">Lágy (smoothstep)</option><option value="linear">Lineáris</option><option value="in">Gyorsuló</option><option value="out">Lassuló</option><option value="hold">Lépcsős</option></select></label>
        <div class="at"><button data-a="add">Kulcs rögzítése</button><button data-a="remove">Kulcs törlése</button><button data-a="wave">Hullámpálya</button></div>
        <label class="ay">Hossz (másodperc)<input type="number" min="0.5" max="30" step="0.1" data-a="duration"></label>
        <label class="ay">Képkocka / másodperc<input type="number" min="6" max="60" step="1" data-a="fps" title="Az előnézet és az export célsebessége 6–60 FPS."></label>
        <label class="ay">Lejátszási mód<select data-a="mode"><option value="loop">Ismétlés</option><option value="pingpong">Oda-vissza</option><option value="once">Egyszer</option></select></label>
        <label class="ay">Köztes értékek<select data-a="sampling" title="A folytonos sáv a csúszka lépései között is kirajzolható. A darabszámok egész értéken maradnak."><option value="continuous">Folytonos</option><option value="stepped">A csúszka lépései</option></select></label>
        <label class="ay">Hurok vége<select data-a="seam" title="Ismétléskor az utolsó 15% lágyan visszatér a kezdőértékhez."><option value="keys">A kulcsok szerint</option><option value="smooth">Lágy visszatérés (15%)</option></select></label>
      </section></div><footer><div class="at"><button data-a="new" title="Az idővonal cseréje a műhelyben látható kép alapmozgására">Új animáció a műhely képéből</button><button data-a="save">Animáció mentése</button><button data-a="load">Megnyitás</button><input data-a="file" type="file" accept=".json,.entropy-anim" hidden><button data-a="record">WebM · 640 × 360</button><label class="ay">PNG-képkockák mérete<select data-a="size"><option value="320">320 × 180</option><option value="640" selected>640 × 360</option><option value="1280">1280 × 720</option><option value="1920">1920 × 1080</option></select></label><button data-a="sequence">PNG-sorozat ZIP</button><button data-a="stop" hidden>Export megszakítása</button></div><div class="an" data-a="message" role="status"></div></footer>`;
    document.body.append(dialog);
    const el=name=>dialog.querySelector('[data-a="'+name+'"]');
    const say=message=>{el('message').textContent=message;};
    const canvas=el('canvas'),ctx=canvas.getContext('2d',{alpha:false});
    let t=0,raf=0,playing=false,backwards=false,disposed=false,rec=null,session=null,sequenceController=null,activeKey='';
    let exactVideo=false, checkingVideo=true;
    const liveVideo=Boolean(getMime() && typeof canvas.captureStream==='function');
    async function saveDraft() {
      const saved=await onEdit?.(clip);
      if (saved===true) return;
      if (saved===false) {
        say('Az automentés sikertelen. Használd az Animáció mentése gombot.');
        return;
      }
      try {localStorage.setItem(key,JSON.stringify(clip));}
      catch { say('A böngésző nem tudta menteni a piszkozatot. Használd az Animáció mentése gombot.'); }
    }
    function draw(position,context) {
      const s=sample(clip,position);
      genFor(s).render(context,context.canvas.width,context.canvas.height,s.params,s.seed,M().colors(s));
    }
    function render() {
      draw(t,ctx);
      el('time').value=(clip.duration*t).toFixed(2)+' / '+clip.duration.toFixed(2)+' s';
      el('scrub').value=String(t);
    }
    function markers() {
      const frames=clip.tracks[activeKey] ?? [];
      el('markers').replaceChildren();
      for(const frame of frames){
        const b=document.createElement('button'); b.textContent=(frame.time*clip.duration).toFixed(2)+' s';
        b.title=String(frame.value);
        b.setAttribute('aria-current',String(frame.time===rounded(t)));
        b.onclick=()=>{pause();backwards=false;t=frame.time;refresh();}; el('markers').append(b);
      }
      if (!frames.length) el('markers').textContent='Üres sáv';
    }
    function refresh() {
      el('seam').disabled=clip.mode!=='loop';
      render(); markers();
      const p=genFor(clip.base).params.find(p=>p.key===activeKey);
      if (!p) return;
      const frame=clip.tracks[activeKey]?.find(f=>f.time===rounded(t));
      const v=el('value'); v.min=p.min;v.max=p.max;v.step=p.step;v.value=sample(clip,t).params[p.key];
      if(frame) el('ease').value=frame.ease;
      el('remove').disabled=!frame;
    }
    function sync() {
      const g=genFor(clip.base);
      el('track').replaceChildren(...g.params.map(p=>new Option(p.label,p.key)));
      activeKey=g.params[0].key;
      for(const k of ['duration','fps','mode']) el(k).value=clip[k];
      el('sampling').value=clip.sampling ?? 'stepped';
      el('seam').value=clip.seam ?? 'keys';
      backwards=false;
      refresh();
    }
    function pause() {
      playing=false; cancelAnimationFrame(raf);raf=0;el('play').textContent='▶ Lejátszás';
      if(canvas.width!==640) {canvas.width=640;canvas.height=360;}
    }
    function videoButton() {
      el('record').disabled=checkingVideo || (!exactVideo && !liveVideo);
      el('record').textContent=exactVideo?'WebM · 640 × 360':'Élő WebM · 640 × 360';
      el('record').title=exactVideo?'Képkockapontos VP8-export a megadott FPS-sel.':
        liveVideo?'Valós idejű rögzítés a böngésző rajzolási sebességével.':'A böngésző nem támogatja a WebM-exportot.';
    }
    function busy(value) {
      for(const control of dialog.querySelectorAll('button,input,select')) if(!['close','stop'].includes(control.dataset.a)) control.disabled=value;
      el('stop').hidden=!value;
      if(!value) { videoButton();refresh(); }
    }
    function guarded(action) {
      return async()=>{try{await action();}catch(e){if(!disposed)say(e.message || 'Az animációs művelet sikertelen.');}};
    }
    function edit(next,success) {
      pause();clip=validate(next);say(success);saveDraft();refresh();
    }
    function step(n) {
      pause();backwards=false;const count=Math.max(1,legSize(clip)-(clip.mode==='once'?1:0));
      t=Math.min(1,Math.max(0,(Math.round(t*count)+n)/count));refresh();
    }
    el('close').onclick=()=>dialog.close();
    el('play').onclick=()=>{
      if(playing){pause();refresh();return;}
      if(t>=1 && clip.mode!=='pingpong') t=0;
      const leg=legSize(clip),start=performance.now();
      const entry=clip.mode==='once'?t*(leg-1):(backwards && clip.mode==='pingpong'?2-t:t)*leg;
      let last=-1,slow=0;
      playing=true;el('play').textContent='Ⅱ Szünet';
      const advance=now=>{
        if(!playing || disposed) return;
        const index=Math.max(0,Math.floor(entry+Math.max(0,now-start)*clip.fps/1000+1e-6));
        if(index!==last) {
          last=index;
          t=framePosition(clip.mode,leg,index);
          backwards=clip.mode==='pingpong' && index%(2*leg)>=leg;
          const before=performance.now();
          render();
          if(performance.now()-before>850/clip.fps) slow++;
          else slow=0;
          if(slow>=2 && canvas.width>192) {
            const width=canvas.width>480?480:canvas.width>320?320:192;
            canvas.width=width;canvas.height=width*9/16;slow=0;
            render();
          }
        }
        if(clip.mode==='once' && index>=leg) {pause();refresh();}
        else raf=requestAnimationFrame(advance);
      };
      raf=requestAnimationFrame(advance);
    };
    el('prev').onclick=()=>step(-1);el('next').onclick=()=>step(1);
    el('scrub').oninput=()=>{pause();backwards=false;t=Number(el('scrub').value);refresh();};
    el('track').onchange=()=>{pause();activeKey=el('track').value;refresh();};
    el('add').onclick=guarded(()=>edit(setFrame(clip,activeKey,t,el('value').valueAsNumber,el('ease').value),'Kulcskocka mentve.'));
    el('remove').onclick=guarded(()=>{
      const tracks={...clip.tracks,[activeKey]:(clip.tracks[activeKey]??[]).filter(f=>f.time!==rounded(t))};
      edit({...clip,tracks},'Kulcskocka törölve.');
    });
    el('wave').onclick=guarded(()=>edit({...clip,tracks:{...clip.tracks,[activeKey]:wave(clip,activeKey)}},'A kijelölt sáv új hullámpályát kapott.'));
    for (const field of ['duration','fps','mode','sampling','seam']) el(field).onchange=guarded(()=>{
      const v=field==='duration' || field==='fps'?el(field).valueAsNumber:el(field).value;
      try{edit({...clip,[field]:v},'Idővonal frissítve.');}finally{el(field).value=clip[field];}
    });
    el('apply').onclick=guarded(()=>{pause();apply(M().validate(sample(clip,t)));dialog.close();});
    el('new').onclick=guarded(()=>{
      if (!confirm('A jelenlegi idővonal helyére új animáció kerüljön a műhely képéből?')) return;
      pause();clip=create(artwork);key=storageKey(artwork);t=0;sync();say('Új animáció a műhely képéből.');saveDraft();
    });
    el('save').onclick=()=>download(new Blob([JSON.stringify(clip,null,2)],{type:'application/json'}),'entropy-'+clip.base.generator+'.entropy-anim.json');
    el('load').onclick=()=>el('file').click();
    el('file').onchange=guarded(async()=>{
      const file=el('file').files[0];el('file').value='';
      if(!file) return;
      if(file.size>1048576) throw new Error('Az animációfájl méretkorlátja 1 MiB.');
      const parsed=parse(await file.text());
      if(disposed || rec || sequenceController) return;
      pause();clip=parsed;t=0;key=storageKey(clip.base);sync();say('Animáció megnyitva.');saveDraft();
    });
    function stopRecord(cancel) {
      if(!session)return;
      if(cancel)session.cancelled=true;
      cancelAnimationFrame(raf);raf=0;
      if(rec && rec.state!=='inactive') rec.stop();
    }
    function stopExports() {
      sequenceController?.abort();
      stopRecord(true);
    }
    el('stop').onclick=stopExports;
    el('sequence').onclick=guarded(async()=>{
      if(sequenceController || rec) return;
      pause();render();
      sequenceController=new AbortController();
      const {signal}=sequenceController;
      const width=Number(el('size').value);
      busy(true);
      try {
        const archive=await sequenceZIP(clip,width,width*9/16,signal,(index,count)=>{
          if(!disposed) say('PNG-képkocka számítása · '+(index+1)+' / '+count);
        });
        signal.throwIfAborted();
        if(!disposed) {
          download(archive,'entropy-'+clip.base.generator+'-'+clip.base.seed+'-frames.zip');
          say('A PNG-sorozat letöltése elindult.');
        }
      } catch(error) {
        if(!disposed) say(signal.aborted?'Export megszakítva.':error.message || 'A képsorozat exportja sikertelen.');
      } finally {
        sequenceController=null;
        if(!disposed) busy(false);
      }
    });
    el('record').onclick=guarded(async()=>{
      if(sequenceController || rec || checkingVideo) return;
      if(exactVideo) {
        pause();render();
        const controller=new AbortController();
        const target=document.createElement('canvas');
        target.width=640;target.height=360;
        const context=target.getContext('2d',{alpha:false});
        sequenceController=controller;busy(true);
        try {
          const result=await globalThis.StudioWebM.encode(target,clip.fps,sequencePlan(clip).frames,
            position=>draw(position,context),controller.signal,(i,count)=>say('WebM-képkocka · '+i+' / '+count));
          controller.signal.throwIfAborted();
          if(!disposed) {download(result,'entropy-'+clip.base.generator+'.webm');say('WebM letöltésre kész.');}
        } catch(error) {
          if(!disposed) say(controller.signal.aborted?'Export megszakítva.':error.message || 'A videóexport sikertelen.');
        } finally {
          target.width=target.height=1;sequenceController=null;
          if(!disposed) busy(false);
        }
        return;
      }
      const mime=getMime(); if(!mime || !canvas.captureStream)throw new Error('Ebben a böngészőben nem érhető el WebM-rögzítés.');
      pause();const original=t; t=0;render();
      const stream=canvas.captureStream(clip.fps);
      try {rec=new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:2200000});}
      catch(e){stream.getTracks().forEach(x=>x.stop());throw e;}
      const job={cancelled:false,chunks:[]};session=job;
      rec.ondataavailable=event=>{if(event.data.size)job.chunks.push(event.data);};
      rec.onerror=()=>{job.error=true;stopRecord(true);};
      rec.onstop=()=>{
        stream.getTracks().forEach(x=>x.stop());
        rec=null;session=null;
        if(disposed)return;
        t=original;busy(false);
        if(job.error){say('A böngésző videokódolója hibát jelzett.');return;}
        if(job.cancelled){say('Export megszakítva.');return;}
        if(!job.chunks.length){say('A videokódoló üres állományt adott.');return;}
        download(new Blob(job.chunks,{type:'video/webm'}),'entropy-'+clip.base.generator+'.webm');
        say('WebM letöltésre kész.');
      };
      try{rec.start(250);}catch(e){rec=null;session=null;stream.getTracks().forEach(x=>x.stop());throw e;}
      busy(true);
      const start=performance.now(),plan=sequencePlan(clip);
      let last=-1;
      const advance=now=>{
        if(!session || job.cancelled || disposed)return;
        const seconds=(now-start)/1000;
        if(seconds>=plan.duration){stopRecord(false);return;}
        const index=Math.max(0,Math.min(plan.frames.length-1,Math.floor(seconds*clip.fps)));
        if(index!==last){
          t=plan.frames[index].position;
          render();say('WebM rögzítése · '+Math.floor(seconds/plan.duration*100)+'%');last=index;
        }
        raf=requestAnimationFrame(advance);
      };
      raf=requestAnimationFrame(advance);
    });
    dialog.addEventListener('close',()=>{disposed=true;pause();stopExports();dialog.remove();},{once:true});
    dialog.showModal();sync();
    videoButton();
    Promise.resolve(globalThis.StudioWebM?.supported(640,360,60)).then(supported=>{
      exactVideo=Boolean(supported);checkingVideo=false;
      if(!disposed && !sequenceController && !rec) videoButton();
    });
    if(restored)say('A helyi animációs piszkozat visszaállítva.');
    if(brokenDraft)say('A helyi animációs piszkozat nem olvasható.');
    return dialog;
  }
  globalThis.openStudioAnimation=openStudioAnimation;
})();
