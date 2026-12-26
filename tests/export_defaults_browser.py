"""Use just Image count to enter Full random. Check real downloads against preflight."""
import io
import json
import os
from pathlib import Path
import zipfile

from PIL import Image
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':360,'height':760})
    page.context.set_offline(True)
    page.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
    page.locator('#settingsButton').click()
    expect(page.get_by_label('Canvas aspect ratio')).to_have_value('16:9')
    page.keyboard.press('Escape')
    d=page.locator('#entropy-export')
    def field(name):
        return d.locator(f'[name={name}]')
    for fmt in ['jpg','webp']:
        page.locator('#exportButton').click()
        expect(field('aspect')).to_have_value(str(16/9))
        field('format').select_option(fmt)
        expect(field('smaller')).not_to_be_checked()
        field('width').fill('256')
        field('height').fill('144')
        field('count').fill('6')
        expect(field('mode')).to_have_value('random')
        field('batchSeed').fill('258705')
        for compact in [False,True]:
            field('smaller').set_checked(compact)
            page.wait_for_function('document.querySelector("[data-estimate]").dataset.bytes')
            estimate=d.locator('[data-estimate]')
            expect(estimate).to_contain_text('worlds planned')
            expect(estimate).to_contain_text('90% quality' if compact else '100% quality')
            expect(estimate).to_be_in_viewport(ratio=1)
            size=int(estimate.get_attribute('data-bytes'))
            with page.expect_download() as download:
                d.locator('[type=submit]').click()
            file=download.value.path()
            assert file.stat().st_size==size
            with zipfile.ZipFile(file) as z:
                doc=json.loads(z.read('manifest.json'))
                assert doc['mode']=='random' and doc['quality']==(.9 if compact else 1)
                worlds={r['project']['generator'] for r in doc['images']}
                assert len(worlds)>1
                for item in doc['images']:
                    with Image.open(io.BytesIO(z.read(item['file']))) as image:
                        assert image.size==(256,144) and image.format==('JPEG' if fmt=='jpg' else 'WEBP')
                        image.load()
                print(fmt,doc['quality'],len(worlds),'worlds, estimate = actual',size,flush=True)
        page.keyboard.press('Escape')
    page.get_by_label('Visual world lock').click()
    page.locator('#exportButton').click()
    field('count').fill('6')
    expect(d.locator('[data-estimate]')).to_contain_text('Visual world locked')
    browser.close()
