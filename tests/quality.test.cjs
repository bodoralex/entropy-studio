const test=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['boot','fields','vectors','model'])require('../src/'+f+'.js');
const M=StudioModel;
const archived=['mandelbrot-coast','siphonophore','burning-ship','braided-stream'];

test('only legacy jobs replay the four archived worlds, even when a saved pool still lists them',()=>{
  const pool={worlds:[...archived,'silk'],palettes:['abyss']};
  const source=M.create('chladni-plate');
  const previous=M.validate({...source,rngVersion:3});
  assert.deepEqual(Object.keys(previous.params),['density','width']);
  assert.deepEqual(new Set(M.shuffledWorlds(previous,pool,312,5)),new Set(pool.worlds));
  assert.deepEqual(new Set(M.shuffledWorlds(source,pool,312,100)),new Set(['silk']));
  for(let i=0;i<100;i++)assert.equal(M.randomize(source,'all',1,i,pool).generator,'silk');
  assert.equal(EntropyGenerators.filter(g=>!g.retired).length,75);
  for(const id of archived){
    const legacy=M.selectGenerator(previous,id);
    assert.deepEqual(M.deserialize(M.serialize(legacy)),legacy);
    assert.deepEqual(M.selectGenerator(legacy,previous.generator).params,previous.params);
  }
});

test('older geometry, remembered settings and locks survive loading and an undoable upgrade',()=>{
  const original=M.validate({...M.create('dejong-smoke'),rngVersion:3,locks:{twist:true},params:{twist:2,zoom:1,samples:27000,orbitDetail:100}});
  assert.equal(original.params.phaseShift,undefined);
  const old=M.selectGenerator(original,'timber-rings'), history=M.history(old);
  const next=history.push(M.upgradeRandomCatalog(old));
  assert.equal(next.rngVersion,4);
  assert.ok(next.params.latewood>0);
  const back=M.selectGenerator(next,'dejong-smoke');
  assert.equal(back.locks.twist,true);
  assert.equal(back.params.twist,2);
  assert.equal(back.params.phaseShift,.24);
  assert.deepEqual(history.undo(),old);
  assert.deepEqual(history.redo(),next);
});

test('full random preserves orbit and thread detail without suppressing actual shape changes',()=>{
  for(const id of ['rossler-coil','henon-fold','ikeda-knot','dejong-smoke','mycelial-flow']){
    const source=M.toggleLock(M.create(id),'generator');
    const key=id==='mycelial-flow'?'threadDetail':'orbitDetail';
    const rows=Array.from({length:64},(_,i)=>M.randomize(source,'all',1,i).params);
    assert.ok(rows.every(p=>p[key]===100));
    assert.ok(new Set(rows.map(p=>JSON.stringify(p))).size>48);
  }
});

test('De Jong torsion endpoints and seeded full random draws produce dispersed orbits',()=>{
  const s=M.toggleLock(M.create('dejong-smoke'),'generator'),g=M.generator(s.generator);
  const torsion=g.params.find(p=>p.key==='twist');
  const cases=[M.setParam(s,'twist',torsion.min),M.setParam(s,'twist',torsion.max)];
  for(let i=0;i<32;i++)cases.push(M.randomize(s,'all',1,i));
  for(const state of cases){
    let lit=0;
    const ctx={createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData:im=>{
      for(let p=1;p<im.data.length;p+=4)if(im.data[p]>48)lit++;
    }};
    g.render(ctx,192,108,state.params,state.seed,M.colors(s));
    assert.ok(lit>300,'Sparse orbit at seed '+state.seed+' with '+lit+' lit pixels');
  }
});
