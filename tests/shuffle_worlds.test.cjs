const test=require('node:test');
const assert=require('node:assert/strict');
for(const f of ['boot','fields','vectors','model'])require('../src/'+f+'.js');
const M=StudioModel;
const {plannedImage,manifestText}=require('../src/export.js');
const all=EntropyGenerators.filter(g=>!g.retired).map(g=>g.id);
function checkRounds(order,ids){
  for(let i=0;i<order.length;i+=ids.length){
    const part=order.slice(i,i+ids.length);
    assert.equal(new Set(part).size,part.length);
    assert.ok(part.every(id=>ids.includes(id)));
  }
  if(ids.length>1) assert.ok(order.every((id,i)=>i===0||id!==order[i-1]));
}
test('shuffle leaves no gaps across 1000 draws, preserves prefixes and separates seeds',()=>{
  const source=M.create('silk');
  for(const n of [1,2,3,8,75]){
    const ids=all.slice(-n),pool={worlds:ids,palettes:['glacier']};
    const order=M.shuffledWorlds(source,pool,0xffffffff,1000);
    checkRounds(order,ids);
    assert.deepEqual(order.slice(0,100),M.shuffledWorlds(source,pool,0xffffffff,100));
    if(n>2) assert.notDeepEqual(order,M.shuffledWorlds(source,pool,0,1000));
  }
  for(const n of [-1,0,1001,NaN,2.1])assert.throws(()=>M.shuffledWorlds(source,undefined,0,n),/length/);
});
test('shuffle uses the project catalog, including the current artwork, and exact seed replay',()=>{
  const project=M.create('silk'),batchSeed=0xffffffff;
  const job={project,count:100,extension:'png',template:'{index}-{generator}',batchSeed,randomBatch:true,shuffleWorlds:true};
  job.worldOrder=M.shuffledWorlds(project,undefined,batchSeed,job.count);
  checkRounds(job.worldOrder,all);
  const items=job.worldOrder.map((id,i)=>{
    const image=plannedImage(job,i);
    assert.equal(image.project.generator,id);
    assert.ok(image.file.includes(id));
    return image;
  });
  const doc=JSON.parse(manifestText(job,items));
  assert.equal(doc.shuffleWorlds,true);
  assert.deepEqual(doc.images,items);
  const replay={...job,project:M.validate(doc.source),worldOrder:M.shuffledWorlds(doc.source,doc.pool,doc.batchSeed,doc.images.length)};
  for(let i=99;i>=0;i--)assert.deepEqual(plannedImage(replay,i),items[i]);
  for(const version of [1,2]){
    const source={...project,rngVersion:version};
    const legacy=EntropyGenerators.filter(g=>!g.catalogVersion).map(g=>g.id);
    checkRounds(M.shuffledWorlds(source,undefined,0,100),legacy);
    const pool={worlds:['silk','ringed-giant'],palettes:['gold']};
    checkRounds(M.shuffledWorlds(source,pool,16,100),pool.worlds);
  }
});
test('world, seed, palette, parameter and saved locks constrain the same shuffled plan',()=>{
  const source=M.create('prism-steps');
  const pool={worlds:['prism-steps','scallop-brocade','ringed-giant'],palettes:['gold']};
  source.locks={scale:true,seed:true,palette:true};
  const order=M.shuffledWorlds(source,pool,51,9);
  checkRounds(order,pool.worlds.slice(0,2));
  order.forEach((id,i)=>{
    const item=M.randomize(source,'all',1,i+51,pool,id);
    assert.equal(item.generator,id);
    assert.equal(item.params.scale,source.params.scale);
    assert.equal(item.palette,source.palette);
    assert.equal(item.seed,source.seed);
  });
  source.memory['scallop-brocade']={params:M.create('scallop-brocade').params,locks:{scale:true}};
  assert.deepEqual(M.shuffledWorlds(source,pool,51,9),Array(9).fill(source.generator));
  const excluded={...pool,worlds:['ringed-giant']};
  assert.throws(()=>M.shuffledWorlds(source,excluded,0,3),/locked parameters/);
  source.locks.generator=true;
  assert.deepEqual(M.shuffledWorlds(source,excluded,0,3),Array(3).fill(source.generator));
});
