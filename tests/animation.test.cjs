'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
globalThis.EntropyGenerators=[];
require('../src/vectors.js');
require('../src/fields.js');
require('../src/model.js');
require('../src/animation.js');
const A=StudioAnimation,M=StudioModel;
test('all production generators animate with stable endpoints and round-trip tracks',()=>{
  const ids=new Set();
  for(const g of EntropyGenerators){
    assert(!ids.has(g.id),'Duplicate ID '+g.id);ids.add(g.id);
    const base=M.create(g.id), clip=A.create(base);
    assert.deepEqual(A.parse(JSON.stringify(clip)),clip);
    assert.deepEqual(A.sample(clip,0),A.sample(clip,1));
    for(let i=0;i<11;i++) M.validate(A.sample(clip,i/10));
  }
});
test('multi-track sampling interpolates, holds, and leaves original project untouched',()=>{
  const state=M.create('silk'),clip={...A.create(state),tracks:{}};
  const from=A.setFrame(A.setFrame(clip,'threads',0,50,'linear'),'threads',1,150,'linear');
  let multi=A.setFrame(A.setFrame(from,'spread',.2,60,'hold'),'spread',.8,180,'linear');
  assert.equal(A.sample(multi,.5).params.threads,100);assert.equal(A.sample(multi,.7999).params.spread,60);assert.equal(A.sample(multi,.8).params.spread,180);
  multi=A.setFrame(multi,'spread',.8,160,'smooth');
  assert.equal(multi.tracks.spread.length,2);
  assert.equal(A.sample(multi,.85).params.spread,160);assert.deepEqual(state,M.create('silk'));
  for(const ease of ['smooth','in','out','linear','hold']){
    const c=A.setFrame(from,'threads',0,50,ease);
    assert.equal(A.sample(c,0).params.threads,50);assert.equal(A.sample(c,1).params.threads,150);
  }
});
test('clock modes clamp or wrap at defined boundaries',()=>{
  assert.equal(A.phase(6,4,'once'),1);assert.equal(A.phase(6,4,'loop'),.5);
  assert.equal(A.phase(5,4,'pingpong'),.75);assert.equal(A.phase(8,4,'pingpong'),0);
});
test('invalid input, corrupt times, oversized tracks and foreign versions are rejected',()=>{
  const c=A.create(M.create('silk')),f=c.tracks.threads[0];
  for(const patch of [{duration:0},{fps:21.5},{version:2},{tracks:{fake:[f]}},{tracks:{threads:[f,f]}},{tracks:{threads:[{...f,ease:'bogus'}]}},{tracks:{threads:Array(129).fill(f)}},{tracks:{threads:[{...f,value:9999}]}}])assert.throws(()=>A.validate({...c,...patch}));
  assert.throws(()=>A.parse('x'.repeat(1048577)));assert.throws(()=>A.sample(c,NaN));
});
test('offline frame schedule rounds each leg once and omits the repeated loop endpoint',()=>{
  const base={...A.create(M.create('silk')),duration:.55,fps:6};
  const once=A.sequencePlan({...base,mode:'once'});
  assert.deepEqual(once.frames.map(f=>f.position),[0,.5,1]);
  assert.equal(once.duration,.5);
  const loop=A.sequencePlan({...base,mode:'loop'}).frames;
  assert.deepEqual(loop.map(f=>f.position),[0,1/3,2/3]);
  const ping=A.sequencePlan({...base,mode:'pingpong'}).frames;
  assert.deepEqual(ping.map(f=>f.position),[0,1/3,2/3,1,2/3,1/3]);
  assert.equal(ping[5].file,'frame-0006.png');assert.equal(ping[5].seconds,5/6);
});
