const test = require('node:test');
const assert = require('node:assert/strict');
const {Zip,checkSize} = require('../src/export.js');

test('accepts 8K landscape/portrait and rejects invalid dimensions or oversize jobs',()=>{
  checkSize(7680,4320,1);
  checkSize(4320,7680,1);
  checkSize(1920,1080,100);
  checkSize(480,270,1000);
  for (const [w,h,n] of [[7680,7680,1],[32,32,1001],[1920,1080,1.5],[1,1,0],[0,9,1],[1,8193,1],[NaN,1,1],[2.5,2,1],[7680,4320,10]]) {
    assert.throws(()=>checkSize(w,h,n));
  }
});

test('ZIP holds UTF-8 filenames, byte size, standard CRC32, offsets and directory',async()=>{
  const zip = new Zip();
  const controller = new AbortController();
  await zip.add('első.txt',new Blob(['123456789']),controller.signal);
  await zip.add('manifest.json',new Blob(['{}']),controller.signal);
  const buffer = Buffer.from(await zip.finish().arrayBuffer());
  const end = buffer.length-22;
  assert.equal(buffer.readUInt32LE(end),0x06054b50);
  assert.equal(buffer.readUInt16LE(end+10),2);
  let center=buffer.readUInt32LE(end+16);
  assert.equal(buffer.readUInt32LE(end+12),end-center);
  for (const [name,content,checksum] of [['első.txt','123456789',0xcbf43926],['manifest.json','{}',0xa3a6bf43]]) {
    assert.equal(buffer.readUInt32LE(center),0x02014b50);
    const local=buffer.readUInt32LE(center+42);
    assert.equal(buffer.readUInt32LE(local),0x04034b50);
    assert.equal(buffer.readUInt32LE(center+16),checksum);
    assert.equal(buffer.readUInt32LE(local+14),checksum);
    const n=buffer.readUInt16LE(center+28);
    assert.equal(buffer.subarray(center+46,center+46+n).toString(),name);
    assert.equal(buffer.subarray(local+30,local+30+n).toString(),name);
    assert.equal(buffer.subarray(local+30+n,local+30+n+buffer.readUInt32LE(local+18)).toString(),content);
    center+=46+n;
  }
  assert.equal(center,end);
});

test('abort before entry leaves archive unchanged',async()=>{
  const zip=new Zip();
  await assert.rejects(zip.add('stop',new Blob(['x']),AbortSignal.abort()));
  assert.equal(zip.offset,0); assert.equal(zip.central.length,0);
});

test('ZIP counts UTF-8 filenames, both record types and the end record at the exact limit', async () => {
  const limit = 192 * 1024 * 1024;
  const signal = new AbortController().signal;
  const zip = new Zip();
  await zip.add('a',new Blob(['ok']),signal);
  assert.equal(zip.finish().size,zip.offset+zip.centralBytes+22);
  const remainingEntryBytes = 30 + 46 + 2 * Buffer.byteLength('é') + 1;
  zip.offset = limit - zip.centralBytes - remainingEntryBytes - 22;
  await zip.add('é',new Blob(['x']),signal);
  assert.equal(zip.offset + zip.centralBytes + 22,limit);
  await assert.rejects(zip.add('a',new Blob(),signal),/192 MiB/);
  assert.equal(zip.central.length,4);
});

test('two ZIP additions cannot both claim the remaining space', async () => {
  const zip = new Zip();
  zip.offset = 192 * 1024 * 1024 - (30 + 46 + 2 + 1 + 22);
  const signal = new AbortController().signal;
  const both = await Promise.allSettled(['a','b'].map(name=>zip.add(name,new Blob(['x']),signal)));
  assert.equal(both.filter(item=>item.status==='fulfilled').length,1);
  assert.equal(zip.central.length,2);
});

test('ZIP canceled during the final checksum read can still accept a fresh entry', async () => {
  const zip = new Zip();
  const abort = new AbortController();
  const interrupted = {size:0,stream:()=>new ReadableStream({pull(controller) {
    abort.abort();
    controller.close();
  }})};
  await assert.rejects(zip.add('a',interrupted,abort.signal),{name:'AbortError'});
  assert.equal(zip.finish().size,22);
  await zip.add('b',new Blob(['ok']),new AbortController().signal);
  assert.equal(zip.central.length,2);
});

