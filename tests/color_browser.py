"""Exercise the palette controls through the built offline studio."""
import base64
import json
import os
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import expect, sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page()
    page.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
    shuffle = page.get_by_role('button', name='Randomize unlocked palette colors')
    page.get_by_role('button', name='Color 1 lock', exact=True).click()
    page.wait_for_function('() => StudioAutosave.read(localStorage)?.project.locks[StudioModel.colorLocks[0]]')
    state = lambda: page.evaluate('StudioAutosave.read(localStorage).project')
    initial_state = state()
    page.wait_for_function("() => document.querySelector('#performance').textContent.includes('ms')")
    image_before = page.locator('#art').evaluate('c => c.toDataURL()')
    shuffle.press('Enter')
    page.wait_for_function('s => StudioAutosave.read(localStorage).project.sequence !== s', arg=initial_state['sequence'])
    changed = state()
    for key in ('generator','params','seed','memory','locks'):
        assert changed[key] == initial_state[key], key
    old_colors, new_colors = page.evaluate('states => states.map(s => StudioModel.colors(s))', [initial_state,changed])
    assert old_colors[0] == new_colors[0] and old_colors != new_colors
    page.wait_for_function("before => document.querySelector('#art').toDataURL() !== before", arg=image_before)
    expect(shuffle).to_be_focused()
    page.locator('#undo').click()
    page.wait_for_function('s => StudioAutosave.read(localStorage).project.sequence === s', arg=initial_state['sequence'])
    assert state() == initial_state
    page.locator('#redo').click()
    page.wait_for_function('s => StudioAutosave.read(localStorage).project.sequence === s', arg=changed['sequence'])
    page.reload()
    assert state() == changed
    palette_lock = page.get_by_role('button', name='Color palette lock', exact=True)
    palette_lock.click()
    expect(shuffle).to_be_disabled()
    palette_lock.click()
    for index in range(2,6):
        page.get_by_role('button', name=f'Color {index} lock', exact=True).click()
    expect(shuffle).to_be_disabled()
    for index in range(1,6):
        page.get_by_role('button', name=f'Color {index} lock', exact=True).click()
    expect(shuffle).to_be_enabled()
    page.close()
    page = browser.new_page()
    page.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
    page.locator('#color').click()
    page.get_by_text('Edit, import or export a palette').click()
    pickers = page.locator('dialog input[type=color]')
    pickers.nth(0).fill('#ff0000')
    pickers.nth(4).fill('#0000ff')
    canvas = page.locator('.lab-preview')
    page.evaluate('() => new Promise(requestAnimationFrame)')
    before = canvas.evaluate('c=>c.toDataURL()')
    page.get_by_role('button',name='Create OKLab gradient').press('Enter')
    assert pickers.nth(2).input_value() == '#8c53a2'
    page.wait_for_function('previous => document.querySelector(".lab-preview").toDataURL() !== previous',arg=before)
    # Both endpoints are nearly pure blue. No intermediate stop should turn teal.
    pickers.nth(0).fill('#0004fa')
    page.get_by_role('button',name='Create OKLab gradient').press('Enter')
    assert [picker.input_value() for picker in pickers.all()] == ['#0004fa','#0003fb','#0002fc','#0001fe','#0000ff']
    pickers.nth(0).fill('#00ff00')
    page.get_by_role('button',name='Create OKLab gradient').press('Enter')
    assert [picker.input_value() for picker in pickers.all()] == ['#00ff00','#00d293','#00a5b4','#0078c1','#0000ff']
    tones=page.locator('details').filter(has=page.get_by_text('Preview tones',exact=True))
    tones.locator('summary').press('Enter')
    chart=tones.get_by_role('img')
    expect(chart).to_be_visible()
    def verify_report():
        pixels=Image.open(BytesIO(base64.b64decode(canvas.evaluate("c=>c.toDataURL().split(',')[1]")))).convert('RGBA')
        linear=[v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4 for v in range(256)]
        channels=iter(pixels.tobytes())
        values=[(.2126*linear[r]+.7152*linear[g]+.0722*linear[b],a)
                for r,g,b,a in zip(channels,channels,channels,channels) if a]
        lo=min(v for v,a in values); hi=max(v for v,a in values)
        mean=sum(v*a for v,a in values)/sum(a for v,a in values)
        expected=f'Relative luminance · Min {lo:.1%} · Max {hi:.1%} · Range {hi-lo:.1%} · Mean {mean:.1%}'
        expect(tones.locator('p')).to_have_text(expected)
        return expected
    initial=verify_report()
    page.get_by_role('button',name='Safelight',exact=True).click()
    expect(tones.locator('p')).not_to_have_text(initial)
    expect(chart).to_be_visible()
    assert verify_report()!=initial
    # Return to the gamut-mapped gradient before exercising persistence.
    pickers.nth(0).fill('#00ff00')
    pickers.nth(4).fill('#0000ff')
    page.get_by_role('button',name='Create OKLab gradient').press('Enter')
    page.get_by_role('button',name='Apply palette').click()
    page.locator('#color').click()
    assert pickers.nth(2).input_value() == '#00a5b4'
    browser.close()
    print('PASS OKLab gradient, keyboard, preview and applied palette')

