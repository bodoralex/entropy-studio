const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');

const html = fs.readFileSync(require.resolve('../Entropy-Studio.html'), 'utf8');
const script = name => html.split('<script id="'+name+'">')[1].split('</script>')[0];

function setup(){
  const env = vm.createContext({});
  vm.runInContext(script('boot'),env);
  return env;
}
const param = {key:'amount',label:'Amount',help:'Set amount.',min:0,max:1,value:.5,step:.01};
const entry = id => ({id,name:'Sample',category:'Fields',description:'Test module.',params:[{...param}],render(){}});

test('reject an invalid module before committing any of its generators',()=>{
  const {EntropyGenerators:registry,registerEntropyGenerators:register}=setup();
  const valid=entry('valid');
  register([valid]);
  const pending=entry('pending');
  for(const [broken,reason] of [
    [entry('valid'),/Duplicate generator ID: valid/],
    [entry('pending'),/Duplicate generator ID: pending/],
    [{...entry('empty'),render:undefined},/Missing renderer: empty/],
    [{...entry('bad'),params:[{...param,max:-1}]},/bad\/amount/]
  ]){
    assert.throws(()=>register([pending,broken]),reason);
    assert.deepEqual([...registry],[valid]);
  }
  register([pending]);
  assert.deepEqual([...registry],[valid,pending]);
});

test('reject malformed defaults, old values, duplicate keys and collisions with randomization locks',()=>{
  const {EntropyGenerators:registry,registerEntropyGenerators:register}=setup();
  for(const patch of [
    {min:null},{min:1},{max:NaN},{value:Infinity},{value:1.1},{step:0},{step:-1},{step:2},
    {legacyValue:-.1},{legacyValue:NaN},{legacyValue:null},{key:'seed'},{key:'generator'},
    {key:'palette'},{key:'color-1'},{key:'__proto__'},{help:' '}
  ]){
    assert.throws(()=>register([{...entry('probe'),params:[{...param,...patch}]}]),/probe\//);
  }
  assert.throws(()=>register([{...entry('probe'),params:[param,param]}]),/duplicate parameter/);
  assert.equal(registry.length,0);
  register([{...entry('probe'),params:[{...param,legacyValue:0}]}]);
  assert.equal(registry.length,1);
});

test('both shipped modules register in either order and reject a repeated script',()=>{
  for(const order of [['fields','vectors'],['vectors','fields']]){
    const env=setup();
    for(const name of order) vm.runInContext(script(name),env);
    const ids=Array.from(env.EntropyGenerators,g=>g.id);
    assert.equal(new Set(ids).size,79);
    for(const name of order){
      assert.throws(()=>vm.runInContext(script(name),env),/Duplicate generator ID/);
      assert.deepEqual(Array.from(env.EntropyGenerators,g=>g.id),ids);
    }
  }
});
