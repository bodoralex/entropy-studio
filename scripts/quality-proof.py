"""Generate review plates from the offline HTML, using the same palette for both versions."""
import base64
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
folder = Path(sys.argv[1])
folder.mkdir(exist_ok=True, parents=True)
binary = os.getenv('CHROMIUM_PATH') or str(Path.home()/'.cache/entropy-studio/chromium-158.0.0/chromium')
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=binary, args=['--no-sandbox']) as browser:
        p = browser.new_page(offline=True, viewport={'width':1920, 'height':940})
        p.goto((root/'Entropy-Studio.html').as_uri())
        p.wait_for_function('dimensions.textContent.includes("×")')
        p.screenshot(path=folder/'studio.png')
        p.evaluate("""() => {
          window.proof=(ids,kind)=>{
            const crops=kind==='detail',demo=kind==='variations';
            const cols=demo?3:2, w=demo?448:568,h=crops?212:Math.round(w*9/16);
            const c=document.createElement('canvas'),s=c.getContext('2d');
            c.width=32+(w+16)*cols+16;c.height=122+ids.length*(h+54);
            s.fillStyle='#10171e';s.fillRect(0,0,c.width,c.height);
            s.fillStyle='#eff7ff';s.font='bold 28px sans-serif';s.fillText('ENTROPY  /  STUDIO',32,50);
            s.fillStyle='#76e5d6';s.font='18px monospace';
            s.fillText(crops?'4K   /   1 : 1   /   3840 × 2160':demo?'v68   /   VARIATIONS':'16 : 9   /   SAME SEED + PALETTE',389,49);
            s.font='bold 16px sans-serif';
            const labels=demo?['01','02','03']:['v67','v68'];
            labels.forEach((v,i)=>s.fillText(v,32+i*(w+16),94));
            ids.forEach(([id,palette],j)=>{
              const g=StudioModel.generator(id), y=106+j*(h+54);
              s.fillStyle='#b9ccdc';s.font='18px sans-serif';s.fillText(g.name,32,y+22);
              for(let i=0;i<cols;i++){
                const temp=document.createElement('canvas');
                temp.width=w;temp.height=h;
                const ctx=temp.getContext('2d');
                let state=StudioModel.create(id);
                if(!demo && !i) state.params=Object.fromEntries(StudioModel.generator(id,3).params.map(p=>[p.key,p.value]));
                if(demo){
                  if(id==='dune-light')state.params.grain=[0,20,100][i];
                  else state=StudioModel.randomize(StudioModel.toggleLock(state,'generator'),'all',1,[154,9867,472][i]);
                }
                const colors=StudioModel.colors({...state,palette});
                if(crops){
                  const read=g.prepareRaster(state.params,state.seed,colors);
                  const dest={createImageData:(a,b)=>ctx.createImageData(a,b),putImageData:im=>ctx.putImageData(im,0,0)};
                  const X=id==='ikeda-knot'?1295:1540, Y=id==='ikeda-knot'?650:910;
                  read(dest,3840,2160,X,Y,w,h);
                } else g.render(ctx,w,h,state.params,state.seed,colors);
                s.drawImage(temp,32+i*(w+16),y+34);
              }
            });
            return c.toDataURL('image/jpeg',.965).split(',')[1];
          };
        }""")
        def proof(name, groups):
            result=p.evaluate('([list,kind])=>proof(list,kind)',[groups,name])
            (folder/('entropy-'+name+'.jpg')).write_bytes(base64.b64decode(result))
            print(name, flush=True)
        proof('detail', [
          ['timber-rings','glacier'],['gabor-weave','study-aurora-arc'],['quasicrystal','indigo'],
          ['gray-scott','abyss'],['turing-activator','study-blue-hydrangea'],['brusselator-cells','study-malachite'],
          ['ikeda-knot','study-ion-tail'],['mycelial-flow','glacier']])
        proof('comparison',[
          ['spiral-galaxy','study-ion-tail'],['henon-fold','study-aurora-arc'],['mycelial-flow','study-malachite'],
          ['chladni-plate','study-blue-hydrangea'],['ikeda-knot','glacier'],['dejong-smoke','study-ultraviolet-haze'],
          ['harmonograph-damped','neon'],['branch-crown','abyss'],['contour-mesh','indigo']])
        proof('variations',[
          ['chladni-plate','glacier'],['dejong-smoke','study-aurora-arc'],['henon-fold','neon'],
          ['spiral-galaxy','study-ion-tail'],['ikeda-knot','study-blue-hydrangea'],
          ['dune-light','indigo']])
