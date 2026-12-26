const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/boot.js');
require('../src/fields.js');
require('../src/vectors.js');
require('../src/model.js');
const M=StudioModel;
test('100 distinct mixed lock combinations survive edits and batch draws',()=>{
  const masks=new Set();
  for(let i=1;i<=100;i++){
    let state=M.create('silk');
    const keys=['generator','seed','palette',...M.colorLocks,...Object.keys(state.params)];
    const mask=(i*379)%2048;
    masks.add(mask);
    keys.forEach((key,j)=>{if(mask & (1<<j))state=M.toggleLock(state,key);});
    for(const scope of ['all','variation','colors','generator']) {
      const after=M.validate(M.randomize(state,scope,1,i));
      for(const key of Object.keys(state.locks)){
        assert.equal(after.locks[key],true);
        if(key.startsWith('color-')){
          const j=M.colorLocks.indexOf(key);
          assert.equal(M.colors(after)[j],M.colors(state)[j]);
        } else if(key in state.params) assert.equal(after.params[key],state.params[key]);
        else assert.equal(after[key],state[key]);
      }
    }
  }
  assert.equal(masks.size,100);
});
test('subtle variation at three strengths has a rising distribution of normalized distances',()=>{
  let previous=0;
  for(const strength of [.05,.1,.2]){
    const distances=[];
    for(const gen of EntropyGenerators){
      const state=M.create(gen.id);
      for(let i=0;i<30;i++){
        const next=M.randomize(state,'variation',strength,i);
        let sum=0;
        for(const p of gen.params){
          const value=next.params[p.key];
          assert.ok(value>=p.min && value<=p.max);
          sum+=Math.abs(value-state.params[p.key])/(p.max-p.min);
        }
        distances.push(sum/gen.params.length);
      }
    }
    distances.sort((a,b)=>a-b);
    const quantile=q=>distances[Math.floor(q*distances.length)];
    console.log(strength,distances.length,'median',quantile(.5),'p95',quantile(.95));
    assert.ok(quantile(.5)>previous && quantile(.95)<=strength+.01);
    previous=quantile(.5);
  }
});
