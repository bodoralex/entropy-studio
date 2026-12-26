"""Decode exported PNGs and compare the four corners to direct Canvas samples."""
import io
import os
from pathlib import Path
import zipfile
from PIL import Image
from playwright.sync_api import sync_playwright,expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':360,'height':760})
    p.context.set_offline(True)
    p.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
    p.locator('#exportButton').click()
    d=p.locator('#entropy-export')
    def field(name):
        return d.locator(f'[name={name}]')
    def download():
        with p.expect_download() as dl:
            d.locator('[type=submit]').click()
        return dl.value.path().read_bytes()
    preview=d.locator('[data-estimate] canvas')
    for aspect,w,h in [(str(16/9),1920,1080),('.5625',1080,1920),('1',1920,1920),('1.5',1920,1280)]:
        field('aspect').select_option(aspect)
        for transparent in [True,False]:
            field('background').select_option('alpha' if transparent else 'solid')
            if transparent:
                expect(preview).to_be_in_viewport(ratio=1,timeout=20000)
                assert preview.evaluate("""c=>{
                    const a=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
                    return a.some((v,i)=>i%4===3 && v===0) && a.some((v,i)=>i%4===3 && v>0);
                }""")
            else:
                expect(preview).to_be_hidden()
            reference=p.evaluate("""([w,h,transparent])=>{
              const s=StudioModel.create('silk'), c=document.createElement('canvas');
              c.width=w;c.height=h;
              const ctx=c.getContext('2d',{willReadFrequently:true});
              EntropyGenerators.find(g=>g.id===s.generator).render(ctx,w,h,s.params,s.seed,StudioModel.colors(s),{transparent});
              return [[0,0],[w-1,0],[0,h-1],[w-1,h-1]].map(([x,y])=>ctx.getImageData(x,y,1,1).data[3]);
            }""",[w,h,transparent])
            with Image.open(io.BytesIO(download())) as img:
                assert img.format=='PNG' and img.size==(w,h)
                alpha=img.convert('RGBA').getchannel('A')
                assert [alpha.getpixel(pt) for pt in [(0,0),(w-1,0),(0,h-1),(w-1,h-1)]]==reference
                lo,hi=alpha.getextrema()
                assert lo==0 and hi>0 if transparent else lo==hi==255
    field('width').fill('320')
    field('height').fill('180')
    field('background').select_option('alpha')
    field('count').fill('3')
    expect(preview).to_be_visible(timeout=15000)
    with zipfile.ZipFile(io.BytesIO(download())) as z:
        names=[n for n in z.namelist() if n.endswith('.png')]
        assert len(names)==3
        for name in names:
            with Image.open(io.BytesIO(z.read(name))) as im:
                assert im.size==(320,180) and im.getchannel('A').getextrema()[0]==0
    print('PASS 8 PNGs, 32 corner alpha samples, 4 ratios, transparent batch and mobile preview')
    browser.close()
