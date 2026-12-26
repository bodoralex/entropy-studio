"""Offline restricted randomization, recovery with a changed pool and previous job defaults."""
import json
import os
from pathlib import Path
import zipfile
from playwright.sync_api import sync_playwright, expect

html=Path(__file__).resolve().parents[1]/'Entropy-Studio.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page(accept_downloads=True)
    page.context.set_offline(True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(html.as_uri())
    pool=page.locator('#poolPicker')
    badge=page.locator('#poolSize')
    picker=page.locator('#worldPool')
    palette=page.locator('#palette select')
    worlds=['chladni-plate','moire-grid','folded-silk']
    palettes=['abyss','glacier']
    def choose(values):
        pool.locator('[data-clear]').click()
        expect(pool.locator('[data-apply]')).to_be_disabled()
        for value in values:
            pool.locator(f'input[value="{value}"]').check()
    expect(badge).to_be_hidden()
    picker.press('Enter')
    pool.locator('[type=search]').fill('Resonant Plate')
    expect(pool.locator('.poolItems label')).to_have_count(1)
    pool.locator('[type=search]').fill('')
    choose(worlds)
    pool.locator('[data-kind=palettes]').click()
    choose(palettes)
    pool.locator('[data-apply]').click()
    page.reload()
    expect(badge).to_have_text('3 worlds · 2 palettes')
    page.get_by_label('Visual world lock').click()
    page.get_by_label('Color palette lock').click()
    page.locator('#random').click()
    expect(page.locator('#world select')).to_have_value('silk')
    expect(palette).to_have_value('study-aurora-arc')
    page.get_by_label('Visual world lock').click()
    page.get_by_label('Color palette lock').click()
    page.get_by_role('button',name='Randomize unlocked palette colors').click()
    assert palette.input_value() in palettes
    page.locator('#random').click()
    assert page.locator('#world select').input_value() in worlds
    palette.select_option('ember')
    expect(palette).to_have_value('ember')
    d=page.locator('#entropy-export')
    def start():
        page.locator('#exportButton').click()
        d.locator('[data-random-4k]').click()
        d.locator('[name=width]').fill('160')
        d.locator('[name=height]').fill('90')
        d.locator('[name=batchSeed]').fill('77')
    def download(button):
        with page.expect_download(timeout=60000) as dl:
            button.click()
        with zipfile.ZipFile(dl.value.path()) as z:
            assert z.testzip() is None
            return json.loads(z.read('manifest.json'))
    start()
    submit=d.locator('[type=submit]')
    doc=download(submit)
    assert set(doc['pool']['worlds'])==set(worlds)
    assert len(doc['images'])==100
    assert {r['project']['generator'] for r in doc['images']}==set(worlds)
    assert {r['project']['palette'] for r in doc['images']}==set(palettes)
    assert 'shuffleWorlds' not in doc
    toggle=d.get_by_role('checkbox',name='Shuffle worlds before repeating')
    expect(toggle).not_to_be_checked()
    toggle.press('Space')
    expect(d.locator('[data-estimate]')).to_contain_text('3 worlds planned · Shuffled rounds')
    d.locator('[name=mode]').select_option('variations')
    expect(toggle).not_to_be_visible()
    d.locator('[name=mode]').select_option('random')
    expect(toggle).to_be_checked()
    doc=download(submit)
    assert doc['shuffleWorlds'] is True
    order=[r['project']['generator'] for r in doc['images']]
    assert all(a!=b for a,b in zip(order,order[1:]))
    assert all(set(order[i:i+3])==set(worlds) for i in range(0,99,3))
    assert sorted(order.count(w) for w in worlds)==[33,33,34]
    d.locator('[name=recover]').check()
    page.evaluate("""()=>{
      const watch=new MutationObserver(()=>{
        if(document.querySelector('#entropy-export output').textContent.startsWith('3 / 100')){
          watch.disconnect();document.querySelector('[data-stop]').click();
        }
      });
      watch.observe(document.body,{subtree:true,childList:true});
    }""")
    submit.click()
    expect(d.locator('output')).to_have_text('Batch paused.')
    page.keyboard.press('Escape')
    page.get_by_label('Palette random pool').click()
    choose(['orchid'])
    pool.locator('[data-apply]').click()
    page.reload()
    page.locator('#exportButton').click()
    assert download(d.get_by_role('button',name='Resume 2 / 100'))==doc
    page.keyboard.press('Escape')
    page.get_by_role('button',name='Randomize unlocked palette colors').click()
    expect(palette).to_have_value('orchid')
    page.evaluate("""localStorage.setItem(StudioPool.key,JSON.stringify({worlds:['retired'],palettes:['ember']}))""")
    page.reload()
    expect(badge).to_have_text('Review pool')
    start()
    expect(d.locator('[data-estimate] small')).to_contain_text('reset Random pool')
    page.keyboard.press('Escape')
    page.set_viewport_size({'width':360,'height':760})
    picker.click()
    pool.locator('[data-reset]').click()
    assert pool.evaluate('d=>d.scrollWidth<=d.clientWidth')
    pool.locator('[data-apply]').click()
    expect(badge).to_be_hidden()
    assert page.evaluate('localStorage.getItem(StudioPool.key)') is None
    assert not errors,errors
    print('PASS 3 worlds and 2 palettes, ordinary and shuffled 100 PNG batches (34/33/33), locks, manual choices, pause, changed pool, replay, stale ID and reset')
    browser.close()
