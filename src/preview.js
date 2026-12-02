/** @param {GeneratorEntry[]} entries */
function checkGeneratorRegistry(entries) {
  const ids = new Set();
  for (const entry of entries) {
    if (!entry.id || ids.has(entry.id) || typeof entry.render !== 'function') {
      throw new Error('Érvénytelen generátor: '+entry.id);
    }
    ids.add(entry.id);
    const keys = new Set();
    for (const p of entry.params) {
      if (keys.has(p.key) || !p.key || ![p.min,p.max,p.step,p.value].every(Number.isFinite)
        || p.min >= p.max || p.step <= 0 || p.value < p.min || p.value > p.max) {
        throw new Error('Érvénytelen paraméter: '+entry.id+'/'+p.key);
      }
      keys.add(p.key);
    }
  }
}
/** @param {GeneratorEntry[]} entries */
function startPreviewWorker(entries) {
  /** @param {MessageEvent<PreviewInput>} event */
  self.onmessage = event => {
    const { generator, params, seed, colors, width, height } = event.data;
    const g = entries.find(entry=>entry.id===generator);
    if (!g) throw Error('Ismeretlen generátor.');
    const canvas = new OffscreenCanvas(width,height);
    const ctx = canvas.getContext('2d');
    if (!ctx) throw Error('A Canvas 2D nem elérhető.');
    g.render(ctx,width,height,params,seed,colors);
    const bitmap = canvas.transferToImageBitmap();
    self.postMessage(bitmap, {transfer:[bitmap]});
  };
}
/** @param {PreviewInput} data
 * @param {(bitmap:ImageBitmap)=>void} success
 * @param {()=>void} fallback */
function dispatchStudioPreview(data,success,fallback) {
  if(typeof OffscreenCanvas==='undefined' || typeof Worker==='undefined') { fallback(); return; }
  let url;
  /** @type {Worker | undefined} */
  let worker;
  try {
    const source=['boot','fields','vectors'].map(id=>document.getElementById(id)?.textContent).join('\n');
    url=URL.createObjectURL(new Blob([source,'\n(',startPreviewWorker.toString(),')(globalThis.EntropyGenerators);'],{type:'text/javascript'}));
    const active=new Worker(url);
    worker=active;
    URL.revokeObjectURL(url);
    active.onmessage = e => { active.terminate(); success(e.data); };
    active.onerror = e => { e.preventDefault(); active.terminate(); fallback(); };
    active.postMessage(data);
    return () => active.terminate();
  } catch {
    worker?.terminate();
    if(url)URL.revokeObjectURL(url);
    fallback();
  }
}

/** Reuse completed worker frames. The draw callback borrows the bitmap for one synchronous blit.
 * @param {typeof dispatchStudioPreview} dispatch
 * @param {number} budget estimated RGBA bytes
 */
function createStudioPreviewCache(dispatch, budget = 32 * 1024 * 1024) {
  /** @type {Map<string,ImageBitmap>} */
  const frames = new Map();
  let bytes = 0;
  /** @type {(() => void) | void} */
  let terminate;
  let revision = 0;
  function cancel() {
    revision++;
    terminate?.();
    terminate = undefined;
  }
  /** @param {PreviewInput} data
   * @param {(bitmap:ImageBitmap, cached:boolean)=>void} draw
   * @param {()=>void} fallback */
  function render(data, draw, fallback) {
    cancel();
    const ticket = revision;
    const key = JSON.stringify([data.generator, data.seed, data.width, data.height, data.colors,
      Object.keys(data.params).sort().map(k => [k, data.params[k]])]);
    const hit = frames.get(key);
    if (hit) {
      frames.delete(key);
      frames.set(key,hit);
      draw(hit,true);
      return;
    }
    terminate = dispatch(data, bitmap => {
      if (ticket !== revision) { bitmap.close(); return; }
      terminate = undefined;
      const size = bitmap.width * bitmap.height * 4;
      if (size > budget) {
        try { draw(bitmap,false); } finally { bitmap.close(); }
        return;
      }
      for (const [oldKey,old] of frames) {
        if (bytes + size <= budget) break;
        bytes -= old.width * old.height * 4;
        frames.delete(oldKey);
        old.close();
      }
      frames.set(key,bitmap);
      bytes += size;
      draw(bitmap,false);
    }, () => {
      if (ticket === revision) fallback();
    });
  }
  function clear() {
    cancel();
    for (const bitmap of frames.values()) bitmap.close();
    frames.clear();
    bytes = 0;
  }
  return {render,cancel,clear};
}
