/* Local project gallery, palette auditioning and population-based editing. */
(() => {
  'use strict';
  const galleryKey = 'entropy.studio.gallery.v1';
  const evolutionKey = 'entropy.studio.evolution.v1';
  const model = () => globalThis.StudioModel;
  const generator = s => globalThis.EntropyGenerators.find(g => g.id === s.generator);
  const palette = s => s.palette === 'custom' ? {id:'custom',name:'Saját paletta',colors:model().colors(s)} : model().palettes.find(p => p.id === s.palette);
  const clone = s => model().deserialize(model().serialize(s));
  const folded = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('hu');
  const displayId = n => String(n).padStart(2, '0');
  function node(tag, content, cls) {
    const e = document.createElement(tag);
    if (content != null) e.textContent = content;
    if (cls) e.className = cls;
    return e;
  }
  function button(label, fn, cls) {
    const b = node('button', label, cls);
    b.type = 'button';
    b.onclick = fn;
    return b;
  }
  function field(text, el) {
    const l = node('label', text, 'lab-field');
    l.append(el);
    return l;
  }
  function input(value, type = 'text') {
    const e = node('input');
    e.type = type;
    e.value = value;
    return e;
  }
  function select(options, initial) {
    const s = node('select');
    for (const [value,name] of options) s.add(new Option(name,value));
    s.value = initial;
    return s;
  }
  function styleDialog() {
    if (document.getElementById('lab-styles')) return;
    const style = node('style');
    style.id = 'lab-styles';
    style.textContent = `
      dialog.entropy-lab{box-sizing:border-box;color-scheme:dark;position:fixed;inset:0;margin:auto;padding:0;width:min(960px,94vw);max-height:90dvh;overflow:auto;color:#f3eee6;background:#191a19;border:1px solid #474842;border-radius:12px;box-shadow:0 30px 90px #0009;font:14px/1.45 system-ui,sans-serif}
      .entropy-lab::backdrop{background:#090a09bd}.entropy-lab *{box-sizing:border-box}
      .lab-heading,.lab-toolbar,.lab-buttons,.lab-headrow{display:flex;align-items:center;gap:10px;flex-wrap:wrap}
      .lab-heading{justify-content:space-between;padding:18px 22px;border-bottom:1px solid #3c3b36}
      .lab-heading h2{color:#f3eee6;margin:0;font:500 24px/1.2 Georgia,serif}.lab-body{padding:18px 22px}
      .lab-status{display:block;color:#ecd1b5;min-height:1.45em;margin:8px 0}
      .entropy-lab button,.entropy-lab input,.entropy-lab select{font:inherit;color:inherit;border:1px solid #50504a;border-radius:5px;background:#282a27;padding:7px 10px;min-height:34px}
      .entropy-lab button{cursor:pointer}.entropy-lab button:hover,.entropy-lab button[aria-pressed=true]{border-color:#e1a674}.entropy-lab :focus-visible{outline:2px solid #ffc89b;outline-offset:2px}
      .entropy-lab button:disabled{opacity:.48;cursor:default}.entropy-lab .lab-primary{background:#e5ad82;color:#211a15;border-color:#e5ad82;font-weight:650}
      .lab-field{display:inline-flex;flex-direction:column;gap:3px;color:#c5c6bc;font-size:12px}.lab-toolbar{align-items:flex-end}.lab-field input[type=range]{width:124px;padding:0;accent-color:#e2af85}
      .lab-field input[type=checkbox]{align-self:flex-start;accent-color:#e2af85}
      .lab-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(205px,100%),1fr));gap:12px;margin:12px 0}
      .lab-card{position:relative;min-width:0;background:#20221f;border:1px solid #3e403a;border-radius:7px;overflow:hidden;padding-bottom:10px}
      .lab-card.lab-selected{border-color:#efb98f}.lab-card canvas,.lab-preview{display:block;width:100%;height:auto;background:#111412;aspect-ratio:16/9}
      .lab-card .lab-buttons,.lab-headrow{padding:8px 10px 0}.lab-headrow{justify-content:space-between;gap:4px}.lab-headrow strong{overflow-wrap:anywhere}.lab-caption{color:#b7b9af;font-size:12px;margin:4px 10px}
      .lab-buttons button{font-size:12px;min-height:32px}.lab-chip{height:22px;display:flex;margin-bottom:6px;border-radius:3px;overflow:hidden}.lab-chip i{flex:1}
      .lab-palette{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-top:12px}
      .lab-stop{display:inline-flex;align-items:flex-end;gap:4px}.lab-stop input[type=color]{width:49px;padding:3px}.lab-color-actions{margin-top:10px}
      .lab-palette button{text-align:left}.lab-preview{max-height:43vh;object-fit:contain;background:#101210;margin:14px 0}
      .lab-note{color:#c4c6bc;font-size:13px}.lab-links{margin:12px 0;display:grid;gap:4px}.lab-links button{text-align:left}
      @media(max-width:550px){.lab-heading,.lab-body{padding:12px}.lab-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.lab-buttons{gap:4px}.lab-buttons button{padding:4px}.lab-card .lab-buttons,.lab-headrow{padding:5px 5px 0}.lab-caption{margin:4px 5px}}
    `;
    document.head.append(style);
  }
  function thumbnail(s, w = 256) {
    const canvas = node('canvas');
    canvas.width = w;
    canvas.height = Math.round(w * 9 / 16);
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label', generator(s).name + ' – ' + palette(s).name);
    requestAnimationFrame(() => {
      if (!canvas.isConnected) return;
      const ctx = canvas.getContext('2d',{willReadFrequently:true});
      try {generator(s).render(ctx,canvas.width,canvas.height,s.params,s.seed,palette(s).colors);}
      catch (err) {
        ctx.fillStyle = '#d7c7b5';
        ctx.fillText('Előnézeti hiba',10,24);
        canvas.title = String(err);
      }
    });
    return canvas;
  }
  function card(s, title, caption) {
    const box = node('article',null,'lab-card');
    const head = node('div',null,'lab-headrow');
    const actions = node('div',null,'lab-buttons');
    head.append(node('strong',title));
    box.append(thumbnail(s),head,node('p',caption,'lab-caption'),actions);
    return {box,actions};
  }
  function readList(key) {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const items = JSON.parse(raw);
    if (!Array.isArray(items)) throw Error('A helyi mentés formátuma hibás.');
    return items;
  }
  const undoWindow = 30 * 60 * 1000;
  const galleryCollator = new Intl.Collator('hu', {numeric:true, sensitivity:'base'});
  const gallerySearchText = text => text.toLocaleLowerCase('hu').normalize('NFD').replace(/\p{M}/gu,'');
  function recoverable(item, now) {
    return Number.isFinite(item?.deletedAt) && item.deletedAt > now - undoWindow;
  }
  const galleryEntries = {
    order(items, sort, favoritesFirst) {
      return items.slice().sort((a,b) => {
        if (favoritesFirst && (a.favorite === true) !== (b.favorite === true)) return a.favorite === true ? -1 : 1;
        if (sort === 'name') return galleryCollator.compare(
          typeof a.title === 'string' ? a.title : '', typeof b.title === 'string' ? b.title : '');
        const datedA = Number.isFinite(a.createdAt), datedB = Number.isFinite(b.createdAt);
        if (datedA !== datedB) return datedA ? -1 : 1;
        if (!datedA) return 0;
        return sort === 'oldest' ? a.createdAt - b.createdAt : b.createdAt - a.createdAt;
      });
    },
    prune(items, now) {
      return items.filter(item => item?.deletedAt == null || recoverable(item, now));
    },
    remove(items, id, now) {
      const current = items.find(item => item?.id === id && item.deletedAt == null);
      if (!current) return items;
      return [...items.filter(item => item !== current), {...current, deletedAt:now}];
    },
    restore(items, now) {
      const index = items.findLastIndex(item => recoverable(item, now));
      if (index < 0) return null;
      const {deletedAt, ...restored} = items[index];
      return [restored, ...items.filter((_, i) => i !== index)];
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = galleryEntries;
  function gallery(body, state, use, say) {
    const name = input(generator(state).name);
    name.maxLength = 100;
    const search = input('', 'search');
    const sort = select([['newest','Legújabb elöl'],['oldest','Legrégebbi elöl'],['name','Cím szerint']], 'newest');
    const favoritesFirst = node('input');
    favoritesFirst.type = 'checkbox';
    const grid = node('div',null,'lab-grid');
    const undo = button('Törlés visszavonása',() => {
      change(galleryEntries.restore, 'A mű visszaállítva.');
    });
    undo.title = 'Az utolsó törlés 30 percig visszavonható, újranyitás után is.';
    function change(act,msg,focusFavoriteId) {
      try {
        const now = Date.now();
        const items = galleryEntries.prune(readList(galleryKey), now);
        const data = act(items, now);
        if (!data) {refresh(); say('A visszaállítási idő lejárt.'); return false;}
        localStorage.setItem(galleryKey,JSON.stringify(data));
        refresh(focusFavoriteId);
        say(msg);
        return true;
      } catch {say('A galéria módosítását a böngésző nem tudta menteni. A korábbi adatok megmaradtak.'); return false;}
    }
    const add = button('Mentés a galériába',() => {
      const title = name.value.trim() || generator(state).name;
      const id = typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random();
      search.value = '';
      change((items, now) => [{id,title,createdAt:now,state:clone(state)},...items], 'Elmentve: ' + title);
    },'lab-primary');
    const toolbar = node('div',null,'lab-toolbar');
    toolbar.append(field('Mű címe',name),add,field('Keresés a galériában',search),
      field('Rendezés',sort),field('Kedvencek elöl',favoritesFirst),undo);
    body.append(toolbar,grid);
    function refresh(focusFavoriteId) {
      grid.replaceChildren();
      const items = readList(galleryKey);
      undo.disabled = !items.some(item => recoverable(item, Date.now()));
      const q = gallerySearchText(search.value.trim());
      let invalid = 0;
      let focusTarget;
      for (const item of galleryEntries.order(items.filter(item=>item && item.deletedAt == null),sort.value,favoritesFirst.checked)) {
        let s;
        try {s = model().deserialize(JSON.stringify(item.state));}
        catch {invalid++; continue;}
        const details = generator(s).name + ' · ' + palette(s).name;
        const title = typeof item.title === 'string' && item.title ? item.title : generator(s).name;
        if (!gallerySearchText(title + ' ' + details).includes(q)) continue;
        const {box,actions} = card(s,title,details);
        const favorite = button('Kedvenc',() => {
          change(list => {
            const index = list.findIndex(entry => entry?.id === item.id && entry.deletedAt == null);
            if (index < 0) throw Error('A mű már nem érhető el.');
            const entry = list[index];
            list[index] = {...entry,favorite:entry.favorite !== true};
            return list;
          },'Kedvenc állapota mentve.',item.id);
        });
        favorite.setAttribute('aria-label','Kedvenc: '+title);
        favorite.setAttribute('aria-pressed',String(item.favorite === true));
        if (focusFavoriteId !== undefined && focusFavoriteId === item.id) focusTarget = favorite;
        actions.append(button('Megnyitás',() => use(s)),button('Törlés',() => {
          change((list, now) => galleryEntries.remove(list, item.id, now),'A mű törölve. 30 percig visszaállíthatod.');
        }),favorite);
        grid.append(box);
      }
      if (!grid.children.length) grid.append(node('p',q ? 'Nincs találat.' : 'Mentsd el az első műved a fenti gombbal.','lab-note'));
      if (invalid) say(invalid + ' sérült bejegyzést kihagytunk.');
      focusTarget?.focus({preventScroll:true});
    }
    function refreshFromControls() {
      try {refresh();} catch {say('A helyi galéria nem olvasható.');}
    }
    search.oninput = sort.onchange = favoritesFirst.onchange = refreshFromControls;
    refreshFromControls();
  }
  function colors(body,state,use,say) {
    let draft = clone(state);
    const preview = node('div');
    const list = node('div',null,'lab-palette');
    const desc = node('p',null,'lab-note');
    const toolbar = node('div',null,'lab-toolbar');
    const search = input('','search');
    const categories = [...new Set(model().palettes.map(p=>p.category))];
    const category = select([['','Minden család'],...categories.map(name=>[name,name])],'');
    toolbar.append(field('Paletta keresése',search),field('Palettacsalád',category),
      button('Paletta alkalmazása',() => use(draft),'lab-primary'));
    const edits = node('div',null,'lab-toolbar');
    const custom = node('details');
    custom.append(node('summary','Paletta szerkesztése és fájlműveletek'), edits);
    const colorLocks = [];
    const pickers = model().colorLocks.map((key,i) => {
      const picker = input(palette(draft).colors[i],'color');
      picker.onchange = () => {
        draft=model().setCustomColors(draft,pickers.map(el=>el.value)); draw();
      };
      const lock = button('🔒',() => {draft=model().toggleLock(draft,key); draw();});
      const label='Szín '+(i+1)+' zárolása';
      lock.title=label;
      lock.setAttribute('aria-label',label);
      colorLocks.push(lock);
      const stop=node('div',null,'lab-stop');
      stop.append(field('Szín '+(i+1),picker),lock);
      edits.append(stop);
      return picker;
    });
    const blend = button('OKLab-átmenet készítése', () => {
      const stops = palette(draft).colors;
      draft = model().setCustomColors(draft,StudioColor.gradient(stops[0],stops[4]));
      draw();
    });
    const harmony=select([['analogous','Analóg'],['complementary','Komplementer'],['triadic','Triád'],['monochrome','Monokróm']],'analogous');
    const generate=button('Paletta generálása',()=>{
      const seed=crypto.getRandomValues(new Uint32Array(1))[0];
      draft=model().setCustomColors(draft,StudioColor.generate(model().rng(seed),harmony.value));
      draw(); say('Procedurális paletta elkészült.');
    });
    const image=input('','file');
    image.accept='image/png,image/jpeg,image/webp,image/gif,image/avif';
    image.hidden=true;
    const extract=button('Színek képből',()=>image.click());
    // Drop stale decodes when another palette edit or image selection happens first.
    let revision=0;
    image.onchange=async()=>{
      const ticket=++revision, selected=image.files[0];
      image.value='';
      if(!selected) return;
      let bitmap;
      try{
        if(selected.size>32*1024*1024) throw new RangeError('Legfeljebb 32 MiB méretű kép nyitható meg.');
        bitmap=await createImageBitmap(selected);
        if(ticket!==revision || !body.isConnected) return;
        const scale=Math.min(1,160/Math.max(bitmap.width,bitmap.height));
        const sample=node('canvas');
        sample.width=Math.max(1,Math.round(bitmap.width*scale));
        sample.height=Math.max(1,Math.round(bitmap.height*scale));
        const context=sample.getContext('2d',{willReadFrequently:true});
        context.drawImage(bitmap,0,0,sample.width,sample.height);
        draft=model().setCustomColors(draft,StudioColor.extract(context.getImageData(0,0,sample.width,sample.height).data));
        draw(); say('A kép palettája elkészült.');
      }catch(error){
        if(ticket===revision && body.isConnected) say(error instanceof RangeError ? error.message : 'A kép nem olvasható.');
      }finally{bitmap?.close();}
    };
    blend.disabled = generate.disabled = extract.disabled = Boolean(state.locks.palette);
    const recipe=node('div',null,'lab-toolbar lab-color-actions');
    recipe.append(field('Színharmónia',harmony),generate,extract,image);
    edits.append(blend);
    function downloadPalette() {
      const blob = new Blob([JSON.stringify({version:1,colors:palette(draft).colors},null,2)],{type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = node('a'); a.href=url; a.download='entropy-paletta.json'; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),2000);
    }
    const file = input('','file'); file.accept='.json,application/json'; file.hidden=true;
    file.onchange = async () => {
      const selected=file.files[0], ticket=++revision;
      file.value='';
      if (!selected) return;
      try {
        if (selected.size>16000) throw Error();
        const data = JSON.parse(await selected.text());
        if (ticket!==revision || !body.isConnected) return;
        if (data.version!==1 || !Array.isArray(data.colors) || data.colors.length!==5 || !data.colors.every(c=>typeof c==='string' && /^#[0-9a-f]{6}$/i.test(c))) throw Error();
        draft=model().setCustomColors(draft,data.colors); draw(); say('Paletta beolvasva.');
      } catch {if(ticket===revision && body.isConnected) say('A fájl nem érvényes öt színből álló Entropy-paletta.');}
    };
    edits.append(button('Paletta exportálása',downloadPalette),button('Paletta importálása',()=>file.click()),file);
    function draw() {
      revision++;
      palette(draft).colors.forEach((v,i)=>{
        const locked=Boolean(draft.locks[model().colorLocks[i]]);
        pickers[i].value=v;
        pickers[i].disabled=locked;
        colorLocks[i].textContent=locked?'🔒':'🔓';
        colorLocks[i].setAttribute('aria-pressed',String(locked));
      });
      const c = thumbnail(draft,768); c.className = 'lab-preview';
      preview.replaceChildren(c);
      desc.textContent = palette(draft).name + ' · ' + palette(draft).colors.join('  ');
      drawList();
    }
    function drawList() {
      list.replaceChildren();
      const q = folded(search.value).trim();
      for (const p of model().palettes.filter(p => (!category.value || p.category===category.value) && folded(p.name).includes(q))) {
        const b = button(p.name,() => {
          draft = model().setPalette(draft,p.id);
          draw();
          list.querySelector('[data-palette="'+p.id+'"]')?.focus();
        });
        b.dataset.palette=p.id;
        const strip = node('span',null,'lab-chip');
        for (const color of p.colors) {const sw = node('i'); sw.style.backgroundColor = color; strip.append(sw);}
        b.prepend(strip); b.setAttribute('aria-pressed',String(draft.palette === p.id));
        list.append(b);
      }
      if (!list.children.length) list.append(node('p','Nincs találat.','lab-note'));
    }
    search.oninput = category.onchange = drawList;
    body.append(toolbar,recipe,preview,desc,custom,list); draw();
  }
  function rng(seed) {
    let x = seed >>> 0;
    return () => {x = (Math.imul(x,1664525) + 1013904223) >>> 0; return x / 4294967296;};
  }
  function offspring(a,b,strength,r) {
    let out = clone(a);
    if (!out.locks.palette && r() < .5) out = b.palette==='custom' ? model().setCustomColors(out,palette(b).colors) : model().setPalette(out,b.palette);
    if (!out.locks.seed && r() < .5) out = model().setSeed(out,b.seed);
    if (out.generator === b.generator) {
      for (const k of Object.keys(out.params)) {
        if (!out.locks[k] && r() < .5) out = model().setParam(out,k,b.params[k]);
      }
    }
    if (!out.locks.palette && r() < strength*.6) out = model().randomize(out,'colors',1,Math.floor(r()*4294967296));
    if (!out.locks.seed && r() < strength*.45) out = model().setSeed(out,Math.floor(r()*4294967296));
    return model().randomize(out,'variation',strength,Math.floor(r()*4294967296));
  }
  function evaluate(canvas,goal) {
    const {width:w,height:h} = canvas;
    const d = canvas.getContext('2d').getImageData(0,0,w,h).data;
    let sum = 0, sq = 0, sat = 0, edge = 0, prev = 0;
    for (let i=0;i<d.length;i+=4) {
      const y = (.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;
      sum += y; sq += y*y;
      sat += (Math.max(d[i],d[i+1],d[i+2])-Math.min(d[i],d[i+1],d[i+2]))/255;
      if ((i/4) % w) edge += Math.abs(y-prev);
      prev=y;
    }
    const n=w*h;
    return goal === 'contrast' ? sq/n-(sum/n)**2 : goal === 'color' ? sat/n : edge/n;
  }
  function evolution(body,state,use,say) {
    let signature = model().serialize(state);
    let populations = [], index = 0, selected = new Set([0]);
    try {
      const saved = readList(evolutionKey);
      let previous = saved.find(s => s.origin === signature);
      let restored = -1;
      if (!previous) {
        previous = saved.find(entry => {
          restored = entry.generations.findIndex(g => g.items.some(i=>model().serialize(i)===signature));
          return restored>=0;
        });
      }
      if (previous?.generations?.length) {
        populations = previous.generations.map(g => ({parent:g.parent,parents:g.parents,pairs:g.pairs||[],items:g.items.map(i => model().deserialize(JSON.stringify(i)))}));
        index = restored>=0 ? restored : populations.length-1;
        signature = previous.origin;
      }
    } catch {say('Az előző generációkat nem sikerült visszaállítani.');}
    let size = select([4,6,9,12].map(n=>[n,n+' kép']),6);
    const strength = input('35','range'); strength.min=1; strength.max=100;
    const strengthLabel = field('Mutáció · 35%',strength);
    strength.oninput = () => strengthLabel.firstChild.textContent = 'Mutáció · '+strength.value+'%';
    const goal = select([['contrast','Kontraszt'],['color','Színtelítettség'],['detail','Vízszintes élenergia']],'contrast');
    const toolbar = node('div',null,'lab-toolbar');
    const grid = node('div',null,'lab-grid');
    const history = node('details');
    history.append(node('summary','Generációk és leszármazás'));
    const links = node('div',null,'lab-links'); history.append(links);
    let canvases = [];
    function persist() {
      try {
        const others=readList(evolutionKey).filter(e=>e.origin!==signature);
        localStorage.setItem(evolutionKey,JSON.stringify([...others,{origin:signature,generations:populations}]));
      } catch {say('A generáció a munkamenetben elérhető. A helyi tárhely megtelt vagy le van tiltva.');}
    }
    function breed() {
      const parent = populations[index];
      const choices = [...selected];
      if (!choices.length) {say('Válassz legalább egy szülőt.'); return;}
      const r = rng((state.seed ^ Math.imul(populations.length,2654435761) ^ Math.imul(index+1,3266489917)) >>> 0);
      const children = [], pairs = [];
      while(children.length < Number(size.value)) {
        const a = choices[Math.floor(r()*choices.length)];
        const others = choices.filter(i => i !== a);
        const b = others.length ? others[Math.floor(r()*others.length)] : a;
        pairs.push(a===b ? [a] : [a,b]);
        children.push(offspring(parent.items[a],parent.items[b],Number(strength.value)/100,r));
      }
      populations.push({parent:index,parents:choices,pairs,items:children});
      index=populations.length-1; selected=new Set([0]); draw(); persist();
    }
    const breedBtn = button('Következő generáció',breed,'lab-primary');
    const auto = button('Automatikus szelekció',() => {
      selected = new Set(canvases.map((c,i) => [i,evaluate(c,goal.value)]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(p=>p[0]));
      breed();
    });
    toolbar.append(field('Populáció',size),strengthLabel,breedBtn,field('Szelekciós cél',goal),auto);
    const label = node('h3');
    body.append(toolbar,label,grid,history);
    if (!populations.length) {
      const r = rng(state.seed);
      const items = [clone(state)];
      while(items.length<Number(size.value)) items.push(offspring(state,state,.4,r));
      populations = [{parent:null,parents:[],items}]; persist();
    }
    function draw() {
      label.textContent = 'Generáció '+displayId(index+1);
      const pop = populations[index];
      grid.replaceChildren(); links.replaceChildren(); canvases=[];
      pop.items.forEach((s,i) => {
        const origin = pop.pairs?.[i];
        const lineage = origin ? ' · G'+displayId(pop.parent+1)+' / '+origin.map(k=>displayId(k+1)).join(' × ') : '';
        const {box,actions} = card(s,'Változat '+displayId(i+1),palette(s).name+lineage);
        const sel = button('Szülő',() => {
          if (selected.has(i)) selected.delete(i); else selected.add(i);
          update();
        });
        function update() {
          box.classList.toggle('lab-selected',selected.has(i));
          sel.setAttribute('aria-pressed',String(selected.has(i)));
          breedBtn.disabled = selected.size === 0;
        }
        update(); actions.append(sel,button('Alkalmazás',() => use(s)));
        grid.append(box); canvases.push(box.querySelector('canvas'));
      });
      auto.disabled = true;
      requestAnimationFrame(() => {auto.disabled=false;});
      populations.forEach((g,j) => {
        let caption = 'G'+displayId(j+1);
        if (g.parent !== null) caption += ' ← G'+displayId(g.parent+1)+' · szülők '+g.parents.map(k=>displayId(k+1)).join(', ');
        const jump = button(caption,() => {index=j; selected=new Set([0]); draw();});
        jump.setAttribute('aria-pressed',String(index===j)); links.append(jump);
      });
    }
    draw();
  }
  globalThis.openStudioLab = (kind,current,apply) => {
    const pages = {gallery:['Galéria',gallery],color:['Színlabor',colors],evolution:['Evolúciós műhely',evolution]};
    if (!Object.hasOwn(pages,kind)) throw Error('Ismeretlen műhely.');
    styleDialog();
    const [title,render] = pages[kind];
    const dialog = node('dialog',null,'entropy-lab');
    dialog.setAttribute('aria-label',title);
    const heading = node('header',null,'lab-heading');
    const body = node('div',null,'lab-body');
    const status = node('output',null,'lab-status'); status.setAttribute('aria-live','polite');
    heading.append(node('h2',title),button('Bezárás',() => dialog.close()));
    body.append(status); dialog.append(heading,body);
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog); dialog.showModal();
    render(body,clone(current),s=>{apply(clone(s)); dialog.close();},msg=>{status.textContent=msg;});
    return dialog;
  };
})();
