"""Verify new palette families and opt-in legacy upgrade; optionally produce a contact sheet."""
import base64
import json
from io import BytesIO
import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
url=(root/'Entropy-Studio.html').as_uri()
families=['After Hours','Geology','Botanical','Space Weather','Retro Print','High Key']
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']) as browser:
        page=browser.new_page(offline=True,viewport={'width':960,'height':900})
        page.goto(url)
        upgrade=page.locator('#upgradeCatalog')
        expect(upgrade).not_to_be_visible()
        state=json.loads((root/'tests/fixtures/legacy-palette-catalog-v1.json').read_text())['source']
        page.locator('#file').set_input_files({'name':'legacy.entropy','mimeType':'application/json','buffer':json.dumps(state).encode()})
        expect(page.locator('#notice')).to_contain_text('Project opened')
        expect(upgrade).to_be_visible()
        page.wait_for_function('StudioAutosave.read(localStorage)?.project.rngVersion===1')
        legacy=page.evaluate('StudioAutosave.read(localStorage).project')
        upgrade.click()
        expect(page.locator('#notice')).to_contain_text('Expanded catalog enabled')
        page.wait_for_function('StudioAutosave.read(localStorage)?.project.rngVersion===6')
        upgraded=page.evaluate('StudioAutosave.read(localStorage).project')
        assert {**upgraded,'rngVersion':1}==legacy
        expect(upgrade).not_to_be_visible()
        page.locator('#undo').click()
        expect(upgrade).to_be_visible()
        page.wait_for_function('StudioAutosave.read(localStorage)?.project.rngVersion===1')
        page.locator('#redo').click()
        page.wait_for_function('StudioAutosave.read(localStorage)?.project.rngVersion===6')
        page.reload()
        expect(upgrade).not_to_be_visible()
        page.locator('#color').click()
        lab=page.get_by_role('dialog',name='Color lab')
        expect(lab.locator('.lab-palette button')).to_have_count(250)
        for family in families:
            lab.get_by_label('Palette family').select_option(family)
            expect(lab.locator('.lab-palette button')).to_have_count(5)
        lab.get_by_label('Palette family').select_option('')
        lab.get_by_label('Search palettes').fill('peach ice')
        expect(lab.locator('.lab-palette button')).to_have_count(1)
        lab.get_by_role('button',name='Peach Ice',exact=True).click()
        lab.get_by_role('button',name='Apply palette').click()
        page.wait_for_function('StudioAutosave.read(localStorage)?.project.palette==="study-peach-ice"')
        page.reload()
        assert page.evaluate('StudioAutosave.read(localStorage).project.palette')=='study-peach-ice'
        previews=page.evaluate("""() => StudioModel.palettes.slice(130,160).map(p=>{
          const sample=id=>{
            const g=EntropyGenerators.find(x=>x.id===id),s=StudioModel.create(id);
            const c=document.createElement('canvas');c.width=180;c.height=100;
            const ctx=c.getContext('2d');g.render(ctx,c.width,c.height,s.params,s.seed,p.colors);
            return {png:c.toDataURL(),detail:StudioColor.nonFlat(ctx.getImageData(0,0,c.width,c.height).data)};
          };
          return {...p,images:['burning-ship','newton-basins'].map(sample)};
        })""")
        assert len(previews)==30
        assert all(image['detail'] for p in previews for image in p['images'])
        assert len({image['png'] for p in previews for image in p['images']})==60
        if os.getenv('ENTROPY_PALETTE_SHEET'):
            # Two real generator previews per palette. Six family pages, ordered by hue intent.
            font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14)
            heading=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20)
            tile_w=380; tile_h=152; width=3*tile_w+24; height=2*(5*tile_h+38)+30
            sheet=Image.new('RGB',(width,height),'#14171a'); draw=ImageDraw.Draw(sheet)
            for family_index,family in enumerate(families):
                x=12+(family_index%3)*tile_w; y=12+(family_index//3)*(5*tile_h+38)
                draw.text((x+4,y),family,font=heading,fill='#f0eee9')
                for i,p in enumerate([p for p in previews if p['category']==family]):
                    top=y+30+i*tile_h
                    draw.text((x+4,top),p['name'],font=font,fill='#e8e8e3')
                    for j,hex_color in enumerate(p['colors']):
                        draw.rectangle((x+4+j*72,top+22,x+75+j*72,top+34),fill=hex_color)
                    for j,img in enumerate(p['images']):
                        preview=Image.open(BytesIO(base64.b64decode(img['png'].split(',')[1]))).convert('RGB')
                        sheet.paste(preview,(x+4+j*182,top+38))
            sheet.save(os.environ['ENTROPY_PALETTE_SHEET'],optimize=True)
        print('PASS 250 palettes, six new families, search, persistence, legacy upgrade/undo/redo, 60 distinct rendered previews')
