"""Run with the Playwright Python package and a Chromium executable on PATH."""
import os
import base64
from pathlib import Path
from shutil import which
from time import perf_counter
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH') or which('chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={"width": 800, "height": 520})
    page.set_content('<canvas width="192" height="128"></canvas>')
    page.add_script_tag(path=str(root / 'src/boot.js'))
    page.add_script_tag(path=str(root / 'src/vectors.js'))
    start = perf_counter()
    results = page.evaluate("""() => {
      const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true});
      const colors=['#111211','#56271e','#b15232','#ee9766','#ffdbb0'];
      return EntropyGenerators.map(g => {
        const opts=Object.fromEntries(g.params.map(p=>[p.key,p.value]));
        const render=(args,seed=9017)=>{
          g.render(ctx,canvas.width,canvas.height,args,seed,colors);
          return ctx.getImageData(0,0,canvas.width,canvas.height).data;
        };
        const distance=(a,b)=>a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/(canvas.width*canvas.height*3);
        const first=render(opts), repeat=distance(first,render(opts));
        const seed=distance(first,render(opts,367));
        const effects=g.params.map(p=>distance(first, render({...opts,[p.key]:p.min})));
        const maxEffects=g.params.map(p=>distance(first,render({...opts,[p.key]:p.max})));
        let distinct=0;
        for(let i=0;i<first.length;i+=4) if(first[i]!==17||first[i+1]!==18||first[i+2]!==17) distinct++;
        return {id:g.id,repeat,seed,effects,maxEffects,distinct};
      });
    }""")
    for result in results:
        assert result["repeat"] == 0, result
        assert result["seed"] > .02, result
        assert min(result["effects"] + result["maxEffects"]) > .1, result
        assert result["distinct"] > 160, result
    print(f'{len(results)} deterministic generators; {sum(len(r["effects"])*2 for r in results)} parameter extreme comparisons; {perf_counter()-start:.2f} seconds.')
    destination = root / 'docs/vector-previews'
    destination.mkdir(exist_ok=True)
    for result in results:
        image = page.evaluate("""id => {
          const c=document.querySelector('canvas'), g=EntropyGenerators.find(x=>x.id===id);
          c.width=240;c.height=160;
          const params=Object.fromEntries(g.params.map(p=>[p.key,p.value]));
          g.render(c.getContext('2d'),240,160,params,30713,['#111211','#56271e','#b15232','#ee9766','#ffdbb0']);
          return c.toDataURL('image/webp',.86).split(',')[1];
        }""", result['id'])
        path = destination / (result['id'] + '.webp')
        if os.environ.get('WRITE_VECTOR_PREVIEWS'):
            path.write_bytes(base64.b64decode(image))
        encoded = base64.b64encode(path.read_bytes()).decode('ascii')
        difference = page.evaluate("""async ([baseline,current]) => {
          async function decode(data) {
            const img = new Image();img.src='data:image/webp;base64,'+data;await img.decode();return img;
          }
          const ref=await decode(baseline),actual=await decode(current);
          const c = document.createElement('canvas'); c.width=48;c.height=32;
          const cx=c.getContext('2d',{willReadFrequently:true});
          function pixels(source) {
            cx.drawImage(source,0,0,c.width,c.height);
            return cx.getImageData(0,0,c.width,c.height).data;
          }
          const a=pixels(ref), b=pixels(actual);
          return a.reduce((sum,v,i)=>sum+Math.abs(v-b[i]),0)/(c.width*c.height*3);
        }""",[encoded,image])
        assert difference < 5, (result['id'],difference)
    print(f'{len(results)} visual references checked at 48 × 32; mean RGB error threshold 5/255.')
    browser.close()
