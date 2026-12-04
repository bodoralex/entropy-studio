/* Shared by the editor and export workers. This module has no browser dependencies. */
(() => {
  'use strict';
  const VERSION = 1;
  const RNG_VERSION = 1;
  const MAX_SEED = 0xffffffff;
  const COLOR_LOCKS = Array.from({length:5}, (_,i) => 'color-'+(i+1));
  const SYSTEM_KEYS = ['generator', 'palette', 'seed', ...COLOR_LOCKS];
  const classicPalettes = [
    ['ember', 'Copper Ember', '#100e10 #45242b #a35436 #e49b65 #ffead0'],
    ['abyss', 'Abyssal Light', '#071323 #123849 #147773 #66c9ac #dff3ca'],
    ['orchid', 'Night Orchid', '#171223 #422649 #864477 #d78da2 #fae4cd'],
    ['glacier', 'Glacier', '#0a1726 #193858 #477b9b #9ec7cf #eff7eb'],
    ['lapis', 'Lapis Lazuli', '#11162c #283968 #536cb0 #d9a64c #fff0b6'],
    ['willow', 'Willow Bark', '#131812 #303c29 #637452 #b1ae78 #f5ebc7'],
    ['sunset', 'Dusk', '#1d1630 #48315f #99526f #ea8e72 #ffdb9c'],
    ['lunar', 'Moon Dust', '#141517 #393b41 #737680 #afb0b4 #edede5'],
    ['citrus', 'Citrus Grove', '#172021 #2b4840 #678442 #c1bd58 #fff0ae'],
    ['reef', 'Coral Reef', '#121c2d #26495e #578788 #e99780 #ffe1b3'],
    ['indigo', 'Indigo Ink', '#121321 #242849 #48588b #8e9dc5 #e4dccf'],
    ['sienna', 'Fired Clay', '#1b1411 #4c322b #99604a #c39570 #f4dfb6'],
    ['cherry', 'Cherry Blossom', '#201322 #582d42 #985466 #e499a0 #ffe4d7'],
    ['neon', 'Laser Light', '#101022 #372350 #7754a1 #7fcbb1 #e7f2ab'],
    ['marine', 'Sea Glass', '#0b1821 #173947 #33736f #8bb9a5 #ece7bf'],
    ['gold', 'Gold Leaf', '#17130f #40301f #84613c #d1a459 #f6e5bb'],
  ].map(([id, name, sequence]) => ({id, name, category:'Classic', colors:sequence.split(' ')}));
  // Each family has its own saturation, lightness and hue progression.
  const paletteFamilies = [
    ['ink','Ink', [[-20,31,9],[-12,41,20],[0,59,39],[12,68,61],[31,57,87]]],
    ['paper','Pastel', [[-22,27,25],[-14,44,47],[-4,53,66],[8,60,81],[25,53,93]]],
    ['signal','Beacon', [[-36,41,8],[-22,64,24],[-3,86,49],[19,96,63],[49,87,83]]],
    ['clay','Mineral', [[22,29,11],[11,35,27],[0,44,42],[-12,42,61],[-21,46,81]]],
    ['split','Backlight', [[-22,50,12],[0,65,31],[162,54,46],[180,70,62],[202,76,85]]],
    ['night','Night', [[-20,50,5],[-9,48,13],[0,55,26],[14,66,47],[41,76,71]]],
    ['print','Print', [[-22,18,14],[146,39,30],[168,36,47],[-8,60,63],[11,48,90]]],
    ['dust','Powder Pigment', [[35,13,16],[22,20,29],[0,27,45],[-19,27,65],[-31,36,84]]],
  ];
  const paletteHues = ['Crimson','Copper','Gold','Citrine','Moss','Fern','Jade','Lagoon','Cobalt','Indigo','Iris','Mauve'];
  function hslHex(h,s,l) {
    const light=l/100, chroma=(1-Math.abs(2*light-1))*s/100;
    const channel = n => {
      const k=((n+h/30)%12+12)%12;
      return Math.round(255*(light-chroma/2*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0');
    };
    return '#'+channel(0)+channel(8)+channel(4);
  }
  const outrunPalettes=[
    ['outrun-sunset','Neon Dusk','#100b29 #492464 #fc428a #38d8ed #ffd16b'],
    ['outrun-miami','Miami Turquoise','#130d2d #512963 #fa668e #6dfde0 #ffe898'],
    ['outrun-midnight','Midnight Road','#070a20 #252458 #9d54ed #39bcff #edcdff'],
  ].map(([id,name,stops])=>({id,name,category:'Synthwave',colors:stops.split(' ')}));
  const studioPalettes = [
    ['Darkroom','cyanotype','Cyanotype Wash','#081630 #123c70 #317bb2 #9fc2cd #f7edd4'],
    ['Darkroom','selenium','Selenium Print','#15151b #3c3742 #786c79 #bcaeb2 #f6f1e7'],
    ['Darkroom','sepia','Sepia Contact','#201819 #513629 #9f7047 #d7b783 #fff0cf'],
    ['Darkroom','silver','Silver Gelatin','#080d12 #273544 #657582 #a9b5b4 #f6f8ee'],
    ['Darkroom','safelight','Safelight','#13090f #480f1c #921f28 #e55031 #ffc183'],
    ['Ceramic','celadon','Celadon Crackle','#1e2827 #3c5550 #78998a #bbd0b1 #eeeeda'],
    ['Ceramic','raku','Raku Copper','#181920 #344048 #85634b #ce813f #c3ded0'],
    ['Ceramic','cobalt','Cobalt Porcelain','#111935 #203c81 #426bb2 #b2c9dc #fff9e9'],
    ['Ceramic','shino','Shino Glaze','#29201e #714334 #c77b4c #dfb69a #fff2dd'],
    ['Ceramic','tenmoku','Tenmoku Gold','#121315 #27201c #593b27 #a76e36 #efc665'],
    ['Bioluminescence','comb-jelly','Comb Jelly','#080d27 #253a77 #a357cb #5ce5d2 #fff6cf'],
    ['Bioluminescence','sea-spark','Sea Spark','#041820 #063e46 #008e94 #4df3c4 #d8fff1'],
    ['Bioluminescence','firefly','Firefly Meadow','#0d1720 #253b35 #627841 #c4e85c #fff4a8'],
    ['Bioluminescence','ghost-fungus','Ghost Fungus','#181126 #39314e #547575 #9cc9aa #e9f8c7'],
    ['Bioluminescence','lanternfish','Lanternfish','#050e24 #19395b #4d5488 #df6e88 #ffcf95'],
  ].map(([category,id,name,stops]) => ({category,id:'study-'+id,name,colors:stops.split(' ')}));
  const palettes = Object.freeze([...classicPalettes,...paletteFamilies.flatMap(([id,category,stops]) =>
    paletteHues.map((hue,index) => ({id:id+'-'+index,name:category+' · '+hue,category,
      colors:stops.map(([offset,s,l])=>hslHex(30*index+offset,s,l))}))),
    ...outrunPalettes,...studioPalettes
  ].map(entry=>Object.freeze({...entry,colors:Object.freeze(entry.colors)})));
  function generator(id) {
    const result = globalThis.EntropyGenerators.find(entry => entry.id === id);
    if (!result) throw new RangeError('Unknown generator.');
    return result;
  }
  function object(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }
  function uint(value) {
    if (!Number.isInteger(value) || value < 0 || value > MAX_SEED) throw new RangeError('The seed must be an integer between 0 and 4294967295.');
    return value;
  }
  function snap(value, spec) {
    if (!Number.isFinite(value)) throw new TypeError('A finite number is required.');
    const within = Math.min(spec.max, Math.max(spec.min, value));
    const quantized = spec.min + Math.round((within - spec.min) / spec.step) * spec.step;
    return Number(Math.max(spec.min, Math.min(spec.max, quantized)).toFixed(10));
  }
  function paramsFor(gen, values, strict = false) {
    if (!object(values)) throw new TypeError('Invalid parameter list.');
    const params = {};
    for (const spec of gen.params) {
      const value = Object.hasOwn(values, spec.key) ? values[spec.key] : spec.value;
      if (strict && (value < spec.min || value > spec.max)) throw new RangeError('Parameter outside its allowed range.');
      params[spec.key] = snap(value, spec);
    }
    return params;
  }
  function keysFor(gen) { return [...SYSTEM_KEYS, ...gen.params.map(p => p.key)]; }
  function locksFor(gen, values) {
    if (!object(values)) throw new TypeError('Invalid lock list.');
    const result = {};
    for (const key of keysFor(gen)) {
      if (!Object.hasOwn(values, key)) continue;
      if (typeof values[key] !== 'boolean') throw new TypeError('Invalid lock value.');
      if (values[key]) result[key] = true;
    }
    return result;
  }
  function validateColors(values) {
    if (!Array.isArray(values) || values.length !== 5 || !Array.from(values).every(v => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v))) throw new TypeError('Five six-digit hex colors are required.');
    return values.map(v=>v.toLowerCase());
  }
  function colors(state) {
    if (state.palette === 'custom') return validateColors(state.customColors);
    const palette = palettes.find(p => p.id === state.palette);
    if (!palette) throw new RangeError('Unknown palette.');
    return [...palette.colors];
  }
  function mergeColorLocks(state, incoming) {
    if (!COLOR_LOCKS.some(key=>state.locks[key])) return incoming;
    const retained = colors(state);
    return incoming.map((color,i)=>state.locks[COLOR_LOCKS[i]] ? retained[i] : color);
  }
  function validateNames(names) {
    if (!Array.isArray(names) || names.length !== 5 ||
        !Array.from(names).every(name=>typeof name === 'string' && name.length <= 80 && !/[\u0000-\u001f\u007f]/.test(name)))
      throw new TypeError('Expected five single-line swatch names of up to 80 characters.');
    return [...names];
  }
  function withNames(state, candidate, incomingNames) {
    const before = colors(state), after = colors(candidate);
    const names = after.map((color,i)=>{
      if (incomingNames && !state.locks[COLOR_LOCKS[i]]) return incomingNames[i];
      return color === before[i] ? state.colorNames?.[i] ?? '' : '';
    });
    if (names.some(Boolean)) candidate.colorNames = names;
    else delete candidate.colorNames;
    return candidate;
  }
  function setCustomColors(state, values, names) {
    const incoming = validateColors(values), merged = mergeColorLocks(state,incoming);
    const prior = colors(state);
    const keepPalette = merged.every((color,i)=>color===prior[i]) && COLOR_LOCKS.some(key=>state.locks[key]);
    if (keepPalette && names === undefined) return state;
    const candidate = keepPalette ? {...state} : {...state,palette:'custom',customColors:merged};
    return withNames(state,candidate,names === undefined ? undefined : validateNames(names));
  }
  function setColorNames(state,names) {
    return withNames(state,{...state},validateNames(names));
  }
  function ensurePalette(id, customColors) {
    if (id === 'custom') { validateColors(customColors); return id; }
    if (!palettes.some(palette => palette.id === id)) throw new RangeError('Unknown palette.');
    return id;
  }
  function create(id) {
    const initial = id ?? (globalThis.EntropyGenerators.some(g => g.id === 'silk') ? 'silk' : globalThis.EntropyGenerators[0]?.id);
    const gen = generator(initial);
    return {version:VERSION, rngVersion:RNG_VERSION, generator:gen.id, seed:71519, palette:gen.defaultPalette ?? 'ember', params:paramsFor(gen, {}), locks:{}, sequence:0, memory:{}};
  }
  function validate(raw) {
    if (!object(raw)) throw new TypeError('Invalid project file.');
    if (raw.version === 0) raw = {...raw, version:1, generator:raw.generator ?? raw.world, params:raw.params ?? raw.settings ?? {}, locks:raw.locks ?? {}};
    if (raw.version !== VERSION) throw new RangeError('Unsupported project version.');
    if (raw.rngVersion !== undefined && raw.rngVersion !== RNG_VERSION) throw new RangeError('Unsupported random source version.');
    const gen = generator(raw.generator);
    const result = {...create(gen.id), seed:uint(raw.seed), palette:ensurePalette(raw.palette, raw.customColors), params:paramsFor(gen, raw.params, true),
      locks:locksFor(gen, raw.locks ?? {}), sequence:uint(raw.sequence ?? 0)};
    if (raw.customColors !== undefined) result.customColors = validateColors(raw.customColors);
    if (raw.colorNames !== undefined) result.colorNames = validateNames(raw.colorNames);
    const memory = raw.memory ?? {};
    if (!object(memory)) throw new TypeError('Invalid generator history list.');
    for (const entry of globalThis.EntropyGenerators) {
      if (entry.id === gen.id || !Object.hasOwn(memory, entry.id)) continue;
      const snapshot = memory[entry.id];
      if (!object(snapshot)) throw new TypeError('Invalid generator history entry.');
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
    if (!keysFor(generator(state.generator)).includes(key)) throw new RangeError('Unknown lock.');
    const locks = {...state.locks};
    if (locks[key]) delete locks[key]; else locks[key] = true;
    return {...state, locks};
  }
  function setParam(state, key, value) {
    const spec = generator(state.generator).params.find(p => p.key === key);
    if (!spec) throw new RangeError('Unknown parameter.');
    return {...state, params:{...state.params, [key]:snap(value, spec)}};
  }
  const setSeed = (state, seed) => ({...state, seed:uint(seed)});
  function setPalette(state, id) {
    const candidate={...state,palette:ensurePalette(id,state.customColors)};
    if (!COLOR_LOCKS.some(key=>state.locks[key])) return withNames(state,candidate);
    const incoming=colors(candidate), merged=mergeColorLocks(state,incoming);
    if (merged.every((color,i)=>color===incoming[i])) return withNames(state,candidate);
    return setCustomColors(state,incoming);
  }
  function rng(seed, version=RNG_VERSION) {
    if (version !== RNG_VERSION) throw new RangeError('Unsupported random source version.');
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
    if (!['all','colors','generator','composition','geometry','texture','variation'].includes(scope)) throw new RangeError('Unknown variation mode.');
    if (!Number.isFinite(strength) || strength < 0 || strength > 1) throw new RangeError('Variation strength must be between 0 and 1.');
    if (strength === 0) return state;
    const random = rng(hash([state.seed,nonce === undefined ? state.sequence : uint(nonce),scope,state.generator].join('|')),state.rngVersion);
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
      ['Miami Grid','outrun-miami',{horizon:.68,sun:.17,glow:.93,grid:.22,palms:1},'A turquoise grid, golden sun and silhouettes of coastal palms.'],
      ['Midnight Highway','outrun-midnight',{horizon:.46,sun:.105,glow:.45,grid:.51,road:.80,palms:0},'Violet moonlight over a wide highway with dashed lane markings.']
    ],
    "rossler-coil": [["Copper Spiral","ember",{zoom:.87,drive:5.48},"A close view of tilted spiral turns."],["Cold Loop","glacier",{zoom:1,drive:6.11,samples:77000},"A denser orbit with stronger damping."]],
    "henon-fold": [["Fine Fold","lapis",{zoom:.98,fold:1.39,ink:2},"A thin line follows the chaotic orbit."],["Velvet Arc","orchid",{zoom:1.28,fold:1.33,ink:9},"Soft, thickened branches seen up close."]],
    "ikeda-knot": [["Cavity Light","abyss",{zoom:1.02,drive:.87,samples:61000},"A spreading knot with weaker feedback."],["Laser Path","neon",{zoom:1.1,drive:.9,samples:94000},"A dense resonator orbit in bright colors."]],
    "dejong-smoke": [["Gentle Current","lunar",{zoom:.86,twist:1.72,samples:61000},"Misty orbit densities in silver gray."],["Parting Smoke","cherry",{zoom:1.23,twist:2.08,samples:87000},"A close view of orbit branches with stronger torsion."]],
    "turing-activator": [["Striped Skin","reef",{zoom:.87,steps:410,gain:.81},"A continuous, high-contrast pattern."],["Fine Speckles","willow",{zoom:.69,steps:480,gain:.71},"A smaller skin pattern with gentler activation."]],
    "brusselator-cells": [["Cell Division","orchid",{zoom:.91,steps:530,feed:1.98},"Mature autocatalytic cells."],["Emerging Cells","marine",{zoom:1.32,steps:260,feed:1.86},"A magnified view of an early growth stage."]],
    "excitable-waves": [["Breaking Wave","lapis",{zoom:.81,steps:70,recovery:.42},"Dense, short-lived wavefronts."],["Aftershock","sunset",{zoom:1.25,steps:120,recovery:.24},"Wide, warm bands trace the slow variable."]],
    "snowflake-front": [["Ice Star","glacier",{zoom:1.23,steps:50,branch:.41},"Narrow, pronounced crystal axes."],["Dense Frost","marine",{zoom:.86,steps:80,branch:.75},"An ice front covered with bushy side branches."]],
    "faceted-nucleation": [["Pyrite Section","gold",{scale:2.1,facets:4},"Angular grains in gold tones."],["Crushed Calcite","glacier",{scale:3.7,facets:9},"Many small seeds with fine facets."]],
    "dendritic-front": [["Copper Skeleton","ember",{zoom:1.36,steps:70,bias:.58},"A close view of narrow branches."],["Silver Branch","lunar",{zoom:.91,steps:90,bias:.8},"Growth strongly favors the main axes."]],
    "airy-aperture": [["Clear Aperture","glacier",{density:8,obstruction:0},"A bright central peak from an unobstructed circular aperture."],["Ring Mirror","indigo",{density:12,obstruction:.68},"Central obstruction produces stronger rings."]],
    "newton-basins": [["Porcelain Junction","glacier",{relaxation:.8,zoom:2.65},"Slow convergence draws pale terraces around the three-way junction."],["Ember Archipelago","ember",{relaxation:1.55,zoom:.85},"Long steps scatter warm islands along the basin boundaries."]],
    "apollonian-medallion": [["Gilded Orrery","gold",{balance:.36,depth:5,engraving:6},"Fine concentric gold scales fill the smallest gaps."],["Glacial Seals","glacier",{balance:.69,depth:2,engraving:1},"An asymmetric field of pale seals with single engraved rims."]],
    "burning-ship": [["Copper Drydock","sienna",{zoom:.78,bands:.18},"A broad hull surrounded by widely spaced copper contours."],["Signal Masts","glacier",{zoom:5.2,bands:.56},"Dense silver contours pick out towers near the bow."]],
    "newton-film": [["Glass Contact","marine",{density:8,tilt:.09},"Nearly concentric bands of reflected light."],["Tilted Film","sunset",{density:17,tilt:.75},"Dense, offset thin-film fringes."]],
    "talbot-grating": [["Near Projection","lunar",{density:8,distance:.26},"An early high-contrast grating projection."],["Self-Image Field","lapis",{density:13,distance:1.15},"A finer grating imaged on a more distant plane."]],
    "moire-zone": [["Twin Focus","orchid",{density:10,offset:.12},"Slow beats from closely spaced plates."],["Offset Optics","neon",{density:17,offset:.5},"A larger separation between centers packs the bands more closely."]],
    "polarized-stress": [["Glass Bridge","glacier",{density:8,load:.36},"Halos around closely spaced load points."],["Loaded Plate","sunset",{density:15,load:.77},"Widely separated stress fields."]],
    "mycelial-flow": [["Fine Mycelium","willow",{zoom:.91,flow:2.2,trails:900},"Fewer threads travel together for longer stretches."],["Running Threads","abyss",{zoom:1.13,flow:4.7,trails:2200},"Dense trails cluster into small eddies."]],
    "leaf-venation": [["Pressed Leaf","willow",{density:7,warp:.2},"Sparse, nearly straight lateral veins."],["Glass Veins","reef",{density:12,warp:1.23},"A dense, curving vein network."]],
    "cell-membranes": [["Tissue Section","cherry",{scale:2.4,warp:.79},"Large cells with wavy walls."],["Membrane Tissue","marine",{scale:4.8,warp:.17},"Small, more regularly spaced cells."]],
    "lichen-colonies": [["Colony Edge","sienna",{scale:3.1,coverage:.56},"Separate patches with thick rims."],["Mossy Bark","willow",{scale:5.7,coverage:.43},"Small, interconnected colonies."]],
    "siphonophore": [["Deep-Sea Colony","abyss",{density:8,warp:.91},"Slowly repeating, curved translucent chambers."],["Luminous Chain","neon",{density:14,warp:.35},"A denser chain of chambers with small deflections."]],
    "silk": [["Copper Pleat","ember",{"threads":172.0,"fold":1.86,"spread":84.0},"Copper threads gather in narrow bundles."],["Water Mirror","marine",{"threads":96.0,"fold":0.76,"spread":168.0},"Broad, shallow waves in marine tones."]],
    "guilloche-lines": [["Banknote Engraving","willow",{"petals":19.0,"layers":98.0},"A dense, fine-lined rosette in olive green."],["Five Lobes","gold",{"petals":5.0,"layers":39.0},"Five clearly defined branches of gold thread."]],
    "sunflower-disc": [["Golden Seeds","gold",{"count":2300.0,"angle":137.51},"A densely and evenly dotted golden-angle seed head."],["Spoked Seed Head","willow",{"count":940.0,"angle":138.5},"A shift from the golden angle groups seeds into spokes."]],
    "truchet-arcs": [["Blue Metro","lapis",{"tiles":17.0,"bands":3.0},"Thin arcs in small cells."],["Porcelain Path","glacier",{"tiles":6.0,"bands":8.0},"A few tiles with thick parallel arcs."]],
    "moire-plates": [["Twin Moons","lunar",{"rings":66.0,"offset":206.0},"Silver rings around two distant centers."],["Convergence","orchid",{"rings":138.0,"offset":67.0},"Closely spaced centers produce a dense plate pattern."]],
    "harmonograph-damped": [["Third","indigo",{"ratio":1.503,"damping":0.006},"A near 3:2 frequency ratio draws a slowly drifting triple loop."],["Damping","ember",{"ratio":2.57,"damping":0.022},"Small inner loops close more rapidly."]],
    "packing-discs": [["Bubble Reef","reef",{"attempts":3650.0,"cap":82.0},"Tiny islands nestle between large discs."],["Seed Store","willow",{"attempts":2800.0,"cap":29.0},"Dense green discs of similar sizes."]],
    "division-print": [["Type Blocks","lunar",{"levels":5.0,"gap":13.0},"Wide gaps divide a few large rectangles."],["Fired Mosaic","sienna",{"levels":9.0,"gap":3.0},"Deep recursion with fine terracotta joints."]],
    "branch-crown": [["Wind Tree","willow",{"depth":11.0,"angle":0.31},"Narrow, upward-reaching branches."],["Coral Tree","reef",{"depth":9.0,"angle":0.91},"Spreading branches in coral red."]],
    "dragon-fold": [["Paper Dragon","lunar",{"order":9.0,"width":0.81},"Fewer folds make each turn easy to follow."],["Ember Maze","ember",{"order":14.0,"width":0.4},"A fine angular path with deep recursion."]],
    "rose-window": [["Light Gate","gold",{"points":720.0,"factor":3.0},"A threefold mapping produces bright inner arcs."],["Cathedral","orchid",{"points":560.0,"factor":16.0},"A window pattern with many small cusps."]],
    "hilbert-track": [["Printed Circuit","willow",{"order":6.0,"weight":0.32},"A thin, tightly wound line forms one continuous path."],["Step Drawing","sienna",{"order":3.0,"weight":0.8},"A bold first-order path that is easy to trace."]],
    "pendant-orbits": [["Short Orbits","glacier",{"orbits":18.0,"ecc":0.19},"A few nearly circular orbits."],["Comet Swarm","gold",{"orbits":74.0,"ecc":0.77},"A dense fan of elongated ellipses."]],
    "clifford-cloud": [["Magnetic Dust","indigo",{"samples":86000.0,"curl":1.69},"A densely sampled chaotic trajectory."],["Dust Layer","sienna",{"samples":33000.0,"curl":1.34},"A sparse brown point cloud."]],
    "lorenz-ribbon": [["Twin Vortex","abyss",{"rho":29.0,"time":11900.0},"Repeated turns trace the outline of both vortices."],["Flight Path","gold",{"rho":34.0,"time":4100.0},"A shorter trajectory with stronger forcing."]],
    "fern-ifs": [["Pressed Fern","willow",{"samples":79000.0,"slope":0.035},"Small, sharply defined leaflets."],["Frost Fern","glacier",{"samples":45000.0,"slope":-0.05},"A cool-toned print that bends in the opposite direction."]],
    "wavefront-score": [["Desert Score","sienna",{"rows":75.0,"peaks":3.0},"Occasional peaks rise above closely spaced lines."],["Aurora","abyss",{"rows":37.0,"peaks":9.0},"Many wave packets in loose green bands."]],
    "braided-stream": [["River Delta","marine",{"lanes":21.0,"meander":2.6},"A sweeping channel splits into many branches."],["Narrow Current","ember",{"lanes":7.0,"meander":0.9},"A few copper streams meander gently."]],
    "contour-mesh": [["Land Survey","lunar",{"grid":31.0,"relief":127.0},"Steep relief on a moderately dense grid."],["Silk Hill","willow",{"grid":72.0,"relief":62.0},"A soft surface with a fine grid."]],
    "aperture-weave": [["Linen Weave","sienna",{"spacing":19.0,"repeat":3.0},"A fine textile rhythm in warm tones."],["Indigo Basket","indigo",{"spacing":43.0,"repeat":7.0},"Broad strands cross at long intervals."]],
    "stars-depth": [["Hyperspace","glacier",{"stars":2900.0,"trail":0.38},"Long, bright star trails."],["Messier Field","indigo",{"stars":2150.0,"trail":0.035},"Fine star points with short perspective trails."]],
    "magnet-stream": [["Iron Core","lunar",{"flux":95.0,"sep":142.0},"Field lines concentrate between closely spaced poles."],["Polar Bridge","abyss",{"flux":32.0,"sep":315.0},"Wide arcs connect distant poles."]],
    "dla-crystal": [["Frost Flower","glacier",{"walkers":860.0,"drift":0.3},"A bright dendrite grown from many random steps."],["Copper Sediment","ember",{"walkers":350.0,"drift":0.73},"Fewer grains with a strong directional drift."]],
    "radial-loom": [["Sun Disc","gold",{"layers":42.0,"breaks":5.0},"Long golden arcs in concentric layers."],["Color Code Wheel","reef",{"layers":21.0,"breaks":19.0},"Widely spaced layers of short colored segments."]],
    "veined-marble": [["Green Onyx","marine",{"scale":3.1,"warp":1.57},"Cool mineral veins with tight twists."],["Warm Calcite","sienna",{"scale":1.55,"warp":0.71},"Wide, gently curving rock bands."]],
    "contour-islands": [["Tide Map","marine",{"scale":1.65,"density":16.0},"Tight contour lines surround broad coastal forms."],["Mountain Range","willow",{"scale":4.3,"density":7.0},"Many small peaks with widely spaced contours."]],
    "timber-rings": [["Cut Cedar","sienna",{"density":14.0,"warp":0.54},"Dense growth rings on a gently rippling section."],["Driftwood","lunar",{"density":7.0,"warp":1.48},"Strongly folded grain in silver gray."]],
    "dune-light": [["Saharan Morning","gold",{"scale":2.05,"warp":0.56},"Broad sand ridges in warm light."],["Wind Furrows","sienna",{"scale":5.8,"warp":1.12},"Closely spaced ridges shaped by the wind."]],
    "folded-silk": [["Night Velvet","orchid",{"scale":1.95,"warp":1.35},"Large folds in deep purple."],["Icy Pleats","glacier",{"scale":4.15,"warp":0.75},"Dense, angular folds in silver blue."]],
    "fresnel-basin": [["Close Tuning","indigo",{"density":18.0,"distance":0.28},"Dense waves from closely spaced sources."],["Wave Meeting","reef",{"density":11.0,"distance":1.16},"Broad wave bands from distant focal points."]],
    "chladni-plate": [["Sand Drawing","gold",{"density":4.0,"width":0.09},"Thin nodal lines at lower vibration modes."],["Blue Membrane","glacier",{"density":9.0,"width":0.24},"Higher vibration modes in wide, bright bands."]],
    "polar-lace": [["Meridian","gold",{"density":6.0,"twist":0.44},"A six-sector radial pattern with little distortion."],["Reverse Twist","orchid",{"density":14.0,"twist":-2.83},"Many lace sectors twist in the opposite direction."]],
    "metaball-lagoon": [["Oxbow","marine",{"density":5,"radius":0.24},"A few green pools flow into each other."],["Mercury Drops","lunar",{"density":12,"radius":0.12},"Many small metallic islands with sharp contours."]],
    "glass-cells": [["Amber Glass","gold",{"scale":2.0,"width":0.22},"Large amber panes with thick edges."],["Sea Mosaic","marine",{"scale":6.7,"width":0.09},"A fine lead lattice around small, cool-colored panes."]],
    "halftone-screen": [["Newsprint","lunar",{"density":25.0,"scale":3.35},"A dense gray halftone screen."],["Raster Poster","cherry",{"density":8.0,"scale":1.35},"Large magenta printing dots."]],
    "caustic-network": [["Pool Floor","marine",{"scale":2.8,"width":0.09},"Thin turquoise caustics cross a broad surface."],["Glowing Net","ember",{"scale":5.25,"width":0.22},"Many broad bands of glowing light."]],
    "gabor-weave": [["Magnetic Film","lunar",{"scale":4.0,"density":5.0},"Small local wave packets in black and white."],["Silk Ribbon","orchid",{"scale":1.75,"density":2.0},"Broad wave bands change direction slowly."]],
    "saddle-grid": [["Golden Saddle","gold",{"scale":2.45,"width":0.11},"Sparse hyperbolas drawn in fine gold lines."],["Spatial Grid","indigo",{"scale":7.1,"width":0.28},"A dense saddle field in deep indigo."]],
    "spiral-galaxy": [["Two-Arm Nebula","indigo",{"density":2.0,"twist":3.12},"Two large spiral arms wrap around the core."],["Copper Galaxy","ember",{"density":5.0,"twist":5.45},"Many curled arms in warm stardust."]],
    "egg-carton": [["Embossed Print","sienna",{"scale":1.7,"height":3.9},"A few tall hills in strong side light."],["Corrugated Sheet","glacier",{"scale":4.5,"height":1.35},"A fine metallic wave relief."]],
    "quasicrystal": [["Fivefold Diffraction","lapis",{"density":5.0,"scale":3.4},"Gold and blue interference along five wave axes."],["Eleven Axes","neon",{"density":11.0,"scale":6.2},"Fine multiple symmetries in neon light."]],
    "mandelbrot-coast": [["Cardioid Coast","indigo",{"zoom":0.82,"bands":0.19},"A wide view with gently spaced color bands."],["Coastal Folds","gold",{"zoom":1.6,"bands":0.37},"More frequent color changes closer to the cardioid."]],
    "julia-filaments": [["Porcelain Island","glacier",{"real":-0.82,"imag":0.16},"Loose icy filaments on the complex plane."],["Mauve Mist","orchid",{"real":-0.61,"imag":0.36},"Warmer filaments from a different complex constant."]],
    "gray-scott": [["Coral Colony","reef",{"morphology":0.12,"steps":730,"scale":0.75},"Interlocking channels in turquoise and coral."],["Cell Islands","orchid",{"morphology":0.97,"steps":940,"scale":1.65},"A dense, mature island pattern in mauve."]],
    "moire-grid": [["Brass Screen","gold",{"density":18,"angle":4},"A dense gold grid with broad beat fields."],["Neon Printing Plate","neon",{"density":9,"angle":17},"Wider line spacing and more closely repeating bright spots."]],
    "orbit-trap": [["Coral Courtyard","reef",{"radius":.31,"straightness":0,"zoom":1.31},"Coral filaments emerge from a circular trap."],["Indigo Horizon","indigo",{"radius":.52,"straightness":1,"zoom":.94},"A straight trap with dense lines and an open background."]],
    "inversion-garden": [["Glass Flower","reef",{"density":4.0,"offset":0.74},"Loose floral networks with few mirror folds."],["Mirror Chamber","glacier",{"density":8.0,"offset":1.14},"Repeated inversion produces dense blue discs."]],
  };
  function presets(id) {
    const gen = generator(id);
    const base = create(id);
    const recipes = studies[id] ?? [
      ['Cool Tones','glacier',{},'The default generator form in a cool palette.'],
      ['Intaglio','indigo',{},'The default generator form in an indigo palette.'],
    ];
    return [{id:id+'-alap',name:gen.defaultPresetName ?? gen.name+' · Original study',description:gen.description ?? gen.name,state:base},
      ...recipes.map(([name,palette,values,description],index) => ({
        id:id+'-'+(index+1), name, description,
        state:{...base,seed:hash(id+'-'+index),palette,params:paramsFor(gen,values)}
      }))];
  }
  function applyPreset(state, preset) {
    if (preset.generator !== state.generator) throw new RangeError('This preset belongs to another world.');
    const params = {...state.params};
    for (const key of Object.keys(params)) {
      if (!state.locks[key]) params[key] = preset.params[key];
    }
    const updated={...state,params,seed:state.locks.seed ? state.seed : preset.seed};
    if (state.locks.palette) return updated;
    return preset.palette==='custom' ? setCustomColors(updated,colors(preset),preset.colorNames) : setPalette(updated,preset.palette);
  }
  function serialize(state) { return JSON.stringify(validate(state), null, 2); }
  function deserialize(source) {
    if (typeof source !== 'string' || source.length > 1048576) throw new RangeError('Projects must be 1 MiB or smaller.');
    return validate(JSON.parse(source));
  }
  function history(initial, limit=80) {
    if (!Number.isInteger(limit) || limit < 2 || limit > 1000) throw new RangeError('Invalid history limit.');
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
  globalThis.StudioModel = Object.freeze({palettes, colorLocks:Object.freeze(COLOR_LOCKS), colors, setCustomColors, setColorNames, create, validate, selectGenerator, setParam, setSeed, setPalette, toggleLock, randomize, presets, applyPreset, serialize, deserialize, history, rng, paramGroup});
})();
