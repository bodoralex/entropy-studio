"""Render the B15 matrix from the built offline HTML, including real PNG encoding."""
import argparse
import base64
import csv
import os
from pathlib import Path
import threading
from playwright.sync_api import sync_playwright

WORLDS = ['mycelial-flow','gray-scott','turing-activator','brusselator-cells','excitable-waves',
          'snowflake-front','dendritic-front','rossler-coil','henon-fold','ikeda-knot','dejong-smoke']
ROOT = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('destination', type=Path)
parser.add_argument('worlds', nargs='*', default=WORLDS)
args = parser.parse_args()
args.destination.mkdir(parents=True,exist_ok=True)
binary = os.environ.get('CHROMIUM_PATH') or str(Path.home()/'.cache/entropy-studio/chromium-158.0.0/chromium')

def sample_rss(pids, done, peaks):
    # Largest single Chromium renderer RSS, including baseline and retained allocations.
    while not done.is_set():
        for pid in pids:
            try:
                status = Path(f'/proc/{pid}/status').read_text()
                rss = int(status.split('VmRSS:')[1].split()[0])
                peaks[0] = max(peaks[0],rss)
            except (OSError,IndexError):
                pass
        done.wait(.025)

def run(pw,world):
    if world not in WORLDS:
        raise ValueError(world)
    with pw.chromium.launch(executable_path=binary, args=['--no-sandbox']) as browser:
        page = browser.new_page(offline=True)
        page.goto((ROOT/'Entropy-Studio.html').as_uri())
        cdp = browser.new_browser_cdp_session()
        pids = [p['id'] for p in cdp.send('SystemInfo.getProcessInfo')['processInfo'] if p['type']=='renderer']
        page.evaluate("""id=>{
          const g=EntropyGenerators.find(g=>g.id===id);
          const control=g.params.find(p=>p.key==='zoom'||p.key==='scale');
          window.cases=StudioModel.presets(id).map(p=>p.state);
          for(const [seed,z] of [[333,control.min],[4294967295,control.max]])
            cases.push(StudioModel.setParam(StudioModel.setSeed(cases[0],seed),control.key,z));
          window.sheet=document.createElement('canvas');
          sheet.width=960;sheet.height=640;
          const ctx=sheet.getContext('2d');
          ctx.fillStyle='#17181a';ctx.fillRect(0,0,960,640);
          ctx.fillStyle='#fff';ctx.font='13px sans-serif';
          ['768 × 432','4K','8K','4K · 1:1','8K · 1:1'].forEach((label,i)=>ctx.fillText(label,i*192+4,17));
        }""",world)
        with (args.destination/(world+'.csv')).open('w',newline='') as stream:
            out=csv.writer(stream,lineterminator='\n')
            out.writerow(['world','case','seed','params','palette','width','render_encode_ms','png_bytes','renderer_rss_kib'])
            for row in range(5):
                for col,width in enumerate([768,3840,7680]):
                    peak=[0]
                    stop=threading.Event()
                    thread=threading.Thread(target=sample_rss,args=(pids,stop,peak))
                    thread.start()
                    try:
                        result=page.evaluate("""async ([r,c,w])=>{
                          const h=w*9/16, s=cases[r], ctx=sheet.getContext('2d');
                          const {getWorker,renderImage}=StudioExportTools;
                          const worker=getWorker();
                          if(!worker) throw Error('Worker required');
                          const start=performance.now();
                          let blob;
                          try {
                            blob=await renderImage(worker,s,w,h,'image/png',false,new AbortController().signal,()=>{});
                          } finally {worker.terminate();}
                          const ms=Math.round(performance.now()-start);
                          const img=await createImageBitmap(blob);
                          if(img.width!==w||img.height!==h||blob.type!=='image/png')throw Error('PNG mismatch');
                          const y=25+r*123;
                          ctx.imageSmoothingQuality='high';
                          ctx.drawImage(img,c*192,y,192,108);
                          if(c) {
                            let x0=w/2-96, y0=h/2-54;
                            if(s.generator==='henon-fold'){
                              // The Hénon fold often leaves the center empty. Follow its brightest arc.
                              const strip=ctx.getImageData(c*192,y+54,192,1).data;
                              let best=96;
                              for(let i=3;i<189;i++)if(strip[4*i]>strip[4*best])best=i;
                              x0=Math.round(w*(best+.5)/192)-96;
                            }
                            ctx.drawImage(img,x0,y0,192,108,(c+2)*192,y,192,108);
                          }
                          img.close();
                          return [s.seed,JSON.stringify(s.params),s.palette,w,ms,blob.size];
                        }""",[row,col,width])
                    finally:
                        stop.set()
                        thread.join()
                    out.writerow([world,row,*result,peak[0] or ''])
                    stream.flush()
                print(world,row,'8K',result[-2],'ms',peak[0],'KiB',flush=True)
        png=page.evaluate("sheet.toDataURL().split(',')[1]")
        (args.destination/(world+'.png')).write_bytes(base64.b64decode(png))

with sync_playwright() as pw:
    for name in args.worlds:
        run(pw,name)
