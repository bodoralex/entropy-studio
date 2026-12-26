const test = require('node:test');
const assert = require('node:assert/strict');
require('../src/color-math.js');
test('OKLab round trips and known sRGB midpoints', () => {
  for (const hex of ['#000000','#ffffff','#00ff00','#ff0000','#0000ff','#070b14','#fe3e90'])
    assert.equal(StudioColor.toHex(StudioColor.toLab(hex)),hex);
  assert.equal(StudioColor.gradient('#000000','#ffffff')[2],'#636363');
  assert.equal(StudioColor.gradient('#ff0000','#0000ff')[2],'#8c53a2');
});

test('procedural harmonies are deterministic and remain in display gamut', () => {
  const random = seed => () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const variants = new Set();
  for (const harmony of ['analogous','complementary','triadic','monochrome']) {
    const colors = StudioColor.generate(random(923),harmony);
    assert.deepEqual(StudioColor.generate(random(923),harmony),colors);
    assert.ok(colors.every(color=>/^#[0-9a-f]{6}$/.test(color)));
    assert.ok(colors.every((color,i)=>!i || StudioColor.toLab(color)[0]>StudioColor.toLab(colors[i-1])[0]));
    assert.notDeepEqual(StudioColor.generate(random(924),harmony),colors);
    variants.add(colors.join());
  }
  assert.equal(variants.size,4);
});

test('extraction retains flat image colors, ignores transparency and fills five stops', () => {
  const colors=['#154238','#eba733','#202136','#915fa3','#f1f0de'];
  const rgba=colors.flatMap(color=>Array.from({length:6},()=>[...color.slice(1).match(/../g).map(c=>parseInt(c,16)),255])).flat();
  rgba.push(255,0,255,0);
  assert.deepEqual(new Set(StudioColor.extract(rgba)),new Set(colors));
  assert.deepEqual(StudioColor.extract([0,44,55,255]),Array(5).fill('#002c37'));
  assert.throws(()=>StudioColor.extract([255,0,255,0]),/visible colors/);
});

test('fixed-hue harmonies wrap across zero and retain their intended hue after display conversion',()=>{
  const delta=(a,b)=>Math.abs((a-b+540)%360-180);
  for(const base of [1,177,359]){
    for(const [harmony,offsets] of Object.entries({
      analogous:[-.43,-.23,0,.24,.53].map(x=>x*180/Math.PI),
      triadic:[-.21*180/Math.PI,0,120,240,240+.26*180/Math.PI],
      tetradic:[0,90,180,270,0],
    })){
      const angles=StudioColor.harmonyAngles(harmony,base);
      const colors=StudioColor.generate(()=>.5,harmony,base);
      for(let i=0;i<5;i++){
        assert.ok(angles[i]>=0 && angles[i]<360);
        assert.ok(delta(angles[i],base+offsets[i])<1e-8);
        const [,a,b]=StudioColor.toLab(colors[i]);
        assert.ok(delta(Math.atan2(b,a)*180/Math.PI,angles[i])<3);
      }
    }
  }
});

test('chroma ramps stay continuous at the sRGB boundary and retain lightness',()=>{
  let count=0;
  for(const light of [.25,.5,.75]) for(let hue=0;hue<360;hue+=15) {
    const radians=hue*Math.PI/180;
    let previous;
    for(let i=0;i<=100;i++){
      const c=i/200;
      const actual=StudioColor.toLab(StudioColor.toHex([light,c*Math.cos(radians),c*Math.sin(radians)]));
      assert.ok(Math.abs(actual[0]-light)<.0025);
      if(previous) assert.ok(Math.hypot(...actual.map((v,k)=>v-previous[k]))<.012);
      previous=actual;
      count++;
    }
  }
  assert.equal(count,7272);
  const gradient=StudioColor.gradient('#00ff00','#0000ff');
  assert.equal(gradient[0],'#00ff00'); assert.equal(gradient[4],'#0000ff');
  const midpoint=(StudioColor.toLab(gradient[0])[0]+StudioColor.toLab(gradient[4])[0])/2;
  assert.ok(Math.abs(StudioColor.toLab(gradient[2])[0]-midpoint)<.0025);
});

test('tone reports measure visible linear-sRGB luminance and weight partial pixels',()=>{
  const analyze=StudioColor.toneReport;
  assert.equal(analyze([255,0,0,0]),null);
  const flat=analyze([128,128,128,255,128,128,128,255]);
  assert.ok(Math.abs(flat.mean-.21586)<.00001);
  assert.equal(flat.min,flat.max); assert.equal(flat.bins[6],2);
  const tones=analyze([0,0,0,255,255,255,255,85,255,0,0,0]);
  assert.equal(tones.bins[0],1); assert.equal(tones.bins[31],1/3);
  assert.ok(tones.min===0 && tones.max>.99999 && Math.abs(tones.mean-.25)<1e-10);
  const ramp=analyze(Array.from({length:256},(_,v)=>[v,v,v,255]).flat());
  assert.ok(ramp.bins.every(n=>n>0));
  assert.equal(ramp.bins.reduce((a,b)=>a+b),256);
  assert.ok(Math.abs(ramp.mean-.311013)<.00001);
});

test('deep blue chroma ramps stay smooth through the second sRGB intersection',()=>{
  for(const light of [.25,.45,.5,.75]){
    for(let tenth=2600;tenth<=2680;tenth++){
      const angle=tenth*Math.PI/1800;
      let previous;
      for(let i=0;i<200;i++){
        const c=i/400;
        const actual=StudioColor.toLab(StudioColor.toHex([light,c*Math.cos(angle),c*Math.sin(angle)]));
        assert.ok(Math.abs(actual[0]-light)<.0025);
        if(previous) assert.ok(Math.hypot(...actual.map((v,k)=>v-previous[k]))<.009);
        previous=actual;
      }
    }
  }
  assert.equal(StudioColor.toHex(StudioColor.toLab('#0000ff')),'#0000ff');
});

test('multi-stop OKLab gradients preserve endpoints and stable coincident stops',()=>{
  const stops=[
    {position:0,color:'#000000'},
    {position:50,color:'#ff0000'},
    {position:100,color:'#ffffff'},
    {position:50,color:'#0000ff'}
  ];
  const before=JSON.stringify(stops), sample=StudioColor.gradientSampler(stops);
  assert.equal(sample(0),'#000000');
  assert.equal(sample(100),'#ffffff');
  assert.equal(sample(50),'#0000ff');
  assert.equal(sample(49.9999),'#ff0000');
  assert.deepEqual(StudioColor.gradientPalette(stops),[
    '#000000',StudioColor.gradient('#000000','#ff0000')[2],
    '#0000ff',StudioColor.gradient('#0000ff','#ffffff')[2],'#ffffff'
  ]);
  assert.equal(JSON.stringify(stops),before);
  // Moving across an existing stop and back doesn't change tie order.
  stops[1].position=75;
  assert.equal(StudioColor.gradientSampler(stops)(50),'#0000ff');
  stops[1].position=50;
  assert.equal(StudioColor.gradientSampler(stops)(50),'#0000ff');
  assert.equal(StudioColor.gradientSampler([stops[0],stops[2]])(50),'#636363');
  for(const x of [-1,101,NaN,null])assert.throws(()=>sample(x),/position/);
  for(const invalid of [[],[stops[0],stops[1]], [...stops,{position:0,color:'#123456'}],
    [...stops,{position:51.5,color:'#123456'}],[...stops,{position:20,color:'red'}],
    [stops[0],stops[2],...Array.from({length:15},()=>stops[1])]])
    assert.throws(()=>StudioColor.gradientSampler(invalid),/stop|position/i);
});

test('visible brightness center mirrors, ignores transparent pixels and handles odd and even sizes',()=>{
  const white=[255,255,255,255],black=[0,0,0,255],clear=[255,255,255,0];
  const measure=StudioColor.balanceReport;
  const left=measure([...white,...black,...clear],3,1);
  const right=measure([...clear,...black,...white],3,1);
  assert.ok(Math.abs(left.x+2/3)<1e-12 && Math.abs(right.x-2/3)<1e-12);
  assert.equal(left.y,0); assert.equal(right.y,0);
  assert.deepEqual(measure([...black,...white,...black],3,1),{x:0,y:0});
  assert.deepEqual(measure([...white,...white,...white,...white],2,2),{x:0,y:0});
  assert.equal(measure([...black,...clear],2,1),null);
  const partial=measure([...white,255,255,255,85],1,2);
  assert.ok(Math.abs(partial.y+.25)<1e-12);
  assert.throws(()=>measure(white,2,1),/size/);
});

test('flat filter uses visible RGB and opacity, and candidate selection is bounded',()=>{
  const {nonFlat,boundedCandidates}=StudioColor;
  for(const color of [[0,0,0,255],[200,100,20,255],[255,255,255,255],[255,0,200,0]]){
    assert.equal(nonFlat(Array.from({length:16},()=>color).flat()),false);
  }
  assert.equal(nonFlat([255,0,0,0,0,255,0,0]),false);
  assert.equal(nonFlat([0,0,0,255,0,0,0,0]),true);
  assert.equal(nonFlat([255,0,0,255,0,255,0,255]),true);
  assert.equal(nonFlat([127,127,127,255,128,128,128,255]),false);
  let made=0;
  const reject=boundedCandidates(4,i=>{made++;return i;},()=>false);
  assert.deepEqual(reject,{items:[],attempts:16,rejected:16});
  assert.equal(made,16);
  assert.deepEqual(boundedCandidates(2,i=>i,i=>i%2===1),{items:[1,3],attempts:4,rejected:2});
  assert.deepEqual(boundedCandidates(2,i=>i,i=>i===2),{items:[2],attempts:8,rejected:7});
  assert.throws(()=>boundedCandidates(13,()=>0,()=>true),/limit/);
});
