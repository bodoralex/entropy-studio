const test=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['boot','fields','vectors','model'])require('../src/'+f+'.js');
const M=StudioModel;
const archived=['mandelbrot-coast','siphonophore','burning-ship','braided-stream','branch-crown','gabor-weave','orbit-trap'];

test('only legacy jobs replay the seven archived worlds, even when a saved pool still lists them',()=>{
  const pool={worlds:[...archived,'silk'],palettes:['abyss']};
  const source=M.create('chladni-plate');
  const previous=M.validate({...source,rngVersion:3});
  assert.deepEqual(Object.keys(previous.params),['density','width']);
  assert.deepEqual(new Set(M.shuffledWorlds(previous,pool,312,pool.worlds.length)),new Set(pool.worlds));
  assert.deepEqual(new Set(M.shuffledWorlds(source,pool,312,100)),new Set(['silk']));
  for(let i=0;i<100;i++)assert.equal(M.randomize(source,'all',1,i,pool).generator,'silk');
  assert.equal(EntropyGenerators.filter(g=>!g.retired).length,72);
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
  assert.equal(next.rngVersion,6);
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

const {estimatePlan,estimateSizes,plannedImage,sampleIndices}=require('../src/export.js');
test('mixed batch size accounts for both populations without altering visible previews or the sequence',()=>{
  const project={...M.create('silk'),rngVersion:4},batchSeed=258705,count=100;
  const job={project,count,randomBatch:true,batchSeed,extension:'png',template:'{index}-{generator}',
    worldOrder:M.shuffledWorlds(project,undefined,batchSeed,count)};
  const original=JSON.stringify(job),plan=estimatePlan(job);
  assert.deepEqual(plan.visible,[0,20,40,59,79,99]);
  assert.deepEqual(plan.indices.slice(0,6),plan.visible);
  assert.deepEqual(estimatePlan(job),plan);
  const vectors=job.worldOrder.filter(id=>M.generator(id).supportsSVG).length;
  assert.equal(vectors,32);
  assert.equal(plan.visible.filter(i=>M.generator(job.worldOrder[i]).supportsSVG).length,4);
  const images=plan.indices.map(i=>plannedImage(job,i));
  const sizes=images.map(img=>M.generator(img.project.generator).supportsSVG?1000:4000);
  assert.equal(estimateSizes(job,images,sizes,true,plan.weights).mean,(vectors*1000+(count-vectors)*4000)/count);
  assert.equal(JSON.stringify(job),original);
});

test('one rare world is sampled even if every preview comes from the same rendering family',()=>{
  const project=M.create('silk');
  for(const count of [7,11,12,25,100,1000]){
    const worldOrder=Array(count).fill('silk');
    const visible=sampleIndices(count);
    const rare=worldOrder.findIndex((_,i)=>!visible.includes(i));
    worldOrder[rare]='dune-light';
    const job={project,randomBatch:true,count,worldOrder};
    const plan=estimatePlan(job);
    assert.ok(plan.indices.includes(rare));
    assert.equal(plan.weights[plan.indices.indexOf(rare)],1);
    assert.ok(plan.indices.length<=14);
    assert.equal(new Set(plan.indices).size,plan.indices.length);
    assert.ok(Math.abs(plan.weights.reduce((a,b)=>a+b,0)-count)<1e-8);
    assert.deepEqual(estimatePlan({...job,randomBatch:false}).indices,visible);
    assert.deepEqual(estimatePlan({...job,project:M.toggleLock(project,'generator')}).indices,visible);
  }
});

test('small jobs and single-world pools keep their original sample budget',()=>{
  const project=M.create('silk');
  for(const count of [1,2,6,9,1000]){
    const job={project,count,batchSeed:101,randomBatch:true,template:'{index}',extension:'png',pool:{worlds:['silk'],palettes:['abyss']}};
    assert.deepEqual(estimatePlan(job).indices,sampleIndices(count));
  }
});
