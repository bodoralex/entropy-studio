/* Export presets intentionally exclude the artwork, its locks and the batch seed. */
(() => {
  'use strict';
  const key='entropy.studio.exportRecipes.v1';
  const validName=name=>typeof name==='string' && name.trim()===name && name.length>0 && name.length<=48;
  const validSettings=s=>s && ['png','jpg','webp','svg'].includes(s.extension) &&
    ['1920','2560','3840','5120','7680','15360','custom'].includes(s.size) &&
    (s.framing===undefined || ['native','crop','fit'].includes(s.framing)) &&
    ['preview',String(21/9),String(16/9),'1.5','1','.8','.5625'].includes(s.aspect) &&
    [s.width,s.height].every(side=>Number.isSafeInteger(side) && side>=1 && side<=15360) &&
    (s.size==='custom' || Math.max(s.width,s.height)===Number(s.size)) &&
    Number.isSafeInteger(s.count) && s.count>=1 && s.count<=1000 &&
    (s.shuffleWorlds===undefined || (typeof s.shuffleWorlds==='boolean' && (!s.shuffleWorlds || s.randomBatch))) &&
    typeof s.randomBatch==='boolean' && (!s.randomBatch || s.count>1) &&
    typeof s.transparent==='boolean' && typeof s.recover==='boolean' && (!s.recover || s.count>1) &&
    typeof s.template==='string' && s.template.trim() && s.template.length<=80 &&
    Number.isFinite(s.strength) && s.strength>=0 && s.strength<=1 &&
    (['jpg','webp'].includes(s.extension) ? s.quality===1 || s.quality===.9 : s.quality===undefined);

  function read() {
    const raw=localStorage.getItem(key);
    if(raw===null) return {version:1,items:[],favorite:null};
    const library=JSON.parse(raw);
    if(library?.version!==1 || !Array.isArray(library.items) ||
        !library.items.every(item=>validName(item?.name) && validSettings(item.settings)) ||
        new Set(library.items.map(item=>item.name)).size!==library.items.length ||
        (library.items.length ? !library.items.some(item=>item.name===library.favorite) : library.favorite!==null))
      throw Error('Invalid export recipes.');
    return library;
  }
  function update(action,name,next,settings) {
    const library=read();
    const item=library.items.find(r=>r.name===name);
    if(action!=='save' && !item) throw Error('Recipe no longer available. Reopen Export.');
    if(action==='save' || action==='rename') {
      if(!validName(next)) throw Error('Enter a recipe name.');
      if(library.items.some(r=>r.name===next)) throw Error('Choose a different name.');
    }
    if(action==='save') {
      if(!validSettings(settings)) throw Error('Check recipe settings.');
      library.items.push({name:next,settings});
      library.favorite??=next;
    } else if(action==='rename') {
      if(library.favorite===name) library.favorite=next;
      item.name=next;
    } else if(action==='favorite') library.favorite=name;
    else if(action==='delete') {
      library.items.splice(library.items.indexOf(item),1);
      if(library.favorite===name) library.favorite=library.items[0]?.name ?? null;
    } else throw Error('Unknown recipe action.');
    localStorage.setItem(key,JSON.stringify(library));
    window.dispatchEvent(new Event('studio-recipes'));
    return library;
  }
  function favorite() {
    try {
      const library=read();
      return library.items.find(item=>item.name===library.favorite);
    } catch {return undefined;}
  }
  globalThis.StudioRecipes=Object.freeze({read,update,favorite,key});
})();
