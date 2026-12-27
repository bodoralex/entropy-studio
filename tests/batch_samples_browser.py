"""Inspect the real encoded samples through the offline UI and compare to ZIP entries."""
import base64
import json
import os
from pathlib import Path
import zipfile

from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']) as browser:
        p=browser.new_page(offline=True,accept_downloads=True,viewport={'width':360,'height':760})
        errors=[]
        p.on('pageerror',lambda e: errors.append(str(e)))
        p.goto((root/'Entropy-Studio.html').as_uri())
        p.locator('#exportButton').click()
        dialog=p.locator('#entropy-export')
        def field(name):
            return dialog.locator(f'[name={name}]')
        def ready():
            p.wait_for_function('document.querySelector("[data-estimate]").dataset.bytes',timeout=45000)
        strip=dialog.locator('[data-strip]')
        thumbs=strip.locator('button')
        large=dialog.locator('[data-samples]>img')
        expect(strip).not_to_be_visible()
        expect(field('shuffleWorlds')).not_to_be_visible()
        dialog.locator('[data-random-4k]').click()
        field('shuffleWorlds').check()
        field('batchSeed').fill('258705')
        ready()
        expect(dialog.locator('[data-estimate]')).to_contain_text('72 worlds planned')
        expect(dialog.locator('[data-samples]')).to_contain_text('Scaled samples')
        expect(dialog.locator('[data-estimate]')).to_contain_text('Size based on 12 images')
        # Historical scale check against the v69 archive for this seed. The v5 catalog changes the actual images.
        expected = 630747248
        estimated = int(dialog.locator('[data-estimate]').get_attribute('data-bytes'))
        assert abs(estimated-expected)/expected<.25,(estimated,expected)
        assert thumbs.all_text_contents()==['#1','#21','#41','#60','#80','#100']
        thumbs.last.press('Enter')
        expect(large).to_be_visible()
        expect(dialog.locator('[data-samples] small')).to_contain_text('#100')
        assert dialog.evaluate('d=>d.scrollWidth<=d.clientWidth')
        thumbs.last.press('Space')
        expect(large).not_to_be_visible()
        field('mode').select_option('variations')
        expect(strip).not_to_be_visible()
        expect(thumbs).to_have_count(0)
        field('mode').select_option('random')
        for k,v in [('count',6),('width',320),('height',180),('batchSeed',0),('batchSeed',76)]:
            field(k).fill(str(v))
        ready()
        expect(thumbs).to_have_count(6)
        previews=strip.evaluate("""async el=>Promise.all([...el.querySelectorAll('img')].map(async img=>{
            await img.decode();
            const r=await fetch(img.src);
            return new Promise(resolve=>{
                const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);
                r.blob().then(b=>reader.readAsDataURL(b));
            });
        }))""")
        titles=thumbs.evaluate_all('buttons=>buttons.map(b=>b.title)')
        thumbs.nth(1).press('Enter')
        expect(large).to_be_visible()
        p.set_viewport_size({'width':1100,'height':970})
        large.evaluate("img=>img.scrollIntoView({block:'end'})")
        if os.getenv('ENTROPY_SAMPLE_VIEW'):
            dialog.screenshot(path=os.getenv('ENTROPY_SAMPLE_VIEW'))
        estimate=int(dialog.locator('[data-estimate]').get_attribute('data-bytes'))
        with p.expect_download(timeout=60000) as dl:
            dialog.locator('[type=submit]').click()
        assert dl.value.path().stat().st_size==estimate
        with zipfile.ZipFile(dl.value.path()) as z:
            doc=json.loads(z.read('manifest.json'))
            assert doc['shuffleWorlds'] and doc['batchSeed']==76 and len(doc['images'])==6
            names=p.evaluate('Object.fromEntries(EntropyGenerators.map(g=>[g.id,g.name]))')
            for i,rec in enumerate(doc['images']):
                assert base64.b64decode(previews[i])==z.read(rec['file'])
                assert names[rec['project']['generator']] in titles[i]
        assert not errors,errors
        print('PASS 100-image 4K preflight, 360 px, keyboard, stale sample reset, six byte-identical PNG samples and exact ZIP size')
