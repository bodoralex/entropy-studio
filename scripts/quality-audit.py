"""Render a reproducible 16:9 review sheet with the actual offline Canvas renderers."""
import base64, json, os, sys
from io import BytesIO
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1])
out.mkdir(exist_ok=True,parents=True)
binary=os.getenv('CHROMIUM_PATH') or str(Path.home()/'.cache/entropy-studio/chromium-158.0.0/chromium')
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=binary,args=['--no-sandbox']) as browser:
        p=browser.new_page(viewport={'width':1920,'height':940},offline=True)
        p.goto((root/'Entropy-Studio.html').as_uri())
        ids=p.evaluate('EntropyGenerators.filter(g=>!g.retired).map(g=>g.id)')
        p.wait_for_function('document.querySelector("#dimensions").textContent.includes("×")')
        p.screenshot(path=out/'studio.png')
        logs=[]
        for i,k in enumerate(ids):
            row=i%20
            if row==0:
                sheet=Image.new('RGB',(1260,5*209),'#101318')
                pen=ImageDraw.Draw(sheet)
                font=ImageFont.truetype('DejaVuSans.ttf',14)
            info=p.evaluate("""id=>{
              const g=EntropyGenerators.find(w=>w.id===id);
              const images=[],stats=[];
              for(const [w,seed] of [[1920,71519],[640,310],[640,53129]]){
                const s=StudioModel.presets(id)[0].state;
                const c=document.createElement('canvas');c.width=w;c.height=w*9/16;
                const ctx=c.getContext('2d');
                g.render(ctx,w,c.height,s.params,seed,StudioModel.colors(s));
                const thumb=document.createElement('canvas');thumb.width=304;thumb.height=171;
                const t=thumb.getContext('2d');t.imageSmoothingQuality='high';t.drawImage(c,0,0,304,171);
                const buf=t.getImageData(0,0,304,171).data;
                let mean=0,sq=0,edges=0,total=0;
                for(let i=0;i<buf.length;i+=4){
                  const l=(buf[i]+2*buf[i+1]+buf[i+2])/4;mean+=l;sq+=l*l;
                  if(i/4%304<12||i/4%304>291||i/4<3648||i/4>=304*159){
                    total++;if(Math.abs(buf[i]-buf[0])+Math.abs(buf[i+1]-buf[1])+Math.abs(buf[i+2]-buf[2])>12)edges++;
                  }
                }
                stats.push([w,seed,Math.round(Math.sqrt(sq/51984-(mean/51984)**2)*10)/10,Math.round(100*edges/total)]);
                images.push(thumb.toDataURL('image/jpeg',.91).split(',')[1]);
              }
              return {images,stats,name:g.name}
            }""",k)
            x,y=row%4*315,row//4*209
            sheet.paste(Image.open(BytesIO(base64.b64decode(info['images'][0]))),(x+5,y+4))
            pen.text((x+7,y+178),info['name'],font=font,fill='#ecf4ff')
            logs.append([k,*info['stats']])
            if row==19 or i==len(ids)-1:
                sheet.save(out/f'sheet-{i//20}.jpg',quality=92)
                print(i+1,flush=True)
        (out/'stats.json').write_text(json.dumps(logs))
