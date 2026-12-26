"""Exercise recovery and competing autosaves in the built offline studio."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url = (Path(__file__).resolve().parents[1] / 'Entropy-Studio.html').as_uri()
key = 'entropy.studio.project.v1'

def set_seed(page, value):
    seed = page.get_by_role('spinbutton', name='Seed', exact=True)
    seed.fill(str(value))
    seed.press('Tab')

def wait_for_seed(page, value):
    page.wait_for_function(
        '([key, seed]) => JSON.parse(localStorage.getItem(key))?.seed === seed',
        arg=[key, value],
    )

def check_competing_tabs(browser):
    context = browser.new_context()
    try:
        primary = context.new_page()
        primary.goto(url)
        set_seed(primary, 101)
        wait_for_seed(primary, 101)
        competing = context.new_page()
        competing.goto(url)
        expect(competing.get_by_role('spinbutton', name='Seed', exact=True)).to_have_value('101')

        set_seed(primary, 202)
        wait_for_seed(primary, 202)
        set_seed(competing, 303)
        expect(competing.locator('#storageStatus')).to_contain_text('separate autosave')
        set_seed(primary, 404)
        wait_for_seed(primary, 404)
        set_seed(primary, 505)
        wait_for_seed(primary, 505)

        competing.reload()
        expect(competing.get_by_role('spinbutton', name='Seed', exact=True)).to_have_value('303')
        competing.close()
        primary.reload()
        expect(primary.get_by_role('spinbutton', name='Seed', exact=True)).to_have_value('505')
        primary.locator('#recoverAutosaves').press('Enter')
        dialog = primary.get_by_role('dialog', name='Separate autosaves')
        with primary.expect_download() as downloaded:
            dialog.get_by_role('button', name='Seed 303').press('Enter')
        recovered = json.loads(downloaded.value.path().read_bytes())
        assert recovered.get('artwork', recovered)['seed'] == 303
        primary.keyboard.press('Escape')
        primary.locator('#file').set_input_files(downloaded.value.path())
        expect(primary.get_by_role('spinbutton', name='Seed', exact=True)).to_have_value('303')
    finally:
        context.close()

def check_future_snapshot(browser):
    context = browser.new_context(offline=True)
    try:
        page = context.new_page()
        page.goto(url)
        set_seed(page, 285)
        wait_for_seed(page, 285)
        previous = page.evaluate('key=>localStorage.getItem(key)', key)
        future = '{"kind":"entropy-studio","version":3,"unknown":"retain this"}'
        page.evaluate("""([k,old,next])=>{
            localStorage.setItem(k+'.previous',old);
            localStorage.setItem(k,next);
        }""", [key,previous,future])
        page.reload()
        expect(page.get_by_role('spinbutton', name='Seed', exact=True)).to_have_value('285')
        set_seed(page, 419)
        expect(page.locator('#storageStatus')).to_contain_text('separate autosave')
        page.reload()
        expect(page.get_by_role('spinbutton', name='Seed', exact=True)).to_have_value('419')
        assert page.evaluate('k=>[localStorage.getItem(k),localStorage.getItem(k+".previous")]',key)==[future,previous]
        print('PASS unreadable future snapshot preserved across fallback, edit and reload')
    finally:
        context.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page()
    page.goto(url)
    page.locator('#random').click()
    page.wait_for_function('key => localStorage.getItem(key) !== null',arg=key)
    first = page.evaluate('key=>localStorage.getItem(key)',key)
    assert first
    page.locator('#random').click()
    page.wait_for_function('([key, first]) => localStorage.getItem(key) !== first',arg=[key,first])
    assert page.evaluate('key=>localStorage.getItem(key+".previous")',key) == first
    page.evaluate('key=>localStorage.setItem(key,"{")',key)
    page.reload()
    expect(page.locator('#notice')).to_contain_text('previous valid')
    with page.expect_download() as download:
        page.locator('#saveFile').click()
    assert json.loads(Path(download.value.path()).read_text())['artwork'] == json.loads(first)
    check_competing_tabs(browser)
    check_future_snapshot(browser)
    browser.close()
