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
  const added = require('./fixtures/catalog-additions-v3.json').artworks;
  assert.deepEqual([...Object.keys(fixture.artworks),...Object.keys(added)].sort(),shipped);
  for (const [id, artwork] of Object.entries(added)) {
    assert.deepEqual(JSON.parse(model.serialize({...model.create(id),rngVersion:3})),artwork);
    assert.deepEqual(JSON.parse(model.serialize(files.parse(JSON.stringify(artwork)).project)),artwork);
  }
  for (const [id,artwork] of Object.entries(fixture.artworks)) {
    assert.equal(artwork.generator,id);
    const opened = files.parse(JSON.stringify(artwork)).project;
    const expected = legacy => {
      const params = {...artwork.params};
      if (id === 'mycelial-flow') params.threadDetail = legacy ? 0 : 100;
      if (id === 'dune-light') params.grain = legacy ? 100 : 20;
      if (['rossler-coil','ikeda-knot','henon-fold','dejong-smoke'].includes(id))
        params.orbitDetail = legacy ? 0 : 100;
      return {...artwork, rngVersion:legacy?1:3, params};
    };
    assert.deepEqual(JSON.parse(model.serialize(opened)),expected(true),id);
    const previous=expected(false);
    assert.deepEqual(JSON.parse(model.serialize(model.validate(previous))),previous,id);
    const fresh=model.create(id);
    assert.equal(fresh.rngVersion,4);
    assert.deepEqual(JSON.parse(model.serialize(fresh)),JSON.parse(JSON.stringify(fresh)),id);
    const original = model.presets(id)[0].state;
    const expectedPreset=fresh;
    assert.deepEqual(JSON.parse(model.serialize(original)),JSON.parse(JSON.stringify(expectedPreset)),id);
  }
});

test('legacy Dune Light texture survives stored world settings, graph and animation imports',()=>{
  const legacy = require('./fixtures/catalog-artworks-v1.json').artworks['dune-light'];
  const other = model.create('folded-silk');
  other.memory['dune-light'] = {params:legacy.params,locks:{}};
  const graph = StudioGraph.create(model.create('dune-light'));
  graph.nodes[0].state = legacy;
  const animation = StudioAnimation.create(model.create('dune-light'));
  animation.base = legacy;
  const raw = JSON.parse(files.serialize(other,{graph,animation}));
  delete raw.artwork.memory['dune-light'].params.grain;
  delete raw.graph.nodes[0].state.params.grain;
  delete raw.animation.base.params.grain;
  const loaded = files.parse(JSON.stringify(raw));
  assert.equal(model.selectGenerator(loaded.project,'dune-light').params.grain,100);
  assert.equal(loaded.workspaces.graph.nodes[0].state.params.grain,100);
  assert.equal(loaded.workspaces.animation.base.params.grain,100);
});

