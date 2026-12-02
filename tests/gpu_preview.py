"""Optional WebGL2/Canvas2D comparison in a local Chromium, including context recovery."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.environ.get('CHROMIUM_BIN') or None,
        args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page()
    page.evaluate('globalThis.EntropyGenerators=[]')
    for name in ['fields', 'gpu']:
        page.add_script_tag(path=str(root / 'src' / (name+'.js')))
    result=page.evaluate("""async () => {
      const rows=[],ids=['chladni-plate','saddle-grid','egg-carton','polar-lace','caustic-network','folded-silk'];
      let surface, last;
      for(const generator of ids) {
        const g=EntropyGenerators.find(g=>g.id===generator);
        const row={generator,max:0,mean:0};
        for(const [w,h,seed,key] of [[151,99,793,'value'],[81,131,410,'min'],[159,83,4,'max']]){
          const params=Object.fromEntries(g.params.map(p=>[p.key,p[key]]));
          const colors=key==='min'?['#ffffff','#559911','#102030','#883377','#004422']:
            ['#121222','#5c3573','#698680','#ce8654','#ffeebb'];
          last={generator,seed,colors,params,width:w,height:h};
          surface=tryStudioGPU(last);
          if(!surface)throw Error('GPU preview unavailable for '+generator);
          const pixels=useGpu=>{
            const c=document.createElement('canvas');c.width=w;c.height=h;
            const ctx=c.getContext('2d');
            if(useGpu)ctx.drawImage(surface,0,0);
            else g.render(ctx,w,h,params,seed,colors);
            return ctx.getImageData(0,0,w,h).data;
          };
          const cpu=pixels(false),gpu=pixels(true);let sum=0;
          for(let i=0;i<cpu.length;i++){
            const delta=Math.abs(cpu[i]-gpu[i]);sum+=delta;row.max=Math.max(row.max,delta);
          }
          row.mean=Math.max(row.mean,sum/(w*h*3));
        }
        if(row.mean>.15 || row.max>8)throw Error(JSON.stringify(row));
        rows.push(row);
      }
      if(tryStudioGPU({...last,generator:'undefined-world'})!==null)throw Error('Unsupported world');
      if(tryStudioGPU({...last,width:100000})!==null)throw Error('Oversized GPU buffer');
      const gl=surface.getContext('webgl2');
      const renderer=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
      const lost=gl.getExtension('WEBGL_lose_context');
      const event=name=>new Promise(resolve=>surface.addEventListener(name,resolve,{once:true}));
      const waitLost=event('webglcontextlost');
      lost.loseContext();await waitLost;
      if(tryStudioGPU(last)!==null)throw Error('Missing CPU fallback on context loss');
      await new Promise(resolve=>setTimeout(resolve,150));
      const waitRestored=event('webglcontextrestored');lost.restoreContext();await waitRestored;
      if(!tryStudioGPU(last))throw Error('Renderer did not recover');
      return {renderer,rows};
    }""")
    print(result)
    page2=browser.new_page()
    page2.evaluate("HTMLCanvasElement.prototype.getContext = function(){return null}")
    page2.add_script_tag(path=str(root/'src/gpu.js'))
    assert page2.evaluate("tryStudioGPU({generator:'polar-lace',width:50,height:50})===null")
    browser.close()
