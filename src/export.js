/* Export runs against a frozen project snapshot. ZIP records use method STORE:
   PNG, JPEG and WebP files are already compressed. */
(() => {
  'use strict';
  const formats = {png: 'image/png', jpg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml'};
  const archiveLimit = 192 * 1024 * 1024;
  const zipLocalSize = 30, zipCentralSize = 46, zipEndSize = 22;
  const maxPixels = 7680 * 4320;
  const sides = [1920, 2560, 3840, 5120, 7680, 15360];
  const crcTable = Uint32Array.from({length: 256}, (_, index) => {
    let n = index;
    for (let bit = 0; bit < 8; bit++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
    return n >>> 0;
  });

  async function crc32(blob, signal) {
    let n = 0xffffffff;
    const reader = blob.stream().getReader();
    try {
      while (true) {
        signal.throwIfAborted();
        const {value, done} = await reader.read();
        if (done) break;
        for (const byte of value) n = crcTable[(n ^ byte) & 255] ^ (n >>> 8);
      }
    } finally { reader.releaseLock(); }
    return (n ^ 0xffffffff) >>> 0;
  }

  function record(size, fields) {
    const bytes = new Uint8Array(size);
    const data = new DataView(bytes.buffer);
    for (const [offset, width, value] of fields) {
      if (width === 4) data.setUint32(offset, value, true);
      else data.setUint16(offset, value, true);
    }
    return bytes;
  }

  class Zip {
    constructor(writable=null) {
      this.writable = writable;
      this.parts = [];
      this.central = [];
      this.offset = 0;
      this.centralBytes = 0;
    }
    async add(name, blob, signal, expectedCrc) {
      const filename = new TextEncoder().encode(name);
      if (!filename.length || filename.length > 0xffff) throw new Error('Invalid ZIP filename.');
      const localBytes = zipLocalSize + filename.length + blob.size;
      const centralBytes = zipCentralSize + filename.length;
      const checkCapacity = () => {
        if (this.central.length / 2 >= 0xffff || this.offset + localBytes + this.centralBytes + centralBytes + zipEndSize > (this.writable ? diskLimit : archiveLimit))
          throw new Error(this.writable ? 'ZIP32 size or file count limit reached.' : 'ZIP size or file count limit reached (192 MiB maximum). Reduce the image count or dimensions.');
      };
      checkCapacity();
      const crc = await crc32(blob, signal);
      if (expectedCrc!==undefined && expectedCrc!==crc) throw Error('A cached image failed its checksum.');
      signal.throwIfAborted();
      checkCapacity();
      const descriptor = [[6, 2, 0x800], [12, 2, 33], [14, 4, crc], [18, 4, blob.size], [22, 4, blob.size], [26, 2, filename.length]];
      const local = record(zipLocalSize, [[0, 4, 0x04034b50], [4, 2, 20], ...descriptor]);
      const central = record(zipCentralSize, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], ...descriptor.map(([o,w,v]) => [o+2,w,v]), [42,4,this.offset]]);
      if (this.writable) await this.writable.write(new Blob([local,filename,blob]));
      else this.parts.push(local, filename, blob);
      this.central.push(central, filename);
      this.offset += localBytes;
      this.centralBytes += centralBytes;
      return crc;
    }
    finish() {
      const count = this.central.length / 2;
      const end = record(zipEndSize, [[0,4,0x06054b50],[8,2,count],[10,2,count],[12,4,this.centralBytes],[16,4,this.offset]]);
      if (this.writable) return this.writable.write(new Blob([...this.central,end]));
      return new Blob([...this.parts, ...this.central, end], {type:'application/zip'});
    }
  }

  // Every PNG scanline is evaluated in the final image coordinate system. Small
  // disposable row strips let the platform's DEFLATE codec consume the image.
  async function streamRasterPNG(generator, width, height, params, seed, colors, progress=()=>{}) {
    const paint = generator.prepareRaster(params,seed,colors);
    const rowsPerStrip = Math.min(32,Math.max(1,Math.floor(1_048_576/(4*width))));
    const rowBytes=width*4;
    let y=0;
    const source = new ReadableStream({
      pull(controller) {
        if (y>=height) {controller.close(); return;}
        const rows=Math.min(rowsPerStrip,height-y);
        const scanlines = new Uint8Array((1+rowBytes)*rows);
        const stripTarget={
          createImageData(w,h) {return {data:new Uint8ClampedArray(4*w*h)};},
          putImageData(image) {
            for (let r=0;r<rows;r++)
              scanlines.set(image.data.subarray(r*rowBytes,(r+1)*rowBytes),1+r*(1+rowBytes));
          }
        };
        paint(stripTarget,width,height,0,y,width,rows);
        y+=rows;
        controller.enqueue(scanlines);
        progress(y/height);
      }
    });
    const dataParts=[Uint8Array.of(137,80,78,71,13,10,26,10)];
    function pngChunk(type,bytes) {
      const prefix=new Uint8Array(8), suffix=new Uint8Array(4);
      new DataView(prefix.buffer).setUint32(0,bytes.length);
      prefix.set(new TextEncoder().encode(type),4);
      let crc=0xffffffff;
      for (let i=4;i<8;i++) crc=crcTable[(crc^prefix[i])&255]^(crc>>>8);
      for (let i=0;i<bytes.length;i++) crc=crcTable[(crc^bytes[i])&255]^(crc>>>8);
      new DataView(suffix.buffer).setUint32(0,(crc^0xffffffff)>>>0);
      dataParts.push(prefix,bytes,suffix);
    }
    const header=new Uint8Array(13), view=new DataView(header.buffer);
    view.setUint32(0,width); view.setUint32(4,height);
    header[8]=8; header[9]=6;
    pngChunk('IHDR',header);
    const reader=source.pipeThrough(new CompressionStream('deflate')).getReader();
    let encodedBytes=0;
    try {
      while (true) {
        const {value,done}=await reader.read();
        if (done) break;
        encodedBytes+=value.length+12;
        if (encodedBytes>192*1024*1024) {
          await reader.cancel();
          throw new Error('The compressed PNG exceeds 192 MiB. Choose a lower resolution.');
        }
        pngChunk('IDAT',value);
      }
    } finally {reader.releaseLock();}
    pngChunk('IEND',new Uint8Array(0));
    return new Blob(dataParts,{type:'image/png'});
  }

  // This function is serialized into the worker along with the built-in generator scripts.
  function frameRect(width,height,frame) {
    if(!frame || frame.mode==='native')return null;
    const source=frame.ratio;
    const matchWidth=(width/height>source)===(frame.mode==='crop');
    const w=matchWidth ? width : Math.max(1,Math.round(height*source));
    const h=matchWidth ? Math.max(1,Math.round(width/source)) : height;
    if(w===width && h===height)return null;
    return {w,h,x:Math.floor((width-w)/2),y:Math.floor((height-h)/2)};
  }

  // Pixel fields can use putImageData, which ignores the current canvas transform.
  function paintFrame(ctx,generator,rect,params,seed,colors,transparent) {
    const {w,h,x,y}=rect;
    const src=typeof OffscreenCanvas==='function' ? new OffscreenCanvas(w,h) : document.createElement('canvas');
    try {
      src.width=w; src.height=h;
      generator.render(src.getContext('2d'),w,h,params,seed,colors,{transparent});
      if(!transparent) {
        ctx.fillStyle=colors[0];
        ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height);
      }
      ctx.drawImage(src,x,y);
    } finally {src.width=src.height=1;}
  }

  async function framedSVG(project,width,height,transparent,rect,colors) {
    if(!rect)return globalThis.renderStudioSVG(project,width,height,{transparent});
    const {x,y,w,h}=rect;
    const svg=await globalThis.renderStudioSVG(project,w,h,{transparent}).text();
    const background=transparent ? '' : '<rect width="100%" height="100%" fill="'+colors[0]+'"/>';
    return new Blob(['<svg xmlns="http://www.w3.org/2000/svg" width="'+width+'" height="'+height+
      '" viewBox="0 0 '+width+' '+height+'">',background,
      svg.replace('<svg ','<svg x="'+x+'" y="'+y+'" overflow="hidden" '),'</svg>'],{type:'image/svg+xml'});
  }

  async function renderWorker(event) {
    const {id, width, height, params, seed, colors, mime, project, transparent, quality, rect} = event.data;
    let canvas;
    try {
      if (mime === 'image/svg+xml') {
        self.postMessage({blob:await framedSVG(project,width,height,transparent,rect,colors)});
        return;
      }
      const generator = globalThis.EntropyGenerators.find(g => g.id === id);
      if (width*height>7680*4320 || width>8192 || height>8192) {
        if (!generator?.prepareRaster || mime !== 'image/png' || typeof CompressionStream === 'undefined')
          throw new Error('Above 8K, PNG export requires a field generator that supports strip rendering.');
        self.postMessage({blob:await streamRasterPNG(generator,width,height,params,seed,colors,fraction=>self.postMessage({fraction}))});
        return;
      }
      canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('The browser could not allocate a canvas.');
      if(rect) paintFrame(ctx,generator,rect,params,seed,colors,transparent);
      else if (generator.prepareRaster) {
        const paint=generator.prepareRaster(params,seed,colors);
        for (let y=0;y<height;y+=64) {
          paint(ctx,width,height,0,y,width,Math.min(64,height-y));
          self.postMessage({fraction:Math.min(height,y+64)/height});
        }
      } else generator.render(ctx, width, height, params, seed, colors,{transparent});
      self.postMessage({phase:'encode'});
      const blob = await canvas.convertToBlob({type:mime, quality});
      if (!blob.size || blob.type !== mime) throw new Error('This image format cannot be encoded here.');
      self.postMessage({blob});
    } catch (e) { self.postMessage({error: String(e.message || e)}); }
    finally { if (canvas) canvas.width = canvas.height = 1; }
  }

  function getWorker(svg=false) {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
    const ids=svg ? ['boot','fields','vectors','model','svg'] : ['boot','fields','vectors'];
    const scripts = ids.map(id => document.getElementById(id)?.textContent);
    if (scripts.some(s => !s?.trim())) return null;
    const url = URL.createObjectURL(new Blob([...scripts.map(s=>s+'\n;\n'), 'const crcTable = Uint32Array.from('+JSON.stringify(Array.from(crcTable))+');\n', paintFrame.toString(),framedSVG.toString(),streamRasterPNG.toString(), '\nself.onmessage = ', renderWorker.toString(), ';'],{type:'text/javascript'}));
    try { return new Worker(url); } catch { return null; }
    finally { URL.revokeObjectURL(url); }
  }

  async function renderImage(worker, project, width, height, mime, transparent, signal, encoding, quality, frame) {
    const rect=frameRect(width,height,frame);
    signal.throwIfAborted();
    const colors = globalThis.StudioModel.colors(project);
    if (!colors) throw new Error('Palette unavailable.');
    if (worker) return new Promise((resolve,reject) => {
      const cleanup = () => {
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        signal.removeEventListener('abort', abort);
      };
      const abort = () => {cleanup(); reject(signal.reason);};
      signal.addEventListener('abort', abort, {once:true});
      worker.onmessage = ({data}) => {
        if ('fraction' in data) {encoding(data.fraction);return;}
        if (data.phase) {encoding(); return;}
        cleanup();
        if (data.blob) resolve(data.blob);
        else reject(new Error(data.error || 'Rendering failed.'));
      };
      worker.onerror = worker.onmessageerror = () => {
        cleanup(); reject(new Error('The render worker stopped. Try a smaller image.'));
      };
      worker.postMessage({id:project.generator,width,height,params:project.params,seed:project.seed,colors,mime,project:mime==='image/svg+xml' ? project : undefined,transparent,quality,rect});
    });
    if (mime==='image/svg+xml') return await framedSVG(project,width,height,transparent,rect,colors);
    if (width * height > 2560 * 1440) throw new Error('Without a render worker, the export limit is 3.69 megapixels.');
    // Allow the dialog and cancellation event to paint before synchronous fallback.
    await new Promise(resolve=>setTimeout(resolve,30));
    signal.throwIfAborted();
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('The browser could not allocate a canvas.');
      const generator = globalThis.EntropyGenerators.find(g=>g.id === project.generator);
      if(rect) paintFrame(ctx,generator,rect,project.params,project.seed,colors,transparent);
      else generator.render(ctx,width,height,project.params,project.seed,colors,{transparent});
      encoding();
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,mime,quality));
      if (!blob?.size || blob.type !== mime) throw new Error('Could not encode the selected format.');
      return blob;
    } finally { canvas.width = canvas.height = 1; }
  }

  function download(blob,name) {
    const a = document.createElement('a');
    const url = URL.createObjectURL(blob);
    a.href = url; a.download = name;
    document.body.append(a); a.click(); a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),60_000);
  }

  function fileStem(template,index,project,count) {
    const replacements = {index:String(index+1).padStart(3,'0'),generator:project.generator,seed:String(project.seed)};
    let stem=template.trim().replace(/\{(index|generator|seed)\}/g,(_,k)=>replacements[k]);
    stem=stem.normalize('NFC').replace(/[^\p{L}\p{N}_. -]/gu,'-').replace(/^[. ]+|[. ]+$/g,'').slice(0,100);
    if (!stem) stem='entropy';
    if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(stem)) stem='entropy-'+stem;
    // Use an index suffix even if a long template truncated the user's index.
    if (count>1 && !stem.startsWith(replacements.index+'-')) stem=replacements.index+'-'+stem;
    return stem;
  }

  function checkSize(width,height,count,largeOutput=false,countLimit=1000,pixelLimit=300_000_000) {
    const sideLimit = largeOutput ? 15360 : 8192;
    const areaLimit = largeOutput ? 15360*8640 : maxPixels;
    if (![width,height,count].every(Number.isSafeInteger) || width<1 || height<1 || width>sideLimit || height>sideLimit || width*height>areaLimit)
      throw new Error(largeOutput ? 'This output supports up to 15,360 pixels per side and 132.71 megapixels.' : 'This format and generator support up to 8,192 pixels per side and 33.18 megapixels.');
    if (count < 1 || count > countLimit || width*height*count > pixelLimit)
      throw new Error('A sequence supports up to '+countLimit+' images and '+(pixelLimit/1e6)+' megapixels in total.');
  }

  const diskLimit = 0xfffffffe;
  const bytes = value => {
    const units=['B','KiB','MiB','GiB'];
    let unit=0;
    while(value>=1024 && unit<units.length-1) {value/=1024;unit++;}
    return value.toFixed(unit===0 ? 0 : unit===3 ? 2 : 1)+' '+units[unit];
  };

  function validateJob(input) {
    const {width,height,count,extension,quality,transparent,strength,template,batchSeed,randomBatch}=input;
    const project=globalThis.StudioModel.validate(input.project);
    const vector=Boolean(globalThis.supportsStudioSVG?.(project));
    const field=globalThis.EntropyGenerators.find(g=>g.id===project.generator)?.prepareRaster;
    const lossy=extension==='jpg'||extension==='webp';
    if (!Object.hasOwn(formats,extension) || typeof extension!=='string' ||
        (lossy ? quality!==1 && quality!==.9 : quality!==undefined) ||
        (input.shuffleWorlds!==undefined && typeof input.shuffleWorlds!=='boolean') ||
        (input.shuffleWorlds && (!randomBatch || count<2)) ||
        typeof randomBatch!=='boolean' || typeof transparent!=='boolean' ||
        !Number.isFinite(strength) || strength<0 || strength>1 ||
        typeof template!=='string' || !template.trim() || template.length>80)
      throw Error('Invalid batch settings.');
    if (!Number.isInteger(batchSeed) || batchSeed<0 || batchSeed>0xffffffff)
      throw Error('Batch seed must be a whole number from 0 to 4294967295.');
    if ((extension==='svg' && (!vector || randomBatch)) ||
        (transparent && (!vector || randomBatch || extension==='jpg')))
      throw Error('This artwork does not support the requested format or background.');
    const pixels=width*height*count;
    const diskBatch=count>1 && (pixels>300_000_000 ||
      (randomBatch && pixels>48_000_000 && typeof window.showSaveFilePicker==='function'));
    const largeOutput=!randomBatch && ((field && extension==='png' &&
      typeof CompressionStream!=='undefined' && typeof Worker!=='undefined' && typeof OffscreenCanvas!=='undefined') ||
      (vector && extension==='svg'));
    if ((randomBatch || vector) && Math.max(width,height)/Math.min(width,height)>8)
      throw Error('The maximum aspect ratio for vector generators is 8:1.');
    checkSize(width,height,count,largeOutput,1000,diskBatch ? 1_000_000_000 : 300_000_000);
    if (diskBatch && typeof window.showSaveFilePicker!=='function')
      throw Error('For large batches, open the HTML in Chrome or Edge and choose a ZIP destination.');
    const strips=extension==='png' && (width*height>maxPixels || Math.max(width,height)>8192);
    const frame=input.frame;
    if(frame!==undefined) {
      globalThis.StudioModel.normalizeParameter({key:'export.framing.mode',type:'enum',options:['crop','fit']},frame?.mode);
      if(!Number.isFinite(frame.ratio) ||
          frame.ratio<1/8 || frame.ratio>8) throw Error('Invalid framing settings.');
      const rect=frameRect(width,height,frame);
      if(rect && extension!=='svg') {
        const limit=typeof Worker==='undefined' || typeof OffscreenCanvas==='undefined' ? 2560*1440 : maxPixels;
        if(strips || rect.w>8192 || rect.h>8192 || rect.w*rect.h>limit)
          throw Error('Framing requires a '+rect.w+' × '+rect.h+' source. Reduce the size or choose Recompose.');
      }
    }
    const pool=randomBatch && input.pool!==undefined ? globalThis.StudioPool.validate(input.pool) : undefined;
    const shuffleWorlds=input.shuffleWorlds===true;
    // Derive the order again on recovery. Never trust a cached list of IDs.
    const worldOrder=shuffleWorlds ? globalThis.StudioModel.shuffledWorlds(project,pool,batchSeed,count) : undefined;
    if(pool && !shuffleWorlds) globalThis.StudioModel.randomize(project,'all',1,batchSeed,pool);
    return {project,width,height,count,extension,quality,randomBatch,shuffleWorlds,worldOrder,diskBatch,strips,batchSeed,template,transparent,strength,pool,frame};
  }

  function recoverJob(plan) {
    if (plan?.version!==1 || !Number.isInteger(plan.done) || plan.done<0 ||
        !Number.isSafeInteger(plan.bytes) || plan.bytes<0 || typeof plan.id!=='string')
      throw Error('Unknown batch record.');
    const job=validateJob(plan.job);
    if (job.count<2 || plan.done>job.count) throw Error('Invalid batch progress.');
    return job;
  }

  function plannedImage(job,index) {
    const {project,randomBatch,batchSeed,strength,template,count,extension}=job;
    let state=project;
    if (randomBatch) state=globalThis.StudioModel.randomize(project,'all',1,(batchSeed+index)>>>0,job.pool,job.worldOrder?.[index]);
    else if (index>0) state=globalThis.StudioModel.randomize(project,'variation',strength,(batchSeed+index)>>>0);
    return {project:state,file:fileStem(template,index,state,count)+'.'+extension};
  }

  function manifestText(job,images) {
    const {width,height,extension,transparent,quality}=job;
    const mode=job.randomBatch ? 'random' : 'variations';
    return JSON.stringify({version:1,width,height,format:extension,transparent,quality,
      mode,shuffleWorlds:job.shuffleWorlds || undefined,batchSeed:job.batchSeed,strength:job.strength,pool:job.pool,frame:job.frame,source:job.project,images},null,2);
  }

  function worldSummary(job) {
    if(job.count===1) return '';
    if(!job.randomBatch) return 'One world · Variations only';
    if(job.project.locks.generator) return 'One world · Visual world locked';
    const worlds=new Set(job.worldOrder);
    if(!job.worldOrder) for(let i=0;i<job.count;i++) worlds.add(plannedImage(job,i).project.generator);
    if(job.worldOrder && worlds.size>1) return worlds.size+' worlds planned · Shuffled rounds';
    if(worlds.size>1) return worlds.size+' worlds planned';
    if(job.pool?.worlds.length===1) return 'One world · Random pool has one world';
    if(job.worldOrder)return 'One eligible world · Check parameter locks';
    return 'One world planned · Check parameter locks or try another batch seed';
  }

  function sampleIndices(count) {
    const n=Math.min(count,6);
    return Array.from({length:n},(_,i)=>Math.round(i*(count-1)/Math.max(1,n-1)));
  }

  // Keep the six public sample positions stable. A shuffled series can put
  // mostly sparse line art in those slots even when most files are dense fields.
  function estimatePlan(job){
    const visible=sampleIndices(job.count),indices=[...visible];
    const equal={visible,indices};
    if(!job.randomBatch || job.count<=visible.length || job.project.locks.generator)return equal;
    const groups=[[],[]],worlds=new Set();
    for(let i=0;i<job.count;i++){
      const id=job.worldOrder?.[i]??plannedImage(job,i).project.generator;
      worlds.add(id);
      groups[Number(Boolean(globalThis.StudioModel.generator(id).supportsSVG))].push(i);
    }
    if(worlds.size===1)return equal;
    // At most eight extra encodes at the preview resolution. Choose evenly
    // spaced unsampled positions within each family, then weight by population.
    const extra=groups.map(group=>{
      const remaining=group.filter(i=>!visible.includes(i));
      const seen=group.length-remaining.length;
      const target=Math.max(2,Math.round(12*group.length/job.count));
      const needed=Math.max(0,Math.min(remaining.length,target-seen));
      return {remaining,needed};
    });
    const slots=8;
    while(extra[0].needed+extra[1].needed>slots){
      extra[extra[0].needed>extra[1].needed?0:1].needed--;
    }
    for(const {remaining,needed} of extra){
      for(let j=0;j<needed;j++)indices.push(remaining[Math.floor((j+.5)*remaining.length/needed)]);
    }
    const weights=new Map();
    for(const group of groups){
      const samples=group.filter(i=>indices.includes(i));
      for(const i of samples)weights.set(i,group.length/samples.length);
    }
    return {visible,indices,weights:indices.map(i=>weights.get(i))};
  }

  function estimateSizes(job,images,sizes,scaled,weights) {
    const {count,randomBatch}=job;
    const mean=weights ? sizes.reduce((sum,size,i)=>sum+size*weights[i],0)/count :
      sizes.reduce((a,b)=>a+b,0)/sizes.length;
    const weight=count/sizes.length;
    let overhead=0;
    if (count>1) {
      const recordBytes=name=>zipLocalSize+zipCentralSize+2*new TextEncoder().encode(name).length;
      const empty=new Blob([manifestText(job,[])]).size;
      const json=new Blob([manifestText(job,images)]).size;
      overhead=zipEndSize+recordBytes('manifest.json')+empty+
        weight*(json-empty+images.reduce((sum,img)=>sum+recordBytes(img.file),0));
    }
    const total=mean*count+overhead;
    const spread=Math.sqrt(sizes.reduce((sum,v)=>sum+(v-mean)**2,0)/sizes.length);
    const sampling=count>sizes.length ? Math.max(randomBatch ? .35 : .1,spread/mean/Math.sqrt(sizes.length)*1.6) : 0;
    const margin=Math.min(.9,sampling+(scaled ? .25 : 0));
    return {mean,total,low:total*(1-margin),high:total*(1+margin),scaled};
  }

  async function estimateExport(job,signal,previewAlpha,previewSample) {
    const {count,width,height,extension,transparent,quality}=job;
    const worker=getWorker(extension==='svg');
    const images=[],sizes=[];
    try {
      if (!worker && extension!=='svg' && width*height>2560*1440)
        throw new Error('Without a render worker, the export limit is 3.69 megapixels.');
      const budget=worker ? (count===1 ? 3840*2160 : 1024*1024) : 360000;
      const scale=extension==='svg' ? 1 : Math.min(1,Math.sqrt(budget/(width*height)),4096/Math.max(width,height));
      const w=Math.max(1,Math.round(width*scale)), h=Math.max(1,Math.round(height*scale));
      const plan=estimatePlan(job);
      for (const index of plan.indices) {
        signal.throwIfAborted();
        const image=plannedImage(job,index);
        images.push(image);
        let sample;
        const measure=async (sw,sh)=>{
          const blob=await renderImage(worker,image.project,sw,sh,formats[extension],transparent,signal,()=>{},quality,job.frame);
          signal.throwIfAborted();
          if(job.randomBatch && plan.visible.includes(index) && sw===w && sh===h) sample=blob;
          if(index===0 && transparent && extension==='png' && sw===w && sh===h) previewAlpha(blob,w,h);
          return blob.size;
        };
        let size=await measure(w,h);
        if (scale<1) {
          // Infer how compressibility changes with scale for this particular artwork.
          const smallW=Math.max(1,Math.round(w/2)), smallH=Math.max(1,Math.round(h/2));
          const small=await measure(smallW,smallH);
          const exponent=Math.log(size/small)/Math.log(w*h/(smallW*smallH));
          size*=Math.pow(width*height/(w*h),Math.min(1,Math.max(.35,exponent)));
        }
        sizes.push(size);
        if(sample)previewSample({blob:sample,index,project:image.project,size,scaled:scale<1});
      }
      return {...estimateSizes(job,images,sizes,scale<1,plan.weights),measured:sizes.length};
    } finally {worker?.terminate();}
  }

  function routeInfo(job) {
    if (job.count>1) {
      const storage=job.diskBatch ? 'Save to disk · ZIP32 limit < 4 GiB' : 'In memory · ZIP limit 192 MiB';
      return storage+' · '+(job.width*job.height*job.count/1e6).toFixed(1)+' / '+(job.diskBatch ? 1000 : 300)+' MP';
    }
    if (job.extension==='svg') return 'Vector · up to 15,360 px per side';
    if (job.strips) return 'Strip PNG · 192 MiB file limit';
    return 'Canvas buffer · '+bytes(job.width*job.height*4)+' · '+(typeof Worker==='undefined' || typeof OffscreenCanvas==='undefined' ? '3.69' : '33.18')+' MP limit';
  }

  const style = `
  #entropy-export{box-sizing:border-box;width:min(510px,calc(100vw - 24px));max-height:92dvh;overflow:auto;padding:24px;color:#edede9;background:#191b1d;border:1px solid #494b4c;border-radius:12px;font:14px/1.45 system-ui,sans-serif;color-scheme:dark;box-shadow:0 18px 75px #0008}
  #entropy-export::backdrop{background:#070809bc}
  #entropy-export h2{margin:0;font:600 23px/1.25 system-ui,sans-serif;color:#f5f2ec}
  #entropy-export .ex-head,#entropy-export .ex-row{display:flex;align-items:center;gap:12px}
  #entropy-export .ex-head{justify-content:space-between;margin-bottom:16px}
  #entropy-export form,#entropy-export fieldset{margin:0;padding:0;border:0}
  #entropy-export fieldset{display:grid;gap:11px;min-width:0}
  #entropy-export label{display:grid;gap:5px;color:#d6d4ce;font-size:13px;flex:1;min-width:0}
  #entropy-export select,#entropy-export input,#entropy-export button{box-sizing:border-box;border:1px solid #494b4d;border-radius:5px;background:#232528;color:#f1eee8;padding:8px 10px;font:inherit;width:100%;height:auto;min-width:0}
  #entropy-export button{cursor:pointer;width:auto}
  #entropy-export button[type=submit]{font-weight:650;background:#60e5d1;color:#102522;border-color:#60e5d1}
  #entropy-export .ex-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
  #entropy-export progress{width:100%;accent-color:#60e5d1}
  #entropy-export small{color:#bab8b4}
  #entropy-export output{display:block;color:#9ce9e7;margin:10px 0;min-height:1.5em}
  #entropy-export [data-quality],#entropy-export .ex-check{display:flex;align-items:center;gap:8px;cursor:pointer}
  #entropy-export input[type=checkbox]{width:16px;height:16px;margin:0;accent-color:#60e5d1}
  #entropy-export [data-estimate]{display:grid;gap:3px;margin-top:12px;padding:10px 12px;border-radius:6px;background:#272a2c;font-variant-numeric:tabular-nums}
  #entropy-export [data-samples]{min-width:0;display:grid;gap:6px}
  #entropy-export [data-strip]{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:4px}
  #entropy-export [data-strip] button{padding:2px;font:11px/1.5 system-ui;color:#cdced0}
  #entropy-export [data-strip] img{display:block;width:100%;height:44px;object-fit:contain;background:#121417}
  #entropy-export [data-strip] button:is([aria-pressed=true],:hover,:focus-visible){border-color:#9ce9e7;color:#9ce9e7}
  #entropy-export [data-samples]>img{width:100%;height:clamp(100px,25vh,220px);object-fit:contain;background:#121417;border-radius:6px}
  #entropy-export [data-estimate] canvas{grid-row:1/3;align-self:center;max-width:84px;max-height:68px;margin-right:6px;background:repeating-conic-gradient(#888 0 25%,#555 0 50%) 0 0/14px 14px}
  #entropy-export [data-estimate]:has(canvas:not([hidden])){grid-template-columns:auto minmax(0,1fr)}
  #entropy-export [data-estimate] strong{font-size:14px;color:#f5f2ec}
  #entropy-export [data-estimate].ex-warning small{color:#9ce9e7}
  #entropy-export output:empty{display:none}
  #entropy-export [data-recipes]{border-bottom:1px solid #393b3e;padding-bottom:10px;min-width:0}
  #entropy-export summary{cursor:pointer;color:#9ce9e7;font-size:14px}
  #entropy-export [data-controls]{display:grid;gap:8px;margin-top:10px}
  #entropy-export [data-controls] .ex-row{gap:6px;flex-wrap:wrap}
  #entropy-export [data-controls] button{font-size:13px}
  #entropy-export [data-controls] button:disabled{opacity:.5}
  #entropy-export [data-recipes] small{display:block;margin-top:8px;overflow-wrap:anywhere}
  #entropy-export [data-saved] section{display:grid;gap:6px;border:1px solid #3e8b88;background:#233b3d;border-radius:7px;padding:12px}
  #entropy-export [data-saved] section+section{margin-top:8px}
  #entropy-export [data-saved] button:first-child{color:#9ce9e7;font-weight:600}
  #entropy-export [data-sequence],#entropy-export [data-persist]{display:grid;gap:5px}
  #entropy-export [data-random-4k]{background:#233b3d;color:#9ce9e7;border-color:#3e8b88}
  #entropy-export [data-sequence] .ex-row{align-items:end}
  #entropy-export .ex-footer{background:#191b1d;padding-top:8px;border-top:1px solid #393b3e}
  #entropy-export [data-estimate]{margin-top:0}
  #entropy-export .ex-actions{margin-top:6px}
  #entropy-export [data-receipt]:not([hidden]){display:block;color:#9ce9e7;margin-top:6px}
  #entropy-export output{margin:4px 0}
  #entropy-export fieldset{padding-bottom:10px}
  @media(min-height:560px){
    #entropy-export[open]{display:flex;flex-direction:column}
    #entropy-export form{display:flex;flex-direction:column;min-height:0}
    #entropy-export .ex-settings{overflow-y:auto;min-height:96px;scrollbar-width:thin;padding-right:6px}
  }
  @media(max-width:520px){#entropy-export{padding:14px}}
  #entropy-export [hidden]{display:none}
  #entropy-export .ex-close{border:0;font-size:20px;line-height:1}
  `;

  function openStudioExport(input,preview={},quickRecipe) {
    const previousDialog=document.getElementById('entropy-export');
    if (previousDialog?.open) return;
    previousDialog?.remove();
    const project = globalThis.StudioModel.validate(input);
    const dialog = document.createElement('dialog');
    dialog.id = 'entropy-export';
    dialog.setAttribute('aria-labelledby','entropy-export-title');
    dialog.innerHTML = `<style>${style}</style>
      <div class="ex-head"><h2 id="entropy-export-title">Export image</h2><button class="ex-close" type="button" aria-label="Close">×</button></div>
      <form><div class="ex-settings"><fieldset>
      <div data-saved hidden></div>
      <details data-recipes hidden><summary>Export recipes</summary>
      <div data-controls>
        <div class="ex-row"><label>Saved recipes<select name="recipe"></select></label><button data-recipe="apply" type="button">Apply</button></div>
        <div class="ex-row"><label>Recipe name<input name="recipeName" maxlength="48" placeholder="4K wallpaper"></label><button data-recipe="save" type="button">Save new</button></div>
        <div class="ex-row"><button type="button" data-recipe="favorite">★ Favorite</button><button type="button" data-recipe="rename">Rename</button><button type="button" data-recipe="delete">Delete</button></div>
      </div><small role="status"></small></details>
      <div class="ex-row"><label>Resolution<select name="size">
        <option value="1920">Full HD</option><option value="2560">1440p</option><option value="3840">4K</option><option value="5120">5K</option><option value="7680">8K</option><option value="15360">16K</option><option value="custom">Custom</option>
      </select></label><label>Aspect ratio<select name="aspect"><option value="preview">Canvas</option><option value="1.7777777777777777" selected>16∶9</option><option value="1.5">3∶2</option><option value="1">1∶1</option><option value=".8">4∶5</option><option value=".5625">9∶16</option><option value="2.3333333333333335">21∶9</option></select></label></div>
      <label>Framing<select name="framing">
        <option value="native">Recompose for output</option><option value="crop">Crop · fill the frame</option>
        <option value="fit">Fit · keep the entire canvas</option></select></label>
      <small data-framing hidden></small>
      <div class="ex-row"><label>Width (px)<input name="width" type="number" min="1" max="15360" required></label><label>Height (px)<input name="height" type="number" min="1" max="15360" required></label></div>
      <div class="ex-row"><label>Format<select name="format"><option value="png">PNG</option><option value="jpg">JPEG</option><option value="webp">WebP</option><option value="svg">SVG · vector</option></select></label><label>Image count<input name="count" type="number" min="1" max="1000" required value="1"></label></div>
      <label data-quality hidden title="JPEG and WebP default to 100% quality. Use 90% for smaller files."><input name="smaller" type="checkbox">Smaller files (90% quality)</label>
      <label data-alpha hidden>Background<select name="background"><option value="solid">Generator background</option><option value="alpha">Transparent</option></select></label>
      <label>Filename template<input name="template" type="text" maxlength="80" value="{index}-entropy-{generator}-{seed}" required></label>
      <button type="button" data-random-4k>100 random 4K PNGs</button>
      <label data-mode hidden>Batch mode<select name="mode"><option value="random">Full random</option><option value="variations">Variations of current artwork</option></select></label>
      <label data-shuffle hidden class="ex-check" title="Use each eligible world once per round, including the current world. Locks and Random pool still apply."><input name="shuffleWorlds" type="checkbox" aria-describedby="shuffleHelp">Shuffle worlds before repeating</label>
      <small id="shuffleHelp" hidden>Each round uses every eligible world once. A locked world stays fixed.</small>
      <label data-strength hidden>Variation strength (%)<input name="strength" type="number" min="0" max="100" value="55" required></label>
      <div data-sequence hidden><div class="ex-row"><label>Batch seed<input name="batchSeed" type="number" min="0" max="4294967295" step="1"></label>
      <button type="button" data-roll title="Choose a new fixed batch seed">New seed</button></div>
      <small data-seed-help></small></div>
      <section data-samples hidden aria-label="Batch samples"><div data-strip></div><small aria-live="polite"></small><img alt="" hidden></section>
      <div data-persist hidden><label class="ex-check"><input type="checkbox" name="recover">Keep progress after reload</label>
      <small data-cache-help>Temporarily store encoded images on this device. Resume from Export in this browser. Requires space for a second copy.</small></div>
      <small data-help>In a batch, the first image is the current artwork. The ZIP includes the variations and their project data.</small></fieldset></div>
      <div class="ex-footer"><div data-estimate role="status"><canvas hidden aria-label="Transparency preview of the first image" role="img"></canvas><strong></strong><small></small></div>
      <small data-receipt hidden></small><output aria-live="polite"></output><progress hidden></progress><div class="ex-actions"><button type="button" data-stop hidden>Cancel</button><button type="submit">Export</button></div></div></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const field = name=>form.elements.namedItem(name);
    const output = form.querySelector('output');
    const progress = form.querySelector('progress');
    const stop = form.querySelector('[data-stop]');
    let controller = null, starting=false;
    // Freeze the selection for estimates, retries and every image of this batch.
    const fresh=globalThis.StudioModel.upgradeRandomCatalog(project);
    let pool,poolError;
    try {pool=globalThis.StudioPool?.current(fresh);} catch(error){poolError=error;}
    function activePool(random) {
      if(random && poolError) throw poolError;
      return random ? pool : undefined;
    }
    const fullRandom = () => field('count').valueAsNumber>1 && field('mode').value==='random';
    function updateBatch() {
      const batch = field('count').valueAsNumber>1;
      form.querySelector('[data-mode]').hidden=!batch;
      field('batchSeed').disabled=form.querySelector('[data-sequence]').hidden=!batch;
      field('shuffleWorlds').disabled=form.querySelector('[data-shuffle]').hidden=!fullRandom();
      form.querySelector('#shuffleHelp').hidden=!fullRandom() || !field('shuffleWorlds').checked;
      persistence.hidden=!batch || !cache;
      form.querySelector('[data-seed-help]').textContent=fullRandom()
        ? 'Leave blank for a fresh sequence each time. Enter a seed to repeat it with this artwork.'
        : 'The first image stays unchanged. The batch seed controls the following variations.';
      field('strength').disabled=form.querySelector('[data-strength]').hidden=!batch || fullRandom();
      form.querySelector('[data-help]').textContent=fullRandom()
        ? (pool ? 'Random pool · '+StudioPool.label(pool)+'. ' : '')+(fresh!==project?'New draws use current renderers. ':'')+'Every image randomizes unlocked settings. Locks are respected. For large batches, choose a ZIP destination in Chrome or Edge.'
        : 'In a batch, the first image is the current artwork. The ZIP includes the variations and their project data.';
      updateMax();
    }
    field('count').addEventListener('input',()=>{
      // Keep explicitly selected vector-only settings intact when entering batch mode.
      if(fullRandom() && (field('format').value==='svg' || field('size').value==='15360' ||
          (!field('background').disabled && field('background').value==='alpha'))) field('mode').value='variations';
      updateBatch();
    });
    field('mode').addEventListener('change',updateBatch);
    field('shuffleWorlds').addEventListener('change',updateBatch);
    const ratio = Number(preview.width) / Number(preview.height) || 16/9;
    const frameFor=mode=>!mode || mode==='native' ? undefined : {mode,ratio};
    function sizeFromPreset() {
      if (field('size').value === 'custom') return;
      const side = Number(field('size').value);
      if (!sides.includes(side)) return;
      const aspect = Number(field('aspect').value) || (ratio>0 && Number.isFinite(ratio) ? ratio : 16/9);
      field('width').value = Math.max(1,Math.round(side*Math.min(1,aspect)));
      field('height').value = Math.max(1,Math.round(side/Math.max(1,aspect)));
    }
    field('size').addEventListener('change',sizeFromPreset);
    field('aspect').addEventListener('change',()=>{
      if (field('size').value==='custom') field('size').value='1920';
      sizeFromPreset();
    });
    for (const key of ['width','height']) field(key).addEventListener('input',()=>{field('size').value='custom';});
    const supportsSvg=Boolean(globalThis.supportsStudioSVG?.(project));
    const supportsStrips=Boolean(globalThis.EntropyGenerators.find(g=>g.id===project.generator)?.prepareRaster && typeof CompressionStream !== 'undefined' && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined');
    function updateMax() {
      field('format').querySelector('[value="svg"]').disabled=!supportsSvg || fullRandom();
      if (fullRandom() && field('format').value==='svg') field('format').value='png';
      const lossy=['jpg','webp'].includes(field('format').value);
      form.querySelector('[data-quality]').hidden=!lossy;
      field('smaller').disabled=!lossy;
      const allowAlpha=!fullRandom() && supportsSvg && field('format').value!=='jpg';
      form.querySelector('[data-alpha]').hidden=!allowAlpha;
      field('background').disabled=!allowAlpha;
      const available=!fullRandom() && ((supportsStrips && field('format').value==='png') || (supportsSvg && field('format').value==='svg'));
      field('size').querySelector('[value="15360"]').disabled=!available;
      if (!available && field('size').value==='15360') {field('size').value='7680';sizeFromPreset();}
      field('size').title=available ? '16K is available for this format.' : 'For 16K, use PNG for field generators or SVG for vector generators.';
    }
    field('format').addEventListener('change',updateMax);
    form.querySelector('[data-random-4k]').onclick=()=>{
      field('framing').value='native';
      field('count').value='100';
      field('batchSeed').value='';
      randomSeed=undefined;
      field('format').value='png';
      field('size').value='3840';
      field('aspect').value=String(16/9);
      field('mode').value='random';
      sizeFromPreset();
      updateBatch();
      refreshEstimate();
    };
    let randomSeed, timer, estimation;
    const estimate=form.querySelector('[data-estimate]');
    const estimateValue=estimate.querySelector('strong');
    const estimateNote=estimate.querySelector('small');

    const cache=globalThis.StudioBatchCache;
    const savedList=form.querySelector('[data-saved]');
    const persistence=form.querySelector('[data-persist]');
    async function showSaved() {
      if(!cache) return;
      try {
        if(!navigator.locks || !crypto.randomUUID) throw Error();
        const plans=await cache.list();
        if (!dialog.isConnected) return;
        savedList.replaceChildren();
        for (const plan of plans) {
          const row=document.createElement('section');
          const summary=document.createElement('strong');
          const note=document.createElement('small');
          const actions=document.createElement('div');
          actions.className='ex-row';
          const resume=document.createElement('button'), discard=document.createElement('button');
          resume.type=discard.type='button';
          discard.textContent='Discard';
          try {
            const job=recoverJob(plan);
            const {count,width,height,batchSeed,extension}=job;
            summary.textContent=(job.shuffleWorlds?'Full random · Shuffled rounds':job.randomBatch?'Full random':'Variations')+' · '+count+' × '+width+' × '+height+' '+extension.toUpperCase();
            const done=plan.done===1 ? '1' : plan.done ? '1–'+plan.done : 'none';
            const missing=plan.done===count ? 'none' : plan.done===count-1 ? String(count) : (plan.done+1)+'–'+count;
            note.textContent='Cached '+done+' ('+bytes(plan.bytes)+') · Remaining '+missing+' · Seed '+batchSeed;
            resume.textContent=plan.done===count ? 'Save ZIP' : 'Resume '+plan.done+' / '+count;
            resume.onclick=()=>beginBatch(plan);
          } catch(error) {
            summary.textContent='Unavailable batch';
            note.textContent=error.message;
            resume.hidden=true;
          }
          discard.onclick=async ()=>{
            if(!window.confirm('Discard this saved batch and its cached images?')) return;
            try { await cache.exclusive(plan.id,()=>cache.remove(plan.id)); await showSaved(); }
            catch(error) {output.textContent=error.message;}
          };
          actions.append(resume,discard);
          row.append(summary,note,actions);
          savedList.append(row);
        }
        savedList.hidden=!plans.length;
      } catch {
        field('recover').checked=false;
        field('recover').disabled=true;
        form.querySelector('[data-cache-help]').textContent='Local storage unavailable. Export without recovery.';
      }
    }

    async function beginBatch(saved=null) {
      if(controller || starting) return;
      const recover=saved || (field('count').valueAsNumber>1 && field('recover').checked);
      if(!recover) return runExport();
      starting=true;
      try {
        const id=saved?.id ?? crypto.randomUUID();
        await cache.exclusive(id,async ()=>{
          if(!dialog.open) return;
          if(saved) {
            const current=await cache.get(id);
            if(!current) throw Error('This batch has already been saved or discarded.');
            if(dialog.open) await runExport(current);
          } else await runExport(null,id);
        });
      } catch(error) {
        output.textContent=error.message;
      } finally {
        starting=false;
        if(dialog.open) await showSaved();
      }
    }

    form.querySelector('[data-roll]').onclick=()=>{
      field('batchSeed').value=String(crypto.getRandomValues(new Uint32Array(1))[0]);
      refreshEstimate();
    };
    function readJob() {
      const width=field('width').valueAsNumber, height=field('height').valueAsNumber;
      const count=field('count').valueAsNumber, extension=field('format').value;
      const randomBatch=fullRandom();
      const quality=extension==='jpg' || extension==='webp' ? (field('smaller').checked ? .9 : 1) : undefined;
      const fixed=count>1 && field('batchSeed').value!=='';
      if (randomBatch && !fixed) randomSeed ??= crypto.getRandomValues(new Uint32Array(1))[0];
      const batchSeed=fixed ? field('batchSeed').valueAsNumber : randomBatch ? randomSeed : project.seed;
      field('batchSeed').placeholder=(randomBatch ? 'Auto · ' : 'Artwork · ')+batchSeed;
      return validateJob({project:randomBatch?fresh:project,width,height,count,extension,quality,randomBatch,batchSeed,
        shuffleWorlds:randomBatch && field('shuffleWorlds').checked,
        frame:frameFor(field('framing').value),pool:activePool(randomBatch),template:field('template').value,
        transparent:!field('background').disabled && field('background').value==='alpha',
        strength:field('strength').disabled ? 1 : field('strength').valueAsNumber/100});
    }

    function showSize(value,note,warning=false) {
      estimateValue.textContent=value;
      estimateNote.textContent=note;
      estimate.classList.toggle('ex-warning',warning);
    }
    // Reuse the encoded preflight samples. A preview never consumes a draw
    // or renders another frame, including at the largest output sizes.
    const samples=form.querySelector('[data-samples]');
    const strip=samples.querySelector('[data-strip]');
    const enlarged=samples.querySelector('img');
    const caption=samples.querySelector('small');
    function clearSamples() {
      samples.hidden=enlarged.hidden=true;
      enlarged.removeAttribute('src');
      for(const img of strip.querySelectorAll('img'))URL.revokeObjectURL(img.src);
      strip.replaceChildren();
    }
    function addSample({blob,index,project,size,scaled}) {
      const name=globalThis.EntropyGenerators.find(g=>g.id===project.generator).name;
      const label='#'+(index+1)+' · '+name+' · '+(scaled?'~':'')+bytes(size);
      const button=document.createElement('button');
      button.type='button';
      button.title=label;
      button.setAttribute('aria-label',label);
      button.setAttribute('aria-pressed','false');
      const img=document.createElement('img');
      img.alt='';
      img.src=URL.createObjectURL(blob);
      button.append(img,'#'+(index+1));
      const hint=scaled?'Scaled samples · Select to enlarge':'Batch samples · Select to enlarge';
      button.onclick=()=>{
        const open=button.getAttribute('aria-pressed')!=='true';
        for(const item of strip.children)item.setAttribute('aria-pressed',String(open && item===button));
        caption.textContent=open ? label+' · Seed '+project.seed : hint;
        enlarged.hidden=!open;
        if(open){
          enlarged.alt=name;
          enlarged.src=img.src;
          enlarged.scrollIntoView({block:'nearest'});
        } else enlarged.removeAttribute('src');
      };
      strip.append(button);
      if(enlarged.hidden)caption.textContent=hint;
      samples.hidden=false;
    }
    const alphaCanvas=estimate.querySelector('canvas');
    async function previewAlpha(blob,w,h,signal) {
      const scale=Math.min(1,168/w,136/h);
      try {
        const bitmap=await createImageBitmap(blob,{resizeWidth:Math.max(1,Math.round(w*scale)),resizeHeight:Math.max(1,Math.round(h*scale))});
        try {
          if(signal.aborted)return;
          alphaCanvas.width=bitmap.width;
          alphaCanvas.height=bitmap.height;
          alphaCanvas.getContext('2d').drawImage(bitmap,0,0);
          alphaCanvas.hidden=false;
        } finally {bitmap.close();}
      } catch { /* Optional preview. The size estimate is still usable. */ }
    }
    function stopEstimate() {
      clearSamples();
      alphaCanvas.hidden=true;
      clearTimeout(timer);
      estimation?.abort();
    }
    function refreshEstimate(keepReceipt=false) {
      if (controller) return;
      stopEstimate();
      delete estimate.dataset.bytes;
      if (!keepReceipt) {
        output.textContent='';
        form.querySelector('[data-receipt]').hidden=true;
      }
      let job;
      form.querySelector('[data-framing]').hidden=true;
      try {
        job=readJob();
      } catch (error) {
        showSize('Check export settings',error.message,true);
        return;
      }
      const note=form.querySelector('[data-framing]');
      const rect=frameRect(job.width,job.height,job.frame);
      note.hidden=!job.frame;
      note.textContent=!rect ? 'Canvas and output ratios match.' : job.frame.mode==='crop'
        ? 'Center crop · '+(rect.w-job.width)+' px removed horizontally, '+(rect.h-job.height)+' px vertically.'
        : 'Artwork · '+rect.w+' × '+rect.h+' px. Margins use '+(job.transparent?'transparency.':'the first palette color.');
      const route=routeInfo(job);
      showSize(keepReceipt ? 'Estimating next ZIP…' : 'Estimating size…',route);
      estimation=new AbortController();
      const {signal}=estimation;
      timer=setTimeout(async ()=>{
        try {
          const worlds=worldSummary(job);
          if(worlds) showSize('Estimating ZIP…',worlds+' · '+route);
          const result=await estimateExport(job,signal,(blob,w,h)=>previewAlpha(blob,w,h,signal),addSample);
          if (signal.aborted) return;
          const {total,mean,low,high,scaled}=result;
          const limit=job.count>1 ? (job.diskBatch ? diskLimit : archiveLimit) : (job.strips ? archiveLimit : Infinity);
          const risk=high>limit;
          const label=keepReceipt ? 'Next ZIP estimate' : job.count>1 ? 'Estimated ZIP' : 'Estimated size';
          const value=(low===high ? '' : '~')+bytes(total);
          const notes=worlds ? [worlds] : [];
          if (job.transparent) notes.push('Transparent background');
          if (low!==high) notes.push(bytes(low)+' – '+bytes(high));
          if (job.quality!==undefined) notes.push(Math.round(job.quality*100)+'% quality');
          if (job.count>1) notes.push('~'+bytes(mean)+' per image');
          if (scaled) notes.push('Scaled samples');
          if (result.measured>6) notes.push('Size based on '+result.measured+' images');
          if (job.randomBatch) notes.push('Full random sizes may vary widely');
          notes.push(route);
          if (risk) notes.push('May exceed the limit. Reduce size or count.');
          estimate.dataset.bytes=String(Math.round(total));
          showSize(label+' · '+value,notes.join(' · '),risk);
        } catch (error) {
          if (!signal.aborted) {
            clearSamples();
            showSize('Estimate unavailable',error.message,true);
          }
        }
      },240);
    }

    updateBatch();
    sizeFromPreset();
    const recipes=globalThis.StudioRecipes;
    const panel=form.querySelector('[data-recipes]');
    const message=panel.querySelector('[role=status]');
    const select=field('recipe');
    const recipeName=field('recipeName');
    const recipeButton=action=>panel.querySelector('[data-recipe="'+action+'"]');
    function showRecipes(library,selected=library.favorite) {
      select.replaceChildren(...library.items.map(({name})=>
        new Option((name===library.favorite ? '★ ' : '')+name,name)));
      if(selected) select.value=selected;
      for(const action of ['apply','rename','delete','favorite'])
        recipeButton(action).disabled=!select.value || (action==='favorite' && select.value===library.favorite);
      select.disabled=!select.value;
      message.textContent=select.value ? '★ marks the Quick export favorite. To rename a recipe, type its new name and choose Rename.' :
        'Set up an export below, then name it here. The first recipe becomes your Quick export favorite.';
    }
    function applyRecipe(recipe) {
      const s=recipe.settings;
      if(s.recover && (!cache || !navigator.locks || field('recover').disabled))
        throw Error('This recipe needs local batch recovery.');
      const job=validateJob({...s,project:s.randomBatch?fresh:project,frame:frameFor(s.framing),batchSeed:project.seed,pool:activePool(s.randomBatch)});
      if(s.size==='15360' && (s.randomBatch || !((supportsStrips && s.extension==='png') ||
          (supportsSvg && s.extension==='svg')))) throw Error('16K is unavailable for this artwork and format.');
      for(const key of ['size','aspect','width','height','count','template']) field(key).value=String(s[key]);
      field('mode').value=s.randomBatch || s.count===1 ? 'random' : 'variations';
      field('framing').value=s.framing || 'native';
      field('format').value=s.extension;
      field('background').value=s.transparent ? 'alpha' : 'solid';
      field('smaller').checked=s.quality===.9;
      field('strength').value=String(Math.round(s.strength*100));
      field('recover').checked=s.recover;
      field('shuffleWorlds').checked=job.shuffleWorlds;
      field('batchSeed').value='';
      randomSeed=undefined;
      updateBatch();
      refreshEstimate();
      message.textContent='Applied “'+recipe.name+'”. Batch seeds are never saved in recipes.';
      return job;
    }
    function editRecipe(action) {
      try {
        const name=select.value;
        const next=recipeName.value.trim();
        let settings;
        if(action==='apply') {
          const recipe=recipes.read().items.find(item=>item.name===name);
          if(!recipe) throw Error('Recipe no longer available. Reopen Export.');
          applyRecipe(recipe);
          return;
        }
        if(action==='save') {
          if(!form.reportValidity())return;
          if(field('count').valueAsNumber>1 && field('recover').checked && field('recover').disabled) throw Error('Batch recovery unavailable.');
          const {width,height,count,extension,quality,randomBatch,shuffleWorlds,template,transparent,strength}=readJob();
          settings={width,height,count,extension,quality,randomBatch,shuffleWorlds,template,transparent,strength,
            framing:field('framing').value,size:field('size').value,aspect:field('aspect').value,recover:count>1 && field('recover').checked};
        }
        if(action==='delete' && !confirm('Delete “'+name+'” from this browser?'))return;
        const library=recipes.update(action,name,next,settings);
        recipeName.value='';
        showRecipes(library,action==='delete' ? library.favorite : action==='favorite' ? name : next);
        message.textContent=({save:'Saved locally without the artwork or batch seed.',rename:'Recipe renamed.',
          favorite:'Quick export favorite updated.',delete:'Recipe deleted.'})[action];
      } catch(error) {message.textContent=error.message;}
    }
    panel.hidden=!recipes;
    if(recipes) {
      try {
        showRecipes(recipes.read());
        select.onchange=()=>{try {showRecipes(recipes.read(),select.value);} catch {message.textContent='Cannot read local recipes.';}};
        for(const button of panel.querySelectorAll('button'))button.onclick=()=>editRecipe(button.dataset.recipe);
        recipeName.onkeydown=event=>{
          if(event.key==='Enter'){event.preventDefault();editRecipe('save');}
        };
      } catch {
        panel.open=true;
        panel.querySelector('[data-controls]').hidden=true;
        message.textContent='Saved recipes are unavailable or damaged. Stored data was left untouched.';
      }
    }

    for(const type of ['input','change'])form.addEventListener(type,event=>{
      // A number or text input also fires change on blur. Rebuilding the
      // thumbnails then would remove the button the user is about to press.
      const direct=event.target.matches('input[type=number],input[type=text]');
      if(!panel.contains(event.target) && type===(direct?'input':'change'))refreshEstimate();
    });
    refreshEstimate();
    const closeButton=dialog.querySelector('.ex-close');
    closeButton.onclick=()=>dialog.close();
    // Closing a disk stream commits the destination and cannot be undone.
    dialog.addEventListener('cancel',event=>{if (closeButton.disabled) event.preventDefault();});
    stop.onclick=()=>{
      if (!controller || stop.disabled) return;
      stop.disabled=true;
      output.textContent='Canceling export…';
      controller.abort();
    };
    dialog.addEventListener('close',()=>{stopEstimate(); controller?.abort(); dialog.remove();},{once:true});

    form.addEventListener('submit',event=>{
      event.preventDefault();
      beginBatch();
    });
    async function runExport(saved=null,newId=null) {
      if (controller) return;
      stopEstimate();
      delete estimate.dataset.bytes;
      const resuming=Boolean(saved);
      let imageBytes=0;
      let worker=null, writable=null, completedBatch, job, finished=0, cacheFull=false;
      controller=new AbortController();
      const {signal}=controller;
      try {
        job=saved ? recoverJob(saved) : readJob();
        const {width,height,count,extension,transparent,quality,diskBatch,batchSeed}=job;
        const zipName='entropy-'+batchSeed+'.zip';
        const mime=formats[extension];
        const description=mime+(quality===undefined ? '' : ' · '+Math.round(quality*100)+'% quality');
        form.querySelector('fieldset').disabled=form.querySelector('[type=submit]').disabled=true;
        form.querySelector('[data-receipt]').hidden=true;
        output.textContent='';
        showSize('Preparing export…',routeInfo(job));
        if (diskBatch) {
          const handle=await window.showSaveFilePicker({suggestedName:zipName,types:[{description:'ZIP archive',accept:{'application/zip':['.zip']}}]});
          signal.throwIfAborted();
          writable=await handle.createWritable();
          signal.throwIfAborted();
        }
        if (newId) {
          const record={id:newId,version:1,job,done:0,bytes:0};
          await cache.create(record);
          saved=record;
          signal.throwIfAborted();
        }
        stop.textContent=saved ? 'Pause' : 'Cancel';
        worker = getWorker(extension==='svg');
        signal.addEventListener('abort',()=>worker?.terminate(),{once:true});
        showSize('Rendering…',description+' · '+routeInfo(job));
        stop.hidden = progress.hidden = false;
        progress.max = count * 2; progress.value=0;
        progress.scrollIntoView({block:'center'});
        const zip = count>1 ? new Zip(writable) : null;
        const images=[];
        for (let i=0;i<count;i++) {
          const image=plannedImage(job,i);
          const cached=saved && i<saved.done ? await cache.read(saved.id,i) : null;
          if(saved && i<saved.done && (!cached || cached.file!==image.file || !(cached.blob instanceof Blob) || cached.blob.type!==mime ||
              !Number.isInteger(cached.crc))) throw Error('Cached image '+(i+1)+' is missing or incompatible.');
          output.textContent = (i+1)+' / '+count+(cached ? ' · Restoring image…' : ' · Rendering image…');
          const blob = cached ? cached.blob : await renderImage(worker,image.project,width,height,mime,transparent,signal,(fraction)=>{
            if (fraction !== undefined) {
              progress.value=2*i+fraction;
              output.textContent=(i+1)+' / '+count+' · Rendering image '+Math.round(100*fraction)+'%';
              return;
            }
            progress.value=2*i+1; output.textContent=(i+1)+' / '+count+' · Encoding image…';
          },quality,job.frame);
          signal.throwIfAborted();
          if (zip) {
            const crc=await zip.add(image.file,blob,signal,cached?.crc);
            if(saved && !cached && !cacheFull) {
              try {await cache.append(saved,image,blob,crc);}
              catch(error) {
                if(error.name!=='QuotaExceededError') throw error;
                // Keep the contiguous prefix recoverable, even if this ZIP is paused again.
                cacheFull=true;
              }
            }
            signal.throwIfAborted();
            images.push(image);
            finished=images.length;
            imageBytes+=blob.size;
            const mean=imageBytes/finished;
            const projected=(zip.offset+zip.centralBytes)*count/finished+zipEndSize;
            const risk=projected>(diskBatch ? diskLimit : archiveLimit);
            showSize(bytes(zip.offset)+' so far · ~'+bytes(projected)+' total',
              finished+' / '+count+' complete · Last '+bytes(blob.size)+' · Avg '+bytes(mean)+
              ' · ~'+bytes(mean*(count-finished))+' remaining · '+routeInfo(job)+(risk ? ' · May exceed the ZIP limit.' : '')+
              (cacheFull ? ' · Storage full. Continuing with only '+saved.done+' images cached.' : ''),risk || cacheFull);
          } else {
            download(blob,image.file);
            showSize('Image · '+bytes(blob.size),description);
          }
          progress.value=2*(i+1);
        }
        if (zip) {
          const manifest = manifestText(job,images);
          await zip.add('manifest.json',new Blob([manifest]),signal);
          signal.throwIfAborted();
          if (writable) {
            await zip.finish();
            signal.throwIfAborted();
            closeButton.disabled=stop.disabled=true;
            output.textContent=count+' / '+count+' · Saving ZIP…';
            await writable.close();
            writable=null;
          } else download(zip.finish(),zipName);
          const actual=zip.offset+zip.centralBytes+zipEndSize;
          const distinct=new Set(images.map(image=>image.project.generator)).size;
          const summary=count+' images · '+distinct+(distinct===1?' world':' worlds')+' · Avg '+bytes(imageBytes/count);

          showSize('ZIP · '+bytes(actual),summary+' · '+description);
          if (job.randomBatch && !resuming) {
            randomSeed=undefined;
            completedBatch=bytes(actual)+' · '+summary;
          }
        }
        output.textContent = diskBatch ? 'ZIP saved.' : 'Download started.';
        if(saved) {
          try {await cache.remove(saved.id);}
          catch {output.textContent+=' Local copy retained. Use Discard to remove it.';}
        }
      } catch (e) {
        const canceled=signal.aborted || e.name==='AbortError';
        stop.disabled=true;
        const reason=canceled ? (saved ? 'Batch paused.' : 'Export canceled.') :
          e.name==='QuotaExceededError' ? 'Not enough local storage. Free space or export without recovery.' : String(e.message || e);
        if (writable) {
          output.textContent='Discarding unfinished ZIP…';
          try { await writable.abort(); }
          catch {
            showSize('Check the destination file','Could not confirm that the unfinished ZIP was discarded.',true);
            output.textContent=reason;
            return;
          }
        }
        const retry=job?.randomBatch ? 'Export again to restart the same random sequence from image 1.' : '';
        const status=job?.count>1 ? finished+' of '+job.count+' images completed. ' : '';
        if(saved) showSize(saved.done+' of '+saved.job.count+' cached','Use Resume to rebuild the ZIP and render missing images.',!canceled);
        else showSize(canceled ? 'Ready to retry' : 'Export failed',status+retry,!canceled);
        output.textContent=reason;
      } finally {
        worker?.terminate();
        controller=null; closeButton.disabled=stop.disabled=false;
        form.querySelector('fieldset').disabled=form.querySelector('[type=submit]').disabled=false;
        stop.hidden=progress.hidden=true;
        if (completedBatch && dialog.open) {
          const receipt=form.querySelector('[data-receipt]');
          receipt.textContent='Last ZIP · '+completedBatch;
          receipt.hidden=false;
          refreshEstimate(true);
        }
      }
    }
    dialog.showModal();
    const ready=showSaved();
    if(quickRecipe) {
      // Prevent a default export before the saved settings have been validated.
      form.querySelector('fieldset').disabled=form.querySelector('[type=submit]').disabled=true;
      ready.then(startQuick);
    }
    function startQuick() {
      if(!dialog.open || controller) return;
      form.querySelector('fieldset').disabled=form.querySelector('[type=submit]').disabled=false;
      try {
        const job=applyRecipe(quickRecipe);
        if(job.count===1 && job.width*job.height<=3840*2160) form.requestSubmit();
        else {
          output.textContent='Review “'+quickRecipe.name+'” and choose Export to continue.';
          estimate.scrollIntoView({block:'center'});
        }
      } catch(error) {
        panel.open=true;
        message.textContent='Could not apply “'+quickRecipe.name+'”. '+error.message;
      }
    }
  }
  globalThis.StudioExportTools = Object.freeze({Zip, getWorker, renderImage, checkSize});
  globalThis.openStudioExport = openStudioExport;
  if (typeof module !== 'undefined' && module.exports) module.exports={Zip,checkSize,frameRect,streamRasterPNG,fileStem,plannedImage,sampleIndices,estimatePlan,estimateSizes,manifestText};
})();
