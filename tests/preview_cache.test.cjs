const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const html = fs.readFileSync(require.resolve('../Entropy-Studio.html'),'utf8');
const ctx = vm.createContext({});
vm.runInContext(html.split('<script id="preview">')[1].split('</script>')[0],ctx);
const base = {generator:'silk',width:4,height:4,seed:1,params:{x:1,y:2},colors:['#ffffff']};

function fixture(budget=128) {
  const jobs = [], drawn = [], failures = [];
  const cache = ctx.createStudioPreviewCache((data,success,fallback)=>{
    const job = {data,success,fallback};
    jobs.push(job);
    return () => {job.cancelled = true;};
  },budget);
  const render = (diff={}) => cache.render({...base,...diff},(image,cached)=>drawn.push({image,cached}),()=>failures.push(true));
  function finish(job=jobs.at(-1)) {
    const bitmap = {width:job.data.width,height:job.data.height,closed:0,close(){this.closed++;}};
    job.success(bitmap);
    return bitmap;
  }
  return {cache,jobs,drawn,failures,render,finish};
}
test('completed worker results follow least recently used order and are released once', () => {
  const f=fixture();
  f.render(); const a=f.finish();
  f.render({seed:2}); const b=f.finish();
  f.render({params:{y:2,x:1}});
  assert.equal(f.jobs.length,2);
  assert.deepEqual(f.drawn.at(-1),{image:a,cached:true});
  f.render({seed:3}); const c=f.finish();
  assert.equal(b.closed,1);
  f.cache.clear(); f.cache.clear();
  assert.deepEqual([a.closed,b.closed,c.closed],[1,1,1]);
});
test('all render inputs participate in cache identity',()=>{
  for (const diff of [{params:{x:2,y:2}},{colors:['#000000']},{width:5},{height:5},{generator:'grid'},{seed:2}]) {
    const f=fixture();f.render();f.finish();f.render(diff);
    assert.equal(f.jobs.length,2);
  }
});
test('superseded jobs neither draw nor fall back, oversized frames are never retained', () => {
  const f=fixture(63);
  f.render(); const stale=f.jobs[0];
  f.render({seed:2});
  assert.equal(stale.cancelled,true);
  assert.equal(f.finish(stale).closed,1);
  stale.fallback();
  assert.equal(f.failures.length,0);
  assert.equal(f.drawn.length,0);
  assert.equal(f.finish().closed,1);
  f.render({seed:2});
  assert.equal(f.jobs.length,3);
  f.jobs.at(-1).fallback();
  assert.equal(f.failures.length,1);
});
