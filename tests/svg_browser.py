"""Verify every vector export against the direct Canvas 2D reference."""
from pathlib import Path
from os import environ
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=environ.get('CHROMIUM_PATH') or which('chromium'), args=['--no-sandbox'])
    page=browser.new_page()
    page.set_content('<canvas></canvas>')
    for script in ('vectors','fields','model','svg'):
        page.add_script_tag(path=str(root / 'src' / (script+'.js')))
    results=page.evaluate("""async () => {
      const results=[];
      for(const gen of EntropyGenerators) {
        const state=StudioModel.create(gen.id);
        if(!supportsStudioSVG(state)) {
          let rejected=false;try {renderStudioSVG(state,120,80)}catch {rejected=true}
          if(!rejected)throw Error(gen.id+' raszteres generátor');
          continue;
        }
        const w=192,h=128, canvas=document.createElement('canvas');
        canvas.width=w;canvas.height=h;
        const ctx=canvas.getContext('2d',{willReadFrequently:true});
        gen.render(ctx,w,h,state.params,state.seed,StudioModel.colors(state));
        const first=ctx.getImageData(0,0,w,h).data;
        const svg=renderStudioSVG(state,w,h);
        if(svg.type!=='image/svg+xml')throw Error('MIME');
        const text=await svg.text();
        if(text.includes('<image')||text.includes('<script')||!text.includes('<svg'))throw Error('Nem vektorfájl.');
        const url=URL.createObjectURL(svg),img=new Image();img.src=url;
        await img.decode();ctx.clearRect(0,0,w,h);ctx.drawImage(img,0,0);URL.revokeObjectURL(url);
        const second=ctx.getImageData(0,0,w,h).data;
        const error=first.reduce((sum,val,i)=>sum+Math.abs(val-second[i]),0)/(w*h*3);
        results.push([gen.id,error,svg.size]);
      }
      return results;
    }""")
    assert len(results) >= 24
    for name,error,size in results:
        assert error < 7,(name,error,size)
    print(f'{len(results)} SVG/Canvas pairs; maximum mean RGB error {max(r[1] for r in results):.2f}/255; largest default file {max(r[2] for r in results):,} bytes.')
    browser.close()
