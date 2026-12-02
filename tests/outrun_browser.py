"""Use the offline editor to choose, lock, save and export the three Outrun scenes."""
import json
import os
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        context = browser.new_context(offline=True, accept_downloads=True)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto((root/'Entropy-Studio.html').as_uri())
        page.get_by_label('Vizuális világ', exact=True).select_option('synthwave-outrun')
        palette = page.get_by_label('Színpaletta', exact=True)
        expect(palette).to_have_value('outrun-sunset')
        def choose(name):
            page.locator('#browsePresets').press('Enter')
            dialog = page.get_by_role('dialog', name='Presetböngésző')
            dialog.get_by_role('searchbox').fill('synthwave outrun')
            expect(dialog.get_by_role('status')).to_have_text('3 preset')
            dialog.get_by_role('button', name=name, exact=False).press('Enter')
            expect(page.locator('#artName')).to_have_text('Synthwave / Outrun')

        def artwork():
            with page.expect_download() as downloaded:
                page.locator('#saveFile').click()
            return json.loads(downloaded.value.path().read_bytes())['artwork']

        for name, theme in [('Neon Sunset','outrun-sunset'),('Midnight Highway','outrun-midnight'),('Miami Grid','outrun-miami')]:
            choose(name)
            state = artwork()
            assert state['palette'] == theme
            page.wait_for_function("""state=>{
                const art=document.getElementById('art'), c=document.createElement('canvas');
                c.width=art.width;c.height=art.height;
                EntropyGenerators.find(g=>g.id===state.generator).render(c.getContext('2d'),
                    c.width,c.height,state.params,state.seed,StudioModel.colors(state));
                return c.toDataURL()===art.toDataURL();
            }""",arg=state)

        for label in ['Horizont zárolása','Seed zárolása','Szín 2 zárolása']:
            page.get_by_label(label,exact=True).press('Space')
        choose('Midnight Highway')
        frozen = artwork()
        assert frozen['palette']=='custom' and frozen['customColors'][1]=='#512963'
        assert frozen['params']['horizon']==state['params']['horizon'] and frozen['seed']==state['seed']
        choose('Miami Grid')
        page.locator('#exportButton').click()
        dialog = page.locator('#entropy-export')
        dialog.locator('[name=aspect]').select_option('1.7777777777777777')
        dialog.locator('[name=size]').select_option('7680')
        dialog.locator('[name=format]').select_option('png')
        with page.expect_download(timeout=180000) as downloaded:
            dialog.locator('button[type=submit]').click()
        blob = downloaded.value.path().read_bytes()
        with Image.open(BytesIO(blob)) as img:
            assert img.size==(7680,4320) and img.format=='PNG'
            # Compare a complete 8K patch spanning several worker strips against
            # direct tile rendering at the same global image coordinates.
            patch = [760,1990,842,2118]
            actual = img.crop(patch).convert('RGBA').tobytes()
            expected = page.evaluate("""({state,patch:[x,y,x2,y2]})=>{
                let patch;
                const target={createImageData(w,h){return new ImageData(w,h);},putImageData(image){patch=image.data;}};
                EntropyGenerators.find(g=>g.id===state.generator).prepareRaster(state.params,state.seed,
                  StudioModel.colors(state))(target,7680,4320,x,y,x2-x,y2-y);
                return Array.from(patch);
            }""",{'state':state,'patch':patch})
            assert actual==bytes(expected)
        assert not errors, errors
        print('PASS 3 Outrun compositions, preview parity, seed/parameter/color locks, 7680 × 4320 PNG and exact strip pixels')
