"""Offline palette comparison, stable composition, shortlist and editable 4K downloads."""
from io import BytesIO
import json
import os
from pathlib import Path
from zipfile import ZipFile

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        p = browser.new_page(offline=True, viewport=dict(width=1366, height=768))
        errors, downloads = [], []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.on('download', lambda f: downloads.append(f))
        p.goto((root/'Entropy-Studio.html').as_uri())
        compare = p.locator('#compareColors')
        d = p.locator('#paletteCompare')
        count = d.locator('[data-count]')
        cards = d.locator('.pc-choose')
        stars = d.locator('.pc-star')
        query = d.locator('input')
        p.locator('#palette .swatch button').first.click()
        p.wait_for_function('StudioAutosave.read(localStorage)?.project.locks[StudioModel.colorLocks[0]]')
        source = p.evaluate('StudioAutosave.read(localStorage).project')
        first = p.evaluate('StudioModel.colors(StudioAutosave.read(localStorage).project)[0]')
        p.keyboard.press('Control+k')
        p.get_by_label('Search commands').fill('Compare palettes')
        p.keyboard.press('Enter')
        expect(count).to_have_text('1–6 of 250')
        p.wait_for_function("""() => [...document.querySelectorAll('.pc-choose img')].filter(i=>i.naturalWidth===384).length===6""")
        assert p.evaluate("""() => {
          const c=document.createElement('canvas'),ctx=c.getContext('2d');
          return new Set([...document.querySelectorAll('.pc-choose img')].map(i=>{
            ctx.drawImage(i,0,0,300,150);return c.toDataURL();
          })).size;
        }""") == 6
        d.locator('[data-new]').click()
        expect(count).to_have_text('1–6 of 90')
        d.locator('[data-next]').click()
        expect(count).to_have_text('7–12 of 90')
        d.get_by_label('Palette family').select_option('Black Glass')
        expect(count).to_have_text('1–6 of 6')
        query.fill('impossible')
        expect(count).to_have_text('No matches')
        query.fill('pulse #cf0923')
        expect(cards).to_have_count(1)
        stars.first.click()
        query.fill('')
        d.get_by_label('Palette family').select_option('Laser Club')
        stars.first.click()
        d.locator('[data-stars]').click()
        expect(cards).to_have_count(2)
        assert cards.all_text_contents() == ['Pulse Red', 'Laser Cathedral']
        d.locator('[data-pool]').click()
        pool = p.locator('#poolPicker')
        expect(pool.locator('.poolItems input:checked')).to_have_count(2)
        pool.locator('[data-cancel]').click()
        assert p.evaluate('StudioPool.current()===undefined')
        p.reload()
        compare.click()
        d.locator('[data-pool]').click()
        pool.locator('[data-apply]').click()
        ids = p.evaluate('StudioPool.current().palettes')
        assert len(ids)==2
        compare.click()
        d.locator('[data-stars]').click()
        d.get_by_label('Color export size').select_option('3840')
        d.locator('[data-export]').click()
        d.locator('[data-stop]').click()
        expect(d.get_by_role('status')).to_contain_text('Export canceled')
        assert not downloads
        with p.expect_download(timeout=90000) as event:
            d.locator('[data-export]').click()
        with ZipFile(event.value.path()) as z:
            assert z.testzip() is None and len(z.namelist()) == 5
            m = json.loads(z.read('manifest.json'))
            assert (m['width'],m['height'],m['source'])==(3840,2160,source)
            assert sorted(i['palette'] for i in m['images'])==sorted(ids)
            pictures=[]
            for item in m['images']:
                data=z.read(item['file'].removesuffix('.png')+'.entropy')
                assert p.evaluate('text=>StudioProjectFile.parse(text).project',data.decode())==item['project']
                assert item['project']==p.evaluate('([s,id])=>StudioModel.setPalette(s,id)',[source,item['palette']])
                assert item['colors'][0]==first
                with Image.open(BytesIO(z.read(item['file']))) as im:
                    assert im.size==(3840,2160) and im.format=='PNG'
                    pictures.append(im.convert('RGB').resize((160,90)))
            assert ImageChops.difference(*pictures).getbbox()
        assert p.evaluate('StudioAutosave.read(localStorage).project')==source
        cards.first.press('Enter')
        p.wait_for_function('project=>JSON.stringify(StudioAutosave.read(localStorage).project)===JSON.stringify(project)',arg=m['images'][0]['project'])
        p.locator('#undo').click()
        p.wait_for_function('project=>JSON.stringify(StudioAutosave.read(localStorage).project)===JSON.stringify(project)',arg=source)
        compare.click()
        p.set_viewport_size(dict(width=360,height=800))
        assert d.evaluate('el=>el.scrollWidth<=el.clientWidth')
        assert min(d.locator('.pc-output select').evaluate_all('els=>els.map(el=>el.clientWidth)'))>100
        p.keyboard.press('Escape')
        expect(d).to_have_count(0)
        p.locator('#palette .heading .lock').click()
        expect(compare).to_be_disabled()
        assert not errors,errors
        print('PASS 6 live previews, filters, persistent stars, pool, cancel, two distinct 4K PNGs, project import, locks, undo and mobile')
