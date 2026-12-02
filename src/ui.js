(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const model = globalThis.StudioModel;
  const generators = globalThis.EntropyGenerators;
  checkGeneratorRegistry(generators);
  const byId = new Map(generators.map(g => [g.id,g]));
  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const button = (text, action, cls, title) => {
    const b = el('button',cls,text);
    if (title) { b.title = title; b.setAttribute('aria-label',title); }
    b.onclick = action;
    return b;
  };
  const forkSessionKey = 'entropy.studio.autosave.fork';
  const forkMessage = 'Ez a munka külön automentésbe kerül. A Külön automentések gombbal letölthető.';
  const autosave = StudioAutosave.createSession(navigator.locks, () =>
    Date.now() + '.' + Array.from(crypto.getRandomValues(new Uint32Array(4)), word => word.toString(16).padStart(8,'0')).join(''));
  let initial = model.create(byId.has('silk') ? 'silk' : generators[0].id);
  let loadError = false, recovered = false, graphDraft = null, animationDraft = null;
  let preferredFork;
  try { preferredFork = sessionStorage.getItem(forkSessionKey); } catch { /* optional tab preference */ }
  try {
    const saved = autosave.open(localStorage,preferredFork);
    if (saved) {
      initial = saved.project; recovered = saved.recovered;
      graphDraft = saved.workspaces?.graph; animationDraft = saved.workspaces?.animation;
      if (saved.key) $('storageStatus').textContent = forkMessage;
    }
  } catch { loadError = true; }
  let project = initial, history = model.history(initial), advanced = false;
  let previousWorld, previousPresetKey, frame, noticeTimer;
  let editRevision = 0;
  let zoom = 1, panX = 0, panY = 0;
  function notify(message) {
    $('notice').textContent = message;
    clearTimeout(noticeTimer);
    noticeTimer = setTimeout(() => { $('notice').textContent = ''; },3600);
  }
  function apply(next) {
    if (!next) return;
    if (JSON.stringify(project) === JSON.stringify(next)) { sync(); return; }
    history.push(next);
    restore(history.current());
  }
  function workspaces() {
    // Older releases stored graph and animation drafts separately.
    let graph=graphDraft, animation=animationDraft;
    try { graph ??= StudioGraph.readDraft(localStorage,project); } catch { /* use initial graph */ }
    try { animation ??= StudioAnimation.readDraft(localStorage,project); } catch { /* use initial clip */ }
    return {graph:graph ?? StudioGraph.create(project),animation:animation ?? StudioAnimation.create(project)};
  }
  function updateRecoveryButton() {
    try { $('recoverAutosaves').hidden = StudioAutosave.forkKeys(localStorage).length === 0; }
    catch { $('recoverAutosaves').hidden = true; }
  }
  async function persist() {
    const revision = ++editRevision;
    const drafts = graphDraft || animationDraft ? workspaces() : null;
    if (drafts) { graphDraft=drafts.graph; animationDraft=drafts.animation; }
    try {
      const fork = await autosave.save(localStorage,project,drafts);
      if (fork) {
        try { sessionStorage.setItem(forkSessionKey,fork); } catch { /* still available in recovery */ }
        updateRecoveryButton();
      }
      if (revision === editRevision) $('storageStatus').textContent = fork ? forkMessage : '';
    }
    catch {
      if (revision !== editRevision) return true;
      $('storageStatus').textContent = 'Az automentés sikertelen. A Projekt mentése gombbal letöltheted a jelenlegi állapotot.';
      return false;
    }
    return true;
  }
  function restore(next) {
    project = next;
    persist();
    sync();
  }
  function paint(canvas,p,w,h) {
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.save();
    try { byId.get(p.generator).render(ctx,w,h,p.params,p.seed,model.colors(p)); }
    finally { ctx.restore(); }
  }
  const settingsKey='entropy.studio.view.v1';
  const ratios={'3:2':1.5,'16:9':16/9,'1:1':1,'4:5':.8,'9:16':9/16};
  const profiles={'Gyors':640,'Normál':1000,'Részletes':1600};
  let view={ratio:'3:2',quality:'Normál',gpu:true};
  try {
    const saved=JSON.parse(localStorage.getItem(settingsKey));
    if(saved && Object.hasOwn(ratios,saved.ratio) && Object.hasOwn(profiles,saved.quality))view={ratio:saved.ratio,quality:saved.quality,gpu:saved.gpu!==false};
  }catch{}
  function applyView(){const ratio=ratios[view.ratio];$('viewport').style.aspectRatio=String(ratio);$('viewport').style.maxWidth=ratio<1.3?'min(100%, '+Math.round(ratio*67)+'vh)':'100%';}
  applyView();
  const previews = createStudioPreviewCache(dispatchStudioPreview);
  window.addEventListener('pagehide', () => { cancelAnimationFrame(frame); previews.clear(); });
  window.addEventListener('pageshow', event => { if (event.persisted) { updateRecoveryButton(); render(); } });
  window.addEventListener('storage', updateRecoveryButton);
  let renderGeneration = 0;
  function render(state = project) {
    cancelAnimationFrame(frame);
    previews.cancel();
    const generation = ++renderGeneration;
    frame = requestAnimationFrame(() => {
      const t = performance.now();
      const w = Math.max(360,Math.min(profiles[view.quality],Math.round($('viewport').clientWidth * Math.min(devicePixelRatio,1.35))));
      const h = Math.round(w / ratios[view.ratio]);
      const data = {generator:state.generator, params:state.params, seed:state.seed, colors:model.colors(state),width:w,height:h};
      const complete = mode => {
        $('dimensions').textContent = w+' × '+h+'  ·  '+view.ratio;
        $('performance').textContent = Math.round(performance.now()-t)+' ms  ·  '+mode;
      };
      if(view.gpu && typeof globalThis.tryStudioGPU==='function'){
        const gpu=globalThis.tryStudioGPU(data);
        if(gpu){const c=$('art');c.width=w;c.height=h;c.getContext('2d').drawImage(gpu,0,0);complete('WebGL 2');return;}
      }
      previews.render(data,(bitmap,cached)=>{
        if(generation===renderGeneration){
          const c=$('art'); c.width=w;c.height=h;c.getContext('2d').drawImage(bitmap,0,0);complete(cached ? 'Gyorsítótár' : 'Canvas 2D');
        }
      },()=>{
        if(generation!==renderGeneration)return;
        try { paint($('art'),state,w,h); complete('Canvas 2D'); }
        catch(e){ notify('Előnézeti hiba: '+e.message); }
      });
    });
  }
  function lock(key,label) {
    const locked = Boolean(project.locks[key]);
    const b = button('',() => apply(model.toggleLock(project,key)),'lock',label+' zárolása');
    b.setAttribute('aria-pressed',String(locked));
    b.innerHTML = '<svg aria-hidden="true" width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="7" width="10" height="7" rx="1.7"/><path d="'+(locked?'M5 7V5a3 3 0 016 0v2':'M5 7V5a3 3 0 016 0')+'"/><path d="M8 10v1.5"/></svg>';
    return b;
  }
  function heading(parent,label,key) {
    const row = el('div','heading');
    row.append(el('strong','',label),lock(key,label)); parent.append(row);
  }
  function drawInspector() {
    const g = byId.get(project.generator);
    const world = $('world'); world.replaceChildren(); heading(world,'Vizuális világ','generator');
    const select = el('select'); select.setAttribute('aria-label','Vizuális világ');
    generators.forEach(x => select.add(new Option(x.name,x.id)));
    select.value=g.id; select.onchange=() => apply(model.selectGenerator(project,select.value)); world.append(select);
    const box=$('palette'); box.replaceChildren(); heading(box,'Színpaletta','palette');
    const psel = el('select'); psel.setAttribute('aria-label','Színpaletta');
    model.palettes.forEach(p => psel.add(new Option(p.name,p.id)));
    if(project.customColors)psel.add(new Option('Saját paletta','custom'));
    psel.value=project.palette; psel.onchange=() => apply(model.setPalette(project,psel.value)); box.append(psel);
    const sw=el('div','swatch');
    model.colors(project).forEach((color,i)=>{
      const control=lock(model.colorLocks[i],'Szín '+(i+1));
      control.style.setProperty('--swatch',color);
      sw.append(control);
    });
    box.append(sw);
    const controls=$('params'); controls.replaceChildren(el('strong','','Paraméterek'));
    g.params.slice(0,advanced ? undefined : 3).forEach(def => {
      const wrap=el('div','param'), top=el('div','heading'), title=el('label','',def.label);
      const id='param-'+def.key; title.htmlFor=id; title.title=def.help||def.label;
      const tools=el('div');
      if(advanced) {
        const reset=button('↺',()=>apply(model.setParam(project,def.key,def.value)),'tiny',def.label+' alapértékének visszaállítása');
        reset.id=id+'-reset';
        const randomize=button('⚄',()=>{
          if(project.locks[def.key]) return notify('Ez a paraméter zárolva van.');
          const ticks=Math.round((def.max-def.min)/def.step);
          apply(model.setParam(project,def.key,def.min+Math.floor(Math.random()*(ticks+1))*def.step));
        },'tiny',def.label+' randomizálása');
        randomize.id=id+'-randomize';
        tools.append(reset,randomize);
      }
      tools.append(lock(def.key,def.label));top.append(title,tools);
      const row=el('div','row'), range=el('input'), num=el('input');
      range.type='range'; range.id=id; num.type='number'; num.id=id+'-exact';
      num.setAttribute('aria-label',def.label+' pontos értéke');
      num.title='Enter: alkalmazás. Escape: a beírás elvetése.';
      for(const field of [range,num]) {
        field.min=def.min;field.max=def.max;field.step=def.step;field.value=project.params[def.key];
      }
      const update = input => {
        if(input.value.trim()==='' || !Number.isFinite(input.valueAsNumber)) {input.value=project.params[def.key];return;}
        apply(model.setParam(project,def.key,input.valueAsNumber));
      };
      range.oninput=()=>{num.value=range.value;render(model.setParam(project,def.key,range.valueAsNumber));};
      range.onchange=()=>update(range); num.onchange=()=>update(num);
      num.onkeydown=event=>{
        if(event.isComposing || (event.key!=='Enter' && event.key!=='Escape')) return;
        event.preventDefault();
        if(event.key==='Enter') update(num);
        else num.value=project.params[def.key];
      };
      row.append(range,num);wrap.append(top,row);controls.append(wrap);
    });
    const seed=$('seed'); seed.replaceChildren(); heading(seed,'Seed','seed');
    const field=el('input');field.type='number';field.min=0;field.max=4294967295;field.value=project.seed;field.setAttribute('aria-label','Seed');
    field.onchange=()=>{if(Number.isInteger(field.valueAsNumber)&&field.validity.valid) apply(model.setSeed(project,field.valueAsNumber));else field.value=project.seed;};seed.append(field);
  }
  const thumbCache=new Map();
  function thumbnail(canvas,state) {
    const key=model.serialize(state)+'/'+canvas.width+'x'+canvas.height;
    const ready=thumbCache.get(key);
    if(ready) canvas.getContext('2d').drawImage(ready,0,0);
    else {paint(canvas,state,canvas.width,canvas.height);if(thumbCache.size>180)thumbCache.clear();thumbCache.set(key,canvas);}
  }
  const thumbnails = new IntersectionObserver(items=>{
    for(const entry of items) if(entry.isIntersecting) {
      const c=entry.target;thumbnails.unobserve(c); if(c.isConnected) thumbnail(c,c.thumbProject);
    }
  },{rootMargin:'40px'});
  function library() {
    const container=$('generators'); container.querySelectorAll('canvas').forEach(c=>thumbnails.unobserve(c));container.replaceChildren();
    const search=$('search').value.toLocaleLowerCase('hu'), category=$('category').value;
    const visible=generators.filter(g=>(!category||g.category===category)&&(g.name+' '+g.description).toLocaleLowerCase('hu').includes(search));
    $('count').textContent=String(visible.length);
    visible.sort((a,b)=>Number(b.id==='silk')-Number(a.id==='silk'));
    for(const g of visible) {
      const b=button('',()=>apply(model.selectGenerator(project,g.id)),'gen');
      b.dataset.gen=g.id;b.setAttribute('aria-pressed',String(project.generator===g.id));
      const c=el('canvas');c.width=70;c.height=48;c.setAttribute('aria-hidden','true');
      c.thumbProject=model.create(g.id);
      const name=el('span'); name.append(el('strong','',g.name),el('small','',g.category));b.append(c,name);container.append(b);thumbnails.observe(c);
    }
    if(!visible.length)container.append(el('p','empty','Nincs találat.'));
  }
  function presets() {
    const items=model.presets(project.generator);
    const container=$('presets');container.replaceChildren();
    for(const preset of items.slice(0,4)) {
      const b=button('',()=>apply(model.applyPreset(project,preset.state)),'',preset.description||preset.name);
      const c=el('canvas');c.width=192;c.height=85;thumbnail(c,preset.state); b.append(c,el('span','',preset.name.replace(byId.get(project.generator).name+' · ','')));container.append(b);
    }
  }
  let presetCatalog;
  const normalizePresetSearch = value => value.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu,'');
  $('browsePresets').onclick=()=>{
    presetCatalog ??= generators.flatMap(generator => model.presets(generator.id).map(preset => ({
      generator, preset,
      searchText:normalizePresetSearch([preset.name,generator.name,generator.category,preset.description].join(' '))
    })));
    const worldLocked = project.locks.generator;
    const catalog = worldLocked ? presetCatalog.filter(({generator})=>generator.id === project.generator) : presetCatalog;
    const dialog = el('dialog','entropy-command preset-browser');
    const query = el('input');
    query.type = 'search';
    query.placeholder = 'Preset vagy világ keresése…';
    query.setAttribute('aria-label','Preset keresése');
    const category = el('select');
    category.setAttribute('aria-label','Presetkategória');
    category.add(new Option('Minden kategória',''));
    const categories = [...new Set(catalog.map(({generator})=>generator.category))].sort((a,b)=>a.localeCompare(b,'hu'));
    for (const name of categories) category.add(new Option(name,name));
    const list = el('div','command-list');
    const count = el('p','empty');
    count.setAttribute('role','status');
    dialog.setAttribute('aria-label','Presetböngésző');
    dialog.append(el('h2','','Presetböngésző'));
    if (worldLocked) dialog.append(el('p','empty','A vizuális világ zárolva van. Az aktív világ presetjei láthatók.'));
    dialog.append(query,category,count,list,button('Bezárás',()=>dialog.close()));
    function clearPreviews() {
      list.querySelectorAll('canvas').forEach(canvas=>thumbnails.unobserve(canvas));
    }
    function filter() {
      const words = normalizePresetSearch(query.value).trim().split(/\s+/).filter(Boolean);
      clearPreviews();
      list.replaceChildren();
      let total = 0;
      for (const {generator,preset,searchText} of catalog) {
        if (category.value && category.value !== generator.category) continue;
        if (!words.every(word=>searchText.includes(word))) continue;
        const card = button('',()=>{
          const target = model.selectGenerator(project,generator.id);
          apply(model.applyPreset(target,preset.state));
          dialog.close();
        });
        card.title = preset.description;
        const preview = el('canvas');
        preview.width = 192;
        preview.height = 85;
        preview.setAttribute('aria-hidden','true');
        preview.thumbProject = preset.state;
        const name = preset.name.replace(generator.name+' · ','');
        card.append(preview,el('strong','',name),el('small','',generator.name+' · '+generator.category));
        list.append(card);
        thumbnails.observe(preview);
        total++;
      }
      count.textContent = total ? total+' preset' : 'Nincs találat.';
    }
    query.oninput = category.onchange = filter;
    query.onkeydown = event=>{
      if (event.isComposing || !['Enter','Escape'].includes(event.key)) return;
      event.preventDefault();
      if (event.key==='Escape') dialog.close();
      else list.querySelector('button')?.click();
    };
    dialog.onclose = ()=>{ clearPreviews(); dialog.remove(); $('browsePresets').focus(); };
    document.body.append(dialog);
    dialog.showModal();
    filter();
    query.focus();
  };
  function sync() {
    const active=document.activeElement;
    const focusId=active?.id, focusLabel=active?.getAttribute('aria-label');
    const refocus=active?.closest('.inspector');
    const g=byId.get(project.generator);$('group').textContent=g.category;$('artName').textContent=g.name;$('art').setAttribute('aria-label',g.name+' procedurális előnézet');
    $('desc').textContent=g.description;$('presetWorld').textContent=g.name;
    $('quick').setAttribute('aria-pressed',String(!advanced));$('advanced').setAttribute('aria-pressed',String(advanced));
    if(previousWorld!==g.id)document.querySelectorAll('.gen').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gen===g.id)));
    if(previousPresetKey!==g.id){presets();previousPresetKey=g.id;}
    previousWorld=g.id;drawInspector();$('undo').disabled=!history.canUndo();$('redo').disabled=!history.canRedo();render();
    if(refocus){const target=focusId?document.getElementById(focusId):Array.from(document.querySelectorAll('.inspector [aria-label]')).find(x=>x.getAttribute('aria-label')===focusLabel);target?.focus({preventScroll:true});}
  }
  $('category').add(new Option('Minden kategória',''));
  [...new Set(generators.map(g=>g.category))].forEach(c=>$('category').add(new Option(c,c)));
  $('search').oninput=library;$('category').onchange=library;
  $('quick').onclick=()=>{advanced=false;sync();};$('advanced').onclick=()=>{advanced=true;sync();};
  $('undo').onclick=()=>{if(history.canUndo())restore(history.undo());};$('redo').onclick=()=>{if(history.canRedo())restore(history.redo());};
  $('random').onclick=()=>apply(model.randomize(project,$('scope').value,Number($('strength').value)/100*($('scope').value==='variation'?.2:1)));
  let importRequest = 0;
  $('loadFile').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    const input=$('file'), file=input.files[0];
    if(!file)return;
    input.value='';
    const request=++importRequest;
    const revision=editRevision;
    let incoming;
    try {
      incoming=await StudioProjectFile.readFile(file);
    } catch(e) {
      if(request===importRequest && revision===editRevision)notify('A projekt megnyitása sikertelen. '+e.message);
      return;
    }
    if(request!==importRequest)return;
    if(revision!==editRevision) {
      notify('A projekt megnyitása megszakadt, mert közben módosítottad a munkát.');
      return;
    }
    if(incoming.workspaces) {
      project=incoming.project; history=model.history(project);
      graphDraft=incoming.workspaces.graph; animationDraft=incoming.workspaces.animation;
      const saving = persist();
      sync();
      const importedRevision = editRevision;
      await saving;
      if (request !== importRequest || importedRevision !== editRevision) return;
    } else apply(incoming.project);
    notify('Projekt megnyitva.');
  };
  function downloadProject(text, artwork) {
    const a=el('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));
    a.download='entropy-'+artwork.generator+'-'+artwork.seed+'.entropy';a.click();
    setTimeout(()=>URL.revokeObjectURL(a.href),2500);
  }
  $('saveFile').onclick=()=>{
    try { downloadProject(StudioProjectFile.serialize(project,workspaces()),project); }
    catch(e){notify('A projekt mentése sikertelen. '+e.message);}
  };
  $('recoverAutosaves').onclick=()=>{
    const dialog = el('dialog','entropy-command');
    const list = el('div','command-list');
    dialog.setAttribute('aria-label','Külön automentések');
    try {
      for (const key of StudioAutosave.forkKeys(localStorage)) {
        const saved = StudioAutosave.readFork(localStorage,key);
        if (!saved) continue;
        const created = new Date(Number(key.split('.').at(-2))).toLocaleString('hu-HU');
        const label = byId.get(saved.project.generator).name + ' · Seed ' + saved.project.seed + ' · ' + created;
        list.append(button(label,()=>downloadProject(saved.raw,saved.project)));
      }
    } catch { /* the list can still show readable entries */ }
    if (!list.childElementCount) list.append(el('p','empty','Nincs olvasható automentés.'));
    dialog.append(el('h2','','Külön automentések'),el('p','','Válassz egy változatot a letöltéshez.'),list,button('Bezárás',()=>dialog.close()));
    dialog.onclose=()=>dialog.remove();
    document.body.append(dialog);
    dialog.showModal();
  };
  $('exportButton').onclick=()=>globalThis.openStudioExport(project,{width:Number(view.ratio.split(':')[0]),height:Number(view.ratio.split(':')[1])});
  for(const kind of ['gallery','color','evolution'])$(kind).onclick=()=>globalThis.openStudioLab(kind,project,apply);
  $('studio').onclick=()=>window.scrollTo({top:0,behavior:'smooth'});
  $('graphButton').onclick=()=>globalThis.openStudioGraph(project,apply,graphDraft,graph=>{graphDraft=graph;return persist();});
  $('animationButton').onclick=()=>globalThis.openStudioAnimation(project,apply,animationDraft,clip=>{animationDraft=clip;return persist();});
  $('monitorButton').onclick=()=>globalThis.openStudioMonitor(project);
  $('settingsButton').onclick=()=>{
    const d=el('dialog','entropy-command');
    d.setAttribute('aria-label','Műhelynézet');d.append(el('h2','','Műhelynézet'));
    const selects={};
    for(const [key,title,values] of [['ratio','Vászon képaránya',ratios],['quality','Előnézet részletessége',profiles]]){
      const label=el('label','view-option',title);const select=el('select');Object.keys(values).forEach(v=>select.add(new Option(v,v)));select.value=view[key];selects[key]=select;label.append(select);d.append(label);
    }
    const label=el('label','view-option','WebGL 2 gyorsítás a támogatott világokhoz');const gpu=el('input');gpu.type='checkbox';gpu.checked=view.gpu;label.append(gpu);d.append(label);
    d.append(button('Alkalmazás',()=>{view={ratio:selects.ratio.value,quality:selects.quality.value,gpu:gpu.checked};applyView();render();try{localStorage.setItem(settingsKey,JSON.stringify(view));}catch{notify('A nézet csak ebben a munkamenetben marad meg.');}d.close();},'accent'),button('Mégse',()=>d.close()));
    d.onclose=()=>d.remove();document.body.append(d);d.showModal();
  };
  function openCommands(){
    const d=el('dialog','entropy-command'), h=el('h2','','Parancsok'), q=el('input'), list=el('div','command-list');
    d.setAttribute('aria-label','Parancsok');q.placeholder='Művelet vagy generátor keresése…';q.setAttribute('aria-label','Parancs keresése');
    const actions=[['Random','random'],['Nézet beállítása','settingsButton'],['Teljesítménymérés','monitorButton'],['Képexport','exportButton'],['Galéria','gallery'],['Színlabor','color'],['Evolúció','evolution'],['Animáció','animationButton'],['Node-szerkesztő','graphButton'],['Projekt mentése','saveFile'],['Projekt megnyitása','loadFile'],['Visszavonás','undo'],['Újra','redo']].map(([label,id])=>[label,()=>$(id).click()]);
    generators.forEach(g=>actions.push([g.name,()=>apply(model.selectGenerator(project,g.id))]));
    function filter(){list.replaceChildren();for(const [label,action] of actions){
      if(label.toLocaleLowerCase('hu').includes(q.value.toLocaleLowerCase('hu'))) list.append(button(label,()=>{d.close();action();}));
    }if(!list.childElementCount)list.append(el('p','empty','Nincs találat.'));}
    q.oninput=filter;
    q.onkeydown=event=>{
      if(event.isComposing || event.key!=='Enter') return;
      event.preventDefault();
      list.querySelector('button')?.click();
    };
    d.append(h,q,list,button('Bezárás',()=>d.close()));d.onclose=()=>d.remove();document.body.append(d);filter();d.showModal();q.focus();
  }
  $('commands').onclick=openCommands;
  function transform(){ $('art').style.transform='translate('+panX+'px,'+panY+'px) scale('+zoom+')';$('zoom').textContent=Math.round(zoom*100)+'%';}
  $('zoomIn').onclick=()=>{zoom=Math.min(4,zoom+.25);transform();};$('zoomOut').onclick=()=>{zoom=Math.max(.5,zoom-.25);transform();};$('zoom').onclick=()=>{zoom=1;panX=panY=0;transform();};
  $('art').onpointerdown=e=>{const c=e.currentTarget;c.setPointerCapture(e.pointerId);let x=e.clientX,y=e.clientY;c.onpointermove=ev=>{panX+=ev.clientX-x;panY+=ev.clientY-y;x=ev.clientX;y=ev.clientY;transform();};c.onlostpointercapture=()=>{c.onpointermove=null;};};
  $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await $('viewport').requestFullscreen();}catch{notify('Ebben a nézetben a teljes képernyő nem elérhető.');}};
  document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!document.querySelector('dialog[open]')){e.preventDefault();openCommands();return;}if(document.querySelector('dialog[open]')||e.target.matches('input,select,textarea,[contenteditable=true]'))return;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'){e.preventDefault();$(e.shiftKey?'redo':'undo').click();}
    else if(!e.ctrlKey&&!e.metaKey&&e.key.toLowerCase()==='r')$('random').click();
  });
  library();sync();updateRecoveryButton();new ResizeObserver(()=>render()).observe($('viewport'));
  if(recovered)notify('Az előző érvényes automentés nyílt meg.');
  if(loadError)notify('A korábbi munkamenet nem tölthető be. Az alapkompozíció nyílt meg.');
})();
