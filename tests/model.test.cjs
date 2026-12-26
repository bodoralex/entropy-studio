'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const parameter = (key, min=0, max=1, step=0.01) => ({key,min,max,step,value:(min+max)/2});
globalThis.EntropyGenerators = [
  {id:'silk',name:'Silk Stream',params:[parameter('width'), parameter('twist'),parameter('phase')]},
  {id:'grid',name:'Rács',params:[parameter('width',0,2,0.25),parameter('height')]},
  {id:'spiral',name:'Spirál',params:[parameter('turns',1,21,1)]},
];
require('../src/model.js');
const M = StudioModel;
test('all built-in defaults, recipes, and palettes can round-trip', () => {
  for (const g of EntropyGenerators) {
    const outputs = new Set();
    for (const p of M.presets(g.id)) {
      outputs.add(M.serialize(p.state));
      assert.deepEqual(M.deserialize(M.serialize(p.state)),p.state);
    }
    assert.equal(outputs.size,g.id==='silk'?4:3);
  }
  for(const p of M.palettes) assert.equal(M.colors(M.setPalette(M.create(),p.id)).length,5);
});
test('same snapshot and nonce produce identical scoped draws without mutation', () => {
  const state=M.create();
  const saved=M.serialize(state);
  for(const scope of ['all','colors','geometry','composition','texture','generator','variation']) {
    assert.deepEqual(M.randomize(state,scope,0.63,42),M.randomize(state,scope,0.63,42));
    assert.deepEqual(M.randomize(state,scope,0),state);
  }
  assert.equal(M.serialize(state),saved);
});
test('presets keep pinned controls and workspace history while changing unlocked values', () => {
  const savedGrid = M.setParam(M.create('grid'),'height',0.71);
  let state = M.selectGenerator(savedGrid,'silk');
  state = M.randomize(state,'variation');
  state = M.setSeed(M.setParam(M.setParam(state,'width',0.3),'twist',0.8),32);
  state = M.setCustomColors(state,['#113355','#445566','#558877','#88aa99','#ffffdd']);
  for (const key of ['generator','seed','palette','width']) state = M.toggleLock(state,key);
  const original = M.serialize(state);
  const preset = M.presets('silk')[1].state;
  const applied = M.applyPreset(state,preset);
  assert.equal(applied.seed,32);
  assert.equal(applied.palette,'custom');
  assert.deepEqual(M.colors(applied),M.colors(state));
  assert.equal(applied.params.width,0.3);
  assert.equal(applied.params.twist,preset.params.twist);
  assert.deepEqual(applied.locks,state.locks);
  assert.equal(applied.sequence,state.sequence);
  assert.equal(M.selectGenerator(applied,'grid').params.height,0.71);
  assert.equal(M.serialize(state),original);
  assert.deepEqual(M.applyPreset(M.create('silk'),preset),preset);
  assert.throws(()=>M.applyPreset(state,M.presets('grid')[0].state),/another world/);
});
test('switches preserve stored parameter banks across serialization',()=>{
  let state=M.toggleLock(M.setParam(M.create(),'twist',0.79),'twist');
  state=M.selectGenerator(state,'spiral');
  state=M.selectGenerator(M.deserialize(M.serialize(state)),'silk');
  assert.equal(state.params.twist,0.79); assert.equal(state.locks.twist,true);
});
test('incompatible generators are excluded for pinned numeric parameters',()=>{
  let state=M.toggleLock(M.setParam(M.create(),'width',0.63),'width');
  for(let i=0;i<100;i++){
    state=M.randomize(state,'all'); assert.equal(state.generator,'silk'); assert.equal(state.params.width,0.63);
  }
  state=M.setParam(state,'width',0.5);
  state=M.randomize(state,'generator'); assert.equal(state.generator,'grid'); assert.equal(state.params.width,0.5); assert.equal(state.locks.width,true);
});
test('full locking preserves all visible controls through replay',()=>{
  let state=M.create();
  for(const key of ['generator','palette','seed',...Object.keys(state.params)]) state=M.toggleLock(state,key);
  const original=state;
  for(let i=0;i<500;i++) state=M.validate(M.randomize(state,'all'));
  assert.deepEqual({...state,sequence:original.sequence},original);
});
test('partial scopes modify only their assigned controls',()=>{
  const state=M.create();
  const palette=M.randomize(state,'colors');
  assert.notEqual(palette.palette,state.palette);
  assert.deepEqual(palette.params,state.params); assert.equal(palette.seed,state.seed);
  const variation=M.randomize(state,'variation');
  assert.equal(variation.palette,state.palette); assert.equal(variation.seed,state.seed); assert.equal(variation.generator,state.generator);
  for(const [scope,allowed] of [['texture','width'],['composition','phase'],['geometry','twist']]){
    const next=M.randomize(state,scope,1,1);
    for(const key in state.params) if(key!==allowed) assert.equal(next.params[key],state.params[key]);
  }
});
test('import handles legacy schema, malformed numeric data, unknown versions and hostile keys',()=>{
  const base=M.create();
  assert.deepEqual(M.validate({...base,version:0,world:base.generator,settings:base.params,generator:undefined,params:undefined}),base);
  for(const invalid of [{version:42},{seed:2.4},{seed:-1},{params:{width:Infinity}},{params:{width:'0.3'}},{params:{width:2}},{generator:'constructor'},{palette:'unknown'},{locks:{width:'true'}},{memory:[]}]) {
    assert.throws(()=>M.validate({...base,...invalid}));
  }
  const odd=M.deserialize(JSON.stringify(base).replace('"params":{','"params":{"__proto__":{"bad":true},"constructor":42,'));
  assert.deepEqual(odd,base); assert.equal({}.bad, undefined);
  assert.throws(()=>M.deserialize(' '.repeat(1048577)));
});
test('5000 seeded transitions survive parameter fuzzing and import',()=>{
  let state=M.create();
  const rng=M.rng(2026);
  for(let i=0;i<5000;i++){
    const spec=EntropyGenerators.find(g=>g.id===state.generator).params[0];
    state=M.setParam(state,spec.key,(rng()-0.5)*4);
    state=M.randomize(state,'all',rng(),i);
    assert.deepEqual(M.validate(state),state);
  }
});
test('bounded undo/redo isolates snapshots and truncates branches',()=>{
  const h=M.history(M.create(),3);
  for (const seed of [1,2,3]) h.push(M.setSeed(h.current(),seed));
  assert.equal(h.undo().seed,2); assert.equal(h.undo().seed,1); assert.equal(h.canUndo(),false);
  assert.equal(h.redo().seed,2); h.push(M.setSeed(h.current(),7)); assert.equal(h.canRedo(),false);
  h.current().params.twist=55; assert.notEqual(h.current().params.twist,55);
});
test('custom palettes are validated, locked, serialized, and reselectable',()=>{
  const colors=['#113355','#445566','#558877','#88AA99','#ffffdd'];
  let s=M.setCustomColors(M.create(),colors);
  assert.deepEqual(M.colors(s),colors.map(c=>c.toLowerCase()));
  s=M.toggleLock(s,'palette');
  assert.deepEqual(M.colors(M.randomize(s)),M.colors(s));
  assert.deepEqual(M.deserialize(M.serialize(s)),s);
  assert.deepEqual(M.colors(M.setPalette(M.setPalette(s,'ember'),'custom')),M.colors(s));
  assert.throws(()=>M.setCustomColors(s,Array(5)));
  assert.throws(()=>M.validate({...s,customColors:undefined}));
});