# A clean context tests the actual PNG upload, both lock controls and persisted color state.
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        context = browser.new_context(offline=True, accept_downloads=True)
        page = context.new_page()
        page.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
        page.locator("#palette select").select_option("ember")
        main_lock = page.locator('#palette').get_by_role('button', name='Color 2 lock', exact=True)
        main_lock.press('Space')
        expect(main_lock).to_be_focused()
        expect(main_lock).to_have_attribute('aria-pressed','true')
        page.locator('#color').click()
        dialog = page.get_by_role('dialog', name='Color lab')
        expect(dialog.locator('.lab-palette button')).to_have_count(250)
        for family in ('Darkroom','Ceramic','Bioluminescence'):
            dialog.get_by_label('Palette family').select_option(family)
            expect(dialog.locator('.lab-palette button')).to_have_count(5)
        dialog.get_by_role('button',name='Comb Jelly',exact=True).press('Enter')
        expect(dialog.locator('.lab-note').filter(has_text='#080d27')).to_contain_text('#45242b')
        dialog.get_by_label('Palette family').select_option('')
        dialog.get_by_role('searchbox').fill('cobAlt')
        expect(dialog.locator('.lab-palette button')).to_have_count(10)
        dialog.get_by_label('Palette family').select_option('Ink')
        expect(dialog.locator('.lab-palette button')).to_have_count(1)
        dialog.get_by_role('button', name='Ink · Cobalt').press('Enter')
        dialog.get_by_text('Edit, import or export a palette').click()
        pickers = dialog.locator('input[type=color]')
        expect(pickers.nth(1)).to_have_value('#45242b')
        expect(pickers.nth(1)).to_be_disabled()
        lock = dialog.get_by_role('button', name='Color 4 lock', exact=True)
        locked = pickers.nth(3).input_value()
        lock.press('Space')
        expect(lock).to_be_focused()
        expect(lock).to_have_attribute('aria-pressed','true')
        before = pickers.nth(2).input_value()
        dialog.get_by_label('Color harmony').select_option('triadic')
        dialog.get_by_role('button',name='Generate palette').press('Enter')
        expect(pickers.nth(2)).not_to_have_value(before)
        expect(pickers.nth(1)).to_have_value('#45242b')
        expect(pickers.nth(3)).to_have_value(locked)

        dialog.get_by_label('Color harmony').select_option('tetradic')
        dialog.get_by_label('Hue source').select_option('fixed')
        hue=dialog.get_by_role('slider',name='Base hue')
        hue.press('End')
        expect(hue).to_have_attribute('aria-valuetext','359°')
        wheel=dialog.locator('canvas[title*="Click the ring"]')
        wheel.click(position={'x':87,'y':50})
        selected=int(hue.input_value())
        assert 88 <= selected <= 92
        hue.press('ArrowLeft')
        expect(hue).to_have_value(str(selected-1))
        hue.fill('89')
        dialog.get_by_role('button',name='Generate palette').press('Enter')
        generated=[p.input_value() for p in pickers.all()]
        assert generated[1]=='#45242b' and generated[3]==locked
        assert page.evaluate("""stops=>[2,4].every(i=>{
            const [,a,b]=StudioColor.toLab(stops[i]);
            const actual=Math.atan2(b,a)*180/Math.PI;
            return Math.abs((actual-([89,179,269,359,89][i])+540)%360-180)<8;
        })""",generated)
        colors = ['#151c2d','#246f52','#ad76b7','#e8a82b','#edf0e3']
        uploaded = Image.new('RGBA',(60,10))
        for i, color in enumerate(colors):
            rgb = bytes.fromhex(color[1:])
            uploaded.paste((*rgb,255), (i*10,0,(i+1)*10,10))
        uploaded.paste((255,0,255,0),(50,0,60,10))
        data = BytesIO()
        uploaded.save(data, format='PNG')
        with page.expect_file_chooser() as chooser:
            dialog.get_by_role('button',name='Extract colors from image').press('Enter')
        chooser.value.set_files({'name':'paletta.png','mimeType':'image/png','buffer':data.getvalue()})
        expect(dialog.get_by_text('Image palette extracted.')).to_be_visible()
        expected = [colors[0],'#45242b',colors[2],locked,colors[4]]
        assert [p.input_value() for p in pickers.all()] == expected
        dialog.get_by_role('button',name='Apply palette').click()
        expect(dialog).to_be_hidden()
        page.locator('#undo').click()
        expect(page.get_by_label('Color palette',exact=True)).to_have_value('ember')
        page.locator('#redo').click()
        expect(page.get_by_label('Color palette',exact=True)).to_have_value('custom')
        page.wait_for_function("""expected => {
            const saved = StudioAutosave.read(localStorage)?.project;
            return saved?.locks['color-4'] && JSON.stringify(saved.customColors) === JSON.stringify(expected);
        }""", arg=expected)
        page.reload()
        expect(main_lock).to_have_attribute('aria-pressed','true')
        with page.expect_download() as downloaded:
            page.locator('#saveFile').click()
        artwork = json.loads(downloaded.value.path().read_bytes())['artwork']
        assert artwork['customColors']==expected
        assert artwork['locks']['color-2'] and artwork['locks']['color-4']
        print('PASS 250 palettes, keyboard color locks, image extraction and project persistence')

        page.locator('#color').click()
        dialog.get_by_text('Edit, import or export a palette').click()
        def load_palette(payload):
            dialog.locator('input[accept=".json,application/json"]').set_input_files({
                'name':'swatches.json','mimeType':'application/json','buffer':payload})
        legacy = Path(__file__).with_name('fixtures') / 'palette-v1.json'
        load_palette(legacy.read_bytes())
        expect(pickers.first).to_have_value('#101020')
        labels = ['Árvíz 🌊','','琥珀','','Éjfél']
        for index in (0,2,4):
            dialog.get_by_label(f'Swatch {index+1} name').fill(labels[index])
        with page.expect_download() as exported:
            dialog.get_by_role('button',name='Export palette').click()
        payload = exported.value.path().read_bytes()
        doc = json.loads(payload)
        assert doc == {'version':2,'swatches':[{'name':name,'hex':picker.input_value()}
                                               for name,picker in zip(labels,pickers.all())]}
        dialog.get_by_label('Swatch 1 name').fill('Temporary')
        load_palette(payload)
        expect(dialog.get_by_label('Swatch 1 name')).to_have_value(labels[0])
        doc['swatches'][1]['name']='Locked'
        doc['swatches'][0]['hex']='#abcdef'
        load_palette(json.dumps(doc).encode())
        expect(pickers.first).to_have_value('#abcdef')
        expect(dialog.get_by_label('Swatch 2 name')).to_have_value('')
        doc['swatches'][0]['name']='a'*81
        doc['swatches'][0]['hex']='#ffffff'
        load_palette(json.dumps(doc).encode())
        expect(dialog.get_by_text('This file is not a valid five-color Entropy palette.')).to_be_visible()
        expect(pickers.first).to_have_value('#abcdef')
        dialog.get_by_role('button',name='Apply palette').click()
        with page.expect_download() as project:
            page.locator('#saveFile').click()
        assert json.loads(project.value.path().read_bytes())['artwork']['colorNames']==labels
        print('PASS named swatch file round trip, legacy palette, locks and project save')
