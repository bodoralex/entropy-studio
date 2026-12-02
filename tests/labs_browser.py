"""Integration with the real registry, renderer and state model. Run python tests/labs_browser.py."""
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
src = root / 'src'
with tempfile.TemporaryDirectory() as temporary, sync_playwright() as pw:
    path = Path(temporary)/'labs.html'
    scripts = ''.join('<script>'+ (src/f'{name}.js').read_text() +'</script>'
                      for name in ['boot','vectors','fields','model','color-math','labs'])
    path.write_text('<!doctype html><meta charset="utf-8">'+scripts)
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width':1200,'height':900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(path.as_uri())
    page.evaluate('window.current = StudioModel.create()')
    def lab(kind):
        page.locator('dialog').wait_for(state='detached')
        page.evaluate("kind=>{openStudioLab(kind,current,x=>window.current=x)}",kind)
    def btn(name):
        return page.get_by_role('button',name=name,exact=True)
    lab('gallery')
    page.get_by_label('Mű címe').fill('Tanulmány')
    btn('Mentés a galériába').click()
    assert page.get_by_text('Tanulmány',exact=True).count()==1
    page.get_by_label('Keresés a galériában').fill('zzz')
    assert page.get_by_text('Nincs találat.',exact=True).count()==1
    page.get_by_label('Keresés a galériában').fill('')
    btn('Törlés').click()
    btn('Törlés visszavonása').click()
    btn('Megnyitás').click()
    page.locator('dialog').wait_for(state='detached')
    lab('color')
    page.get_by_text('Paletta szerkesztése és fájlműveletek').click()
    page.locator('input[type=color]').first.fill('#324455')
    btn('Paletta alkalmazása').click()
    assert page.evaluate('StudioModel.colors(current)[0]')=='#324455'
    lab('color')
    page.get_by_label('Paletta keresése').fill('zzz')
    assert page.get_by_text('Nincs találat.',exact=True).count()==1
    btn('Bezárás').click()
    page.evaluate("window.lockKey = Object.keys(current.params)[0]; current=StudioModel.toggleLock(StudioModel.toggleLock(current,'palette'), lockKey)")
    locked = page.evaluate('current.params[lockKey]')
    lab('evolution')
    assert page.locator('.lab-card').count()==6
    btn('Szülő').nth(1).click()
    page.get_by_label('Populáció').select_option('4')
    btn('Következő generáció').click()
    assert page.locator('.lab-card').count()==4
    btn('Automatikus szelekció').click()
    assert page.get_by_role('heading',name='Generáció 03').count()==1
    page.get_by_text('Generációk és leszármazás').click()
    btn('G01').click()
    btn('Következő generáció').click()
    assert '← G01' in page.locator('.lab-links button').last.inner_text()
    btn('Alkalmazás').nth(1).click()
    assert page.evaluate('current.params[lockKey]')==locked
    assert page.evaluate('StudioModel.colors(current)[0]')=='#324455'
    lab('evolution')
    assert page.locator('.lab-links button').count()==4
    assert not errors, errors
    print('PASS gallery save/search/delete/restore, custom palette edit/application, evolution crossover, locks, goal selection, branching, child reopening.')
    browser.close()