test('five-slot locks preserve selected colors across palette changes, presets, randomization and migration', () => {
  const m=StudioModel;
  assert.ok(m.palettes.length>=100);
  assert.equal(new Set(m.palettes.map(p=>p.id)).size,m.palettes.length);
  assert.equal(new Set(m.palettes.map(p=>p.colors.join())).size,m.palettes.length);
  let base=m.create();
  base=m.toggleLock(m.toggleLock(base,'color-1'),'color-4');
  const original=m.colors(base);
  const custom=['#000010','#101020','#202030','#303040','#404050'];
  const result=m.setCustomColors(base,custom);
  assert.deepEqual(m.colors(result),[original[0],custom[1],custom[2],original[3],custom[4]]);
  const nextId=m.palettes.find(p=>p.id==='ink-8').id;
  const preset={...m.create(),palette:nextId};
  for (const changed of [m.setPalette(base,nextId),m.applyPreset(base,preset),m.randomize(base,'colors',1,442)]) {
    const colors=m.colors(changed);
    assert.equal(colors[0],original[0]);
    assert.equal(colors[3],original[3]);
    assert.notDeepEqual(colors,original);
    assert.deepEqual(m.deserialize(m.serialize(changed)),changed);
    assert.equal(m.selectGenerator(changed,EntropyGenerators.find(g=>g.id!==base.generator).id).locks['color-4'],true);
  }
  for(const key of m.colorLocks) if(!base.locks[key]) base=m.toggleLock(base,key);
  assert.equal(m.setCustomColors(base,custom),base);
  assert.deepEqual(m.colors(m.randomize(base,'colors',1,442)),original);
});
test('swatch names follow their colors through locks, file history and palette changes', () => {
  const labels=['墨','Teal','Copper','Sun','Écru'];
  const named=M.setColorNames(M.create(),labels);
  const locked=M.toggleLock(named,'color-1');
  const changed=M.setCustomColors(locked,Array(5).fill('#778899'),Array(5).fill('Slate'));
  assert.deepEqual(changed.colorNames,['墨','Slate','Slate','Slate','Slate']);
  assert.deepEqual(M.deserialize(M.serialize(changed)),changed);
  const h=M.history(locked);
  h.push(changed);
  assert.deepEqual(h.undo(),locked);
  const switched=M.setPalette(locked,'glacier');
  assert.deepEqual(switched.colorNames,['墨','','','','']);
  assert.equal(M.setPalette(named,'glacier').colorNames,undefined);
  assert.throws(()=>M.setColorNames(named,['a','b','c','d','x'.repeat(81)]));
  assert.deepEqual(named.colorNames,labels);
});
test('versioned model random streams match legacy reference words', () => {
  const fixture=require('./fixtures/model-rng-v1.json');
  for (const {seed,words} of fixture.samples) {
    const draw=M.rng(seed,fixture.version);
    assert.deepEqual(words.map(()=>draw()*2**32),words);
  }
  const legacy={...M.create()};
  delete legacy.rngVersion;
  assert.equal(M.validate(legacy).rngVersion,1);
  assert.deepEqual(M.randomize(legacy).params,M.randomize(M.validate(legacy)).params);
  assert.equal(M.deserialize(M.serialize(legacy)).rngVersion,1);
  assert.equal(M.validate({...legacy,rngVersion:2}).rngVersion,2);
  assert.throws(()=>M.validate({...legacy,rngVersion:6}),/random source version/);
  assert.throws(()=>M.rng(0,6),/random source version/);
});

