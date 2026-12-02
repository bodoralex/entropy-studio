const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
globalThis.EntropyGenerators=[];
const {stepGrayScott,orbitTrapDistance}=require('../src/fields.js');
const palette=['#111120','#2f3055','#408181','#e6a668','#fff2bc'];
const width=96,height=61;
function pixels(entry,params,seed=310,tiles=false){
  const out=Buffer.alloc(width*height*4);
  const ctx={
    createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)};},
    putImageData(img,x,y){
      for(let j=0;j<img.height;j++){
        out.set(img.data.subarray(j*img.width*4,(j+1)*img.width*4),((y+j)*width+x)*4);
      }
    }
  };
  if(tiles){
    const paint=entry.prepareRaster(params,seed,palette);
    for(let j=0;j<height;j+=19) for(let i=0;i<width;i+=31)
      paint(ctx,width,height,i,j,Math.min(31,width-i),Math.min(19,height-j));
  } else entry.render(ctx,width,height,params,seed,palette);
  return out;
}
test('Unique IDs and default raster compositions',()=>{
  const ids=new Set(),digests=new Set();
  for(const g of EntropyGenerators){
    ids.add(g.id);
    digests.add(crypto.createHash('sha256').update(pixels(g,Object.fromEntries(g.params.map(p=>[p.key,p.value])))).digest('hex'));
  }
  assert.equal(ids.size,44);
  assert.equal(digests.size,ids.size);
});
for(const g of EntropyGenerators){
  test(g.id+' deterministic seed, tile correspondence, visible parameter impact',()=>{
    const params=Object.fromEntries(g.params.map(p=>[p.key,p.value]));
    const out=pixels(g,params);
    assert.deepEqual(pixels(g,params),out);
    assert.deepEqual(pixels(g,params,310,true),out);
    assert.notDeepEqual(pixels(g,params,311),out);
    const levels=new Set();
    for(let i=0;i<out.length;i+=4){assert.equal(out[i+3],255);levels.add(out[i]);}
    assert.ok(levels.size>15);
    for(const p of g.params){
      const low=pixels(g,{...params,[p.key]:p.min}),high=pixels(g,{...params,[p.key]:p.max});
      const delta=low.reduce((sum,n,i)=>sum+Math.abs(n-high[i]),0)/(width*height*3);
      assert.ok(delta>2.5,g.id+' / '+p.key+' weak difference '+delta);
    }
  });
}
test('CPU visual reference images stay within a one-level per-channel tolerance',()=>{
  const fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
  const colors=['#13162c','#353650','#8a4562','#e67f65','#ffe0ab'];
  for(const g of EntropyGenerators){
    const ref=fs.readFileSync(path.join(__dirname,'../docs/field-previews',g.id+'.png'));
    const w=ref.readUInt32BE(16),h=ref.readUInt32BE(20);
    const blocks=[];
    for(let i=8;i<ref.length;){
      const size=ref.readUInt32BE(i);
      if(ref.toString('ascii',i+4,i+8)==='IDAT')blocks.push(ref.subarray(i+8,i+8+size));
      i+=size+12;
    }
    const rows=zlib.inflateSync(Buffer.concat(blocks));
    const ctx={createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)}},putImageData(image){
      let largeDifferences=0;
      for(let y=0;y<h;y++){
        const row=y*(w*4+1);
        assert.equal(rows[row],0);
        for(let x=0;x<w*4;x++)if(Math.abs(rows[row+x+1]-image.data[y*w*4+x])>1)largeDifferences++;
      }
      assert.ok(largeDifferences/(w*h*4)<.0002,g.id+' reference diverged');
    }};
    g.render(ctx,w,h,Object.fromEntries(g.params.map(p=>[p.key,p.value])),310,colors);
  }
});

test('Gray–Scott keeps homogeneous equilibrium and diffuses a reacting spot across the periodic seam',()=>{
  const size=8, u=new Float32Array(64).fill(1), v=new Float32Array(64);
  const a=new Float32Array(64), b=new Float32Array(64);
  stepGrayScott(size,u,v,a,b,.035,.06);
  assert.deepEqual(a,u);
  assert.deepEqual(b,v);
  u[0]=.5;
  v[0]=.25;
  stepGrayScott(size,u,v,a,b,.035,.06);
  const reaction=.5*.25*.25;
  assert.ok(Math.abs(a[0]-(.5+.16*2-reaction+.035*.5))<1e-6);
  assert.ok(Math.abs(b[0]-(.25-.08+reaction-.095*.25))<1e-6);
  for(const i of [1,7,8,56]) assert.ok(Math.abs(b[i]-.02)<1e-6);
  assert.equal(b[9],0);
});

test('orbit trap measures circle and line offsets and blends them in between',()=>{
  assert.equal(orbitTrapDistance(.5,0,.5,0),0);
  assert.equal(orbitTrapDistance(0,0,.5,0),.5);
  assert.equal(orbitTrapDistance(7,.5,.5,1),0);
  assert.equal(orbitTrapDistance(7,-.5,.5,1),1);
  assert.equal(orbitTrapDistance(.5,0,.5,.5),.25);
});
test('Outrun themes round-trip and scoped world randomization preserves the palette',()=>{
  require('../src/model.js');
  const M=StudioModel,base=M.create('veined-marble');
  const presets=M.presets('synthwave-outrun');
  assert.deepEqual(presets.map(p=>p.name),['Neon Sunset','Miami Grid','Midnight Highway']);
  for(const p of presets) assert.deepEqual(M.deserialize(M.serialize(p.state)),p.state);
  assert.equal(M.selectGenerator(base,'synthwave-outrun').palette,'outrun-sunset');
  assert.equal(M.selectGenerator(M.toggleLock(base,'palette'),'synthwave-outrun').palette,base.palette);
  assert.equal(M.selectGenerator(M.setPalette(base,'reef'),'synthwave-outrun').palette,'reef');
  let found=false;
  for(let nonce=0;nonce<512 && !found;nonce++){
    const random=M.randomize(base,'generator',1,nonce);
    if(random.generator==='synthwave-outrun'){assert.equal(random.palette,base.palette);found=true;}
  }
  assert.ok(found);
});
