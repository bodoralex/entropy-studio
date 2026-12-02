/* Shared by the editor and export workers. This module has no browser dependencies. */
(() => {
  'use strict';
  const VERSION = 1;
  const MAX_SEED = 0xffffffff;
  const COLOR_LOCKS = Array.from({length:5}, (_,i) => 'color-'+(i+1));
  const SYSTEM_KEYS = ['generator', 'palette', 'seed', ...COLOR_LOCKS];
  const classicPalettes = [
    ['ember', 'Rézparázs', '#100e10 #45242b #a35436 #e49b65 #ffead0'],
    ['abyss', 'Abisszális fény', '#071323 #123849 #147773 #66c9ac #dff3ca'],
    ['orchid', 'Éji orchidea', '#171223 #422649 #864477 #d78da2 #fae4cd'],
    ['glacier', 'Gleccser', '#0a1726 #193858 #477b9b #9ec7cf #eff7eb'],
    ['lapis', 'Lazúrkő', '#11162c #283968 #536cb0 #d9a64c #fff0b6'],
    ['willow', 'Fűzfakéreg', '#131812 #303c29 #637452 #b1ae78 #f5ebc7'],
    ['sunset', 'Alkony', '#1d1630 #48315f #99526f #ea8e72 #ffdb9c'],
    ['lunar', 'Holdpor', '#141517 #393b41 #737680 #afb0b4 #edede5'],
    ['citrus', 'Citromliget', '#172021 #2b4840 #678442 #c1bd58 #fff0ae'],
    ['reef', 'Korallzátony', '#121c2d #26495e #578788 #e99780 #ffe1b3'],
    ['indigo', 'Indigótinta', '#121321 #242849 #48588b #8e9dc5 #e4dccf'],
    ['sienna', 'Égetett agyag', '#1b1411 #4c322b #99604a #c39570 #f4dfb6'],
    ['cherry', 'Meggyvirág', '#201322 #582d42 #985466 #e499a0 #ffe4d7'],
    ['neon', 'Lézerfény', '#101022 #372350 #7754a1 #7fcbb1 #e7f2ab'],
    ['marine', 'Tengeri üveg', '#0b1821 #173947 #33736f #8bb9a5 #ece7bf'],
    ['gold', 'Aranyfüst', '#17130f #40301f #84613c #d1a459 #f6e5bb'],
  ].map(([id, name, sequence]) => ({id, name, category:'Klasszikus', colors:sequence.split(' ')}));
  // Each family has its own saturation, lightness and hue progression.
  const paletteFamilies = [
    ['ink','Tinta', [[-20,31,9],[-12,41,20],[0,59,39],[12,68,61],[31,57,87]]],
    ['paper','Pasztell', [[-22,27,25],[-14,44,47],[-4,53,66],[8,60,81],[25,53,93]]],
    ['signal','Jelzőfény', [[-36,41,8],[-22,64,24],[-3,86,49],[19,96,63],[49,87,83]]],
    ['clay','Ásvány', [[22,29,11],[11,35,27],[0,44,42],[-12,42,61],[-21,46,81]]],
    ['split','Ellenfény', [[-22,50,12],[0,65,31],[162,54,46],[180,70,62],[202,76,85]]],
    ['night','Éjszaka', [[-20,50,5],[-9,48,13],[0,55,26],[14,66,47],[41,76,71]]],
    ['print','Nyomat', [[-22,18,14],[146,39,30],[168,36,47],[-8,60,63],[11,48,90]]],
    ['dust','Porfesték', [[35,13,16],[22,20,29],[0,27,45],[-19,27,65],[-31,36,84]]],
  ];
  const paletteHues = ['Bíbor','Réz','Arany','Citrin','Moha','Páfrány','Jade','Lagúna','Kobalt','Indigó','Írisz','Mályva'];
  function hslHex(h,s,l) {
    const light=l/100, chroma=(1-Math.abs(2*light-1))*s/100;
    const channel = n => {
      const k=((n+h/30)%12+12)%12;
      return Math.round(255*(light-chroma/2*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');
    };
    return '#'+channel(0)+channel(8)+channel(4);
  }
  const outrunPalettes=[
    ['outrun-sunset','Neonalkony','#100b29 #492464 #fc428a #38d8ed #ffd16b'],
    ['outrun-miami','Miami türkiz','#130d2d #512963 #fa668e #6dfde0 #ffe898'],
    ['outrun-midnight','Éjféli országút','#070a20 #252458 #9d54ed #39bcff #edcdff'],
  ].map(([id,name,stops])=>({id,name,category:'Synthwave',colors:stops.split(' ')}));
  const palettes = Object.freeze([...classicPalettes,...paletteFamilies.flatMap(([id,category,stops]) =>
    paletteHues.map((hue,index) => ({id:id+'-'+index,name:category+' · '+hue,category,
      colors:stops.map(([offset,s,l])=>hslHex(30*index+offset,s,l))}))),
    ...outrunPalettes
  ].map(entry=>Object.freeze({...entry,colors:Object.freeze(entry.colors)})));
  function generator(id) {
    const result = globalThis.EntropyGenerators.find(entry => entry.id === id);
    if (!result) throw new RangeError('Ismeretlen generátor.');
    return result;
  }
  function object(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }
  function uint(value) {
    if (!Number.isInteger(value) || value < 0 || value > MAX_SEED) throw new RangeError('A seed 0 és 4294967295 közötti egész szám lehet.');
    return value;
  }
  function snap(value, spec) {
    if (!Number.isFinite(value)) throw new TypeError('Véges szám szükséges.');
    const within = Math.min(spec.max, Math.max(spec.min, value));
    const quantized = spec.min + Math.round((within - spec.min) / spec.step) * spec.step;
    return Number(Math.max(spec.min, Math.min(spec.max, quantized)).toFixed(10));
  }
  function paramsFor(gen, values, strict = false) {
    if (!object(values)) throw new TypeError('Hibás paraméterlista.');
    const params = {};
    for (const spec of gen.params) {
      const value = Object.hasOwn(values, spec.key) ? values[spec.key] : spec.value;
      if (strict && (value < spec.min || value > spec.max)) throw new RangeError('A paraméter kívül esik a tartományon.');
      params[spec.key] = snap(value, spec);
    }
    return params;
  }
  function keysFor(gen) { return [...SYSTEM_KEYS, ...gen.params.map(p => p.key)]; }
  function locksFor(gen, values) {
    if (!object(values)) throw new TypeError('Hibás lakatlista.');
    const result = {};
    for (const key of keysFor(gen)) {
      if (!Object.hasOwn(values, key)) continue;
      if (typeof values[key] !== 'boolean') throw new TypeError('Érvénytelen lakatérték.');
      if (values[key]) result[key] = true;
    }
    return result;
  }
  function validateColors(values) {
    if (!Array.isArray(values) || values.length !== 5 || !Array.from(values).every(v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v))) throw new TypeError('Öt darab hatszámjegyű hexadecimális szín szükséges.');
    return values.map(v=>v.toLowerCase());
  }
  function colors(state) {
    if (state.palette === 'custom') return validateColors(state.customColors);
    const palette = palettes.find(p => p.id === state.palette);
    if (!palette) throw new RangeError('Ismeretlen paletta.');
    return [...palette.colors];
  }
  function mergeColorLocks(state, incoming) {
    if (!COLOR_LOCKS.some(key=>state.locks[key])) return incoming;
    const retained = colors(state);
    return incoming.map((color,i)=>state.locks[COLOR_LOCKS[i]] ? retained[i] : color);
  }
  function setCustomColors(state, values) {
    const incoming = validateColors(values), merged = mergeColorLocks(state,incoming);
    const prior=colors(state);
    if (merged.every((color,i)=>color===prior[i]) && COLOR_LOCKS.some(key=>state.locks[key])) return state;
    return {...state,palette:'custom',customColors:merged};
  }
  function ensurePalette(id, customColors) {
    if (id === 'custom') { validateColors(customColors); return id; }
    if (!palettes.some(palette => palette.id === id)) throw new RangeError('Ismeretlen paletta.');
    return id;
  }
  function create(id) {
    const initial = id ?? (globalThis.EntropyGenerators.some(g => g.id === 'silk') ? 'silk' : globalThis.EntropyGenerators[0]?.id);
    const gen = generator(initial);
    return {version:VERSION, generator:gen.id, seed:71519, palette:gen.defaultPalette ?? 'ember', params:paramsFor(gen, {}), locks:{}, sequence:0, memory:{}};
  }
  function validate(raw) {
    if (!object(raw)) throw new TypeError('Hibás projektfájl.');
    if (raw.version === 0) raw = {...raw, version:1, generator:raw.generator ?? raw.world, params:raw.params ?? raw.settings ?? {}, locks:raw.locks ?? {}};
    if (raw.version !== VERSION) throw new RangeError('Nem támogatott projektverzió.');
    const gen = generator(raw.generator);
    const result = {...create(gen.id), seed:uint(raw.seed), palette:ensurePalette(raw.palette, raw.customColors), params:paramsFor(gen, raw.params, true),
      locks:locksFor(gen, raw.locks ?? {}), sequence:uint(raw.sequence ?? 0)};
    if (raw.customColors !== undefined) result.customColors = validateColors(raw.customColors);
    const memory = raw.memory ?? {};
    if (!object(memory)) throw new TypeError('Hibás generátorelőzmények.');
    for (const entry of globalThis.EntropyGenerators) {
      if (entry.id === gen.id || !Object.hasOwn(memory, entry.id)) continue;
      const snapshot = memory[entry.id];
      if (!object(snapshot)) throw new TypeError('Hibás generátorelőzmény.');
      result.memory[entry.id] = {params:paramsFor(entry, snapshot.params, true), locks:locksFor(entry, snapshot.locks)};
    }
    return result;
  }
  function selectGenerator(state, id, useDefaultPalette=true) {
    const target = generator(id);
    if (id === state.generator) return state;
    const memory = {...state.memory, [state.generator]:{params:{...state.params}, locks:{...state.locks}}};
    const stored = memory[id];
    delete memory[id];
    const params = paramsFor(target, stored?.params ?? {});
    const locks = {};
    for (const key of SYSTEM_KEYS) if (state.locks[key]) locks[key] = true;
    for (const spec of target.params) {
      if (stored?.locks[spec.key]) locks[spec.key] = true;
      if (state.locks[spec.key] && Object.hasOwn(state.params, spec.key) && snap(state.params[spec.key], spec) === state.params[spec.key]) {
        locks[spec.key] = true;
        params[spec.key] = state.params[spec.key];
      }
    }
    const next={...state,generator:id,params,locks,memory};
    if (useDefaultPalette && !stored && target.defaultPalette && state.palette==='ember' && !state.locks.palette)
      return setPalette(next,target.defaultPalette);
    return next;
  }
  function toggleLock(state, key) {
    if (!keysFor(generator(state.generator)).includes(key)) throw new RangeError('Ismeretlen lakat.');
    const locks = {...state.locks};
    if (locks[key]) delete locks[key]; else locks[key] = true;
    return {...state, locks};
  }
  function setParam(state, key, value) {
    const spec = generator(state.generator).params.find(p => p.key === key);
    if (!spec) throw new RangeError('Ismeretlen paraméter.');
    return {...state, params:{...state.params, [key]:snap(value, spec)}};
  }
  const setSeed = (state, seed) => ({...state, seed:uint(seed)});
  function setPalette(state, id) {
    const candidate={...state,palette:ensurePalette(id,state.customColors)};
    if (!COLOR_LOCKS.some(key=>state.locks[key])) return candidate;
    const incoming=colors(candidate), merged=mergeColorLocks(state,incoming);
    if (merged.every((color,i)=>color===incoming[i])) return candidate;
    return setCustomColors(state,incoming);
  }
  function rng(seed) {
    let count = seed >>> 0;
    return () => {
      count = (count + 0x6d2b79f5) >>> 0;
      let n = Math.imul(count ^ (count >>> 15), count | 1);
      n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
      return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(text) {
    let value = 2166136261;
    for (let i=0; i<text.length; i++) value = Math.imul(value ^ text.charCodeAt(i), 16777619);
    return value >>> 0;
  }
  function paramGroup(spec) {
    if (spec.group) return spec.group;
    if (/density|grain|rough|detail|noise|stroke|width|line|count|steps|ink|smooth|sharp|octave|sample|contrast/i.test(spec.key)) return 'texture';
    if (/offset|shift|center|rotation|angle|scale|zoom|focal|spread|tilt|position|phase/i.test(spec.key)) return 'composition';
    return 'geometry';
  }
  function randomize(state, scope='all', strength=1, nonce) {
    if (!['all','colors','generator','composition','geometry','texture','variation'].includes(scope)) throw new RangeError('Ismeretlen variációs mód.');
    if (!Number.isFinite(strength) || strength < 0 || strength > 1) throw new RangeError('A variáció erőssége 0–1 közé essen.');
    if (strength === 0) return state;
    const random = rng(hash([state.seed,nonce === undefined ? state.sequence : uint(nonce),scope,state.generator].join('|')));
    let next = state;
    if (['all','generator'].includes(scope) && !state.locks.generator && (strength >= 1 || random() < strength)) {
      // Only switch automatically when every visible locked control survives with exactly its value.
      const pinned = Object.keys(state.params).filter(key => state.locks[key]);
      const candidates = globalThis.EntropyGenerators.filter(g => g.id !== state.generator && pinned.every(key => {
        const spec = g.params.find(p => p.key === key);
        const saved = state.memory[g.id];
        return spec && snap(state.params[key], spec) === state.params[key] && (!saved?.locks[key] || saved.params[key] === state.params[key]);
      }));
      if (candidates.length) next = selectGenerator(state, candidates[Math.floor(random()*candidates.length)].id,false);
    }
    if (['all','colors'].includes(scope) && !next.locks.palette && (strength >= 1 || random()<strength)) {
      const options = palettes.filter(p => p.id !== next.palette);
      next = setPalette(next, options[Math.floor(random()*options.length)].id);
    }
    if (['all','composition'].includes(scope) && !next.locks.seed && (strength >= 1 || random()<strength)) {
      next = setSeed(next, Math.floor(random()*4294967296));
    }
    if (scope !== 'generator' && scope !== 'colors') {
      const params = {...next.params};
      for (const spec of generator(next.generator).params) {
        if (next.locks[spec.key] || (!['all','variation'].includes(scope) && scope !== paramGroup(spec))) continue;
        // A triangular distribution's mode is the generator author's recommended default.
        const split = (spec.value-spec.min)/(spec.max-spec.min || 1);
        const u = random();
        const sample = u < split ? Math.sqrt(u*split) : 1-Math.sqrt((1-u)*(1-split));
        const target = spec.min + sample*(spec.max-spec.min);
        params[spec.key] = snap(params[spec.key] + strength*(target-params[spec.key]), spec);
      }
      next = {...next, params};
    }
    return {...next, sequence:(state.sequence+1)>>>0};
  }
  const studies = {
    'synthwave-outrun':[
      ['Miami Grid','outrun-miami',{horizon:.68,sun:.17,glow:.93,grid:.22,palms:1},'Türkiz rács, arany nap és a tengerparti pálmák sziluettje.'],
      ['Midnight Highway','outrun-midnight',{horizon:.46,sun:.105,glow:.45,grid:.51,road:.80,palms:0},'Lila holdfény egy széles, szaggatott sávjelzésű országút felett.']
    ],
    "rossler-coil": [["Rézspirál","ember",{zoom:.87,drive:5.48},"Közeli nézet a ferde spirálmenetekről."],["Hideg hurok","glacier",{zoom:1,drive:6.11,samples:77000},"Sűrűbb, nagyobb csillapítású pálya."]],
    "henon-fold": [["Finom hajtás","lapis",{zoom:.98,fold:1.39,ink:2},"Vékony vonal a kaotikus pálya mentén."],["Bársonyív","orchid",{zoom:1.28,fold:1.33,ink:9},"Közelről megvastagított, puha ágak."]],
    "ikeda-knot": [["Üregfény","abyss",{zoom:1.02,drive:.87,samples:61000},"Szétterülő csomó kisebb visszacsatolással."],["Lézerpálya","neon",{zoom:1.1,drive:.9,samples:94000},"Sűrű rezonátorpálya fényes színekkel."]],
    "dejong-smoke": [["Szelíd sodrás","lunar",{zoom:.86,twist:1.72,samples:61000},"Ködös pályasűrűség ezüstszürkében."],["Szétváló füstsávok","cherry",{zoom:1.23,twist:2.08,samples:87000},"Közeli, nagyobb csavarású pályaágak."]],
    "turing-activator": [["Sávos bőr","reef",{zoom:.87,steps:410,gain:.81},"Összefüggő, nagy kontrasztú mintázat."],["Apró pettyek","willow",{zoom:.69,steps:480,gain:.71},"Kisebb léptékű, enyhébb aktivációjú bőrminta."]],
    "brusselator-cells": [["Sejtosztódás","orchid",{zoom:.91,steps:530,feed:1.98},"Fejlett autokatalitikus sejtek."],["Kelő sejtek","marine",{zoom:1.32,steps:260,feed:1.86},"Nagyított, korábbi fejlődési állapot."]],
    "excitable-waves": [["Hullámtörés","lapis",{zoom:.81,steps:70,recovery:.42},"Rövid életű, sűrű hullámfrontok."],["Utórezgés","sunset",{zoom:1.25,steps:120,recovery:.24},"A lassú változó széles, meleg sávjai."]],
    "snowflake-front": [["Jégcsillag","glacier",{zoom:1.23,steps:50,branch:.41},"Keskeny, hangsúlyos kristálytengelyek."],["Sűrű dér","marine",{zoom:.86,steps:80,branch:.75},"Bokros oldalágakkal benőtt jégfront."]],
    "faceted-nucleation": [["Piritmetszet","gold",{scale:2.1,facets:4},"Szögletes szemcsék arany tónusban."],["Zúzott kalcit","glacier",{scale:3.7,facets:9},"Sok apró mag finomabb fazettákkal."]],
    "dendritic-front": [["Rézcsontváz","ember",{zoom:1.36,steps:70,bias:.58},"Keskeny ágak közelről."],["Ezüstág","lunar",{zoom:.91,steps:90,bias:.8},"Az elsődleges tengelyek erős túlsúlya."]],
    "airy-aperture": [["Tiszta nyílás","glacier",{density:8,obstruction:0},"Az akadálytalan környílás központi maximuma."],["Gyűrűtükör","indigo",{density:12,obstruction:.68},"Erősebb gyűrűk egy takart pupillából."]],
    "newton-film": [["Üvegkontaktus","marine",{density:8,tilt:.09},"Közel koncentrikus visszavert sávok."],["Ferde fólia","sunset",{density:17,tilt:.75},"Elcsúsztatott, sűrű vékonyréteg-csíkok."]],
    "talbot-grating": [["Közeli vetület","lunar",{density:8,distance:.26},"Korai, kontrasztos rácsvetület."],["Önképmező","lapis",{density:13,distance:1.15},"Finomabb rács távolabbi síkban."]],
    "moire-zone": [["Kettős fókusz","orchid",{density:10,offset:.12},"A szorosan elhelyezett lemezek lassú verése."],["Eltolt optika","neon",{density:17,offset:.5},"Sűrűbb sávok nagyobb középtávolsággal."]],
    "polarized-stress": [["Üveghíd","glacier",{density:8,load:.36},"Közeli terhelési pontok körüli udvarok."],["Terhelt lemez","sunset",{density:15,load:.77},"Szélesen elváló stresszmezők."]],
    "mycelial-flow": [["Finom micélium","willow",{zoom:.91,flow:2.2,trails:900},"Kevesebb, hosszabban együtt futó szál."],["Futószövet","abyss",{zoom:1.13,flow:4.7,trails:2200},"Sűrű, kis örvényekbe rendezett nyomok."]],
    "leaf-venation": [["Préselt levél","willow",{density:7,warp:.2},"Ritka, közel egyenes oldalerek."],["Üvegerezet","reef",{density:12,warp:1.23},"Hajlított, sűrű érháló."]],
    "cell-membranes": [["Szövetmetszet","cherry",{scale:2.4,warp:.79},"Nagy, hullámos falú sejtek."],["Hártyaszövet","marine",{scale:4.8,warp:.17},"Kicsi, egyenletesebben rendezett sejtek."]],
    "lichen-colonies": [["Telephatár","sienna",{scale:3.1,coverage:.56},"Különálló, vastag peremű foltok."],["Mohás kéreg","willow",{scale:5.7,coverage:.43},"Apró, összefüggő telepek."]],
    "siphonophore": [["Mélytengeri telep","abyss",{density:8,warp:.91},"Lassú ritmusú, hajló áttetsző kamrák."],["Fénylő lánc","neon",{density:14,warp:.35},"Sűrűbb kamralánc kicsi kitéréssel."]],
    "silk": [["Rézredő","ember",{"threads":172.0,"fold":1.86,"spread":84.0},"Szűk nyalábokba rendeződő rézszálak."],["Víztükör","marine",{"threads":96.0,"fold":0.76,"spread":168.0},"Széles, alacsonyan hajló hullámok tengeri árnyalatokban."]],
    "guilloche-lines": [["Bankjegymetszet","willow",{"petals":19.0,"layers":98.0},"Sűrű finomvonalas rozetta olívazöldben."],["Ötkaréj","gold",{"petals":5.0,"layers":39.0},"Ötágú, jól követhető aranyszálak."]],
    "sunflower-disc": [["Aranymag","gold",{"count":2300.0,"angle":137.51},"Aranyszögű magtányér sűrű, egyenletes pontozással."],["Küllős termés","willow",{"count":940.0,"angle":138.5},"Az aranyszögtől eltérő elfordulás sugaras csoportokat formál."]],
    "truchet-arcs": [["Kék metró","lapis",{"tiles":17.0,"bands":3.0},"Vékony ívsávok kis cellákban."],["Porcelánút","glacier",{"tiles":6.0,"bands":8.0},"Kevés csempe vastag, párhuzamos ívekkel."]],
    "moire-plates": [["Kettős hold","lunar",{"rings":66.0,"offset":206.0},"Két távoli középpont ezüstös gyűrűi."],["Sűrűsödés","orchid",{"rings":138.0,"offset":67.0},"Sűrű lemezrajz kicsi középponttávolsággal."]],
    "harmonograph-damped": [["Terc","indigo",{"ratio":1.503,"damping":0.006},"A közelítő 3:2 frekvenciaarány lassan elcsúszó hármas hurkot rajzol."],["Csillapodás","ember",{"ratio":2.57,"damping":0.022},"Gyorsabban záródó kis belső hurkok."]],
    "packing-discs": [["Buborékzátony","reef",{"attempts":3650.0,"cap":82.0},"Nagy korongok közé apró szigetek szorulnak."],["Magraktár","willow",{"attempts":2800.0,"cap":29.0},"Hasonló léptékű, sűrű zöld korongok."]],
    "division-print": [["Tördelés","lunar",{"levels":5.0,"gap":13.0},"Széles köztér és kevés, nagy téglalap."],["Égetett mozaik","sienna",{"levels":9.0,"gap":3.0},"Mély rekurzió, finom terrakotta illesztésekkel."]],
    "branch-crown": [["Szélfa","willow",{"depth":11.0,"angle":0.31},"Keskeny, felfelé tartó ágak."],["Korallfa","reef",{"depth":9.0,"angle":0.91},"Szétterülő korallvörös elágazások."]],
    "dragon-fold": [["Papírsárkány","lunar",{"order":9.0,"width":0.81},"Ritkább hajtásrendben olvasható egyedi fordulók."],["Parázslabirintus","ember",{"order":14.0,"width":0.4},"Finom szögletes útvonal sűrű rekurzióval."]],
    "rose-window": [["Fénykapu","gold",{"points":720.0,"factor":3.0},"Háromszoros leképezés világos belső ívekkel."],["Katedrális","orchid",{"points":560.0,"factor":16.0},"Sokszoros, apró csúcsú ablakminta."]],
    "hilbert-track": [["Nyomtatott áramkör","willow",{"order":6.0,"weight":0.32},"Vékony, sűrű vonal egyetlen bejárható úton."],["Lépésrajz","sienna",{"order":3.0,"weight":0.8},"Vastag, könnyen követhető alaprend."]],
    "pendant-orbits": [["Rövid pályák","glacier",{"orbits":18.0,"ecc":0.19},"Kevés, majdnem kör alakú pálya."],["Üstökösraj","gold",{"orbits":74.0,"ecc":0.77},"Megnyúlt ellipszisek sűrű legyezője."]],
    "clifford-cloud": [["Mágnespor","indigo",{"samples":86000.0,"curl":1.69},"Sűrűn mintázott kaotikus pályarajz."],["Porréteg","sienna",{"samples":33000.0,"curl":1.34},"Szellősebb barnás pontfelhő."]],
    "lorenz-ribbon": [["Ikerörvény","abyss",{"rho":29.0,"time":11900.0},"Sok körbefutás rajzolja ki a két örvény körvonalát."],["Röppálya","gold",{"rho":34.0,"time":4100.0},"Rövidebb pálya nagyobb gerjesztés mellett."]],
    "fern-ifs": [["Préselt páfrány","willow",{"samples":79000.0,"slope":0.035},"Apró, jól kirajzolt levélkék."],["Jégpáfrány","glacier",{"samples":45000.0,"slope":-0.05},"Ellentétesen hajló, hideg tónusú lenyomat."]],
    "wavefront-score": [["Sivatagi kotta","sienna",{"rows":75.0,"peaks":3.0},"Ritkán kiemelkedő csúcsok sűrű vonalsoron."],["Sarkifény","abyss",{"rows":37.0,"peaks":9.0},"Sok hullámcsomó lazább, zöldes sávokban."]],
    "braided-stream": [["Deltatorkolat","marine",{"lanes":21.0,"meander":2.6},"Sok ágra szakadó, lendületes folyómeder."],["Keskeny sodrás","ember",{"lanes":7.0,"meander":0.9},"Kevés, enyhén kitérő rézfolyam."]],
    "contour-mesh": [["Földmérés","lunar",{"grid":31.0,"relief":127.0},"Közepes hálósűrűségű erős szintemelkedés."],["Selyemdomb","willow",{"grid":72.0,"relief":62.0},"Lágy felszín finom rácsozattal."]],
    "aperture-weave": [["Lenszövet","sienna",{"spacing":19.0,"repeat":3.0},"Kis osztású, meleg textilritmus."],["Indigó kosár","indigo",{"spacing":43.0,"repeat":7.0},"Széles fonatok és lassú átbújási ritmus."]],
    "stars-depth": [["Hiperugrás","glacier",{"stars":2900.0,"trail":0.38},"Hosszú, fényes csillagnyomok."],["Messier-mező","indigo",{"stars":2150.0,"trail":0.035},"Finom csillagpontok rövid perspektivikus nyomokkal."]],
    "magnet-stream": [["Vasmag","lunar",{"flux":95.0,"sep":142.0},"Közeli pólusok között sűrűsödő erővonalak."],["Poláris híd","abyss",{"flux":32.0,"sep":315.0},"Távoli pólusokat összekötő széles ívek."]],
    "dla-crystal": [["Dérvirág","glacier",{"walkers":860.0,"drift":0.3},"Sok véletlen lépésből épülő világos dendrit."],["Rézüledék","ember",{"walkers":350.0,"drift":0.73},"Kevesebb szemcse erős irányított sodrással."]],
    "radial-loom": [["Naptárcsa","gold",{"layers":42.0,"breaks":5.0},"Hosszú arany ívek koncentrikus rétegekben."],["Színes kódkerék","reef",{"layers":21.0,"breaks":19.0},"Ritkább rétegek sok rövid színes szegmenssel."]],
    "veined-marble": [["Zöld ónix","marine",{"scale":3.1,"warp":1.57},"Hideg, erősen kanyargó ásványerek."],["Meleg kalcit","sienna",{"scale":1.55,"warp":0.71},"Széles, lágyan hajló kőzetsávok."]],
    "contour-islands": [["Dagálytérkép","marine",{"scale":1.65,"density":16.0},"Sűrű rétegvonalak nagy partformák körül."],["Hegycsoport","willow",{"scale":4.3,"density":7.0},"Sok kis kiemelkedés ritkább szintvonalakkal."]],
    "timber-rings": [["Metszett cédrus","sienna",{"density":14.0,"warp":0.54},"Sűrű évgyűrűk enyhén hullámos metszetben."],["Hordalékfa","lunar",{"density":7.0,"warp":1.48},"Erősen meggyűrt, ezüstszürke farajz."]],
    "dune-light": [["Szaharai reggel","gold",{"scale":2.05,"warp":0.56},"Széles homokhátak meleg megvilágításban."],["Szélbarázda","sienna",{"scale":5.8,"warp":1.12},"Sűrű, szélformálta felszíni bordák."]],
    "folded-silk": [["Éji bársony","orchid",{"scale":1.95,"warp":1.35},"Nagy, sötétlila hajtások."],["Jeges redő","glacier",{"scale":4.15,"warp":0.75},"Sűrűbb, szögletesebb ezüstkék redőzet."]],
    "fresnel-basin": [["Közeli hangolás","indigo",{"density":18.0,"distance":0.28},"Sűrű hullámminta kis forrástávolsággal."],["Hullámtalálkozó","reef",{"density":11.0,"distance":1.16},"Széles hullámsávok távoli fókuszokból."]],
    "chladni-plate": [["Homokrajz","gold",{"density":4.0,"width":0.09},"Vékony csomóvonalak alacsonyabb módusszámmal."],["Kék membrán","glacier",{"density":9.0,"width":0.24},"Sűrűbb rezgésmódok széles világos sávokban."]],
    "polar-lace": [["Délkör","gold",{"density":6.0,"twist":0.44},"Kis torzítású hatszektoros sugárminta."],["Visszasodrás","orchid",{"density":14.0,"twist":-2.83},"Sokszektoros, ellenkező irányba sodort csipke."]],
    "metaball-lagoon": [["Holtág","marine",{"density":5,"radius":0.24},"Kevés, egymásba torkolló zöld medence."],["Higanycseppek","lunar",{"density":12,"radius":0.12},"Sok apró, fémes sziget éles kontúrral."]],
    "glass-cells": [["Borostyánüveg","gold",{"scale":2.0,"width":0.22},"Nagy borostyánszínű üvegszemek vastag éllel."],["Tengeri mozaik","marine",{"scale":6.7,"width":0.09},"Finom ólomháló apró, hideg üvegszemekkel."]],
    "halftone-screen": [["Újságpapír","lunar",{"density":25.0,"scale":3.35},"Sűrű szürke pontszita."],["Raszterplakát","cherry",{"density":8.0,"scale":1.35},"Nagy magenta nyomdai pontok."]],
    "caustic-network": [["Medencefenék","marine",{"scale":2.8,"width":0.09},"Vékony türkiz fókuszvonalak nagy vízfelületen."],["Izzó háló","ember",{"scale":5.25,"width":0.22},"Sok széles, izzó fénysáv."]],
    "gabor-weave": [["Mágnesfilm","lunar",{"scale":4.0,"density":5.0},"Apró lokális hullámcsomagok fekete-fehérben."],["Selyemszalag","orchid",{"scale":1.75,"density":2.0},"Széles, lassan irányt váltó hullámsávok."]],
    "saddle-grid": [["Arany nyereg","gold",{"scale":2.45,"width":0.11},"Ritka hiperbolák vékony arany vonallal."],["Térháló","indigo",{"scale":7.1,"width":0.28},"Sűrű, telt indigó nyeregmező."]],
    "spiral-galaxy": [["Kétkarú köd","indigo",{"density":2.0,"twist":3.12},"Két nagy spirálkar csavarodik a mag köré."],["Rézgalaxis","ember",{"density":5.0,"twist":5.45},"Sok feltekeredett kar meleg csillagporban."]],
    "egg-carton": [["Dombornyomat","sienna",{"scale":1.7,"height":3.9},"Kevés magas domb markáns oldalfénnyel."],["Hullámlemez","glacier",{"scale":4.5,"height":1.35},"Finom, fémes hullámrelief."]],
    "quasicrystal": [["Ötös diffrakció","lapis",{"density":5.0,"scale":3.4},"Öt hullámtengely arany-kék interferenciája."],["Tizenegy tengely","neon",{"density":11.0,"scale":6.2},"Finom többszörös szimmetria neonfényben."]],
    "mandelbrot-coast": [["Kardioid-part","indigo",{"zoom":0.82,"bands":0.19},"Széles kivágás nyugodt sávritmussal."],["Parti gyűrődés","gold",{"zoom":1.6,"bands":0.37},"Sűrűbb színváltások a kardioidhoz közelebb."]],
    "julia-filaments": [["Porcelánsziget","glacier",{"real":-0.82,"imag":0.16},"Laza jeges szálak a komplex síkon."],["Mályvapára","orchid",{"real":-0.61,"imag":0.36},"Melegebb szálrajz eltérő komplex állandóval."]],
    "gray-scott": [["Koralltelep","reef",{"morphology":0.12,"steps":730,"scale":0.75},"Türkiz és korallszínű, egymásba növő járatok."],["Sejtszigetek","orchid",{"morphology":0.97,"steps":940,"scale":1.65},"Sűrűbb, érett szigetmintázat mályvaszínben."]],
    "moire-grid": [["Sárgaréz szita","gold",{"density":18,"angle":4},"Sűrű aranyrács széles verési mezőkkel."],["Neon nyomólemez","neon",{"density":9,"angle":17},"Ritkább vonalazás és szorosabban ismétlődő fényfoltok."]],
    "orbit-trap": [["Koralludvar","reef",{"radius":.31,"straightness":0,"zoom":1.31},"Kör alakú csapdából kibomló, korallszínű szálak."],["Indigó horizont","indigo",{"radius":.52,"straightness":1,"zoom":.94},"Egyenes csapda sűrű vonalakkal és nyílt háttérrel."]],
    "inversion-garden": [["Üvegvirág","reef",{"density":4.0,"offset":0.74},"Lazább virághálók kevés tükröző hajtással."],["Tükörkamra","glacier",{"density":8.0,"offset":1.14},"Sokszoros inverzió sűrű kék korongokkal."]],
  };
  function presets(id) {
    const gen = generator(id);
    const base = create(id);
    const recipes = studies[id] ?? [
      ['Hideg tónus','glacier',{},'A generátor alapformája hűvös palettával.'],
      ['Mélynyomat','indigo',{},'A generátor alapformája indigópalettával.'],
    ];
    return [{id:id+'-alap',name:gen.defaultPresetName ?? gen.name+' · Eredeti tanulmány',description:gen.description ?? gen.name,state:base},
      ...recipes.map(([name,palette,values,description],index) => ({
        id:id+'-'+(index+1), name, description,
        state:{...base,seed:hash(id+'-'+index),palette,params:paramsFor(gen,values)}
      }))];
  }
  function applyPreset(state, preset) {
    if (preset.generator !== state.generator) throw new RangeError('A preset másik világhoz tartozik.');
    const params = {...state.params};
    for (const key of Object.keys(params)) {
      if (!state.locks[key]) params[key] = preset.params[key];
    }
    const updated={...state,params,seed:state.locks.seed ? state.seed : preset.seed};
    if (state.locks.palette) return updated;
    return preset.palette==='custom' ? setCustomColors(updated,colors(preset)) : setPalette(updated,preset.palette);
  }
  function serialize(state) { return JSON.stringify(validate(state), null, 2); }
  function deserialize(source) {
    if (typeof source !== 'string' || source.length > 1048576) throw new RangeError('Legfeljebb 1 MiB méretű projekt nyitható meg.');
    return validate(JSON.parse(source));
  }
  function history(initial, limit=80) {
    if (!Number.isInteger(limit) || limit < 2 || limit > 1000) throw new RangeError('Érvénytelen előzménykorlát.');
    let entries = [serialize(initial)];
    let index = 0;
    const current = () => deserialize(entries[index]);
    return {current, canUndo:()=>index>0, canRedo:()=>index+1<entries.length,
      push(state) {
        const text = serialize(state);
        if (entries[index] === text) return current();
        entries = entries.slice(0,index+1);
        entries.push(text);
        if (entries.length > limit) entries.shift();
        index = entries.length-1;
        return current();
      },
      undo() { index = Math.max(0,index-1); return current(); },
      redo() { index = Math.min(entries.length-1,index+1); return current(); },
    };
  }
  globalThis.StudioModel = Object.freeze({palettes, colorLocks:Object.freeze(COLOR_LOCKS), colors, setCustomColors, create, validate, selectGenerator, setParam, setSeed, setPalette, toggleLock, randomize, presets, applyPreset, serialize, deserialize, history, rng, paramGroup});
})();
