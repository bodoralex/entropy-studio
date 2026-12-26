"""Render every expansion study and verify a filtered full-random ZIP offline."""
import base64
import hashlib
import io
import json
import os
from pathlib import Path
import zipfile

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
worlds = list(json.loads((root/'tests/fixtures/catalog-additions-v3.json').read_text())['artworks'])
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        page = browser.new_page(offline=True, accept_downloads=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto((root/'Entropy-Studio.html').as_uri())
        studies = page.evaluate("""ids => ids.flatMap(id=>{
            const g=EntropyGenerators.find(w=>w.id===id);
            // The original expansion sheet only shows the three launch studies per world.
            return StudioModel.presets(id).filter(p=>!p.collection).map(({name,state})=>{
                const c=document.createElement('canvas');
                c.width=384;c.height=216;
                const ctx=c.getContext('2d');
                g.render(ctx,c.width,c.height,state.params,state.seed,StudioModel.colors(state));
                return {name,png:c.toDataURL(),detail:StudioColor.nonFlat(ctx.getImageData(0,0,c.width,c.height).data)};
            });
        })""", worlds)
        assert len(studies)==len({s['png'] for s in studies})==24
        assert all(s['detail'] for s in studies)
        if os.getenv('ENTROPY_WORLD_SHEET'):
            sheet=Image.new('RGB',(3*396+12,8*254+12),'#101318')
            pen=ImageDraw.Draw(sheet)
            font=ImageFont.truetype('DejaVuSans.ttf',15)
            for i,study in enumerate(studies):
                x,y=12+i%3*396,12+i//3*254
                sheet.paste(Image.open(io.BytesIO(base64.b64decode(study['png'].split(',')[1]))),(x,y))
                pen.text((x+1,y+221),study['name'].removesuffix(' · Original study'),font=font,fill='#dce2f7')
            sheet.save(root/'docs/world-expansion.jpg',quality=92,subsampling=0)
        page.locator('#worldPool').click()
        pool=page.locator('#poolPicker')
        pool.locator('[data-clear]').click()
        for world in worlds:
            pool.locator(f'input[value="{world}"]').check()
        pool.locator('[data-apply]').click()
        page.locator('#exportButton').click()
        dialog=page.locator('#entropy-export')
        dialog.get_by_role('button',name='100 random 4K PNGs').click()
        for k,v in [('width',256),('height',144),('count',64),('batchSeed',258705)]:
            dialog.locator(f'[name={k}]').fill(str(v))
        expect(dialog.locator('[data-estimate]')).to_contain_text('8 worlds planned',timeout=30000)
        with page.expect_download(timeout=120000) as download:
            dialog.get_by_role('button',name='Export',exact=True).click()
        with zipfile.ZipFile(download.value.path()) as archive:
            items=json.loads(archive.read('manifest.json'))['images']
            assert len(items)==64 and {i['project']['generator'] for i in items}==set(worlds)
            pictures=set()
            for item in items:
                with Image.open(io.BytesIO(archive.read(item['file']))) as image:
                    assert image.format=='PNG' and image.size==(256,144)
                    pictures.add(hashlib.sha256(image.convert('RGB').tobytes()).digest())
            assert len(pictures)==64
        assert not errors,errors
        print('PASS 24 distinct studies and 64 unique decoded PNGs across all eight new worlds')
