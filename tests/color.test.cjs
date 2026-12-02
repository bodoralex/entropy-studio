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
  assert.throws(()=>StudioColor.extract([255,0,255,0]),/látható/);
});
