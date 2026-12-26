/* One immutable artwork, six rendered colorways and a device-local shortlist. */
(() => {
  'use strict';
  const model=globalThis.StudioModel;
  const catalog=new Map(model.palettes.map(p=>[p.id,p]));
  const storageKey='entropy.studio.palettePicks.v1';
  const limit=12, pageSize=6;
  const formats={png:'image/png',jpg:'image/jpeg',webp:'image/webp'};
  const pickLimit='Star up to '+limit+' palettes. Remove one to make room.';
  let saved=[],temporary=false;
  function readPicks(){
    if(temporary)return;
    try{
      const data=JSON.parse(localStorage.getItem(storageKey)??'[]');
      saved=Array.isArray(data)?[...new Set(data.filter(id=>catalog.has(id)))].slice(0,limit):[];
    }catch{temporary=true;}
  }
  function size(ratio,longEdge){
    return ratio>=1?[longEdge,Math.round(longEdge/ratio)]:[Math.round(longEdge*ratio),longEdge];
  }
  function open(source,ratio,apply){
    const tools=globalThis.StudioExportTools;
    const state=model.validate(source);
    if(state.locks.palette||model.colorLocks.every(k=>state.locks[k]))return;
    const paintWith=entry=>model.setPalette(state,entry.id);
    const d=document.createElement('dialog');
    d.id='paletteCompare';
    d.setAttribute('aria-labelledby','compareTitle');
    d.innerHTML='<div class="pc-top"><div><h2 id="compareTitle">Compare palettes</h2><p data-info></p></div>'+
      '<button data-close aria-label="Close comparison">Close</button></div>'+
      '<div class="pc-tools"><input type="search" aria-label="Search comparison palettes" placeholder="Search name or hex…">'+
      '<select aria-label="Palette family"></select><button data-new aria-pressed="false">New 90</button>'+
      '<button data-stars aria-pressed="false"></button><button data-mix title="Reorder the filtered results without changing the artwork">Shuffle</button></div>'+
      '<div class="pc-grid" aria-label="Color previews"></div>'+
      '<div class="pc-pager"><span data-count></span><button data-back>Previous</button><button data-next>Next</button></div>'+
      '<div class="pc-footer"><div class="pc-output"><strong>Starred colors</strong><button data-pool title="Review these palettes in Random pool before applying">Use in pool</button>'+
      '<select aria-label="Color export size"></select><select aria-label="Color export format"><option value="png">PNG</option><option value="jpg">JPEG 100%</option><option value="webp">WebP 100%</option></select>'+
      '<button class="accent" data-export>Export ZIP</button><button hidden data-stop>Cancel</button></div>'+
      '<div role="status"></div><div class="pc-files"></div></div>';
    const get=selector=>d.querySelector(selector);
    const query=get('input'),family=get('select'),grid=get('.pc-grid'),files=get('.pc-files');
    const status=get('[role=status]'),resolution=get('[aria-label="Color export size"]');
    const starFilter=get('[data-stars]'),newFilter=get('[data-new]'),exportButton=get('[data-export]');
    const world=model.generator(state.generator,state.rngVersion);
    const locked=model.colorLocks.filter(k=>state.locks[k]).length;
    get('[data-info]').textContent=world.name+' · Seed '+state.seed+' · '+(locked?locked+' locked swatches retained. ':'')+'Choose a preview to apply. Star palettes to export together.';
    family.add(new Option('All families',''));
    for(const name of [...new Set(model.palettes.map(p=>p.category))].sort())family.add(new Option(name,name));
    for(const edge of [1280,1920,2560,3840]){
      const [w,h]=size(ratio,edge);
      resolution.add(new Option(w+' × '+h,edge,false,edge===1920));
    }
    const urls=[],cache=new Map();
    let page=0,deck=[...model.palettes.slice(160),...model.palettes.slice(0,160)];
    let stars=false,recent=false,shuffle=0,previewJob,exportJob,timer;
    readPicks();
    function message(text){
      status.textContent=text+(temporary?' Stars are available for this session only.':'');
    }
    function counts(){
      starFilter.textContent='★ '+saved.length+' / '+limit;
      starFilter.setAttribute('aria-label','Starred palettes, '+saved.length+' of '+limit);
      starFilter.setAttribute('aria-pressed',String(stars));
      newFilter.setAttribute('aria-pressed',String(recent));
      exportButton.disabled=get('[data-pool]').disabled=!saved.length||!!exportJob;
    }
    function starLabel(b,p){
      const on=saved.includes(p.id);
      b.textContent=on?'★':'☆';
      b.setAttribute('aria-label',(on?'Unstar ':'Star ')+p.name);
      b.setAttribute('aria-pressed',String(on));
      b.title=b.getAttribute('aria-label');
    }
    function toggle(b,p){
      readPicks();
      if(saved.includes(p.id))saved=saved.filter(id=>id!==p.id);
      else if(saved.length<limit)saved.push(p.id);
      else {message(pickLimit);return;}
      try{localStorage.setItem(storageKey,JSON.stringify(saved));}catch{temporary=true;}
      starLabel(b,p);counts();
      if(stars){draw();starFilter.focus();}
      message(saved.length?saved.length+' starred. Export keeps this composition and your color locks.':'Star palettes to save them on this device.');
    }
    function stopJob(job){job?.controller.abort();job?.worker?.terminate();}
    function clearPreviews(){
      clearTimeout(timer);
      stopJob(previewJob);previewJob=null;
      for(const src of urls)URL.revokeObjectURL(src);
      urls.length=0;
    }
    function job(){return {controller:new AbortController(),worker:tools.getWorker()};}
    async function render(active,art,w,h,mime){
      return tools.renderImage(active.worker,art,w,h,mime,false,active.controller.signal,()=>{},1);
    }
    async function previews(cards){
      if(!cards.length||!d.open||exportJob)return;
      const active=previewJob=job();
      const [w,h]=size(ratio,384);
      try{
        for(const {img,art,p} of cards){
          let blob=cache.get(p.id);
          if(!blob){
            blob=await render(active,art,w,h,'image/png');
            if(active!==previewJob)return;
            if(cache.size>=30)cache.delete(cache.keys().next().value);
            cache.set(p.id,blob);
          }
          const src=URL.createObjectURL(blob);urls.push(src);img.src=src;
        }
      }catch(e){if(!active.controller.signal.aborted)message('Could not render previews. '+e.message);}
      finally{active.worker?.terminate();if(active===previewJob)previewJob=null;}
    }
    function draw(){
      clearPreviews();counts();
      const terms=query.value.trim().toLowerCase().split(/\s+/);
      const all=stars?saved.map(id=>catalog.get(id)):deck;
      const filtered=all.filter(p=>{
        if(family.value&&family.value!==p.category)return false;
        if(recent&&model.palettes.indexOf(p)<160)return false;
        const text=[p.name,p.category,...p.colors].join(' ').toLowerCase();
        return terms.every(t=>text.includes(t));
      });
      const n=filtered.length;
      page=Math.max(0,Math.min(page,Math.ceil(n/pageSize)-1));
      const start=page*pageSize,visible=filtered.slice(start,start+pageSize);
      get('[data-back]').disabled=!page;
      get('[data-next]').disabled=start+pageSize>=n;
      get('[data-count]').textContent=n?(start+1)+'–'+(start+visible.length)+' of '+n:'No matches';
      grid.replaceChildren();
      if(!n)grid.textContent=stars&&!saved.length?'Star a palette in the full list to compare it here.':'Try another search or family.';
      const cards=[];
      for(const p of visible){
        const art=paintWith(p),colors=model.colors(art);
        const box=document.createElement('div'),choose=document.createElement('button'),star=document.createElement('button');
        const image=document.createElement('img'),name=document.createElement('strong'),strip=document.createElement('span');
        box.className='pc-card';choose.className='pc-choose';star.className='pc-star';strip.className='pc-strip';
        image.alt='';name.textContent=p.name;
        choose.setAttribute('aria-label','Apply '+p.name);
        choose.title=p.category+' · '+colors.join(' ');
        for(const color of colors){const chip=document.createElement('i');chip.style.background=color;strip.append(chip);}
        choose.append(image,strip,name);
        choose.onclick=()=>{if(!exportJob){d.close();apply(art);}};
        starLabel(star,p);star.onclick=()=>toggle(star,p);
        box.append(choose,star);grid.append(box);
        cards.push({img:image,art,p});
      }
      timer=setTimeout(()=>previews(cards),60);
    }
    function resetPage(){page=0;draw();}
    query.oninput=family.onchange=resetPage;
    get('[data-back]').onclick=()=>{page--;draw();};
    get('[data-next]').onclick=()=>{page++;draw();};
    starFilter.onclick=()=>{stars=!stars;recent=false;family.value=query.value='';resetPage();};
    newFilter.onclick=()=>{recent=!recent;stars=false;family.value=query.value='';resetPage();};
    get('[data-mix]').onclick=()=>{
      const random=model.rng((state.seed+(++shuffle)*1009)>>>0);
      stars=false;
      for(let i=deck.length-1;i>0;i--){
        const j=Math.floor(random()*(i+1));[deck[i],deck[j]]=[deck[j],deck[i]];
      }
      resetPage();
    };
    get('[data-pool]').onclick=()=>{
      if(!saved.length)return;
      d.close();
      globalThis.StudioPool.open('palettes',saved.slice());
    };
    function releaseFiles(){
      for(const a of files.children)URL.revokeObjectURL(a.href);
      files.replaceChildren();
    }
    function busy(value){
      for(const node of d.querySelectorAll('button,input,select'))node.disabled=value;
      get('[data-stop]').hidden=!value;get('[data-stop]').disabled=false;
      if(value)get('[data-stop]').focus();
    }
    get('[data-stop]').onclick=()=>stopJob(exportJob);
    async function exportPicks(){
      if(exportJob||!saved.length)return;
      const chosen=saved.map(id=>catalog.get(id)),[width,height]=size(ratio,Number(resolution.value));
      const format=get('[aria-label="Color export format"]').value;
      const active=exportJob=job(),signal=active.controller.signal;
      stopJob(previewJob);previewJob=null;clearTimeout(timer);busy(true);releaseFiles();
      const parts=[];
      let zip=new tools.Zip(),images=[],bytes=0;
      async function finish(){
        const manifest={version:1,mode:'colorways',source:state,width,height,format,images};
        await zip.add('manifest.json',new Blob([JSON.stringify(manifest,null,2)]),signal);
        parts.push(zip.finish());images=[];zip=new tools.Zip();
      }
      try{
        for(let i=0;i<chosen.length;i++){
          const p=chosen[i],art=paintWith(p);
          message('Rendering '+(i+1)+' / '+chosen.length+' · '+p.name+' · '+(bytes/1048576).toFixed(1)+' MiB');
          const blob=await render(active,art,width,height,formats[format]);
          signal.throwIfAborted();
          if(images.length&&zip.offset+blob.size>160*1024*1024)await finish();
          const base=String(i+1).padStart(2,'0')+'-'+p.id;
          const file=base+'.'+format;
          await zip.add(file,blob,signal);
          await zip.add(base+'.entropy',new Blob([model.serialize(art)]),signal);
          images.push({file,palette:p.id,colors:model.colors(art),project:art});
          bytes+=blob.size;
        }
        await finish();signal.throwIfAborted();
        parts.forEach((blob,i)=>{
          const a=document.createElement('a');
          a.download='entropy-'+state.seed+'-colors-'+(i+1)+'.zip';
          a.textContent='Download ZIP '+(i+1)+' · '+(blob.size/1048576).toFixed(1)+' MiB';
          a.href=URL.createObjectURL(blob);files.append(a);
        });
        if(parts.length===1)files.firstChild.click();
        message(chosen.length+' images and matching projects ready. '+(parts.length>1?'Download each ZIP below.':'Use the link below to download again.'));
      }catch(e){message(signal.aborted?'Export canceled. No partial files saved.':'Export failed. '+e.message);}
      finally{active.worker?.terminate();exportJob=null;if(d.open){busy(false);draw();exportButton.focus();}}
    }
    exportButton.onclick=exportPicks;
    get('[data-close]').onclick=()=>d.close();
    d.oncancel=e=>{if(exportJob){e.preventDefault();stopJob(exportJob);}};
    d.onclose=()=>{clearPreviews();stopJob(exportJob);releaseFiles();cache.clear();d.remove();document.getElementById('compareColors')?.focus();};
    document.body.append(d);d.showModal();draw();query.focus();
    message('One image and an editable project per star. Large sets split into separate ZIPs.');
  }
  globalThis.openPaletteCompare=open;
})();
