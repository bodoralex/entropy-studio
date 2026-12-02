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
test('60 FPS samples fractional controls between slider ticks and preserves old clips',()=>{
  const base=M.create('synthwave-outrun');
  let clip={...A.create(base),duration:1,fps:60,mode:'once',tracks:{}};
  clip=A.setFrame(A.setFrame(clip,'horizon',0,.52,'linear'),'horizon',1,.53,'linear');
  const positions=A.sequencePlan(clip).frames;
  const values=positions.map(f=>A.sample(clip,f.position).params.horizon);
  assert.equal(positions.length,60);assert.equal(new Set(values).size,60);
  assert.ok(Math.abs(values[25]-(.52+.01*25/59))<1e-12);
  const {sampling,...legacy}=clip;
  assert.deepEqual(A.parse(JSON.stringify(legacy)),legacy);
  assert.equal(new Set(positions.map(f=>A.sample(legacy,f.position).params.horizon)).size,2);
  assert.throws(()=>A.validate({...clip,fps:61}));assert.throws(()=>A.validate({...clip,sampling:'fast'}));
  assert.equal(A.sequencePlan({...clip,duration:30,mode:'pingpong'}).frames.length,3600);
});
test('optional smooth loop returns to its first value and leaves edited keys intact',()=>{
  const base=M.create('synthwave-outrun');
  let clip={...A.create(base),fps:60,duration:1,seam:'smooth',tracks:{}};
  clip=A.setFrame(A.setFrame(clip,'horizon',0,.4,'smooth'),'horizon',1,.7,'linear');
  const value=t=>A.sample(clip,t).params.horizon;
  assert.ok(Math.abs(value(.25)-(.4+.3*.15625))<1e-12);
  assert.ok(Math.abs(value(1)-value(0))<1e-12);
  assert.ok(Math.abs(value(1-.0001)-value(0))<1e-6);
  assert.equal(A.sample({...clip,mode:'once'},1).params.horizon,.7);
  assert.equal(clip.tracks.horizon[1].value,.7);
  assert.throws(()=>A.validate({...clip,seam:'invalid'}));
});
test('eight-frame loop and ping-pong have one turning frame and never duplicate their seam',()=>{
  const base={...A.create(M.create('silk')),fps:8,duration:1};
  assert.deepEqual(A.sequencePlan(base).frames.map(f=>f.position*8),[0,1,2,3,4,5,6,7]);
  const ping=A.sequencePlan({...base,mode:'pingpong',duration:.5}).frames;
  assert.deepEqual(ping.map(f=>f.position*4),[0,1,2,3,4,3,2,1]);
  const moving=A.setFrame(A.setFrame({...base,tracks:{}},'spread',0,80,'linear'),'spread',1,81,'linear');
  assert.equal(A.sample(moving,.25).params.spread,80.25);
});
