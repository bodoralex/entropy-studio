/* Local measurements only. The optional WebGL2 capability probe never renders the work. */
(() => {
  'use strict';
  const profiles = Object.freeze({
    small: {label:'Quick preview', width:480, height:320},
    preview: {label:'Large preview', width:960, height:640},
    uhd: {label:'4K · PNG export', width:3840, height:2160, exportPNG:true},
    uhd8: {label:'8K · PNG export', width:7680, height:4320, exportPNG:true}
  });

  function statistics(rows, key) {
    const sorted = rows.map(row=>row[key]).filter(Number.isFinite).sort((a,b)=>a-b);
    if (!sorted.length) return null;
    const middle = Math.floor(sorted.length/2);
    return {
      median: sorted.length % 2 ? sorted[middle] : (sorted[middle-1]+sorted[middle])/2,
      p95: sorted[Math.ceil(sorted.length*0.95)-1],
      min: sorted[0],
      max: sorted[sorted.length-1]
    };
  }

  function reportCsv(report) {
    const columns = ['status','generator','seed','palette','params_json','colors_json','user_agent','backend','webgl2',
      'width','height','warmups','worker_start_ms','sample','canvas_init_ms','render_ms','encode_ms','total_ms','png_bytes'];
    const cell = value => '"' + String(value ?? '').replaceAll('"','""') + '"';
    const rows = report.samples.map((row,index)=>[
      report.status,report.project.generator,report.project.seed,report.project.palette,JSON.stringify(report.project.params),
      JSON.stringify(report.colors),report.environment.userAgent,report.backend,report.environment.webgl2,
      report.width,report.height,report.warmups,report.workerStartMs,index+1,row.initMs,row.renderMs,row.encodeMs,row.totalMs,row.pngBytes
    ]);
    return [columns,...rows].map(row=>row.map(cell).join(',')).join('\r\n')+'\r\n';
  }

  // This function also runs in a worker. Dependencies are explicit so both paths measure the same work.
  async function measure(generator, makeCanvas, config) {
    const start = performance.now();
    const canvas = makeCanvas(config.width,config.height);
    try {
      const ctx = canvas.getContext('2d',{willReadFrequently:true});
      if (!ctx) throw Error('Canvas 2D is unavailable here.');
      const allocated = performance.now();
      generator.render(ctx,config.width,config.height,config.params,config.seed,config.colors);
      // Canvas2D can defer raster work. Read one pixel before stopping the render timer.
      ctx.getImageData(Math.floor(config.width/2),Math.floor(config.height/2),1,1);
      const rendered = performance.now();
      let pngBytes = null;
      if (config.exportPNG) {
        const png = await canvas.convertToBlob({type:'image/png'});
        if (!png.size || png.type!=='image/png') throw Error('The browser did not produce a valid PNG.');
        pngBytes=png.size;
      }
      const end = performance.now();
      return {initMs:allocated-start,renderMs:rendered-allocated,encodeMs:config.exportPNG?end-rendered:null,totalMs:end-start,pngBytes};
    } finally { canvas.width=canvas.height=1; }
  }

  function workerHandler() {
    self.onmessage = async ({data})=>{
      try {
        const generator = globalThis.EntropyGenerators.find(g=>g.id===data.generator);
        if (!generator) throw Error('The generator is unavailable in the benchmark worker.');
        const sample = await measure(generator,(w,h)=>new OffscreenCanvas(w,h),data);
        self.postMessage({sample});
      } catch (error) { self.postMessage({error:String(error.message||error)}); }
    };
    self.postMessage({ready:true});
  }

  function makeWorker() {
    if (typeof Worker==='undefined' || typeof OffscreenCanvas==='undefined') return null;
    const scripts = ['boot','fields','vectors'].map(id=>document.getElementById(id)?.textContent);
    if (scripts.some(s=>!s)) return null;
    const url = URL.createObjectURL(new Blob([...scripts.map(s=>s+'\n'),measure.toString(),'\n(',workerHandler.toString(),')();'],{type:'text/javascript'}));
    try { return new Worker(url); } catch { return null; }
    finally { URL.revokeObjectURL(url); }
  }

  function response(worker,signal,payload) {
    return new Promise((resolve,reject)=>{
      function finish(callback,value) {
        signal.removeEventListener('abort',cancel);
        worker.onmessage=worker.onerror=worker.onmessageerror=null;
        callback(value);
      }
      const cancel = ()=>finish(reject,new DOMException('Canceled','AbortError'));
      if (signal.aborted) { cancel(); return; }
      signal.addEventListener('abort',cancel,{once:true});
      worker.onmessage=({data})=>data.error ? finish(reject,Error(data.error)) : finish(resolve,data);
      worker.onerror=worker.onmessageerror=event=>{
        event.preventDefault?.();
        finish(reject,Error('The benchmark worker stopped.'));
      };
      if (payload) {
        try {worker.postMessage(payload);}
        catch(error){finish(reject,error);}
      }
    });
  }

  function environment() {
    let webgl2 = false;
    const canvas = document.createElement('canvas');
    try {
      const context=canvas.getContext('webgl2');
      webgl2=Boolean(context);
      context?.getExtension('WEBGL_lose_context')?.loseContext();
    } catch { /* Context creation may be disabled by the browser. */ }
    canvas.width=canvas.height=1;
    return {userAgent:navigator.userAgent,webgl2,devicePixelRatio:window.devicePixelRatio};
  }

  function download(report,type) {
    const csv=type==='csv';
    const blob=new Blob([csv?reportCsv(report):JSON.stringify(report,null,2)],{type:csv?'text/csv;charset=utf-8':'application/json'});
    const url=URL.createObjectURL(blob);
    const link=document.createElement('a');
    link.href=url; link.download='entropy-benchmark-'+report.project.generator+'-'+report.width+'x'+report.height+'.'+type;
    document.body.append(link); link.click(); link.remove(); setTimeout(()=>URL.revokeObjectURL(url),30_000);
  }

  function openStudioMonitor(current) {
    if (document.getElementById('entropy-monitor')) return;
    const model=globalThis.StudioModel;
    const snapshot=model.deserialize(model.serialize(current));
    const generator=globalThis.EntropyGenerators.find(g=>g.id===snapshot.generator);
    const env=environment();
    const dialog=document.createElement('dialog');
    dialog.id='entropy-monitor';
    dialog.setAttribute('aria-labelledby','monitor-title');
    dialog.innerHTML=`
      <style>
        #entropy-monitor{width:min(590px,calc(100vw - 24px));max-height:90dvh;overflow:auto;box-sizing:border-box;padding:24px;border:1px solid #494b4c;border-radius:12px;background:#1c1d1e;color:#eeeae4}
        #entropy-monitor::backdrop{background:#08090bbb}
        #entropy-monitor h2,#entropy-monitor p{margin:0}
        #entropy-monitor .monitor-head,#entropy-monitor .monitor-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
        #entropy-monitor .monitor-head{justify-content:space-between}
        #entropy-monitor fieldset{display:flex;flex-wrap:wrap;gap:12px;border:0;padding:0;margin:20px 0 12px}
        #entropy-monitor label{display:grid;gap:5px;font-size:12px;color:#c1bdb7}
        #entropy-monitor .monitor-info,#entropy-monitor output{display:block;color:#c1bdb7;font-size:13px;margin:12px 0;line-height:1.55}
        #entropy-monitor table{width:100%;margin:12px 0;border-collapse:collapse;font-size:13px;font-variant-numeric:tabular-nums}
        #entropy-monitor th,#entropy-monitor td{border-bottom:1px solid #414243;padding:7px 3px;text-align:right}
        #entropy-monitor th:first-child,#entropy-monitor td:first-child{text-align:left}
        #entropy-monitor [hidden]{display:none}
      </style>
      <div class="monitor-head"><h2 id="monitor-title">Performance monitor</h2><button data-close aria-label="Close performance monitor">×</button></div>
      <p class="monitor-info" data-context></p>
      <fieldset><label>Workload<select data-profile></select></label><label>Samples<select data-count><option>1</option><option selected>3</option><option>5</option></select></label></fieldset>
      <p class="monitor-info" data-budget></p>
      <div class="monitor-actions"><button class="accent" data-run>Run benchmark</button><button data-stop hidden>Cancel</button></div>
      <output role="status" aria-live="polite"></output>
      <div data-result hidden><table><thead><tr><th scope="col">Phase</th><th scope="col">Median</th><th scope="col">p95</th></tr></thead><tbody></tbody></table>
      <div class="monitor-actions"><button data-json>JSON report</button><button data-csv>CSV samples</button></div></div>`;
    document.body.append(dialog);
    const q=s=>dialog.querySelector(s);
    const profile=q('[data-profile]'),count=q('[data-count]'),run=q('[data-run]'),stop=q('[data-stop]'),
      status=q('output'),result=q('[data-result]'),table=q('tbody');
    for (const [id,p] of Object.entries(profiles)) profile.add(new Option(p.label+' · '+p.width+' × '+p.height,id));
    q('[data-context]').textContent=generator.name+' · Seed '+snapshot.seed+' · WebGL2 context '+(env.webgl2?'available':'unavailable')+'. Benchmarks use Canvas 2D.';
    function updateBudget() {
      const p=profiles[profile.value];
      count.disabled=Boolean(p.exportPNG);
      if (p.exportPNG) count.value='1';
      const minMiB=(p.width*p.height*4/1048576).toFixed(1);
      q('[data-budget]').textContent=p.exportPNG
        ? 'One full PNG with no warm-up. One RGBA surface uses '+minMiB+' MiB. Encoding and rendering temporarily require additional memory.'
        : 'After one warm-up run, the same composition is measured. Render time includes pixel readback.';
    }
    profile.onchange=updateBudget;updateBudget();
    let controller=null,worker=null,report=null;
    const ms=value=>new Intl.NumberFormat('en',{maximumFractionDigits:2}).format(value)+' ms';
    function showResults() {
      if (!report || !report.samples.length) {result.hidden=true;return;}
      table.replaceChildren();
      report.summary={};
      const columns={initMs:'Canvas initialization',renderMs:'Render and readback',encodeMs:'PNG encoding',totalMs:'Total sample'};
      for (const [key,label] of Object.entries(columns)) {
        const stats=statistics(report.samples,key);
        if (!stats) continue;
        report.summary[key]=stats;
        const row=table.insertRow();
        for (const value of [label,ms(stats.median),ms(stats.p95)]) row.insertCell().textContent=value;
      }
      result.hidden=false;
    }
    function cancel() { controller?.abort(); worker?.terminate(); }
    stop.onclick=cancel;
    q('[data-close]').onclick=()=>dialog.close();
    dialog.addEventListener('close',()=>{cancel();dialog.remove();},{once:true});
    q('[data-json]').onclick=()=>download(report,'json');
    q('[data-csv]').onclick=()=>download(report,'csv');
    run.onclick=async()=>{
      if(controller)return;
      controller=new AbortController();
      const {signal}=controller;
      const p=profiles[profile.value], n=p.exportPNG?1:Number(count.value);
      const config={generator:generator.id,params:snapshot.params,seed:snapshot.seed,colors:model.colors(snapshot),width:p.width,height:p.height,exportPNG:Boolean(p.exportPNG)};
      report={version:1,startedAt:new Date().toISOString(),status:'running',project:snapshot,colors:config.colors,environment:env,
        width:p.width,height:p.height,profile:profile.value,backend:null,workerStartMs:null,warmups:p.exportPNG?0:1,samples:[]};
      run.disabled=q('fieldset').disabled=true;stop.hidden=false;result.hidden=true;
      status.textContent='Starting benchmark worker…';
      try {
        const boot=performance.now();worker=makeWorker();
        if (worker) {
          const ready=await response(worker,signal);
          if (!ready.ready) throw Error('Could not start the benchmark worker.');
          report.workerStartMs=performance.now()-boot;
        } else if (p.exportPNG) {
          throw Error('4K and 8K benchmarks require a cancelable worker and OffscreenCanvas.');
        }
        report.backend=worker?'Worker · Canvas 2D':'Main thread · Canvas 2D';
        for(let i=0;i<report.warmups+n;i++) {
          const warm=i<report.warmups;
          status.textContent=warm?'Warming up…':(i+1-report.warmups)+' / '+n+' · Benchmark running…';
          await new Promise(resolve=>setTimeout(resolve,16));
          signal.throwIfAborted();
          const sample=worker?(await response(worker,signal,config)).sample:await measure(generator,(w,h)=>{
            const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas;
          },config);
          signal.throwIfAborted();
          if (!warm) report.samples.push(sample);
        }
        report.status='complete';
        status.textContent=n+' samples complete · '+report.backend+(report.workerStartMs===null?'':' · Worker startup '+ms(report.workerStartMs));
      } catch(error) {
        report.status=signal.aborted?'cancelled':'error';
        if(!signal.aborted)report.error=String(error.message||error);
        status.textContent=signal.aborted?'Benchmark canceled. Completed samples: '+report.samples.length+'.':report.error;
      } finally {
        worker?.terminate();worker=null;controller=null;
        run.disabled=q('fieldset').disabled=false;stop.hidden=true;
        showResults();
      }
    };
    dialog.showModal();
  }
  globalThis.openStudioMonitor=openStudioMonitor;
  if (typeof module!=='undefined' && module.exports) module.exports={statistics,reportCsv};
})();
