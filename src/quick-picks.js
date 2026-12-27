/* Capture each committed draw, independently of the preview worker's completion order. */
function createStudioPicks(options) {
  'use strict';
  const {open,gallery,ratios,paint}=options;
  const key='entropy.studio.picks.v1';
  const root=document.getElementById('picks');
  const strip=root.querySelector('.pick-strip');
  const links=root.querySelector('.pick-links');
  function jump(item) {
    const target=cards.get(item)?.node.querySelector('button');
    target?.focus({preventScroll:true});
    target?.scrollIntoView({block:'nearest',inline:'start'});
  }
  links.firstElementChild.onclick=()=>jump(items[0]);
  links.lastElementChild.onclick=()=>jump(items.find(i=>i.pinned));
  const status=root.querySelector('[role=status]');
  const names=new Map(EntropyGenerators.map(g=>[g.id,g.name]));
  const cards=new Map();
  let items=[], previous=null, dirty=false, timer, blocked=false;
  function load() {
    try {
      previous=localStorage.getItem(key);
      if(previous===null)return;
      const data=JSON.parse(previous);
      if(data?.version!==1 || !Array.isArray(data.items) || data.items.length>30)throw Error();
      const parsed=data.items.map(({state,ratio,pinned})=>{
        if(!Object.hasOwn(ratios,ratio) || typeof pinned!=='boolean')throw Error();
        return {state:StudioModel.validate(state),ratio,pinned};
      });
      if(parsed.filter(x=>x.pinned).length>10 || parsed.filter(x=>!x.pinned).length>20)throw Error();
      items=parsed;
    } catch {
      blocked=true;
      status.textContent='Saved picks unavailable. New picks stay in this tab.';
    }
  }
  function save() {
    if(!dirty || blocked)return;
    try {
      if(localStorage.getItem(key)!==previous) {
        blocked=true;
        status.textContent='Picks changed in another tab. New picks stay in this tab.';
        return;
      }
      const raw=JSON.stringify({version:1,items});
      localStorage.setItem(key,raw);
      previous=raw;
      dirty=false;
      status.textContent='';
    } catch {status.textContent='Could not save picks. They remain available in this tab.';}
  }
  window.addEventListener('pagehide',save);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)save();});

  // One small render at a time. Never reuse a canvas for a different pick.
  let busy=false;
  function renderNext() {
    if(busy || !root.open)return;
    const item=items.find(i=>!cards.get(i).started);
    if(!item)return;
    busy=true;
    const card=cards.get(item);
    card.started=true;
    const {canvas}=card;
    const {width,height}=canvas;
    const {generator,seed,params}=item.state;
    const finish=bitmap=>{
      try {
        if(cards.has(item)) {
          if(bitmap)canvas.getContext('2d').drawImage(bitmap,0,0);
          else paint(canvas,item.state,width,height);
          canvas.dataset.ready='true';
        }
      } catch {canvas.title='Preview unavailable. Click to open.';}
      finally {
        bitmap?.close();
        busy=false;
        requestAnimationFrame(renderNext);
      }
    };
    dispatchStudioPreview({generator,seed,params,width,height,colors:StudioModel.colors(item.state)},
      finish,()=>setTimeout(()=>finish(null),0));
  }
  function makeCard(item) {
    const node=document.createElement('article');
    const {state,ratio}=item;
    const title=names.get(state.generator)+' · '+state.seed;
    function action(text,description,fn) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=text;
      button.title=description;
      button.setAttribute('aria-label',description+' · '+title);
      button.onclick=fn;
      node.append(button);
      return button;
    }
    const show=action('', 'Open',()=>open(StudioModel.validate(state),ratio));
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(160*Math.min(1,ratios[ratio]));
    canvas.height=Math.round(160/Math.max(1,ratios[ratio]));
    const label=document.createElement('span');
    label.textContent=title;
    show.title=title+' · '+ratio;
    show.append(canvas,label);
    const pin=action('Pin','Pin',()=>{
      if(!item.pinned && items.filter(x=>x.pinned).length>=10) {
        status.textContent='Ten picks pinned. Unpin one to make room.';
        return;
      }
      item.pinned=!item.pinned;
      items=[item,...items.filter(x=>x!==item)];
      update();
      pin.focus();
    });
    action('Save','Save to gallery',()=>gallery(state,ratio));
    action('×','Remove from picks',()=>{
      items=items.filter(x=>x!==item);
      update();
      (strip.querySelector('button') || root.querySelector('summary')).focus();
    });
    return {node,pin,canvas,title};
  }
  function update(changed=true) {
    const pinned=items.filter(i=>i.pinned);
    const recent=items.filter(i=>!i.pinned).slice(0,20);
    items=[...recent,...pinned];
    for(const entry of cards.keys())if(!items.includes(entry))cards.delete(entry);
    root.querySelector('summary span').textContent=recent.length+' recent · '+pinned.length+' pinned';
    links.hidden=!pinned.length;
    root.querySelector('p').hidden=!!items.length;
    strip.replaceChildren(...items.map(item=>{
      if(!cards.has(item))cards.set(item,makeCard(item));
      const {node,pin,title}=cards.get(item);
      pin.textContent=item.pinned?'Unpin':'Pin';
      node.classList.toggle('is-pinned',item.pinned);
      pin.setAttribute('aria-pressed',String(item.pinned));
      pin.setAttribute('aria-label',pin.textContent+' · '+title);
      pin.title=pin.textContent;
      return node;
    }));
    if(changed) {
      dirty=true;
      clearTimeout(timer);
      timer=setTimeout(save,180);
    }
    requestAnimationFrame(renderNext);
  }
  root.ontoggle=renderNext;
  load();
  update(false);
  // After reopening a tab the undo stack is empty, but recent draws survive.
  function prior(state,ratio){
    const text=StudioModel.serialize(state);
    const recent=items.filter(item=>!item.pinned);
    const index=recent.findIndex(item=>item.ratio===ratio && StudioModel.serialize(item.state)===text);
    return index<0 ? undefined : recent[index+1];
  }
  function remember(state,ratio){
    items.unshift({state:StudioModel.validate(state),ratio,pinned:false});
    update();
    strip.scrollLeft=0;
  }
  remember.hasPrevious=(state,ratio)=>!!prior(state,ratio);
  remember.previous=(state,ratio)=>{
    const item=prior(state,ratio);
    if(item)options.restorePrevious(StudioModel.validate(item.state),item.ratio);
  };
  return remember;
}
