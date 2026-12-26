"""Audit all 90 v5 palettes on the same pair of compositions in the offline build."""
import base64
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        p = browser.new_page(offline=True)
        p.goto((root/'Entropy-Studio.html').as_uri())
        result=p.evaluate("""()=>{
          const c=document.createElement('canvas'),s=document.createElement('canvas');
          c.width=126;c.height=72;s.width=6*210;s.height=15*104;
          const ctx=c.getContext('2d',{willReadFrequently:true}),g=s.getContext('2d');
          const rendered=new Set(),flat=[],families={};
          g.fillStyle='#11151b';g.fillRect(0,0,s.width,s.height);g.font='12px sans-serif';
          StudioModel.palettes.slice(160).forEach((pal,n)=>{
            const x=210*(n%6),y=104*Math.floor(n/6);
            families[pal.category]=(families[pal.category]||0)+1;
            g.fillStyle='#edf3f7';g.fillText(pal.name,x+4,y+14);
            pal.colors.forEach((v,j)=>{g.fillStyle=v;g.fillRect(x+4+j*40,y+20,40,6)});
            ['silk','newton-basins'].forEach((id,j)=>{
              const gen=StudioModel.generator(id),state=StudioModel.create(id);
              ctx.save();gen.render(ctx,c.width,c.height,state.params,state.seed,pal.colors);ctx.restore();
              if(!StudioColor.nonFlat(ctx.getImageData(0,0,c.width,c.height).data))flat.push([pal.id,id]);
              rendered.add(c.toDataURL());g.drawImage(c,x+4+j*101,y+30,99,66);
            });
          });
          return {families,flat,unique:rendered.size,sheet:s.toDataURL('image/jpeg',.92)}
        }""")
        if os.getenv('ENTROPY_COLOR_PROOF'):
            Path(os.environ['ENTROPY_COLOR_PROOF']).write_bytes(base64.b64decode(result['sheet'].split(',')[1]))
        assert len(result['families'])==15 and set(result['families'].values())=={6}
        assert not result['flat'],result['flat']
        assert result['unique']==180
        print('PASS 15 families, 90 palettes, 180 distinct non-flat renders on two active worlds')
