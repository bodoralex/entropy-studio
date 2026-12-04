"""Render the new worlds offline and exercise saved presets through the shipped UI."""
import json
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

WORLDS = """
rossler-coil henon-fold ikeda-knot dejong-smoke
turing-activator brusselator-cells excitable-waves
snowflake-front faceted-nucleation dendritic-front
airy-aperture newton-film talbot-grating moire-zone polarized-stress
mycelial-flow leaf-venation cell-membranes lichen-colonies siphonophore
burning-ship newton-basins
""".split()
URL = (Path(__file__).resolve().parents[1] / 'Entropy-Studio.html').as_uri()

with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        context = browser.new_context(offline=True, accept_downloads=True)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(URL)
        page.wait_for_function("document.getElementById('dimensions').textContent.length > 0")
        digests = page.evaluate("""async ids => {
            const canvas = document.createElement('canvas');
            canvas.width = 120; canvas.height = 80;
            const ctx = canvas.getContext('2d');
            const hashes = [];
            for (const id of ids) {
                const g = EntropyGenerators.find(g => g.id === id);
                const [preset] = StudioModel.presets(id);
                const state = preset.state;
                if (StudioModel.presets(id).length !== 3) throw Error(id + ' has missing presets');
                g.render(ctx,canvas.width,canvas.height,state.params,state.seed,StudioModel.colors(state));
                const pixels = ctx.getImageData(0,0,canvas.width,canvas.height).data;
                if (new Set(pixels.filter((_,i)=>i%4===0)).size < 16) throw Error(id + ' has a flat image');
                const digest = await crypto.subtle.digest('SHA-256',pixels);
                hashes.push(Array.from(new Uint8Array(digest)).join(','));
            }
            return hashes;
        }""", WORLDS)
        assert len(set(digests)) == len(WORLDS)
        page.locator('#browsePresets').press('Enter')
        dialog = page.get_by_role('dialog', name='Preset browser')
        search = dialog.get_by_role('searchbox', name='Search presets')
        search.fill('cell division brusselator')
        expect(dialog.get_by_role('status')).to_have_text('1 preset')
        search.press('Enter')
        expect(page.locator('#artName')).to_have_text('Brusselator')
        expect(page.locator('#param-feed')).to_have_value('1.98')
        with page.expect_download() as downloaded:
            page.locator('#saveFile').click()
        document = json.loads(downloaded.value.path().read_bytes())
        assert document['artwork']['generator'] == 'brusselator-cells'
        page.wait_for_function("""state => {
            const art = document.getElementById('art');
            const ref = document.createElement('canvas');
            ref.width=art.width; ref.height=art.height;
            EntropyGenerators.find(g => g.id === state.generator).render(
                ref.getContext('2d'),ref.width,ref.height,state.params,state.seed,StudioModel.colors(state));
            return art.toDataURL() === ref.toDataURL();
        }""", arg=document['artwork'])
        page.wait_for_function("""() =>
            StudioAutosave.read(localStorage)?.project?.generator === 'brusselator-cells'
        """)
        page.reload()
        expect(page.locator('#artName')).to_have_text('Brusselator')
        for world, preset, palette in [('Burning Ship','Signal Masts','glacier'), ('Newton Basins','Ember Archipelago','ember'), ('Apollonian Medallion','Glacial Seals','glacier')]:
            page.locator('#browsePresets').press('Enter')
            dialog.get_by_role('searchbox').fill(preset)
            expect(dialog.get_by_role('status')).to_have_text('1 preset')
            dialog.get_by_role('searchbox').press('Enter')
            expect(page.locator('#artName')).to_have_text(world)
            with page.expect_download() as downloaded:
                page.locator('#saveFile').click()
            state = json.loads(downloaded.value.path().read_bytes())['artwork']
            assert state['generator'] == world.lower().replace(' ', '-') and state['palette'] == palette
            page.wait_for_function("""state=>{
                const art=document.getElementById('art'), ref=document.createElement('canvas');
                ref.width=art.width; ref.height=art.height;
                EntropyGenerators.find(g=>g.id===state.generator).render(ref.getContext('2d'),
                    ref.width,ref.height,state.params,state.seed,StudioModel.colors(state));
                return art.toDataURL()===ref.toDataURL();
            }""",arg=state)
        assert not errors, errors
        print('PASS 22 distinct offline Chromium renders, reaction-diffusion and fractal presets, preview and save')
