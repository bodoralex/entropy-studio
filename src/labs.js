/* Local project gallery, palette auditioning and population-based editing. */
(() => {
  'use strict';
  const galleryKey = 'entropy.studio.gallery.v1';
  const evolutionKey = 'entropy.studio.evolution.v1';
  const model = () => globalThis.StudioModel;
  const generator = s => globalThis.EntropyGenerators.find(g => g.id === s.generator);
  const palette = s => s.palette === 'custom' ? {id:'custom',name:'Custom palette',colors:model().colors(s)} : model().palettes.find(p => p.id === s.palette);
  const clone = s => model().deserialize(model().serialize(s));
  const folded = value => value.normalize('NFD').replace(/\p{M}/gu,'').toLocaleLowerCase('en');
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
      .entropy-lab [hidden]{display:none}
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
      .lab-card.lab-selected{border-color:#efb98f}.lab-card canvas,.lab-card>img,.lab-preview{display:block;width:100%;height:auto;background:#111412;aspect-ratio:16/9}
      .lab-card .lab-buttons,.lab-headrow{padding:8px 10px 0}.lab-headrow{justify-content:space-between;gap:4px}.lab-headrow strong{overflow-wrap:anywhere}.lab-caption{color:#b7b9af;font-size:12px;margin:4px 10px}
      .lab-tags{display:flex;gap:5px;flex-wrap:wrap;margin:6px 10px 0}.lab-tag{border:1px solid #52564d;border-radius:999px;padding:2px 7px;color:#ddd5ca;font-size:11px}
      .lab-tag-edit{display:flex;align-items:flex-end;gap:5px;padding:7px 10px 0}.lab-tag-edit .lab-field{flex:1}.lab-tag-edit input{width:100%;min-width:0}
      .lab-buttons button{font-size:12px;min-height:32px}.lab-chip{height:22px;display:flex;margin-bottom:6px;border-radius:3px;overflow:hidden}.lab-chip i{flex:1}
      .lab-palette{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:8px;margin-top:12px}
      .lab-stop{display:inline-flex;align-items:flex-end;gap:4px}.lab-stop input[type=color]{width:49px;padding:3px}.lab-color-actions{margin-top:10px}
      .lab-gradient{margin:12px 0;padding:12px;border:1px solid #474842;border-radius:6px;max-width:100%}
      .lab-gradient canvas{display:block;width:100%;height:28px;border-radius:4px;margin:10px 0}
      .lab-gradient-row{display:flex;align-items:flex-end;gap:8px;flex-wrap:wrap;margin:6px 0}
      .lab-gradient-row input[type=color]{width:49px;padding:3px}
      .lab-gradient-row input[type=number]{width:85px}
      .lab-gradient-samples{display:flex;height:25px;border-radius:4px;overflow:hidden;margin:6px 0}
      .lab-gradient-samples i{flex:1}
      .lab-palette button{text-align:left}.lab-preview{max-height:43vh;object-fit:contain;background:#101210;margin:14px 0}
      .lab-note{color:#c4c6bc;font-size:13px}.lab-links{margin:12px 0;display:grid;gap:4px}.lab-links button{text-align:left}
      @media(max-width:550px){.lab-heading,.lab-body{padding:12px}.lab-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.lab-buttons{gap:4px}.lab-buttons button{padding:4px}.lab-card .lab-buttons,.lab-headrow{padding:5px 5px 0}.lab-caption{margin:4px 5px}}
    `;
    document.head.append(style);
  }
  const thumbnailLimit = 96 * 1024;
  const galleryThumbnailCache = new Map();
  function validThumbnail(value) {
    return typeof value === 'string' && value.length <= thumbnailLimit && /^data:image\/(?:webp|png);base64,[a-z0-9+/]+=*$/i.test(value);
  }
  function encodeThumbnail(canvas) {
    const webp = canvas.toDataURL('image/webp',.72);
    const value = webp.startsWith('data:image/webp;') ? webp : canvas.toDataURL('image/png');
    return validThumbnail(value) ? value : null;
  }
  function renderThumbnail(s,w) {
    const canvas = node('canvas');
    canvas.width = w;
    canvas.height = Math.round(w * 9 / 16);
    generator(s).render(canvas.getContext('2d',{willReadFrequently:true}),canvas.width,canvas.height,s.params,s.seed,palette(s).colors);
    return canvas;
  }
  function thumbnail(s, w = 256, cached, completed, painted) {
    if (validThumbnail(cached)) {
      const image=node('img');image.src=cached;image.alt=generator(s).name + ' – ' + palette(s).name;return image;
    }
    const canvas = node('canvas');
    canvas.width = w;
    canvas.height = Math.round(w * 9 / 16);
    canvas.setAttribute('role','img');
    canvas.setAttribute('aria-label', generator(s).name + ' – ' + palette(s).name);
    requestAnimationFrame(() => {
      if (!canvas.isConnected) return;
      const ctx = canvas.getContext('2d',{willReadFrequently:true});
      try {
        generator(s).render(ctx,canvas.width,canvas.height,s.params,s.seed,palette(s).colors);
        if (completed) {
          const encoded=encodeThumbnail(canvas);
          if(encoded) completed(encoded);
        }
        painted?.(canvas);
      }
      catch (err) {
        ctx.fillStyle = '#d7c7b5';
        ctx.fillText('Preview error',10,24);
        canvas.title = String(err);
        painted?.(null);
      }
    });
    return canvas;
  }
  function card(s, title, caption, cached, completed) {
    const box = node('article',null,'lab-card');
    const head = node('div',null,'lab-headrow');
    const actions = node('div',null,'lab-buttons');
    head.append(node('strong',title));
    box.append(thumbnail(s,256,cached,completed),head,node('p',caption,'lab-caption'),actions);
    return {box,actions};
  }
  function readList(key) {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const items = JSON.parse(raw);
    if (!Array.isArray(items)) throw Error('Invalid local save format.');
    return items;
  }
  const undoWindow = 30 * 60 * 1000;
  const galleryCollator = new Intl.Collator('en', {numeric:true, sensitivity:'base'});
  const gallerySearchText = text => text.toLocaleLowerCase('en').normalize('NFD').replace(/\p{M}/gu,'');
  function cleanTags(value) {
    const source = Array.isArray(value) ? value : String(value ?? '').split(',');
    const tags = [], seen = new Set();
    for (const raw of source) {
      const label = typeof raw === 'string' ? raw.trim().replace(/\s+/g,' ') : '';
      if (!label) continue;
      if (label.length > 32) throw new RangeError('Tags can be up to 32 characters long.');
      const key = gallerySearchText(label);
      if (!seen.has(key)) {seen.add(key);tags.push(label);}
      if (tags.length > 12) throw new RangeError('An artwork can have up to 12 tags.');
    }
    return tags;
  }
  function cleanCollections(value) {
    const source = Array.isArray(value) ? value : String(value ?? '').split(',');
    const collections = [], seen = new Set();
    for (const raw of source) {
      const label = typeof raw === 'string' ? raw.trim().replace(/\s+/g,' ') : '';
      if (!label) continue;
      if (label.length > 48) throw new RangeError('Collection names can be up to 48 characters long.');
      const key = gallerySearchText(label);
      if (!seen.has(key)) {seen.add(key);collections.push(label);}
      if (collections.length > 8) throw new RangeError('An artwork can belong to up to 8 collections.');
    }
    return collections;
  }
  function recoverable(item, now) {
    return Number.isFinite(item?.deletedAt) && item.deletedAt > now - undoWindow;
  }
  const galleryEntries = {
    validThumbnail,
    tags: cleanTags,
    collections: cleanCollections,
    tagOptions(items) {
      const labels = new Map();
      for (const item of items) for (const tag of cleanTags(item?.tags)) {
        const key = gallerySearchText(tag);
        const current = labels.get(key);
        const score = value => (value.match(/[^\x00-\x7f]/g)?.length ?? 0) * 2 + (/^\p{Lu}/u.test(value) ? 1 : 0);
        if (!current || score(tag) > score(current)) labels.set(key,tag);
      }
      return [...labels].sort((a,b)=>galleryCollator.compare(a[1],b[1]));
    },
    matchesTags(item, selected) {
      const present = new Set(cleanTags(item?.tags).map(gallerySearchText));
      return selected.every(tag => present.has(tag));
    },
    collectionOptions(items) {
      const labels = new Map();
      for (const item of items) for (const label of cleanCollections(item?.collections)) {
        const key = gallerySearchText(label);
        if (!labels.has(key)) labels.set(key,label);
      }
      return [...labels].sort((a,b)=>galleryCollator.compare(a[1],b[1]));
    },
    inCollection(item, selected) {
      return !selected || cleanCollections(item?.collections).map(gallerySearchText).includes(selected);
    },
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
  function galleryId() {
    return typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : String(Date.now()) + '-' + Math.random();
  }
  function galleryComparison() {
    const panel = node('details');
    panel.append(node('summary','Compare artworks'));
    const controls = node('div',null,'lab-toolbar');
    const left = node('select'), right = node('select');
    const zoom = input('100','range'), divider = input('50','range');
    zoom.min = '100'; zoom.max = '300'; zoom.step = '10';
    divider.min = '0'; divider.max = '100';
    const canvas = node('canvas',null,'lab-preview');
    canvas.width = 768; canvas.height = 432;
    canvas.setAttribute('role','img');
    const message = node('p',null,'lab-note');
    controls.append(field('Left artwork',left),field('Right artwork',right),
      field('Shared zoom',zoom),field('Split position',divider));
    panel.append(message,controls,canvas);
    let entries = new Map(), previews = new Map();

    function previewFor(item,id) {
      if (previews.has(id)) return previews.get(id);
      const state = model().deserialize(JSON.stringify(item.state));
      // Legacy gallery entries saved only their 16:9 thumbnail framing.
      const ratio = Number.isFinite(item.aspectRatio) && item.aspectRatio >= .5 && item.aspectRatio <= 2
        ? item.aspectRatio : 16/9;
      const preview = node('canvas');
      preview.width = Math.round(Math.min(canvas.width,canvas.height*ratio));
      preview.height = Math.round(preview.width/ratio);
      generator(state).render(preview.getContext('2d'),preview.width,preview.height,state.params,state.seed,palette(state).colors);
      previews.set(id,preview);
      return preview;
    }

    function draw() {
      if (!panel.open) return;
      const available = entries.size >= 2;
      controls.hidden = canvas.hidden = !available;
      if (!available) {
        message.textContent = 'Save two artworks to compare them.';
        previews.clear();
        return;
      }
      const ctx = canvas.getContext('2d');
      const split = Math.round(canvas.width * Number(divider.value) / 100);
      const scale = Number(zoom.value) / 100;
      zoom.setAttribute('aria-valuetext',zoom.value+'%');
      divider.setAttribute('aria-valuetext',divider.value+'% left artwork');
      const ids = [left.value,right.value];
      for (const id of previews.keys()) if (!ids.includes(id)) previews.delete(id);
      ctx.clearRect(0,0,canvas.width,canvas.height);
      try {
        for (const [index,id] of ids.entries()) {
          const item = entries.get(id);
          const preview = previewFor(item,id);
          const w = preview.width*scale, h = preview.height*scale;
          ctx.save();
          ctx.beginPath();
          ctx.rect(index ? split : 0,0,index ? canvas.width-split : split,canvas.height);
          ctx.clip();
          ctx.fillStyle = '#111412';
          ctx.fillRect(0,0,canvas.width,canvas.height);
          ctx.drawImage(preview,(canvas.width-w)/2,(canvas.height-h)/2,w,h);
          ctx.restore();
        }
        canvas.setAttribute('aria-label','Comparison of '+left.selectedOptions[0].text+' and '+right.selectedOptions[0].text);
        canvas.hidden = false;
        message.textContent = 'Move the split to reveal either artwork. Zoom scales both from the center. '+zoom.value+'% zoom.';
      } catch {
        canvas.hidden = true;
        message.textContent = 'Could not render this comparison. Select another artwork.';
      }
    }
    function choose(changed,other) {
      if (changed.value === other.value) other.value = [...entries.keys()].find(id=>id!==changed.value);
      draw();
    }
    left.onchange = () => choose(left,right);
    right.onchange = () => choose(right,left);
    zoom.oninput = divider.oninput = panel.ontoggle = draw;
    return {panel, update(items) {
      const previous = [left.value,right.value];
      entries = new Map(items.filter(item=>item?.id != null).map(item=>[String(item.id),item]));
      for (const [index,menu] of [left,right].entries()) {
        menu.replaceChildren(...Array.from(entries,([id,item])=>new Option(item.title || 'Untitled artwork',id)));
        if (entries.has(previous[index])) menu.value = previous[index];
      }
      if (entries.size > 1 && right.value === left.value) right.value = [...entries.keys()].find(id=>id!==left.value);
      draw();
    }};
  }

  function gallery(body, state, use, say, aspectRatio) {
    const name = input(generator(state).name);
    name.maxLength = 100;
    const tags = input('');
    tags.maxLength = 395;
    tags.placeholder = 'e.g. organic, favorite colors';
    const collections = input('');
    collections.maxLength = 391;
    collections.placeholder = 'e.g. Portfolio, Print queue';
    const search = input('', 'search');
    const sort = select([['newest','Newest first'],['oldest','Oldest first'],['name','By title']], 'newest');
    const favoriteFilter = select([['all','All artworks'],['favorite','Favorites only'],['ordinary','Non-favorites']], 'all');
    const tagFilter = node('select');
    tagFilter.multiple = true;
    tagFilter.size = 2;
    const collectionFilter = select([['','All collections']], '');
    collectionFilter.setAttribute('aria-label','Collection filter');
    const favoritesFirst = node('input');
    favoritesFirst.type = 'checkbox';
    const grid = node('div',null,'lab-grid');
    const undo = button('Undo deletion',() => {
      change(galleryEntries.restore, 'Artwork restored.');
    });
    undo.title = 'Undo the last deletion within 30 minutes, even after reopening the gallery.';
    function change(act,msg,focusFavoriteId) {
      try {
        const now = Date.now();
        const items = galleryEntries.prune(readList(galleryKey), now);
        const data = act(items, now);
        if (!data) {refresh(); say('The recovery window has expired.'); return false;}
        localStorage.setItem(galleryKey,JSON.stringify(data));
        refresh(focusFavoriteId);
        say(msg);
        return true;
      } catch {say('Could not save gallery changes. Your previous data is intact.'); return false;}
    }
    const add = button('Save to gallery',() => {
      try {
        const title = name.value.trim() || generator(state).name;
        const itemTags = cleanTags(tags.value);
        const itemCollections = cleanCollections(collections.value);
        const thumbnailData = encodeThumbnail(renderThumbnail(state,160));
        const id = galleryId();
        search.value = '';
        change((items, now) => [{id,title,aspectRatio,tags:itemTags,collections:itemCollections,thumbnail:thumbnailData,createdAt:now,state:clone(state)},...items], 'Saved: ' + title);
      } catch (error) {say(error.message);}
    },'lab-primary');
    const toolbar = node('div',null,'lab-toolbar');
    toolbar.append(field('Artwork title',name),field('Tags (comma-separated)',tags),
      field('Collections (comma-separated)',collections),add,
      field('Search gallery',search),field('Sort by',sort),field('Favorite status',favoriteFilter),
      field('Collection',collectionFilter),field('Filter by tags (select multiple)',tagFilter),
      field('Favorites first',favoritesFirst),undo);
    const compare = galleryComparison();
    body.append(toolbar,compare.panel,grid);
    function refresh(focusFavoriteId) {
      grid.replaceChildren();
      const items = readList(galleryKey);
      undo.disabled = !items.some(item => recoverable(item, Date.now()));
      const activeItems = items.filter(item=>item && item.deletedAt == null).map(item=>{
        const view = {...item, labelErrors:[]};
        for (const [key,clean] of [['tags',cleanTags],['collections',cleanCollections]]) {
          try {view[key] = clean(item[key]);}
          catch (error) {
            view[key] = [];
            view.labelErrors.push({key, message:error.message, value:Array.isArray(item[key])
              ? item[key].filter(value=>typeof value==='string').join(', ') : String(item[key] ?? '')});
          }
        }
        return view;
      });
      compare.update(activeItems);
      const selectedBefore = new Set([...tagFilter.selectedOptions].map(option=>option.value));
      tagFilter.replaceChildren(...galleryEntries.tagOptions(activeItems).map(([key,label])=>{
        const option = new Option(label,key);option.selected=selectedBefore.has(key);return option;
      }));
      tagFilter.size = Math.min(4,Math.max(2,tagFilter.options.length));
      const collectionBefore=collectionFilter.value;
      collectionFilter.replaceChildren(new Option('All collections',''),
        ...galleryEntries.collectionOptions(activeItems).map(([key,label])=>new Option(label,key)));
      collectionFilter.value=[...collectionFilter.options].some(option=>option.value===collectionBefore) ? collectionBefore : '';
      const selectedTags = [...tagFilter.selectedOptions].map(option=>option.value);
      const q = gallerySearchText(search.value.trim());
      let invalid = 0;
      let focusTarget;
      for (const item of galleryEntries.order(activeItems,sort.value,favoritesFirst.checked)) {
        if (favoriteFilter.value === 'favorite' && item.favorite !== true) continue;
        if (favoriteFilter.value === 'ordinary' && item.favorite === true) continue;
        if (!galleryEntries.matchesTags(item,selectedTags)) continue;
        if (!galleryEntries.inCollection(item,collectionFilter.value)) continue;
        let s;
        try {s = model().deserialize(JSON.stringify(item.state));}
        catch {invalid++; continue;}
        const details = generator(s).name + ' · ' + palette(s).name;
        const title = typeof item.title === 'string' && item.title ? item.title : generator(s).name;
        const itemTags = item.tags;
        const itemCollections = item.collections;
        if (!gallerySearchText(title + ' ' + details + ' ' + itemTags.join(' ') + ' ' + itemCollections.join(' ')).includes(q)) continue;
        const cached=item.thumbnail ?? galleryThumbnailCache.get(item.id);
        const {box,actions} = card(s,title,details,cached,encoded=>{
          galleryThumbnailCache.set(item.id,encoded);
          try {
            const latest=readList(galleryKey),index=latest.findIndex(entry=>entry?.id===item.id);
            if(index>=0 && !validThumbnail(latest[index].thumbnail)) {
              latest[index]={...latest[index],thumbnail:encoded};
              localStorage.setItem(galleryKey,JSON.stringify(latest));
            }
          } catch { /* The full project remains usable when preview caching exceeds quota. */ }
        });
        if (itemTags.length) {
          const tagRow=node('div',null,'lab-tags');
          for(const tag of itemTags)tagRow.append(node('span',tag,'lab-tag'));
          box.insertBefore(tagRow,actions);
        }
        if (itemCollections.length) box.insertBefore(
          node('p','Collections: '+itemCollections.join(' · '),'lab-caption'),actions);
        for (const error of item.labelErrors) {
          box.insertBefore(node('p','Edit the saved '+error.key+'. '+error.message,'lab-note'),actions);
        }
        const favorite = button('Favorite',() => {
          change(list => {
            const index = list.findIndex(entry => entry?.id === item.id && entry.deletedAt == null);
            if (index < 0) throw Error('This artwork is no longer available.');
            const entry = list[index];
            list[index] = {...entry,favorite:entry.favorite !== true};
            return list;
          },'Favorite status saved.',item.id);
        });
        favorite.setAttribute('aria-label','Favorite: '+title);
        favorite.setAttribute('aria-pressed',String(item.favorite === true));
        if (focusFavoriteId !== undefined && focusFavoriteId === item.id) focusTarget = favorite;
        const titleEditor = node('details');
        const titleInput = input(title);
        titleInput.maxLength = name.maxLength;
        titleInput.setAttribute('aria-label','New title for '+title);
        const rename = button('Save title', () => {
          const next = titleInput.value.trim();
          if (!next) {say('Enter a title.'); titleInput.focus(); return;}
          change(list => {
            const entry = list.find(entry => entry?.id === item.id && entry.deletedAt == null);
            if (!entry) throw Error('This artwork is no longer available.');
            entry.title = next;
            return list;
          }, 'Title saved.', item.id+'-title');
        });
        const titleToggle = node('summary','Rename');
        const titleRow = node('div',null,'lab-tag-edit');
        titleRow.append(field('Artwork name',titleInput),rename);
        titleEditor.append(titleToggle,titleRow);
        box.insertBefore(titleEditor,actions);
        if (focusFavoriteId === item.id+'-title') focusTarget = titleToggle;
        const duplicate = button('Duplicate', () => {
          const id = galleryId();
          change((list,now) => {
            const source = list.find(entry => entry?.id === item.id && entry.deletedAt == null);
            if (!source) throw Error('This artwork is no longer available.');
            const suffix = ' (copy)';
            const copyTitle = (source.title || title).slice(0,name.maxLength-suffix.length) + suffix;
            return [{...source, id, title:copyTitle, createdAt:now}, ...list];
          }, 'Artwork duplicated.', id+'-title');
        });
        duplicate.title = 'Save an independent copy with the same artwork, tags and collections.';
        const editTags=input(item.labelErrors.find(error=>error.key==='tags')?.value ?? itemTags.join(', '));editTags.maxLength=395;
        editTags.setAttribute('aria-label','Tags: '+title);
        const saveTags=button('Save tags',()=>{
          try {
            const next=cleanTags(editTags.value);
            change(list=>list.map(entry=>entry?.id===item.id && entry.deletedAt==null ? {...entry,tags:next}:entry),
              'Tags saved.',item.id+'-tags');
          } catch(error){say(error.message);}
        });
        if(focusFavoriteId===item.id+'-tags')focusTarget=saveTags;
        const editRow=node('div',null,'lab-tag-edit');editRow.append(field('Tags',editTags),saveTags);
        box.insertBefore(editRow,actions);
        const editCollections=input(item.labelErrors.find(error=>error.key==='collections')?.value ?? itemCollections.join(', '));editCollections.maxLength=391;
        editCollections.setAttribute('aria-label','Collections: '+title);
        const saveCollections=button('Save collections',()=>{
          try {
            const next=cleanCollections(editCollections.value);
            change(list=>list.map(entry=>entry?.id===item.id && entry.deletedAt==null ? {...entry,collections:next}:entry),
              'Collections saved.',item.id+'-collections');
          } catch(error){say(error.message);}
        });
        if(focusFavoriteId===item.id+'-collections')focusTarget=saveCollections;
        const collectionRow=node('div',null,'lab-tag-edit');collectionRow.append(field('Collections',editCollections),saveCollections);
        box.insertBefore(collectionRow,actions);
        actions.append(button('Open',() => use(s)),duplicate,button('Delete',() => {
          change((list, now) => galleryEntries.remove(list, item.id, now),'Artwork deleted. You can restore it within 30 minutes.');
        }),favorite);
        grid.append(box);
      }
      if (!grid.children.length) grid.append(node('p',q ? 'No matches.' : 'Save your first artwork using the button above.','lab-note'));
      if (invalid) say(invalid + ' damaged entries skipped.');
      focusTarget?.focus({preventScroll:true});
    }
    function refreshFromControls() {
      try {refresh();} catch {say('Could not read the local gallery.');}
    }
    search.oninput = sort.onchange = favoriteFilter.onchange = collectionFilter.onchange = tagFilter.onchange = favoritesFirst.onchange = refreshFromControls;
    refreshFromControls();
  }
  function harmonyWheel(harmony,initialColor) {
    const mode=select([['random','Random'],['fixed','Fixed']],'random');
    const [,a,b]=StudioColor.toLab(initialColor);
    const initial=Math.round(Math.atan2(b,a)*180/Math.PI+360)%360;
    const hue=input(String(initial),'range');
    hue.min='0'; hue.max='359'; hue.step='1';
    const wheel=node('canvas');
    wheel.width=100; wheel.height=100;
    wheel.style.cursor='crosshair';
    wheel.setAttribute('aria-hidden','true');
    wheel.title='Click the ring or use the base hue slider.';
    const current=node('output');
    const slider=field('Base hue',hue);
    const panel=node('div',null,'lab-toolbar');
    panel.append(wheel,slider,current);
    const ring=node('canvas');
    ring.width=wheel.width; ring.height=wheel.height;
    const ctx=ring.getContext('2d');
    ctx.lineWidth=16;
    for(let d=0;d<360;d+=3) {
      const t=d*Math.PI/180;
      ctx.strokeStyle=StudioColor.toHex([.72,.13*Math.cos(t),.13*Math.sin(t)]);
      ctx.beginPath(); ctx.arc(50,50,37,t-Math.PI/2,t-Math.PI/2+.055); ctx.stroke();
    }
    function drawWheel() {
      panel.hidden=mode.value==='random';
      if(panel.hidden) return;
      const base=Number(hue.value), target=wheel.getContext('2d');
      const angles=new Set([base,...StudioColor.harmonyAngles(harmony.value,base)]);
      target.clearRect(0,0,100,100); target.drawImage(ring,0,0);
      for(const deg of angles) {
        const angle=(deg-90)*Math.PI/180;
        target.beginPath(); target.arc(50+37*Math.cos(angle),50+37*Math.sin(angle),deg===base?5:3,0,2*Math.PI);
        target.fillStyle='#171719'; target.fill(); target.lineWidth=2; target.strokeStyle='#fff'; target.stroke();
      }
      current.textContent=base+'°';
      hue.setAttribute('aria-valuetext',current.textContent);
    }
    wheel.onclick=event=>{
      const rect=wheel.getBoundingClientRect();
      const x=(event.clientX-rect.left)/rect.width-.5, y=(event.clientY-rect.top)/rect.height-.5;
      if(Math.hypot(x,y)<.2) return;
      hue.value=String(Math.round(Math.atan2(x,-y)*180/Math.PI+360)%360);
      drawWheel();
    };
    mode.onchange=harmony.onchange=hue.oninput=drawWheel;
    drawWheel();
    return {mode:field('Hue source',mode),panel,value:()=>mode.value==='fixed'?Number(hue.value):undefined};
  }

  function previewTones() {
    const panel=node('details');
    const chart=node('canvas');
    chart.width=320; chart.height=72;
    chart.style.maxWidth='100%';
    chart.setAttribute('role','img');
    chart.setAttribute('aria-label','Relative luminance histogram, from dark to light');
    const summary=node('p',null,'lab-note');
    const balance=node('output',null,'lab-note');
    balance.style.display='block';
    panel.append(node('summary','Preview tones'),chart,summary,balance);
    let canvas, measured;
    function update() {
      if (!panel.open || canvas===measured || !canvas) return;
      const ctx=canvas.getContext('2d');
      const pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      const report=StudioColor.toneReport(pixels);
      const center=StudioColor.balanceReport(pixels,canvas.width,canvas.height);
      const axis=(value,negative,positive)=>Math.abs(value)<.0005 ? 'centered' :
        (Math.abs(value)*100).toFixed(1)+'% '+(value<0?negative:positive);
      balance.textContent=center ? 'Brightness center · '+axis(center.x,'left','right')+' · '+axis(center.y,'up','down') :
        'Brightness center unavailable (no visible light).';
      measured=canvas;
      chart.hidden=!report;
      if (!report) {summary.textContent='No visible pixels.';return;}
      const graph=chart.getContext('2d'), peak=Math.max(...report.bins);
      graph.fillStyle='#181a1b'; graph.fillRect(0,0,chart.width,chart.height);
      graph.fillStyle='#e6d9bb';
      report.bins.forEach((value,i)=>{
        if (!value) return;
        const height=Math.max(1,Math.round(chart.height*value/peak));
        graph.fillRect(i*10,chart.height-height,9,height);
      });
      const pct=value=>(value*100).toFixed(1)+'%';
      summary.textContent='Relative luminance · Min '+pct(report.min)+' · Max '+pct(report.max)
        +' · Range '+pct(report.max-report.min)+' · Mean '+pct(report.mean);
    }
    panel.ontoggle=update;
    return {panel,reset() {
      canvas=measured=null;
      chart.hidden=true;
      summary.textContent='Waiting for preview pixels.'; balance.textContent='';
    },painted(result) {
      canvas=result;
      if (canvas) update();
      else {chart.hidden=true;summary.textContent='Preview tones unavailable.';balance.textContent='';}
    }};
  }

  function gradientEditor(getDraft,apply,say) {
    const panel=node('details',null,'lab-gradient');
    const content=node('div');
    panel.append(node('summary','Gradient editor'),content);
    let stops=[],nextId=0;
    function reset() {
      stops=model().colors(getDraft()).map((color,i)=>({id:++nextId,position:i*25,color,
        endpoint:i===0 || i===4}));
    }
    function open() {
      content.replaceChildren();
      if(!panel.open)return;
      if(!stops.length)reset();
      const ramp=node('canvas');
      ramp.width=401; ramp.height=1;
      ramp.setAttribute('role','img');
      ramp.setAttribute('aria-label','OKLab gradient preview');
      const samples=node('div',null,'lab-gradient-samples');
      samples.setAttribute('role','img');
      const rows=node('div');
      const note=node('p','Move interior stops from 1–99%. Stops at the same position make a hard edge. The five sampled colors keep any locked swatches.','lab-note');
      const add=button('Add stop',()=>{
        const sorted=ordered();
        let gap=-1,position=50;
        for(let i=1;i<sorted.length;i++) {
          const delta=sorted[i].position-sorted[i-1].position;
          if(delta>gap){gap=delta;position=Math.max(1,Math.min(99,Math.round((sorted[i].position+sorted[i-1].position)/2)));}
        }
        stops.push({id:++nextId,position,color:StudioColor.gradientSampler(stops)(position),endpoint:false});
        renderRows(nextId,'position');
      });
      const reload=button('Reset from current palette',()=>{reset();renderRows();reload.focus();});
      const use=button('Use gradient colors',()=>{
        if(getDraft().locks.palette)return;
        apply(StudioColor.gradientPalette(stops));
        say('Gradient sampled into five colors. Apply palette to use them on the canvas.');
      },'lab-primary');
      const actions=node('div',null,'lab-toolbar');
      actions.append(add,reload,use);
      content.append(note,ramp,samples,actions,rows);
      function ordered(){return [...stops].sort((a,b)=>a.position-b.position || a.id-b.id);}
      function paint(){
        const sample=StudioColor.gradientSampler(stops), context=ramp.getContext('2d');
        for(let i=0;i<ramp.width;i++){
          context.fillStyle=sample(100*i/(ramp.width-1));
          context.fillRect(i,0,1,1);
        }
        const draft=getDraft(), prior=model().colors(draft);
        const colors=StudioColor.gradientPalette(stops).map((hex,i)=>
          draft.locks.palette || draft.locks[model().colorLocks[i]] ? prior[i] : hex);
        samples.replaceChildren(...colors.map(hex=>{const swatch=node('i');swatch.style.backgroundColor=hex;return swatch;}));
        samples.setAttribute('aria-label','Five resulting swatches: '+colors.join(', '));
        add.disabled=stops.length===16;
        use.disabled=Boolean(draft.locks.palette) || model().colorLocks.every(k=>draft.locks[k]);
      }
      function renderRows(focusId,control) {
        rows.replaceChildren();
        for(const [index,stop] of ordered().entries()){
          const row=node('div',null,'lab-gradient-row');
          row.dataset.stop=String(stop.id);
          const title=stop.endpoint?(stop.position===0?'Start':'End'):'Stop '+(index+1);
          const color=input(stop.color,'color');
          color.dataset.gradientControl='color';
          color.oninput=()=>{stop.color=color.value;paint();};
          const pos=input(String(stop.position),'number');
          pos.min=stop.endpoint?String(stop.position):'1';pos.max=stop.endpoint?String(stop.position):'99';pos.step='1';
          pos.dataset.gradientControl='position';
          pos.disabled=stop.endpoint;
          pos.onchange=()=>{
            if(pos.value!=='' && Number.isInteger(Number(pos.value)))
              stop.position=Math.max(1,Math.min(99,Number(pos.value)));
            const focused=document.activeElement===pos;
            renderRows(focused?stop.id:undefined,'position');
          };
          const remove=button('Remove',()=>{
            stops=stops.filter(s=>s!==stop);renderRows();add.focus();
          });
          remove.disabled=stop.endpoint;
          remove.setAttribute('aria-label','Remove '+title.toLowerCase());
          row.append(field(title+' color',color),field(title+' position (%)',pos),remove);
          rows.append(row);
        }
        paint();
        if(focusId)rows.querySelector('[data-stop="'+focusId+'"] [data-gradient-control="'+control+'"]')?.focus();
      }
      renderRows();
      panel.refresh=paint;
    }
    panel.ontoggle=open;
    return {panel,refresh(){if(panel.open)panel.refresh?.();}};
  }

  function colors(body,state,use,say) {
    let draft = clone(state);
    const preview = node('div');
    const tones=previewTones();
    const list = node('div',null,'lab-palette');
    const desc = node('p',null,'lab-note');
    const toolbar = node('div',null,'lab-toolbar');
    const search = input('','search');
    const categories = [...new Set(model().palettes.map(p=>p.category))];
    const category = select([['','All families'],...categories.map(name=>[name,name])],'');
    toolbar.append(field('Search palettes',search),field('Palette family',category),
      button('Apply palette',() => use(draft),'lab-primary'));
    const edits = node('div',null,'lab-toolbar');
    const custom = node('details');
    custom.append(node('summary','Edit, import or export a palette'), edits);
    const colorLocks = [], names = [];
    const pickers = model().colorLocks.map((key,i) => {
      const picker = input(palette(draft).colors[i],'color');
      picker.onchange = () => {
        draft=model().setCustomColors(draft,pickers.map(el=>el.value)); draw();
      };
      const lock = button('🔒',() => {draft=model().toggleLock(draft,key); draw();});
      const label='Color '+(i+1)+' lock';
      lock.title=label;
      lock.setAttribute('aria-label',label);
      colorLocks.push(lock);
      const stop=node('div',null,'lab-stop');
      const name = input(draft.colorNames?.[i] ?? '', 'text');
      name.maxLength = 80;
      name.title = 'Optional name saved with this swatch.';
      name.oninput = () => {
        revision++;
        draft=model().setColorNames(draft,names.map(el=>el.value));
      };
      names.push(name);
      stop.append(field('Color '+(i+1),picker),lock,field('Swatch '+(i+1)+' name',name));
      edits.append(stop);
      return picker;
    });
    const gradient=gradientEditor(()=>draft,colors=>{
      draft=model().setCustomColors(draft,colors);draw();
    },say);
    const blend = button('Create OKLab gradient', () => {
      const stops = palette(draft).colors;
      draft = model().setCustomColors(draft,StudioColor.gradient(stops[0],stops[4]));
      draw();
    });
    const harmony=select([['analogous','Analogous'],['complementary','Complementary'],['triadic','Triadic'],['tetradic','Tetradic'],['monochrome','Monochrome']],'analogous');
    const wheel=harmonyWheel(harmony,palette(draft).colors[2]);
    const generate=button('Generate palette',()=>{
      const seed=crypto.getRandomValues(new Uint32Array(1))[0];
      draft=model().setCustomColors(draft,StudioColor.generate(model().rng(seed,draft.rngVersion),harmony.value,wheel.value()));
      draw(); say('Procedural palette generated.');
    });
    const image=input('','file');
    image.accept='image/png,image/jpeg,image/webp,image/gif,image/avif';
    image.hidden=true;
    const extract=button('Extract colors from image',()=>image.click());
    // Drop stale decodes when another palette edit or image selection happens first.
    let revision=0;
    image.onchange=async()=>{
      const ticket=++revision, selected=image.files[0];
      image.value='';
      if(!selected) return;
      let bitmap;
      try{
        if(selected.size>32*1024*1024) throw new RangeError('Images must be 32 MiB or smaller.');
        bitmap=await createImageBitmap(selected);
        if(ticket!==revision || !body.isConnected) return;
        const scale=Math.min(1,160/Math.max(bitmap.width,bitmap.height));
        const sample=node('canvas');
        sample.width=Math.max(1,Math.round(bitmap.width*scale));
        sample.height=Math.max(1,Math.round(bitmap.height*scale));
        const context=sample.getContext('2d',{willReadFrequently:true});
        context.drawImage(bitmap,0,0,sample.width,sample.height);
        draft=model().setCustomColors(draft,StudioColor.extract(context.getImageData(0,0,sample.width,sample.height).data));
        draw(); say('Image palette extracted.');
      }catch(error){
        if(ticket===revision && body.isConnected) say(error instanceof RangeError ? error.message : 'Could not read the image.');
      }finally{bitmap?.close();}
    };
    blend.disabled = generate.disabled = extract.disabled = Boolean(state.locks.palette);
    const recipe=node('div',null,'lab-toolbar lab-color-actions');
    recipe.append(field('Color harmony',harmony),wheel.mode,wheel.panel,generate,extract,image);
    edits.append(blend);
    function downloadPalette() {
      const blob = new Blob([JSON.stringify({version:2,swatches:model().colors(draft).map((hex,i)=>({hex,name:draft.colorNames?.[i] ?? ''}))},null,2)],{type:'application/json'});
      const url = URL.createObjectURL(blob);
      const a = node('a'); a.href=url; a.download='entropy-palette.json'; a.click();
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
        if (data.version===1) draft=model().setCustomColors(draft,data.colors,Array(5).fill(''));
        else if (data.version===2 && Array.isArray(data.swatches)) {
          draft=model().setCustomColors(draft,data.swatches.map(s=>s.hex),data.swatches.map(s=>s.name));
        } else throw Error();
        draw(); say('Palette loaded.');
      } catch {if(ticket===revision && body.isConnected) say('This file is not a valid five-color Entropy palette.');}
    };
    const importButton=button('Import palette',()=>file.click());
    importButton.disabled=Boolean(draft.locks.palette);
    edits.append(button('Export palette',downloadPalette),importButton,file);
    function draw() {
      revision++;
      palette(draft).colors.forEach((v,i)=>{
        const locked=Boolean(draft.locks[model().colorLocks[i]]);
        pickers[i].value=v;
        pickers[i].disabled=locked || Boolean(draft.locks.palette);
        names[i].value=draft.colorNames?.[i] ?? '';
        names[i].disabled=pickers[i].disabled;
        colorLocks[i].textContent=locked?'🔒':'🔓';
        colorLocks[i].setAttribute('aria-pressed',String(locked));
      });
      tones.reset();
      const c = thumbnail(draft,768,undefined,undefined,tones.painted); c.className = 'lab-preview';
      preview.replaceChildren(c);
      desc.textContent = palette(draft).name + ' · ' + palette(draft).colors.join('  ');
      gradient.refresh();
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
        b.disabled=Boolean(draft.locks.palette);
        b.dataset.palette=p.id;
        const strip = node('span',null,'lab-chip');
        for (const color of p.colors) {const sw = node('i'); sw.style.backgroundColor = color; strip.append(sw);}
        b.prepend(strip); b.setAttribute('aria-pressed',String(draft.palette === p.id));
        list.append(b);
      }
      if (!list.children.length) list.append(node('p','No matches.','lab-note'));
    }
    search.oninput = category.onchange = drawList;
    body.append(toolbar,recipe,preview,tones.panel,desc,custom,gradient.panel,list); draw();
  }
  function rng(seed) {
    let x = seed >>> 0;
    return () => {x = (Math.imul(x,1664525) + 1013904223) >>> 0; return x / 4294967296;};
  }
  function offspring(a,b,strength,r) {
    let out = clone(a);
    if (!out.locks.palette && r() < .5) out = b.palette==='custom' ? model().setCustomColors(out,palette(b).colors,b.colorNames) : model().setPalette(out,b.palette);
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
      if (!previous) {
        // Older roots were serialized before artwork carried its random-source version.
        previous = saved.find(entry => {
          try {return model().serialize(model().deserialize(entry.origin)) === signature;}
          catch {return false;}
        });
      }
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
    } catch {say('Could not restore previous generations.');}
    let size = select([4,6,9,12].map(n=>[n,n+' images']),6);
    const strength = input('35','range'); strength.min=1; strength.max=100;
    const strengthLabel = field('Mutation · 35%',strength);
    strength.oninput = () => strengthLabel.firstChild.textContent = 'Mutation · '+strength.value+'%';
    const skipFlat=input('','checkbox');
    skipFlat.title='Reject flat previews. Up to four tries per requested child; fewer results are possible.';
    const goal = select([['contrast','Contrast'],['color','Color saturation'],['detail','Horizontal edge energy']],'contrast');
    const toolbar = node('div',null,'lab-toolbar');
    const grid = node('div',null,'lab-grid');
    const history = node('details');
    history.append(node('summary','Generations and ancestry'));
    const links = node('div',null,'lab-links'); history.append(links);
    let canvases = [];
    function persist() {
      try {
        const others=readList(evolutionKey).filter(e=>e.origin!==signature);
        localStorage.setItem(evolutionKey,JSON.stringify([...others,{origin:signature,generations:populations}]));
      } catch {say('This generation is available in this session. Local storage is full or disabled.');}
    }
    function breed() {
      const parent = populations[index];
      const choices = [...selected];
      if (!choices.length) {say('Select at least one parent.'); return;}
      const r = rng((state.seed ^ Math.imul(populations.length,2654435761) ^ Math.imul(index+1,3266489917)) >>> 0);
      const make=()=>{
        const a = choices[Math.floor(r()*choices.length)];
        const others = choices.filter(i => i !== a);
        const b = others.length ? others[Math.floor(r()*others.length)] : a;
        return {pair:a===b ? [a] : [a,b],child:offspring(parent.items[a],parent.items[b],Number(strength.value)/100,r)};
      };
      let result;
      try {
        result=StudioColor.boundedCandidates(Number(size.value),make,entry=>{
          if(!skipFlat.checked)return true;
          const canvas=renderThumbnail(entry.child,128);
          return StudioColor.nonFlat(canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data);
        },skipFlat.checked?4:1);
      } catch(error) {say('Candidate preview failed: '+error.message);return;}
      if(!result.items.length) {
        say('No detailed children in '+result.attempts+' attempts. The current generation is unchanged. Turn off Skip flat previews or select other parents.');
        return;
      }
      populations.push({parent:index,parents:choices,pairs:result.items.map(x=>x.pair),items:result.items.map(x=>x.child)});
      index=populations.length-1; selected=new Set([0]); draw(); persist();
      if(skipFlat.checked)say(result.items.length+' of '+size.value+' children accepted · '+result.rejected+' skipped in '+result.attempts+' attempts.');
    }
    const breedBtn = button('Next generation',breed,'lab-primary');
    const auto = button('Automatic selection',() => {
      selected = new Set(canvases.map((c,i) => [i,evaluate(c,goal.value)]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(p=>p[0]));
      breed();
    });
    toolbar.append(field('Population',size),strengthLabel,breedBtn,field('Selection goal',goal),auto,field('Skip flat previews',skipFlat));
    const label = node('h3');
    body.append(toolbar,label,grid,history);
    if (!populations.length) {
      const r = rng(state.seed);
      const items = [clone(state)];
      while(items.length<Number(size.value)) items.push(offspring(state,state,.4,r));
      populations = [{parent:null,parents:[],items}]; persist();
    }
    function draw() {
      label.textContent = 'Generation '+displayId(index+1);
      const pop = populations[index];
      grid.replaceChildren(); links.replaceChildren(); canvases=[];
      pop.items.forEach((s,i) => {
        const origin = pop.pairs?.[i];
        const lineage = origin ? ' · G'+displayId(pop.parent+1)+' / '+origin.map(k=>displayId(k+1)).join(' × ') : '';
        const {box,actions} = card(s,'Variant '+displayId(i+1),palette(s).name+lineage);
        const sel = button('Parent',() => {
          if (selected.has(i)) selected.delete(i); else selected.add(i);
          update();
        });
        function update() {
          box.classList.toggle('lab-selected',selected.has(i));
          sel.setAttribute('aria-pressed',String(selected.has(i)));
          breedBtn.disabled = selected.size === 0;
        }
        update(); actions.append(sel,button('Apply',() => use(s)));
        grid.append(box); canvases.push(box.querySelector('canvas'));
      });
      auto.disabled = true;
      requestAnimationFrame(() => {auto.disabled=false;});
      populations.forEach((g,j) => {
        let caption = 'G'+displayId(j+1);
        if (g.parent !== null) caption += ' ← G'+displayId(g.parent+1)+' · parents '+g.parents.map(k=>displayId(k+1)).join(', ');
        const jump = button(caption,() => {index=j; selected=new Set([0]); draw();});
        jump.setAttribute('aria-pressed',String(index===j)); links.append(jump);
      });
    }
    draw();
  }
  globalThis.openStudioLab = (kind,current,apply,aspectRatio = 16/9) => {
    const pages = {gallery:['Gallery',gallery],color:['Color lab',colors],evolution:['Evolution lab',evolution]};
    if (!Object.hasOwn(pages,kind)) throw Error('Unknown workspace.');
    styleDialog();
    const [title,render] = pages[kind];
    const dialog = node('dialog',null,'entropy-lab');
    dialog.setAttribute('aria-label',title);
    const heading = node('header',null,'lab-heading');
    const body = node('div',null,'lab-body');
    const status = node('output',null,'lab-status'); status.setAttribute('aria-live','polite');
    heading.append(node('h2',title),button('Close',() => dialog.close()));
    body.append(status); dialog.append(heading,body);
    dialog.onclose = () => dialog.remove();
    document.body.append(dialog); dialog.showModal();
    render(body,clone(current),s=>{apply(clone(s)); dialog.close();},msg=>{status.textContent=msg;},aspectRatio);
    return dialog;
  };
})();
