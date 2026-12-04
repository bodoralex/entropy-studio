const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require.resolve('../Entropy-Studio.html'), 'utf8');
const env = vm.createContext({Blob});
for (const name of ['boot','fields','vectors','model','graph','animation','autosave'])
  vm.runInContext(html.split('<script id="'+name+'">')[1].split('</script>')[0],env);

const {StudioModel:model,StudioGraph,StudioAnimation,StudioAutosave,StudioProjectFile:files}=env;
const project=model.create(), alternate=model.setSeed(project,123);
const graph=StudioGraph.create(alternate);
graph.nodes[1].brightness=0.4;
const animation={...StudioAnimation.create(alternate),duration:7.5,mode:'pingpong'};
const drafts={graph,animation};

test('studio file reproduces independent source artwork, graph edits and timeline',()=>{
  const text=files.serialize(project,drafts);
  const loaded=files.parse(text);
  assert.equal(loaded.project.seed,project.seed);
  assert.equal(loaded.workspaces.graph.nodes[0].state.seed,123);
  assert.equal(loaded.workspaces.graph.nodes[1].brightness,0.4);
  assert.deepEqual(StudioAnimation.sample(loaded.workspaces.animation,.42),StudioAnimation.sample(animation,.42));
  assert.equal(files.serialize(loaded.project,loaded.workspaces),text);
  assert.equal(files.parse(model.serialize(project)).workspaces,null);
});

test('invalid workspace import and interrupted storage write preserve whole previous project',()=>{
  const storage=new Map();
  const api={getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)};
  StudioAutosave.write(api,project,drafts);
  for(const patch of [{version:3},{graph:{}},{animation:{...animation,fps:0}},{artwork:{}}])
    assert.throws(()=>files.parse(JSON.stringify({...JSON.parse(files.serialize(project,drafts)),...patch})));
  const old=files.serialize(project,drafts);
  assert.throws(()=>StudioAutosave.write({...api,setItem(k,v){
    if(k.endsWith('.previous')) storage.set(k,v); else throw Error('quota');
  }},alternate,drafts),/quota/);
  const previous=StudioAutosave.read(api);
  assert.equal(files.serialize(previous.project,previous.workspaces),old);
});

test('archived v0 artwork survives migration into a portable studio file',()=>{
  const text=fs.readFileSync(require.resolve('./fixtures/legacy-v0.entropy'),'utf8');
  const legacy=files.parse(text);
  assert.equal(legacy.project.seed,9123);
  assert.equal(legacy.project.generator,'silk');
  assert.equal(legacy.project.version,1);
  assert.deepEqual(files.parse(files.serialize(legacy.project,drafts)).project,legacy.project);
});

test('file import accepts exactly 4 MiB and rejects larger files before reading',async()=>{
  const text=files.serialize(project,drafts);
  const exact=new Blob([text.padEnd(files.maxBytes)]);
  assert.equal((await files.readFile(exact)).project.seed,project.seed);
  let reads=0;
  await assert.rejects(files.readFile({size:files.maxBytes+1,text(){reads++;return text;}}),/4 MiB/);
  assert.equal(reads,0);
});

test('UTF-8 byte limits apply to direct parsing and legacy artwork',()=>{
  for(const [text,limit] of [[files.serialize(project,drafts),files.maxBytes],[model.serialize(project),1048576]]) {
    const raw=JSON.parse(text);
    raw.comment='';
    const remaining=limit-Buffer.byteLength(JSON.stringify(raw));
    raw.comment='ű'.repeat(Math.floor(remaining/2))+' '.repeat(remaining%2);
    assert.equal(files.parse(JSON.stringify(raw)).project.seed,project.seed);
    raw.comment+='é';
    assert.throws(()=>files.parse(JSON.stringify(raw)),/MiB/);
  }
});

test('every shipped world opens its versioned default artwork and reproduces its original preset', () => {
  const fixture = require('./fixtures/catalog-artworks-v1.json');
  assert.equal(fixture.version,1);
  const shipped = Array.from(env.EntropyGenerators,g=>g.id).sort();
  assert.deepEqual(Object.keys(fixture.artworks).sort(),shipped);
  for (const [id,artwork] of Object.entries(fixture.artworks)) {
    assert.equal(artwork.generator,id);
    const opened = files.parse(JSON.stringify(artwork)).project;
    assert.deepEqual(JSON.parse(model.serialize(opened)),artwork,id);
    assert.deepEqual(JSON.parse(model.serialize(model.create(id))),artwork,id);
    const original = model.presets(id)[0].state;
    assert.deepEqual(JSON.parse(model.serialize(original)),artwork,id);
  }
});