for (const id of ['veined-marble', 'moire-grid', 'orbit-trap']) test(id+': strip PNG matches direct render across row-strip boundaries',async()=>{
  require('../src/boot.js');
  require('../src/fields.js');
  const {streamRasterPNG}=require('../src/export.js');
  const {inflateSync}=require('node:zlib');
  const generator=globalThis.EntropyGenerators.find(g=>g.id===id);
  const width=67,height=79,seed=92138,params=Object.fromEntries(generator.params.map(p=>[p.key,p.value]));
  const colors=['#212121','#895748','#ab3737','#bbc6c0','#f0efaf'];
  let reference;
  generator.render({createImageData:(w,h)=>({data:new Uint8ClampedArray(4*w*h)}),putImageData:im=>reference=Buffer.from(im.data)},width,height,params,seed,colors);
  const bytes=Buffer.from(await (await streamRasterPNG(generator,width,height,params,seed,colors)).arrayBuffer());
  assert.deepEqual([...bytes.subarray(0,8)],[137,80,78,71,13,10,26,10]);
  assert.equal(bytes.readUInt32BE(16),width); assert.equal(bytes.readUInt32BE(20),height);
  let i=8;const deflated=[];
  while(i<bytes.length) {
    const length=bytes.readUInt32BE(i),type=bytes.toString('ascii',i+4,i+8);
    if(type==='IDAT') deflated.push(bytes.subarray(i+8,i+8+length));
    i+=12+length;
  }
  const inflated=inflateSync(Buffer.concat(deflated)),stride=4*width+1;
  for(let y=0;y<height;y++) {
    assert.equal(inflated[y*stride],0);
    assert.deepEqual(inflated.subarray(y*stride+1,(y+1)*stride),reference.subarray(y*(stride-1),(y+1)*(stride-1)));
  }
});

test('file templates preserve Unicode and prevent subdirectories, device names and duplicates',()=>{
  const {fileStem}=require('../src/export.js');
  const p={generator:'w',seed:42};
  assert.equal(fileStem('{index}-{generator}-{seed}-kő',0,p,2),'001-w-42-kő');
  assert.equal(fileStem('CON',0,p,1),'entropy-CON');
  assert.ok(!fileStem('../a/b',0,p,1).includes('/'));
  assert.notEqual(fileStem('{seed}',0,p,2),fileStem('{seed}',1,p,2));
});

test('disk ZIP output matches the buffered archive without retaining image blobs', async()=>{
  const parts=[];
  const disk=new Zip({write:async part=>{parts.push(part);}});
  const buffered=new Zip();
  const signal=new AbortController().signal;
  for (const z of [disk,buffered]) {
    await z.add('001.png',new Blob(['sample PNG payload']),signal);
    await z.add('manifest.json',new Blob(['{}']),signal);
  }
  await disk.finish();
  assert.equal(disk.parts.length,0);
  assert.deepEqual(await new Blob(parts).arrayBuffer(),await buffered.finish().arrayBuffer());
  checkSize(3840,2160,100,false,1000,1_000_000_000);
  assert.throws(()=>checkSize(3840,2160,121,false,1000,1_000_000_000));
});

test('batch samples span the actual plan and the complete estimate accounts for every UTF-8 ZIP byte',async()=>{
  const {sampleIndices,estimateSizes,manifestText}=require('../src/export.js');
  assert.deepEqual(sampleIndices(1),[0]);
  assert.deepEqual(sampleIndices(40),[0,8,16,23,31,39]);
  assert.deepEqual(sampleIndices(100),[0,20,40,59,79,99]);
  const job={count:2,width:120,height:80,extension:'jpg',quality:.9,transparent:false};
  const images=['kő','fény'].map((name,i)=>({file:name+'.jpg',project:{seed:i}}));
  const sizes=[321,700];
  const signal=new AbortController().signal;
  const zip=new Zip();
  for (const [i,image] of images.entries()) await zip.add(image.file,new Blob([new Uint8Array(sizes[i])]),signal);
  await zip.add('manifest.json',new Blob([manifestText(job,images)]),signal);
  const estimate=estimateSizes(job,images,sizes,false);
  assert.equal(estimate.total,zip.finish().size);
  assert.equal(estimate.low,estimate.high);
  const projected=estimateSizes({...job,count:100,randomBatch:true},images,sizes,true);
  assert.ok(projected.low<projected.total && projected.total<projected.high);
  assert.equal(estimateSizes({count:1},[images[0]],[321],false).total,321);
});

test('direct batch export enforces the billion pixel boundary',()=>{
  checkSize(4000,2500,100,false,1000,1e9);
  assert.throws(()=>checkSize(4000,2501,100,false,1000,1e9),/1000 megapixels/);
});

test('a damaged cached image is rejected before writing to the destination',async()=>{
  const writes=[];
  const zip=new Zip({write:data=>writes.push(data)});
  await assert.rejects(zip.add('image.png',new Blob(['changed']),new AbortController().signal,0),/checksum/);
  assert.equal(writes.length,0);
  assert.equal(zip.offset,0);
});

test('framing stays centered with odd margins and preserves native dimensions',()=>{
  const {frameRect}=require('../src/export.js');
  assert.equal(frameRect(1920,1080,{mode:'fit',ratio:16/9}),null);
  assert.equal(frameRect(100,300),null);
  assert.deepEqual(frameRect(101,60,{mode:'crop',ratio:1}),{w:101,h:101,x:0,y:-21});
  assert.deepEqual(frameRect(101,60,{mode:'fit',ratio:1}),{w:60,h:60,x:20,y:0});
});
