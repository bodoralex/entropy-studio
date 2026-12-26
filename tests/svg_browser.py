"""Verify every vector export against the direct Canvas 2D reference."""
from pathlib import Path
from os import environ
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=environ.get('CHROMIUM_PATH') or which('chromium'), args=['--no-sandbox'])
    page=browser.new_page()
    page.context.set_offline(True)
    page.goto((root/'Entropy-Studio.html').as_uri())
    results=page.evaluate("""async () => {
      const results=[];
      for(const gen of EntropyGenerators) {
        const state=StudioModel.create(gen.id);
        if(!supportsStudioSVG(state)) {
          let rejected=false;try {renderStudioSVG(state,120,80)}catch {rejected=true}
          if(!rejected)throw Error(gen.id+' raszteres generátor');
          continue;
        }
        const svg=renderStudioSVG(state,192,128);
        if(svg.type!=='image/svg+xml')throw Error('MIME');
        const text=await svg.text();
        const doc=new DOMParser().parseFromString(text,'image/svg+xml');
        if(doc.querySelector('parsererror,image,script') || !doc.querySelector('path[d],rect') ||
           doc.documentElement.getAttribute('viewBox')!=='0 0 192 128')throw Error(gen.id+' invalid SVG');
        const url=URL.createObjectURL(svg),img=new Image();img.src=url;
        await img.decode();
        for(const scale of [1,2]){
          const w=192*scale,h=128*scale,canvas=document.createElement('canvas');
          canvas.width=w;canvas.height=h;
          const ctx=canvas.getContext('2d',{willReadFrequently:true});
          gen.render(ctx,w,h,state.params,state.seed,StudioModel.colors(state));
          const first=ctx.getImageData(0,0,w,h).data;
          ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);
          const second=ctx.getImageData(0,0,w,h).data;
          const error=first.reduce((sum,val,i)=>sum+Math.abs(val-second[i]),0)/(w*h*3);
          results.push([gen.id+'@'+scale,error,svg.size]);
        }
        URL.revokeObjectURL(url);
      }
      return results;
    }""")
    assert len(results) >= 50
    for name,error,size in results:
        assert error < 7,(name,error,size)
    print(f'{len(results)} SVG/Canvas pairs; maximum mean RGB error {max(r[1] for r in results):.2f}/255; largest default file {max(r[2] for r in results):,} bytes.')
    browser.close()
