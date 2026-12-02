"""Exercise the palette controls through the built offline studio."""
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
    page.locator('#color').click()
    page.get_by_text('Paletta szerkesztése és fájlműveletek').click()
    pickers = page.locator('dialog input[type=color]')
    pickers.nth(0).fill('#ff0000')
    pickers.nth(4).fill('#0000ff')
    canvas = page.locator('.lab-preview')
    page.evaluate('() => new Promise(requestAnimationFrame)')
    before = canvas.evaluate('c=>c.toDataURL()')
    page.get_by_role('button',name='OKLab-átmenet készítése').press('Enter')
    assert pickers.nth(2).input_value() == '#8c53a2'
    page.wait_for_function('previous => document.querySelector(".lab-preview").toDataURL() !== previous',arg=before)
    page.get_by_role('button',name='Paletta alkalmazása').click()
    page.locator('#color').click()
    assert pickers.nth(2).input_value() == '#8c53a2'
    browser.close()
    print('PASS OKLab gradient, keyboard, preview and applied palette')

# A clean context tests the actual PNG upload, both lock controls and persisted color state.
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        context = browser.new_context(offline=True, accept_downloads=True)
        page = context.new_page()
        page.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
        main_lock = page.locator('#palette').get_by_role('button', name='Szín 2 zárolása', exact=True)
        main_lock.press('Space')
        expect(main_lock).to_be_focused()
        expect(main_lock).to_have_attribute('aria-pressed','true')
        page.locator('#color').click()
        dialog = page.get_by_role('dialog', name='Színlabor')
        expect(dialog.locator('.lab-palette button')).to_have_count(112)
        dialog.get_by_role('searchbox').fill('kobAlt')
        expect(dialog.locator('.lab-palette button')).to_have_count(8)
        dialog.get_by_label('Palettacsalád').select_option('Tinta')
        expect(dialog.locator('.lab-palette button')).to_have_count(1)
        dialog.get_by_role('button', name='Tinta · Kobalt').press('Enter')
        dialog.get_by_text('Paletta szerkesztése és fájlműveletek').click()
        pickers = dialog.locator('input[type=color]')
        expect(pickers.nth(1)).to_have_value('#45242b')
        expect(pickers.nth(1)).to_be_disabled()
        lock = dialog.get_by_role('button', name='Szín 4 zárolása', exact=True)
        locked = pickers.nth(3).input_value()
        lock.press('Space')
        expect(lock).to_be_focused()
        expect(lock).to_have_attribute('aria-pressed','true')
        before = pickers.nth(2).input_value()
        dialog.get_by_label('Színharmónia').select_option('triadic')
        dialog.get_by_role('button',name='Paletta generálása').press('Enter')
        expect(pickers.nth(2)).not_to_have_value(before)
        expect(pickers.nth(1)).to_have_value('#45242b')
        expect(pickers.nth(3)).to_have_value(locked)

        colors = ['#151c2d','#246f52','#ad76b7','#e8a82b','#edf0e3']
        uploaded = Image.new('RGBA',(60,10))
        for i, color in enumerate(colors):
            rgb = bytes.fromhex(color[1:])
            uploaded.paste((*rgb,255), (i*10,0,(i+1)*10,10))
        uploaded.paste((255,0,255,0),(50,0,60,10))
        data = BytesIO()
        uploaded.save(data, format='PNG')
        with page.expect_file_chooser() as chooser:
            dialog.get_by_role('button',name='Színek képből').press('Enter')
        chooser.value.set_files({'name':'paletta.png','mimeType':'image/png','buffer':data.getvalue()})
        expect(dialog.get_by_text('A kép palettája elkészült.')).to_be_visible()
        expected = [colors[0],'#45242b',colors[2],locked,colors[4]]
        assert [p.input_value() for p in pickers.all()] == expected
        dialog.get_by_role('button',name='Paletta alkalmazása').click()
        expect(dialog).to_be_hidden()
        page.locator('#undo').click()
        expect(page.get_by_label('Színpaletta',exact=True)).to_have_value('ember')
        page.locator('#redo').click()
        expect(page.get_by_label('Színpaletta',exact=True)).to_have_value('custom')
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
        print('PASS 112 palettes, keyboard color locks, image extraction and project persistence')