test('restricted random pools preserve the old full-catalog sequence and respect locks',()=>{
  const state=M.create();
  const full={worlds:EntropyGenerators.map(g=>g.id),palettes:M.palettes.map(p=>p.id)};
  const one={worlds:['grid'],palettes:['abyss']};
  const fixed=M.toggleLock(M.toggleLock(state,'generator'),'palette');
  const colored=M.toggleLock(state,'color-1');
  for(let i=0;i<100;i++) {
    assert.deepEqual(M.randomize(state,'all',1,i,full),M.randomize(state,'all',1,i));
    const locked=M.randomize(fixed,'all',1,i,one);
    assert.equal(locked.generator,state.generator);
    assert.equal(locked.palette,state.palette);
    const next=M.randomize(colored,'all',1,i,one);
    assert.equal(next.generator,'grid');
    assert.deepEqual(M.colors(next),[M.colors(state)[0],...M.colors(M.setPalette(state,'abyss')).slice(1)]);
    const again=M.randomize(next,'all',1,i,one);
    assert.equal(again.generator,'grid');
  }
  assert.throws(()=>M.randomize(M.toggleLock(state,'twist'),'all',1,5,one),/locked parameters/);
});

test('seeded selection and 100 planned batch images stay in the selected pool',()=>{
  const {plannedImage}=require('../src/export.js');
  const pool={worlds:['silk','grid','spiral'],palettes:['abyss','glacier']};
  const job={project:M.create(),randomBatch:true,batchSeed:4294967280,template:'{index}',count:100,extension:'png',pool};
  for(let i=0;i<100;i++) {
    const direct=M.randomize(job.project,'all',1,(job.batchSeed+i)>>>0,pool);
    assert.ok(pool.worlds.includes(direct.generator) && pool.palettes.includes(direct.palette));
    assert.deepEqual(plannedImage(job,i).project,direct);
    assert.deepEqual(plannedImage({...job,pool:undefined},i).project,
      M.randomize(job.project,'all',1,(job.batchSeed+i)>>>0));
  }
});
