const test=require('node:test');
const assert=require('node:assert/strict');
const {statistics,reportCsv}=require('../src/monitor.js');
test('statistics excludes missing encode times and reports nearest-rank p95',()=>{
  const rows=[{t:0},{t:2},{t:1},{t:100},{t:null},{}];
  assert.deepEqual(statistics(rows,'t'),{median:1.5,p95:100,min:0,max:100});
  assert.equal(statistics(rows,'other'),null);
});
test('CSV preserves recipe, raw timings and empty encoding metrics',()=>{
  const report={width:10,height:20,warmups:1,status:'complete',backend:'Canvas 2D',environment:{userAgent:'test, "browser"',webgl2:false},project:{generator:'silk',seed:42,palette:'ember',params:{x:1}},colors:['#ffffff'],samples:[{initMs:1,renderMs:2,totalMs:3,encodeMs:null,pngBytes:null}]};
  const text=reportCsv(report);
  assert.match(text,/"test, ""browser"""/);assert.match(text,/"\{""x"":1\}"/);
  assert.match(text,/"1","1","2","","3",""\r\n$/);
});
