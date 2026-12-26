const test=require('node:test');
const assert=require('node:assert/strict');
require('../src/boot.js');
const {tangentPacking}=require('../src/vectors.js');

test('Apollonian circles are positive, disjoint, nested inside the rim and tangent to their neighbors',()=>{
  for(const split of [.24,.42,.5,.76]){
    const circles=tangentPacking(split,5);
    assert.deepEqual(tangentPacking(split,3),circles.slice(0,55));
    assert.equal(circles.length,487);
    circles.forEach(({k,x,y},index)=>{
      const r=1/k;
      assert.ok(Number.isFinite(r) && r>0);
      const rimGap=1-Math.hypot(x,y)-r;
      assert.ok(rimGap>=-1e-10);
      let contacts=Math.abs(rimGap)<1e-10 ? 1 : 0;
      for(let j=0;j<index;j++){
        const other=circles[j];
        const gap=Math.hypot(other.x-x,other.y-y)-r-1/other.k;
        assert.ok(gap>=-1e-10,'overlapping circles');
        if(Math.abs(gap)<1e-10) contacts++;
      }
      assert.equal(contacts,Math.min(index+1,3));
    });
  }
});
