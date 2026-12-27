"""Desktop fit, catalog filtering and output coverage against the shipped file."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        p = browser.new_page(offline=True)
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto((root/'Entropy-Studio.html').as_uri())
        p.wait_for_function('dimensions.textContent.includes("×")')
        for w,h in [(1920,1080),(1920,940),(1536,864),(1366,768),(1280,720)]:
            p.set_viewport_size(dict(width=w,height=h))
            result = p.evaluate("""() => {
              const get=s=>document.querySelector(s);
              const visible=s=>{
                const r=get(s).getBoundingClientRect();
                return r.height>0 && r.left>=0 && r.top>=0 && r.bottom<=innerHeight && r.right<=innerWidth;
              };
              return {fit:document.documentElement.scrollHeight<=innerHeight &&
                  ['.workspace','.inspector'].every(s=>get(s).scrollHeight<=get(s).clientHeight),
                controls:['#previousDraw','#random','#strength','#seed','#presets','#art'].every(visible),
                art:get('#art').clientHeight>320};
            }""")
            assert all(result.values()), (w,h,result)
        assert p.locator('.gen').count()==72
        assert p.locator('#world option').count()==72
        assert p.evaluate("""new Set([...document.querySelectorAll('.gen canvas')].map(c=>c.thumbProject.palette)).size""")>=8
        retired=['mandelbrot-coast','siphonophore','burning-ship','braided-stream','branch-crown','gabor-weave','orbit-trap']
        p.evaluate("""ids=>localStorage.setItem(StudioPool.key,JSON.stringify({worlds:[...ids,'silk'],palettes:['abyss']}))""",retired)
        p.reload()
        assert p.evaluate('StudioPool.current().worlds')==['silk']
        assert p.evaluate("""ids=>{
          const legacy={...StudioModel.create('silk'),rngVersion:3};
          const snapshot={worlds:ids,palettes:['glacier']};
          const old=StudioModel.shuffledWorlds(legacy,StudioPool.validate(snapshot),1,ids.length);
          const fresh=StudioModel.shuffledWorlds(legacy,StudioPool.current(legacy),1,30);
          return ids.every(id=>old.includes(id)&&!fresh.includes(id));
        }""",retired)
        p.evaluate('localStorage.removeItem(StudioPool.key)')
        p.reload()
        assert p.evaluate("""ids=>{
          const source={...StudioModel.create('silk'),rngVersion:3};
          const old=StudioModel.shuffledWorlds(source,undefined,10,79);
          const active=StudioModel.shuffledWorlds(source,StudioPool.current(source),10,72);
          return ids.every(id=>old.includes(id)&&!active.includes(id))&&new Set(active).size===72;
        }""",retired)
        p.locator('#browsePresets').click()
        assert p.get_by_role('dialog').get_by_role('status').inner_text()=='228 presets'
        p.keyboard.press('Escape')
        coverage=p.evaluate("""()=>{
          const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
          const result=[];
          for(const [w,h] of [[640,360],[360,640]]){
            c.width=w;c.height=h;
            for(const id of ['harmonograph-damped','branch-crown','contour-mesh','mycelial-flow']){
              const state=StudioModel.create(id),g=StudioModel.generator(id);
              if(id==='mycelial-flow') state.params.zoom=.55;
              g.render(ctx,w,h,state.params,71519,StudioModel.colors(state));
              const d=ctx.getImageData(0,0,w,h).data;
              let x0=w,x1=0,y0=h,y1=0;
              for(let i=0;i<d.length;i+=4) if(d[i+1]>52){
                const x=i/4%w,y=Math.floor(i/4/w);
                x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
              }
              result.push([w,id,(x1-x0)/w,(y1-y0)/h]);
            }
          }
          return result;
        }""")
        for w,id,x,y in coverage:
            assert min(x,y)>(.96 if id=='mycelial-flow' else .74), (w,id,x,y)
        assert not errors,errors
        print('PASS 5 desktop sizes, 72 active worlds, 228 presets, archived pools and portrait/landscape coverage',coverage)
