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
    page.evaluate('window.current = {...StudioModel.create(),rngVersion:1}')
    def lab(kind):
        page.locator('dialog').wait_for(state='detached')
        page.evaluate("kind=>{openStudioLab(kind,current,x=>window.current=x)}",kind)
    def btn(name):
        return page.get_by_role('button',name=name,exact=True)
    lab('gallery')
    page.get_by_label('Artwork title').fill('Tanulmány')
    btn('Save to gallery').click()
    assert page.locator('article').get_by_text('Tanulmány',exact=True).count()==1
    page.get_by_label('Search gallery').fill('zzz')
    assert page.get_by_text('No matches.',exact=True).count()==1
    page.get_by_label('Search gallery').fill('')
    btn('Delete').click()
    btn('Undo deletion').click()
    btn('Open').click()
    page.locator('dialog').wait_for(state='detached')
    lab('color')
    page.get_by_text('Edit, import or export a palette').click()
    page.locator('input[type=color]').first.fill('#324455')
    btn('Apply palette').click()
    assert page.evaluate('StudioModel.colors(current)[0]')=='#324455'
    lab('color')
    page.get_by_label('Search palettes').fill('zzz')
    assert page.get_by_text('No matches.',exact=True).count()==1
    btn('Close').click()
    page.evaluate("window.lockKey = Object.keys(current.params)[0]; current=StudioModel.toggleLock(StudioModel.toggleLock(current,'palette'), lockKey)")
    locked = page.evaluate('current.params[lockKey]')
    lab('evolution')
    assert page.locator('.lab-card').count()==6
    btn('Parent').nth(1).click()
    page.get_by_label('Population').select_option('4')
    btn('Next generation').click()
    assert page.locator('.lab-card').count()==4
    btn('Automatic selection').click()
    assert page.get_by_role('heading',name='Generation 03').count()==1
    btn('Close').click()
    page.evaluate("""() => {
        const key='entropy.studio.evolution.v1';
        const entries=JSON.parse(localStorage.getItem(key));
        const legacy=JSON.parse(entries[0].origin);
        delete legacy.rngVersion;
        entries[0].origin=JSON.stringify(legacy,null,2);
        localStorage.setItem(key,JSON.stringify(entries));
    }""")
    lab('evolution')
    assert page.get_by_role('heading',name='Generation 03').count()==1
    page.get_by_text('Generations and ancestry').click()
    btn('G01').click()
    btn('Next generation').click()
    assert '← G01' in page.locator('.lab-links button').last.inner_text()
    btn('Apply').nth(1).click()
    assert page.evaluate('current.params[lockKey]')==locked
    assert page.evaluate('StudioModel.colors(current)[0]')=='#324455'
    lab('evolution')
    assert page.locator('.lab-links button').count()==4
    assert not errors, errors
    print('PASS gallery save/search/delete/restore, custom palette edit/application, evolution crossover, locks, goal selection, branching, child reopening.')
    browser.close()
