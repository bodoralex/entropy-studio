const test=require('node:test');
const assert=require('node:assert/strict');
const crypto=require('node:crypto');
for(const f of ['boot','fields','vectors','model'])require('../src/'+f+'.js');
const M=StudioModel;
for(const fixture of [require('./fixtures/legacy-palette-catalog-v1.json'),require('./fixtures/legacy-random-catalog-v2.json'),require('./fixtures/legacy-random-catalog-v3.json'),require('./fixtures/legacy-random-catalog-v4.json'),require('./fixtures/legacy-random-catalog-v5.json')])
test('v'+fixture.version+' catalog keeps 300 full-random project draws byte-identical',()=>{
  const current=M.validate(fixture.source);
  const full={worlds:EntropyGenerators.filter(g=>(g.catalogVersion??1)<=fixture.version&&(!g.retired||fixture.version<(g.retiredSince??4))).map(g=>g.id),palettes:M.palettes.slice(0,fixture.version===1?130:fixture.version<5?160:250).map(p=>p.id)};
  const partial={worlds:['silk','grid','spiral'],palettes:['abyss','glacier','ember']};
  if(fixture.version>=4){
    const sha=value=>crypto.createHash('sha256').update(JSON.stringify(value)).digest('hex');
    assert.equal(sha(M.palettes.slice(0,full.palettes.length)),fixture.palettes);
    assert.equal(sha(M.shuffledWorlds(current,undefined,258705,100)),fixture.shuffle);
    assert.equal(M.shuffledWorlds(current,undefined,258705,100).includes('branch-crown'),fixture.version===4);
  }
  for(const [name,pool] of Object.entries({default:undefined,full,partial})){
    const draws=Array.from({length:100},(_,i)=>M.randomize(current,'all',1,(0xffffffcd+i)>>>0,pool));
    assert.equal(crypto.createHash('sha256').update(JSON.stringify(draws)).digest('hex'),fixture.digests[name],name);
  }
  assert.equal(M.deserialize(M.serialize(current)).rngVersion,fixture.version);
});
test('new palettes are unique and available to fresh, upgraded and explicitly pooled projects',()=>{
  assert.equal(M.palettes.length,250);
  assert.equal(new Set(M.palettes.map(p=>p.name)).size,250);
  assert.equal(new Set(M.palettes.map(p=>p.id)).size,250);
  assert.equal(new Set(M.palettes.map(p=>p.colors.join())).size,250);
  const legacy={...M.create('silk'),rngVersion:1},fresh=M.upgradeRandomCatalog(legacy);
  assert.equal(M.create('silk').rngVersion,6);
  assert.deepEqual({...fresh,rngVersion:1},legacy);
  const last=M.palettes.at(-1),pool={worlds:['silk'],palettes:[last.id]};
  for(const s of [legacy,fresh]){
    const next=M.randomize(s,'all',1,7,pool);
    assert.equal(next.palette,last.id);
    assert.deepEqual(M.colors(M.deserialize(M.serialize(next))),last.colors);
  }
  const start=M.setPalette(fresh,'ember');
  const picked=new Set(Array.from({length:5000},(_,i)=>M.randomize(start,'colors',1,i).palette));
  assert.ok(M.palettes.slice(130).every(p=>picked.has(p.id)));
});
test('a v2 pool can opt into a new world without changing future unrestricted draws',()=>{
  const legacy=M.validate(require('./fixtures/legacy-random-catalog-v2.json').source);
  const expanded=M.upgradeRandomCatalog(legacy);
  const pool={worlds:['ringed-giant'],palettes:['gold']};
  const only=M.randomize(legacy,'all',1,21,pool);
  assert.equal(only.generator,'ringed-giant');
  assert.equal(only.rngVersion,2);
  assert.equal(expanded.rngVersion,6);
  assert.deepEqual({...expanded,rngVersion:2},legacy);
  const draws=source=>new Set(Array.from({length:1024},(_,i)=>M.randomize(source,'all',1,i).generator));
  const before=draws(legacy),after=draws(expanded);
  for(const g of EntropyGenerators.filter(g=>g.catalogVersion===3)){
    assert.equal(before.has(g.id),false);
    assert.equal(after.has(g.id),true);
  }
  assert.equal(M.randomize({...legacy,locks:{generator:true}},'all',1,21,pool).generator,legacy.generator);
});
