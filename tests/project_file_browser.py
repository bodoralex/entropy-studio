"""Transfer artwork, edited graph pixels and an independent timeline to a fresh browser context."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = (Path(__file__).resolve().parents[1] / 'Entropy-Studio.html').as_uri()

def upload(page, document, name='work.entropy'):
    page.locator('#file').set_input_files({
        'name':name, 'mimeType':'application/json', 'buffer':json.dumps(document).encode()
    })

def download(page):
    with page.expect_download() as file:
        page.locator('#saveFile').click()
    return json.loads(file.value.path().read_bytes())

def check_storage_failure(browser, project):
    page = browser.new_page()
    try:
        page.goto(url)
        previous = download(page)
        upload(page, previous)
        expect(page.locator('#notice')).to_have_text('Project opened.')
        page.evaluate("""() => {
            window.originalSetItem = Storage.prototype.setItem;
            Storage.prototype.setItem = function () {
                throw new DOMException('Storage full', 'QuotaExceededError');
            };
        }""")
        upload(page, project)
        warning = page.locator('#storageStatus')
        expect(warning).to_contain_text('Autosave failed')
        assert download(page) == project
        upload(page, {**project, 'version': 3})
        expect(page.locator('#notice')).to_contain_text('Could not open project')
        assert download(page) == project
        page.locator('#animationButton').click()
        duration = page.locator('[data-a="duration"]')
        duration.fill('8.5')
        duration.press('Tab')
        expect(page.locator('[data-a="message"]')).to_contain_text('Autosave failed')
        page.keyboard.press('Escape')
        assert download(page)['animation']['duration'] == 8.5
        saved = page.evaluate("JSON.parse(localStorage.getItem('entropy.studio.project.v1'))")
        assert saved == previous
        page.evaluate('() => { Storage.prototype.setItem = window.originalSetItem; }')
        upload(page, project)
        expect(warning).to_be_empty()
        page.reload()
        assert download(page) == project
    finally:
        page.close()

def check_latest_import(page, project):
    page.evaluate("""() => {
        const read = File.prototype.text;
        const input = document.getElementById('file');
        const handleImport = input.onchange;
        input.onchange = event => {
            const slow = input.files[0]?.name === 'slow.entropy';
            const result = handleImport(event);
            if (slow) window.firstImport = result;
            return result;
        };
        File.prototype.text = function () {
            if (this.name !== 'slow.entropy') return read.call(this);
            return new Promise(resolve => {
                window.finishFirstImport = () => resolve(read.call(this));
            });
        };
    }""")
    upload(page, {**project, 'artwork': {**project['artwork'], 'seed': 123}}, 'slow.entropy')
    page.wait_for_function('window.finishFirstImport !== undefined')
    upload(page, {**project, 'artwork': {**project['artwork'], 'seed': 456}})
    page.wait_for_function("JSON.parse(localStorage.getItem('entropy.studio.project.v1')).artwork.seed === 456")
    page.evaluate('() => { window.finishFirstImport(); return window.firstImport; }')
    assert download(page)['artwork']['seed'] == 456

def check_edit_during_import(page, project):
    page.evaluate('window.finishFirstImport = undefined')
    upload(page, project, 'slow.entropy')
    page.wait_for_function('window.finishFirstImport !== undefined')
    seed = page.get_by_role('spinbutton', name='Seed', exact=True)
    seed.fill('987')
    seed.press('Tab')
    page.evaluate('() => { window.finishFirstImport(); return window.firstImport; }')
    expect(page.locator('#notice')).to_contain_text('project changed')
    assert download(page)['artwork']['seed'] == 987
    page.reload()
    expect(page.get_by_role('spinbutton', name='Seed', exact=True)).to_have_value('987')

with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        origin=browser.new_context(offline=True)
        source=origin.new_page()
        source.goto(url)
        source.locator('#graphButton').click()
        source.locator('.g-node[data-id="2"]').click()
        brightness=source.get_by_label('Brightness',exact=True)
        previous=source.locator('.g-preview canvas').evaluate('c=>c.toDataURL()')
        brightness.fill('0.4')
        brightness.press('Enter')
        source.wait_for_function("old=>document.querySelector('.g-preview canvas').toDataURL()!==old",arg=previous)
        preview=source.locator('.g-preview canvas').evaluate('c=>c.toDataURL()')
        source.keyboard.press('Escape')
        source.locator('#animationButton').click()
        duration=source.locator('[data-a="duration"]')
        duration.fill('7.5')
        duration.press('Tab')
        source.keyboard.press('Escape')
        project=download(source)
        assert project['graph']['nodes'][1]['brightness']==.4
        assert project['animation']['duration']==7.5
        fresh=browser.new_context(offline=True)
        target=fresh.new_page()
        target.goto(url)
        upload(target,project)
        expect(target.locator('#notice')).to_have_text('Project opened.')
        target.reload()
        target.locator('#animationButton').click()
        expect(target.locator('[data-a="duration"]')).to_have_value('7.5')
        target.keyboard.press('Escape')
        target.locator('#graphButton').click()
        target.locator('.g-node[data-id="2"]').click()
        assert float(target.get_by_label('Brightness',exact=True).input_value())==.4
        assert target.locator('.g-preview canvas').evaluate('c=>c.toDataURL()')==preview
        target.keyboard.press('Escape')
        assert download(target)==project
        upload(target,{**project,'animation':{'version':9}})
        expect(target.locator('#notice')).to_contain_text('Could not')
        assert download(target)==project
        art=project['artwork']
        key=next(iter(art['params']))
        upload(target,{**project,'artwork':{**art,'params':{**art['params'],key:None}}})
        expect(target.locator('#notice')).to_contain_text(art['generator']+'.params.'+key)
        assert download(target)==project
        target.locator('#file').set_input_files({
            'name':'large.entropy', 'mimeType':'application/json', 'buffer':b' ' * (4 * 1024 * 1024 + 1)
        })
        expect(target.locator('#notice')).to_contain_text('4 MiB')
        assert download(target)==project
        check_latest_import(target, project)
        check_edit_during_import(target, project)
        check_storage_failure(browser, project)
        print('PASS: studio project round trip, invalid and oversized imports, import order, edits during import and quota recovery')
        clean = fresh.new_page()
        clean.goto(url)
        fixture = Path(__file__).with_name('fixtures') / 'catalog-artworks-v1.json'
        artworks = json.loads(fixture.read_text())['artworks']
        artworks.update(json.loads(fixture.with_name('catalog-additions-v3.json').read_text())['artworks'])
        for generator, artwork in artworks.items():
            upload(clean, artwork, generator + '.entropy')
            clean.wait_for_function("""id => StudioAutosave.read(localStorage)?.project.generator === id""",
                                    arg=generator)
            expected = {**artwork, 'params': dict(artwork['params'])}
            if generator == 'mycelial-flow':
                expected['params']['threadDetail'] = 0
            if generator == 'dune-light':
                expected['params']['grain'] = 100
            if generator in ('rossler-coil','ikeda-knot','henon-fold','dejong-smoke'):
                expected['params']['orbitDetail'] = 0
            assert clean.evaluate('StudioAutosave.read(localStorage).project') == expected, generator
        assert download(clean)['artwork'] == artwork
        print(f'PASS {len(artworks)} versioned catalog artworks through offline file import and autosave')
