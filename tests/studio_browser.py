"""Integration with the shipped offline HTML. Set CHROMIUM_PATH to an installed browser."""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright
ROOT = Path(__file__).resolve().parents[1]
SCREENSHOTS = Path(os.environ.get('ENTROPY_TEST_SCREENSHOTS', ROOT / 'docs/screenshots'))
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        page = browser.new_page(viewport={'width': 1440, 'height': 960}, accept_downloads=True)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto((ROOT / 'Entropy-Studio.html').as_uri())
        page.wait_for_function("document.getElementById('dimensions').textContent.length > 0")
        fixture = json.loads((ROOT / 'tests/fixtures/model-rng-v1.json').read_text())
        results = page.evaluate(r"""async fixture => {
            function sample({version,samples}) {
                return samples.map(({seed,words})=>{
                    const draw=StudioModel.rng(seed,version);
                    return words.map(()=>draw()*2**32);
                });
            }
            const source=document.getElementById('model').textContent
                + '\nself.onmessage=e=>self.postMessage((' + sample.toString() + ')(e.data));';
            const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}));
            const worker=new Worker(url);
            try {
                const reply=new Promise((resolve,reject)=>{
                    worker.onmessage=e=>resolve(e.data);
                    worker.onerror=e=>reject(new Error(e.message));
                });
                worker.postMessage(fixture);
                return [sample(fixture),await reply];
            } finally {worker.terminate(); URL.revokeObjectURL(url);}
        }""", fixture)
        expected = [sample['words'] for sample in fixture['samples']]
        assert results == [expected, expected]
        expect(page.locator('html')).to_have_attribute('lang','en')
        page.evaluate("""localStorage.setItem('entropy.studio.view.v1', JSON.stringify({
            ratio:'3:2', quality:'Részletes', gpu:true
        }))""")
        page.reload()
        page.locator('#settingsButton').click()
        expect(page.get_by_label('Preview detail')).to_have_value('Detailed')
        page.keyboard.press('Escape')
        assert page.locator('#artName').inner_text() == 'Silk Stream'
        page.screenshot(path=str(SCREENSHOTS / 'studio.png'))
        page.get_by_label('Visual world lock').click()
        page.get_by_label('Color palette lock').click()
        initial = page.locator('#palette select').input_value()
        page.locator('#random').click()
        assert page.locator('#artName').inner_text() == 'Silk Stream'
        assert page.locator('#palette select').input_value() == initial
        page.locator('#undo').click()
        page.locator('#redo').click()
        seed = page.get_by_role('spinbutton', name='Seed', exact=True)
        preset_seed = seed.input_value()
        page.get_by_label('Seed lock').click()
        threads = page.locator('#param-threads')
        exact_threads = page.get_by_role('spinbutton', name='Threads exact value')
        before_exact = threads.input_value()
        minimum, maximum = (exact_threads.get_attribute(bound) for bound in ('min', 'max'))
        for boundary in (minimum if before_exact != minimum else maximum, before_exact):
            exact_threads.fill(boundary)
            exact_threads.press('Enter')
            expect(exact_threads).to_be_focused()
            expect(threads).to_have_value(boundary)
        exact_threads.fill('')
        exact_threads.press('Escape')
        expect(exact_threads).to_have_value(before_exact)
        expect(exact_threads).to_be_focused()
        exact_threads.fill('120')
        exact_threads.press('Tab')
        before_preset = threads.input_value()
        preset = page.locator('#presets button').nth(1)
        preset.focus()
        preset.press('Enter')
        assert seed.input_value() == preset_seed
        assert page.locator('#palette select').input_value() == initial
        assert threads.input_value() == '172'
        page.locator('#undo').click()
        assert threads.input_value() == before_preset
        page.locator('#redo').click()
        assert threads.input_value() == '172'
        with page.expect_download() as downloaded: page.locator('#saveFile').click()
        raw = json.loads(downloaded.value.path().read_text())
        assert raw['artwork']['generator']=='silk' and raw['artwork']['locks']['palette']
        page.reload()
        page.get_by_label('Visual world lock').wait_for()
        assert page.get_by_label('Visual world lock').get_attribute('aria-pressed') == 'true'
        page.locator('#advanced').click()
        assert page.locator('#params input[type=number]').count() >= 2
        edited = {'threads':'93', 'fold':'2.2', 'spread':'155'}
        for key, value in edited.items():
            field = page.locator('#param-'+key+'-exact')
            field.fill(value)
            field.press('Enter')
        reset = page.get_by_role('button', name='Twist reset to default', exact=True)
        reset.press('Space')
        expect(reset).to_be_focused()
        expect(page.locator('#param-fold-exact')).to_have_value('1.18')
        expect(page.locator('#param-threads-exact')).to_have_value(edited['threads'])
        expect(page.locator('#param-spread-exact')).to_have_value(edited['spread'])
        page.locator('#undo').click()
        expect(page.locator('#param-fold-exact')).to_have_value(edited['fold'])
        page.locator('#redo').click()
        expect(page.locator('#param-fold-exact')).to_have_value('1.18')
        page.locator('#search').fill('zzzz')
        assert page.locator('#generators button').count()==0
        page.locator('#search').fill('')
        for key in ['gallery','color','evolution','graphButton','animationButton','monitorButton']:
            page.locator('#'+key).click()
            page.locator('dialog[open]').wait_for()
            page.screenshot(path=str(SCREENSHOTS / (key+'.png')))
            page.keyboard.press('Escape')
        page.locator('#exportButton').click()
        page.locator('dialog[open]').wait_for()
        page.keyboard.press('Escape')
        page.locator('#settingsButton').click()
        page.get_by_label('Canvas aspect ratio').select_option('1:1')
        page.get_by_role('button',name='Apply',exact=True).click()
        page.wait_for_function("document.getElementById('dimensions').textContent.endsWith('1:1')")
        page.keyboard.press('Control+k')
        page.get_by_label('Search commands').fill('Resonant Plate')
        page.get_by_label('Search commands').press('Enter')
        assert page.locator('#artName').inner_text()=='Resonant Plate'
        expect(page.locator('dialog[open]')).to_have_count(0)
        page.locator('#file').set_input_files({'name':'hibas.entropy','mimeType':'application/json','buffer':b'{}'})
        page.wait_for_function("document.getElementById('notice').textContent.includes('Could not')")
        assert page.locator('#artName').inner_text()=='Resonant Plate'
        page.locator('#file').set_input_files({'name':'mentett.entropy','mimeType':'application/json','buffer':json.dumps(raw).encode()})
        page.wait_for_function("document.getElementById('artName').textContent==='Silk Stream'")
        ids=page.locator('button.gen').count()
        assert ids==page.evaluate('new Set(EntropyGenerators.filter(g=>!g.retired).map(g=>g.id)).size') and ids>=68
        page.locator('#browsePresets').press('Enter')
        preset_browser = page.get_by_role('dialog', name='Preset browser')
        search = preset_browser.get_by_role('searchbox', name='Search presets')
        search.fill('coral colony')
        expect(preset_browser.get_by_role('status')).to_have_text('No matches.')
        page.keyboard.press('Escape')
        expect(page.locator('#browsePresets')).to_be_focused()
        page.get_by_label('Visual world lock').click()
        page.locator('#browsePresets').press('Enter')
        category = preset_browser.get_by_role('combobox', name='Preset category')
        category.select_option('Optics')
        search.fill('coral colony reaction garden')
        expect(preset_browser.get_by_role('status')).to_have_text('No matches.')
        category.select_option('Simulation')
        expect(preset_browser.get_by_role('status')).to_have_text('1 preset')
        card = preset_browser.get_by_role('button', name='Coral Colony')
        canvas = card.locator('canvas')
        page.wait_for_function(
            """canvas => {
                const state = StudioModel.presets('gray-scott').find(p => p.name === 'Coral Colony').state;
                const reference = document.createElement('canvas');
                reference.width = canvas.width;
                reference.height = canvas.height;
                EntropyGenerators.find(g => g.id === state.generator).render(
                    reference.getContext('2d'), reference.width, reference.height,
                    state.params, state.seed, StudioModel.colors(state));
                return canvas.toDataURL() === reference.toDataURL();
            }""",
            arg=canvas.element_handle(),
        )
        search.press('Enter')
        expect(preset_browser).to_be_hidden()
        expect(page.locator('#artName')).to_have_text('Reaction Garden')
        with page.expect_download() as downloaded: page.locator('#saveFile').click()
        selected = json.loads(downloaded.value.path().read_bytes())['artwork']
        expected = page.evaluate("StudioModel.presets('gray-scott').find(p => p.name === 'Coral Colony').state")
        assert selected['params'] == expected['params']
        assert selected['seed'] == raw['artwork']['seed']
        assert selected['palette'] == raw['artwork']['palette']
        page.locator('#undo').click()
        expect(page.locator('#artName')).to_have_text('Silk Stream')
        page.locator('#search').fill('Moiré Grid')
        page.locator('[data-gen="moire-grid"]').press('Enter')
        expect(page.locator('#artName')).to_have_text('Moiré Grid')
        expect(page.locator('#presets button')).to_have_count(3)
        page.locator('#presets button').filter(has_text='Brass Screen').press('Enter')
        expect(page.locator('#param-angle')).to_have_value('4')
        expect(page.locator('#param-density')).to_have_value('18')
        with page.expect_download() as downloaded: page.locator('#saveFile').click()
        moire = json.loads(downloaded.value.path().read_bytes())['artwork']
        matches_canvas = """state => {
            const art = document.getElementById('art');
            const ref = document.createElement('canvas');
            ref.width = art.width;
            ref.height = art.height;
            EntropyGenerators.find(g => g.id === state.generator).render(
                ref.getContext('2d'),ref.width,ref.height,state.params,state.seed,StudioModel.colors(state));
            return art.toDataURL() === ref.toDataURL();
        }"""
        page.wait_for_function(matches_canvas, arg=moire)
        page.locator('#browsePresets').press('Enter')
        search.fill('indigo horizon')
        expect(preset_browser.get_by_role('status')).to_have_text('No matches.')
        search.press('Escape')
        archive = page.evaluate('''StudioModel.serialize({...StudioModel.presets("orbit-trap")[2].state,rngVersion:5})''')
        page.locator('#file').set_input_files({'name':'orbit.entropy','mimeType':'application/json','buffer':archive.encode()})
        expect(page.locator('#world option:checked')).to_be_disabled()
        expect(page.locator('#artName')).to_have_text('Orbit Trap')
        expect(page.locator('#param-straightness')).to_have_value('1')
        with page.expect_download() as downloaded: page.locator('#saveFile').click()
        orbit = json.loads(downloaded.value.path().read_bytes())['artwork']
        assert orbit['generator']=='orbit-trap'
        page.wait_for_function(matches_canvas, arg=orbit)
        page.get_by_role('combobox', name='Visual world', exact=True).select_option('dune-light')
        grain = page.get_by_role('slider', name='Grain', exact=True)
        expect(grain).to_have_value('20')
        grain.press('Home')
        expect(grain).to_have_value('0')
        with page.expect_download() as downloaded: page.locator('#saveFile').click()
        smooth = json.loads(downloaded.value.path().read_bytes())['artwork']
        assert smooth['params']['grain'] == 0
        page.wait_for_function(matches_canvas, arg=smooth)
        page.set_viewport_size({'width':390,'height':844})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        assert not errors, errors
        page.close()
        print('PASS: offline launch, locks, random, project round-trip, recovery, undo/redo, preset browser, labs, export dialog, mobile width')
