const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require.resolve('../Entropy-Studio.html'), 'utf8');
const ctx = vm.createContext({});
for (const name of ['boot','fields','vectors','model','autosave'])
  vm.runInContext(html.split('<script id="'+name+'">')[1].split('</script>')[0],ctx);
const model = ctx.StudioModel, store = ctx.StudioAutosave;
const first = model.create(), second = model.setSeed(first,22), third = model.setSeed(first,33);
const primary = 'entropy.studio.project.v1', backup = primary+'.previous';
function storage() {
  const values = new Map();
  return {
    get length() { return values.size; },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem(key,value) { values.set(key,value); }
  };
}
test('legacy save is readable and recovery survives a further edit', () => {
  const s = storage();
  assert.equal(store.read(s),null);
  s.setItem(primary,model.serialize(first));
  assert.equal(store.read(s).project.seed,first.seed);
  store.write(s,second);
  store.write(s,second);
  s.setItem(primary,'{');
  assert.equal(store.read(s).project.seed,first.seed);
  assert.equal(store.read(s).recovered,true);
  store.write(s,third);
  assert.equal(s.getItem(backup),model.serialize(first));
  assert.equal(store.read(s).project.seed,third.seed);
});
test('a failed backup or primary write preserves a readable current project', () => {
  for (const failedKey of [primary,backup]) {
    const s = storage();
    store.write(s,first);
    store.write(s,second);
    const write = s.setItem;
    s.setItem = (key,value) => {
      if (key === failedKey) throw Error('quota');
      write(key,value);
    };
    assert.throws(()=>store.write(s,third),/quota/);
    assert.equal(store.read(s).project.seed,second.seed);
  }
});
test('damaged saves are reported and storage access errors propagate', () => {
  const s = storage();
  s.setItem(backup,'{}');
  assert.throws(()=>store.read(s),/Could not read/);
  assert.throws(()=>store.read({getItem(){throw Error('denied');}}),/denied/);
});

test('competing tabs keep independent projects through further writes and reloads', async () => {
  const s = storage();
  let queue = Promise.resolve();
  const locks = {request: (name, action) => {
    assert.equal(name, primary);
    const result = queue.then(action);
    queue = result.catch(() => {});
    return result;
  }};
  store.write(s,first);
  const a = store.createSession(locks,()=> 'a');
  const b = store.createSession(locks,()=> 'b');
  assert.equal(a.open(s).project.seed,first.seed);
  assert.equal(b.open(s).project.seed,first.seed);
  const [shared,fork] = await Promise.all([a.save(s,second),b.save(s,third)]);
  assert.equal(shared,null);
  assert.deepEqual([...store.forkKeys(s)],[fork]);
  await a.save(s,model.setSeed(first,44));
  await a.save(s,model.setSeed(first,55));
  assert.equal(store.read(s).project.seed,55);
  assert.equal(store.readFork(s,fork).project.seed,33);

  const reloaded = store.createSession(locks,()=> 'reloaded');
  const duplicate = store.createSession(locks,()=> 'duplicate');
  assert.equal(reloaded.open(s,fork).project.seed,33);
  assert.equal(duplicate.open(s,fork).project.seed,33);
  assert.equal(await reloaded.save(s,second),fork);
  const secondFork = await duplicate.save(s,third);
  assert.notEqual(secondFork,fork);
  assert.equal(store.readFork(s,fork).project.seed,22);
  assert.equal(store.readFork(s,secondFork).project.seed,33);

  s.setItem = () => { throw Error('quota'); };
  await assert.rejects(duplicate.save(s,first),/quota/);
  assert.equal(store.readFork(s,secondFork).project.seed,33);
  assert.equal(store.read(s).project.seed,55);
});

test('tabs without Web Locks never overwrite another document’s autosave key', async () => {
  const s = storage();
  const a = store.createSession(null,()=> 'a');
  const b = store.createSession(null,()=> 'b');
  a.open(s);
  const key = await a.save(s,first);
  assert.equal(b.open(s,key).project.seed,first.seed);
  const duplicateKey = await b.save(s,third);
  assert.notEqual(key,duplicateKey);
  assert.equal(await a.save(s,second),key);
  assert.equal(store.readFork(s,key).project.seed,22);
  assert.equal(store.readFork(s,duplicateKey).project.seed,33);
  const denied = store.createSession({request() { throw Object.assign(Error(),{name:'SecurityError'}); }},()=> 'c');
  denied.open(s);
  const keyAfterDenial = await denied.save(s,third);
  assert.equal(store.readFork(s,keyAfterDenial).project.seed,33);
});
