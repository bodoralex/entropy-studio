/* The picker limits random draws only. Saved batches keep their own catalog snapshot. */
(() => {
  'use strict';
  const key='entropy.studio.randomPool.v1';
  const stored={worlds:globalThis.EntropyGenerators,palettes:StudioModel.palettes};
  const catalog={...stored,worlds:stored.worlds.filter(g=>!g.retired)};
  const kinds=Object.keys(catalog);
  const label=p=>p.worlds.length+' worlds · '+p.palettes.length+' palettes';
  function validate(pool) {
    if(!pool || !kinds.every(k=>Array.isArray(pool[k]) && pool[k].length>0 &&
      pool[k].length<=stored[k].length && new Set(pool[k]).size===pool[k].length &&
      pool[k].every(id=>stored[k].some(item=>item.id===id))))
      throw Error('Random pool has missing or invalid items. Review the selection or reset it.');
    return {worlds:[...pool.worlds],palettes:[...pool.palettes]};
  }
  let local,invalid=false,temporary=false;
  function load() {
    local=undefined;
    invalid=false;
    try {
      const raw=localStorage.getItem(key);
      if(raw===null) return;
      const data=JSON.parse(raw);
      const saved=validate(data);
      saved.worlds=saved.worlds.filter(id=>!StudioModel.generator(id).retired);
      local=validate(saved);
    } catch(error) {
      if(error.name==='SecurityError') temporary=true;
      else invalid=true;
    }
  }
  function current(project) {
    if(invalid) throw Error('Review or reset Random pool before randomizing.');
    if(!local && project && project.rngVersion<6){
      // A new draw from an old artwork uses its era's active set. Recovered
      // batches bypass this UI helper and retain the saved catalog verbatim.
      return {worlds:catalog.worlds.filter(g=>(g.catalogVersion??1)<=project.rngVersion).map(g=>g.id),
        palettes:catalog.palettes.slice(0,project.rngVersion===1?130:project.rngVersion<5?160:catalog.palettes.length).map(p=>p.id)};
    }
    return local;
  }
  function open(kind,palettePicks) {
    const d=document.createElement('dialog');
    d.id='poolPicker';
    d.setAttribute('aria-labelledby','poolTitle');
    d.innerHTML=`<div class="poolLine"><h2 id="poolTitle">Random pool</h2><button aria-label="Close">×</button></div>
      <p>Choose what Random, palette RND and Full random can draw. Locks take priority. Manual choices stay available.</p>
      <div class="poolLine"><button data-kind="worlds"></button><button data-kind="palettes"></button></div>
      <input type="search" aria-label="Search random pool" placeholder="Search by name or category">
      <div class="poolLine"><button data-all>Select all</button><button data-clear>Clear</button><button data-reset>Reset both</button></div>
      <div class="poolItems"></div><small role="status"></small>
      <div class="poolLine"><button data-cancel>Cancel</button><button data-apply class="accent">Apply pool</button></div>`;
    const get=selector=>d.querySelector(selector);
    const status=get('small'),list=get('.poolItems'),query=get('input');
    const chosen={};
    const setAll=k=>{chosen[k]=new Set(catalog[k].map(item=>item.id));};
    for(const k of kinds) {
      if(local) chosen[k]=new Set(local[k]);
      else if(invalid) chosen[k]=new Set();
      else setAll(k);
    }
    if(palettePicks)chosen.palettes=new Set(palettePicks.filter(id=>catalog.palettes.some(p=>p.id===id)));
    const names={worlds:'Worlds',palettes:'Palettes'};
    function counts() {
      for(const k of kinds) {
        const tab=get('[data-kind='+k+']');
        tab.textContent=names[k]+' · '+chosen[k].size+' / '+catalog[k].length;
        tab.setAttribute('aria-pressed',String(kind===k));
      }
      const empty=kinds.find(k=>!chosen[k].size);
      status.textContent=empty ? 'Select at least one item in '+names[empty]+' or reset both lists.' :
        'Search filters the list. Select all and Clear affect the entire active list.';
      get('[data-apply]').disabled=Boolean(empty);
    }
    function draw() {
      const needle=query.value.toLowerCase().trim();
      list.replaceChildren();
      for(const item of catalog[kind]) {
        if(!(item.name+' '+item.id+' '+item.category).toLowerCase().includes(needle))continue;
        const row=document.createElement('label'),check=document.createElement('input');
        check.type='checkbox';
        check.value=item.id;
        check.checked=chosen[kind].has(item.id);
        check.onchange=()=>{
          if(check.checked) chosen[kind].add(item.id);
          else chosen[kind].delete(item.id);
          counts();
        };
        if(kind==='palettes') {
          const colors=document.createElement('span');
          colors.style.background='linear-gradient(to right,'+item.colors.join(',')+')';
          row.append(colors);
        }
        row.prepend(check);
        row.append(item.name);
        list.append(row);
      }
      if(!list.childElementCount)list.textContent='No matches. Try a different search.';
      list.scrollTop=0;
      counts();
    }
    for(const k of kinds)get('[data-kind='+k+']').onclick=()=>{kind=k;query.value='';draw();};
    get('[data-all]').onclick=()=>{setAll(kind);draw();};
    get('[data-clear]').onclick=()=>{chosen[kind].clear();draw();};
    get('[data-reset]').onclick=()=>{kinds.forEach(setAll);query.value='';draw();};
    query.oninput=draw;
    get('[data-apply]').onclick=()=>{
      const next={};
      for(const k of kinds)next[k]=catalog[k].map(item=>item.id).filter(id=>chosen[k].has(id));
      local=kinds.every(k=>catalog[k].length===next[k].length) ? undefined : validate(next);
      invalid=false;
      try {
        if(local) localStorage.setItem(key,JSON.stringify(local));
        else localStorage.removeItem(key);
        temporary=false;
      } catch {temporary=true;}
      window.dispatchEvent(new Event('studio-pool'));
      d.close();
    };
    get('[data-cancel]').onclick=get('button').onclick=()=>d.close();
    d.onclose=()=>d.remove();
    document.body.append(d);
    draw();
    if(invalid)status.textContent='Saved items are unavailable. Choose a new pool or reset both lists.';
    d.showModal();
    query.focus();
  }
  load();
  window.addEventListener('storage',event=>{
    if(event.key===key || event.key===null) {load();window.dispatchEvent(new Event('studio-pool'));}
  });
  globalThis.StudioPool=Object.freeze({key,open,current,label,validate,temporary:()=>temporary});
})();
