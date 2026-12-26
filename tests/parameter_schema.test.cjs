const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/boot.js');
require('../src/fields.js');
require('../src/vectors.js');
require('../src/model.js');
const M=StudioModel;
test('schema paths identify invalid integers, floats, log bounds and choices',()=>{
  const specs=[
    {type:'integer',key:'count',min:1,max:10,step:1},
    {type:'number',key:'offset',min:-1,max:1,step:.01},
    {type:'log',key:'zoom',min:.01,max:100,step:.01}
  ];
  for(const s of specs){
    for(const n of [s.min,s.max])assert.equal(M.normalizeParameter(s,n),n);
    for(const n of [null,NaN,Infinity,'3',s.min-.1,s.max+.1])
      assert.throws(()=>M.normalizeParameter(s,n),new RegExp(s.key+':'));
  }
  assert.throws(()=>M.normalizeParameter(specs[0],1.2),/count/);
  assert.throws(()=>M.normalizeParameter({...specs[2],min:0},1),/zoom/);
  assert.ok(Math.abs(M.parameterPosition(specs[2],1)-.5)<1e-14);
  assert.equal(M.parameterPosition(specs[1],0),.5);
  const mode={type:'enum',key:'mode',options:['crop','fit']};
  assert.equal(M.normalizeParameter(mode,'crop'),'crop');
  for(const invalid of ['zoom',null,NaN,1,{},''])assert.throws(()=>M.normalizeParameter(mode,invalid),/mode/);
});
test('bad fields in current and remembered projects identify the exact path',()=>{
  const state=M.create('silk');
  state.params.threads=null;
  assert.throws(()=>M.validate(state),/silk.params.threads/);
  const other=M.create('chladni-plate');
  other.memory.silk={params:{threads:NaN}};
  assert.throws(()=>M.validate(other),/memory.silk.params.threads/);
});
test('invalid project seeds and malformed choices are rejected',()=>{
  const state=M.create('silk');
  for(const seed of [-1,0.5,null,NaN,2**32])
    assert.throws(()=>M.validate({...state,seed}),/^RangeError: seed:/);
  for(const seed of [0,2**32-1])assert.equal(M.validate({...state,seed}).seed,seed);
  for(const options of [null,[],['a','a'],['',1]])
    assert.throws(()=>M.normalizeParameter({type:'enum',key:'mode',options},'a'),/mode/);
});