test('1,000 seeded editor commands preserve live references, project imports and bounded history', () => {
  const draw = model.rng(0x5eedf08);
  const pick = items => items[Math.floor(draw() * items.length)];
  const worlds = new Map(Array.from(env.EntropyGenerators, g => [g.id, g]));
  const palettes = new Set(model.palettes.map(p => p.id));
  const history = model.history(project);
  const snapshots = [model.serialize(project)];
  let cursor = 0;
  let undos = 0, redos = 0, branches = 0;
  const edits = [
    s => model.selectGenerator(s, pick(env.EntropyGenerators).id),
    s => model.setSeed(s, Math.floor(draw() * 2**32)),
    s => model.setPalette(s, pick(model.palettes).id),
    s => model.setCustomColors(s, pick(model.palettes).colors.slice().reverse()),
    s => model.applyPreset(s, pick(model.presets(s.generator)).state),
    s => model.toggleLock(s, pick(['generator','palette','seed', ...model.colorLocks, ...Object.keys(s.params)])),
    s => model.randomize(s, pick(['all','generator','composition','geometry','texture','colors','variation']), draw()),
    s => {
      const spec = pick(worlds.get(s.generator).params);
      return model.setParam(s, spec.key, spec.min + draw() * (spec.max - spec.min));
    }
  ];
  function checkWorld(id, state) {
    const world = worlds.get(id);
    assert.ok(world, id);
    const keys = Array.from(world.params, spec => spec.key);
    assert.deepEqual(Object.keys(state.params).sort(), keys.sort());
    const valid = new Set([...keys, 'generator', 'palette', 'seed', ...model.colorLocks]);
    for (const key of Object.keys(state.locks)) assert.ok(valid.has(key), id + '/' + key);
  }
  for (let i = 0; i < 1000; i++) {
    const command = Math.floor(draw() * (edits.length + 3));
    if (command < edits.length) {
      const next = edits[command](history.current());
      const text = model.serialize(next);
      assert.deepEqual(JSON.parse(text), JSON.parse(JSON.stringify(next)), 'lossy edit ' + i);
      if (text !== snapshots[cursor]) {
        if (cursor < snapshots.length - 1) branches++;
        snapshots.splice(cursor + 1, Infinity, text);
        if (snapshots.length > 80) snapshots.shift();
        cursor = snapshots.length - 1;
      }
      history.push(next);
    } else if (command === edits.length) {
      history.redo();
      if (cursor < snapshots.length - 1) { cursor++; redos++; }
    } else {
      history.undo();
      if (cursor > 0) { cursor--; undos++; }
    }
    const state = history.current();
    assert.equal(model.serialize(state), snapshots[cursor], 'history at step ' + i);
    assert.equal(history.canUndo(), cursor > 0);
    assert.equal(history.canRedo(), cursor < snapshots.length - 1);
    checkWorld(state.generator, state);
    assert.ok(!Object.hasOwn(state.memory, state.generator));
    for (const [id, saved] of Object.entries(state.memory)) checkWorld(id, saved);
    assert.ok(state.palette === 'custom' ? state.customColors.length === 5 : palettes.has(state.palette));
    const workspaces = {graph: StudioGraph.create(state), animation: StudioAnimation.create(state)};
    const opened = files.parse(files.serialize(state, workspaces));
    for (const artwork of [opened.project, opened.workspaces.graph.nodes[0].state, opened.workspaces.animation.base])
      assert.equal(model.serialize(artwork), snapshots[cursor]);
    const nodes = opened.workspaces.graph.nodes;
    for (const node of nodes) for (const id of node.inputs) assert.ok(nodes.some(n => n.id === id));
    for (const key of Object.keys(opened.workspaces.animation.tracks)) assert.ok(Object.hasOwn(state.params, key));
  }
  assert.ok(undos && redos && branches && snapshots.length === 80);
});

test('file import upgrades v0 and v1, and rejects a future project without changing its bytes or the current draft',async()=>{
  const previous=files.serialize(project,drafts);
  const old=fs.readFileSync(require.resolve('./fixtures/legacy-v0.entropy'),'utf8');
  const v1=JSON.stringify(require('./fixtures/catalog-artworks-v1.json').artworks['dune-light']);
  for(const text of [old,v1]) {
    const {project:art}=await files.readFile(new Blob([text]));
    const saved=files.serialize(art,{graph:StudioGraph.create(art),animation:StudioAnimation.create(art)});
    assert.equal(JSON.parse(saved).version,2);
    assert.equal(model.serialize((await files.readFile(new Blob([saved]))).project),model.serialize(art));
  }
  const future=JSON.stringify({...JSON.parse(previous),version:3,unknown:['preserve me']});
  const file=new Blob([future]);
  await assert.rejects(files.readFile(file),/Unknown studio project version/);
  assert.equal(await file.text(),future);
  assert.equal(files.serialize(project,drafts),previous);
});

test('pre-v52 thread texture survives nested imports while new presets resolve continuous paths',()=>{
  const id='mycelial-flow', legacy=require('./fixtures/catalog-artworks-v1.json').artworks[id];
  const other=model.create('silk');
  other.memory[id]={params:legacy.params,locks:{}};
  const graph=StudioGraph.create(model.create(id)), animation=StudioAnimation.create(model.create(id));
  const raw=JSON.parse(files.serialize(other,{graph,animation}));
  delete raw.artwork.memory[id].params.threadDetail;
  raw.graph.nodes[0].state=legacy;
  raw.animation.base=legacy;
  const opened=files.parse(JSON.stringify(raw));
  for (const scene of [model.selectGenerator(opened.project,id),opened.workspaces.graph.nodes[0].state,opened.workspaces.animation.base])
    assert.equal(scene.params.threadDetail,0);
  for(const preset of model.presets(id)) assert.equal(preset.state.params.threadDetail,100);
  const locked=model.toggleLock(model.setParam(model.create(id),'threadDetail',67),'threadDetail');
  const changed=model.randomize(locked,'all',1,12);
  assert.equal(model.selectGenerator(changed,id).params.threadDetail,67);
});
