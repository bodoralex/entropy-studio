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
    constructor() {
      this.parts = [];
      this.central = [];
      this.offset = 0;
      this.centralBytes = 0;
    }
    async add(name, blob, signal) {
      const filename = new TextEncoder().encode(name);
      if (!filename.length || filename.length > 0xffff) throw new Error('Érvénytelen ZIP-fájlnév.');
      const localBytes = zipLocalSize + filename.length + blob.size;
      const centralBytes = zipCentralSize + filename.length;
      const checkCapacity = () => {
        if (this.central.length / 2 >= 0xffff || this.offset + localBytes + this.centralBytes + centralBytes + zipEndSize > archiveLimit)
          throw new Error('A ZIP elérte a 192 MiB-os vagy a fájldarabszám-korlátját. Válassz kevesebb képet vagy kisebb méretet.');
      };
      checkCapacity();
      const crc = await crc32(blob, signal);
      signal.throwIfAborted();
      checkCapacity();
      const descriptor = [[6, 2, 0x800], [12, 2, 33], [14, 4, crc], [18, 4, blob.size], [22, 4, blob.size], [26, 2, filename.length]];
      const local = record(zipLocalSize, [[0, 4, 0x04034b50], [4, 2, 20], ...descriptor]);
      const central = record(zipCentralSize, [[0, 4, 0x02014b50], [4, 2, 20], [6, 2, 20], ...descriptor.map(([o,w,v]) => [o+2,w,v]), [42,4,this.offset]]);
      this.parts.push(local, filename, blob);
      this.central.push(central, filename);
      this.offset += localBytes;
      this.centralBytes += centralBytes;
    }
    finish() {
      const count = this.central.length / 2;
      const end = record(zipEndSize, [[0,4,0x06054b50],[8,2,count],[10,2,count],[12,4,this.centralBytes],[16,4,this.offset]]);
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
          throw new Error('A tömörített PNG meghaladta a 192 MiB-os korlátot. Válassz alacsonyabb felbontást.');
        }
        pngChunk('IDAT',value);
      }
    } finally {reader.releaseLock();}
    pngChunk('IEND',new Uint8Array(0));
    return new Blob(dataParts,{type:'image/png'});
  }

  // This function is serialized into the worker along with the built-in generator scripts.
  async function renderWorker(event) {
    const {id, width, height, params, seed, colors, mime, project, transparent} = event.data;
    let canvas;
    try {
      if (mime === 'image/svg+xml') {
        self.postMessage({blob:globalThis.renderStudioSVG(project,width,height,{transparent})});
        return;
      }
      const generator = globalThis.EntropyGenerators.find(g => g.id === id);
      if (width*height>7680*4320 || width>8192 || height>8192) {
        if (!generator?.prepareRaster || mime !== 'image/png' || typeof CompressionStream === 'undefined')
          throw new Error('8K felett csak a sávosan számítható mezőgenerátorok PNG-képe exportálható.');
        self.postMessage({blob:await streamRasterPNG(generator,width,height,params,seed,colors,fraction=>self.postMessage({fraction}))});
        return;
      }
      canvas = new OffscreenCanvas(width, height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('A böngésző nem tudott vásznat foglalni.');
      if (generator.prepareRaster) {
        const paint=generator.prepareRaster(params,seed,colors);
        for (let y=0;y<height;y+=64) {
          paint(ctx,width,height,0,y,width,Math.min(64,height-y));
          self.postMessage({fraction:Math.min(height,y+64)/height});
        }
      } else generator.render(ctx, width, height, params, seed, colors,{transparent});
      self.postMessage({phase:'encode'});
      const blob = await canvas.convertToBlob({type:mime, quality:0.94});
      if (!blob.size || blob.type !== mime) throw new Error('Ez a képformátum itt nem kódolható.');
      self.postMessage({blob});
    } catch (e) { self.postMessage({error: String(e.message || e)}); }
    finally { if (canvas) canvas.width = canvas.height = 1; }
  }

  function getWorker(svg=false) {
    if (typeof Worker === 'undefined' || typeof OffscreenCanvas === 'undefined') return null;
    const ids=svg ? ['boot','fields','vectors','model','svg'] : ['boot','fields','vectors'];
    const scripts = ids.map(id => document.getElementById(id)?.textContent);
    if (scripts.some(s => !s?.trim())) return null;
    const url = URL.createObjectURL(new Blob([...scripts.map(s=>s+'\n;\n'), 'const crcTable = Uint32Array.from('+JSON.stringify(Array.from(crcTable))+');\n', streamRasterPNG.toString(), '\nself.onmessage = ', renderWorker.toString(), ';'],{type:'text/javascript'}));
    try { return new Worker(url); } catch { return null; }
    finally { URL.revokeObjectURL(url); }
  }

  async function renderImage(worker, project, width, height, mime, transparent, signal, encoding) {
    signal.throwIfAborted();
    const colors = globalThis.StudioModel.colors(project);
    if (!colors) throw new Error('A paletta nem érhető el.');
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
        else reject(new Error(data.error || 'A renderelés sikertelen.'));
      };
      worker.onerror = worker.onmessageerror = () => {
        cleanup(); reject(new Error('A renderelő szál megszakadt. Próbálj kisebb képméretet.'));
      };
      worker.postMessage({id:project.generator,width,height,params:project.params,seed:project.seed,colors,mime,project:mime==='image/svg+xml' ? project : undefined,transparent});
    });
    if (mime==='image/svg+xml') return globalThis.renderStudioSVG(project,width,height,{transparent});
    if (width * height > 2560 * 1440) throw new Error('Háttérszál nélkül legfeljebb 3,69 megapixel exportálható.');
    // Allow the dialog and cancellation event to paint before synchronous fallback.
    await new Promise(resolve=>setTimeout(resolve,30));
    signal.throwIfAborted();
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('A böngésző nem tudott vásznat foglalni.');
      const generator = globalThis.EntropyGenerators.find(g=>g.id === project.generator);
      generator.render(ctx,width,height,project.params,project.seed,colors,{transparent});
      encoding();
      const blob = await new Promise(resolve=>canvas.toBlob(resolve,mime,0.94));
      if (!blob?.size || blob.type !== mime) throw new Error('A választott formátum kódolása sikertelen.');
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

  function checkSize(width,height,count,largeOutput=false,countLimit=1000) {
    const sideLimit = largeOutput ? 15360 : 8192;
    const areaLimit = largeOutput ? 15360*8640 : maxPixels;
    if (![width,height,count].every(Number.isSafeInteger) || width<1 || height<1 || width>sideLimit || height>sideLimit || width*height>areaLimit)
      throw new Error(largeOutput ? 'Ennél a kimenetnél a határ 15 360 px oldalanként és 132,71 megapixel.' : 'A kiválasztott formátum és generátor esetén a határ 8192 px oldalanként és 33,18 megapixel.');
    if (count < 1 || count > countLimit || width*height*count > 300_000_000)
      throw new Error('Egy sorozat legfeljebb '+countLimit+' képet és összesen 300 megapixelt tartalmazhat.');
  }

  const style = `
  #entropy-export{box-sizing:border-box;width:min(460px,calc(100vw - 24px));max-height:92dvh;overflow:auto;padding:24px;color:#edede9;background:#191b1d;border:1px solid #494b4c;border-radius:12px;font:14px/1.45 system-ui,sans-serif;color-scheme:dark;box-shadow:0 18px 75px #0008}
  #entropy-export::backdrop{background:#070809bc}
  #entropy-export h2{margin:0;font:600 23px/1.25 system-ui,sans-serif;color:#f5f2ec}
  #entropy-export .ex-head,#entropy-export .ex-row{display:flex;align-items:center;gap:12px}
  #entropy-export .ex-head{justify-content:space-between;margin-bottom:16px}
  #entropy-export form,#entropy-export fieldset{margin:0;padding:0;border:0}
  #entropy-export fieldset{display:grid;gap:13px}
  #entropy-export label{display:grid;gap:5px;color:#d6d4ce;font-size:13px;flex:1;min-width:0}
  #entropy-export select,#entropy-export input,#entropy-export button{box-sizing:border-box;border:1px solid #494b4d;border-radius:5px;background:#232528;color:#f1eee8;padding:8px 10px;font:inherit;width:100%;height:auto;min-width:0}
  #entropy-export button{cursor:pointer;width:auto}
  #entropy-export button[type=submit]{font-weight:650;background:#e6a77c;color:#19130f;border-color:#e6a77c}
  #entropy-export .ex-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}
  #entropy-export progress{width:100%;accent-color:#e6a77c}
  #entropy-export small{color:#bab8b4}
  #entropy-export output{display:block;color:#dbb798;margin:10px 0;min-height:1.5em}
  #entropy-export [hidden]{display:none}
  #entropy-export .ex-close{border:0;font-size:20px;line-height:1}
  `;

  function openStudioExport(input,preview={}) {
    const previousDialog=document.getElementById('entropy-export');
    if (previousDialog?.open) return;
    previousDialog?.remove();
    const project = globalThis.StudioModel.validate(input);
    const dialog = document.createElement('dialog');
    dialog.id = 'entropy-export';
    dialog.setAttribute('aria-labelledby','entropy-export-title');
    dialog.innerHTML = `<style>${style}</style>
      <div class="ex-head"><h2 id="entropy-export-title">Képexport</h2><button class="ex-close" type="button" aria-label="Bezárás">×</button></div>
      <form><fieldset><div class="ex-row"><label>Felbontás<select name="size">
        <option value="1920">Full HD</option><option value="2560">1440p</option><option value="3840">4K</option><option value="5120">5K</option><option value="7680">8K</option><option value="15360">16K</option><option value="custom">Egyéni</option>
      </select></label><label>Képarány<select name="aspect"><option value="preview">Vászon</option><option value="1.7777777777777777">16∶9</option><option value="1.5">3∶2</option><option value="1">1∶1</option><option value=".8">4∶5</option><option value=".5625">9∶16</option></select></label></div>
      <div class="ex-row"><label>Szélesség (px)<input name="width" type="number" min="1" max="15360" required></label><label>Magasság (px)<input name="height" type="number" min="1" max="15360" required></label></div>
      <div class="ex-row"><label>Formátum<select name="format"><option value="png">PNG</option><option value="jpg">JPEG</option><option value="webp">WebP</option><option value="svg">SVG · vektor</option></select></label><label>Képek száma<input name="count" type="number" min="1" max="1000" required value="1"></label></div>
      <label data-alpha hidden>Háttér<select name="background"><option value="solid">A generátor háttere</option><option value="alpha">Átlátszó</option></select></label>
      <label>Fájlnévsablon<input name="template" type="text" maxlength="80" value="{index}-entropy-{generator}-{seed}" required></label>
      <label data-strength hidden>Variáció erőssége (%)<input name="strength" type="number" min="0" max="100" value="55" required></label>
      <small>Több kép esetén az első a jelenlegi alkotás. A ZIP tartalmazza a változatokat és a képek projektadatait.</small></fieldset>
      <output aria-live="polite"></output><progress hidden></progress><div class="ex-actions"><button type="button" data-stop hidden>Megszakítás</button><button type="submit">Exportálás</button></div></form>`;
    document.body.append(dialog);
    const form = dialog.querySelector('form');
    const field = name=>form.elements.namedItem(name);
    const output = form.querySelector('output');
    const progress = form.querySelector('progress');
    const stop = form.querySelector('[data-stop]');
    let controller = null;
    field('count').addEventListener('input',()=>{form.querySelector('[data-strength]').hidden=field('count').valueAsNumber<=1;});
    const ratio = Number(preview.width) / Number(preview.height);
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
    field('format').querySelector('[value="svg"]').disabled=!supportsSvg;
    const supportsStrips=Boolean(globalThis.EntropyGenerators.find(g=>g.id===project.generator)?.prepareRaster && typeof CompressionStream !== 'undefined' && typeof Worker !== 'undefined' && typeof OffscreenCanvas !== 'undefined');
    function updateMax() {
      const allowAlpha=supportsSvg && field('format').value!=='jpg';
      form.querySelector('[data-alpha]').hidden=!allowAlpha;
      field('background').disabled=!allowAlpha;
      const available=(supportsStrips && field('format').value==='png') || (supportsSvg && field('format').value==='svg');
      field('size').querySelector('[value="15360"]').disabled=!available;
      if (!available && field('size').value==='15360') {field('size').value='7680';sizeFromPreset();}
      field('size').title=available ? 'A 16K méret ennél a formátumnál elérhető.' : '16K-hoz mezőgenerátor esetén PNG, vektorgenerátor esetén SVG szükséges.';
    }
    field('format').addEventListener('change',updateMax);
    updateMax();
    sizeFromPreset();
    dialog.querySelector('.ex-close').onclick=()=>dialog.close();
    stop.onclick=()=>controller?.abort();
    dialog.addEventListener('close',()=>{controller?.abort(); dialog.remove();},{once:true});

    form.addEventListener('submit',async event=>{
      event.preventDefault();
      if (controller) return;
      const width = field('width').valueAsNumber, height = field('height').valueAsNumber;
      const count = field('count').valueAsNumber, extension = field('format').value;
      const strength=field('strength').valueAsNumber / 100, template=field('template').value;
      const transparent=!field('background').disabled && field('background').value==='alpha';
      let worker = null;
      controller = new AbortController();
      const {signal} = controller;
      try {
        if (supportsSvg && Math.max(width,height)/Math.min(width,height)>8)
          throw new Error('Vektoros generátor esetén a legnagyobb támogatott oldalarány 8:1.');
        checkSize(width,height,count,(supportsStrips && extension==='png') || (supportsSvg && extension==='svg'));
        worker = getWorker(extension==='svg');
        signal.addEventListener('abort',()=>worker?.terminate(),{once:true});
        form.querySelector('fieldset').disabled = form.querySelector('[type=submit]').disabled = true;
        stop.hidden = progress.hidden = false;
        progress.max = count * 2; progress.value=0;
        const zip = count>1 ? new Zip() : null;
        const images=[];
        for (let i=0;i<count;i++) {
          const variation = i === 0 ? project : globalThis.StudioModel.randomize(project,'variation',strength,(project.seed+i)>>>0);
          const basename = fileStem(template,i,variation,count)+'.'+extension;
          output.textContent = (i+1)+' / '+count+' · Kép számítása…';
          const blob = await renderImage(worker,variation,width,height,formats[extension],transparent,signal,(fraction)=>{
            if (fraction !== undefined) {
              progress.value=2*i+fraction;
              output.textContent=(i+1)+' / '+count+' · Kép számítása '+Math.round(100*fraction)+'%';
              return;
            }
            progress.value=2*i+1; output.textContent=(i+1)+' / '+count+' · Kép kódolása…';
          });
          signal.throwIfAborted();
          if (zip) {
            await zip.add(basename,blob,signal);
            images.push({file:basename,project:variation});
          } else download(blob,basename);
          progress.value=2*(i+1);
        }
        if (zip) {
          const manifest = JSON.stringify({version:1,width,height,format:extension,transparent,images},null,2);
          await zip.add('manifest.json',new Blob([manifest]),signal);
          signal.throwIfAborted();
          download(zip.finish(),'entropy-'+project.seed+'.zip');
        }
        output.textContent = 'A letöltés elindult.';
      } catch (e) {
        output.textContent = signal.aborted ? 'Az export megszakítva.' : String(e.message || e);
      } finally {
        worker?.terminate(); controller=null;
        form.querySelector('fieldset').disabled=form.querySelector('[type=submit]').disabled=false;
        stop.hidden=progress.hidden=true;
      }
    });
    dialog.showModal();
  }
  globalThis.StudioExportTools = Object.freeze({Zip, getWorker, renderImage, checkSize});
  globalThis.openStudioExport = openStudioExport;
  if (typeof module !== 'undefined' && module.exports) module.exports={Zip,checkSize,streamRasterPNG,fileStem};
})();
