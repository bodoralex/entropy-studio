"""Manage local recipes offline, exercise Quick export, and verify downloaded pixels."""
import hashlib
import json
import os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect

html=Path(__file__).resolve().parents[1]/'Entropy-Studio.html'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page(accept_downloads=True)
    page.context.set_offline(True)
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(html.as_uri())
    d=page.locator('#entropy-export')
    quick=page.locator('#quickExport')
    def field(name):
        return d.locator(f'[name={name}]')
    def button(action):
        return d.locator(f'[data-recipe={action}]')
    def save(name):
        field('recipeName').fill(name)
        field('recipeName').press('Enter')
        expect(field('recipe')).to_have_value(name)
    def close():
        page.keyboard.press('Escape')
        expect(d).to_be_hidden()
    def quick_image():
        with page.expect_download() as downloaded:
            quick.press('Enter')
        with Image.open(downloaded.value.path()) as image:
            assert image.format=='PNG' and image.size==(3840,2160)
            digest=hashlib.sha256(image.tobytes()).hexdigest()
        close()
        return digest
    def artwork():
        with page.expect_download() as dl:
            page.locator('#saveFile').click()
        return json.loads(dl.value.path().read_text())['artwork']
    def controls():
        return d.evaluate("""d=>Object.fromEntries([...d.querySelectorAll('input,select')]
          .filter(f=>!['recipe','recipeName','batchSeed'].includes(f.name)&&!f.disabled)
          .map(f=>[f.name,f.type==='checkbox'? f.checked:f.value]))""")
    expect(quick).to_be_hidden()
    page.locator('#exportButton').click()
    d.locator('summary').press('Enter')
    field('size').select_option('3840')
    field('aspect').select_option(str(16/9))
    save('Wallpaper')
    samples={'Wallpaper':controls()}
    field('format').select_option('webp')
    field('smaller').check()
    field('background').select_option('alpha')
    field('width').fill('240')
    field('height').fill('140')
    field('count').fill('7')
    field('mode').select_option('variations')
    field('strength').fill('37')
    field('template').fill('trial-{index}-{seed}')
    save('Web')
    samples['Web']=controls()
    d.locator('[data-random-4k]').click()
    field('recover').check()
    field('shuffleWorlds').check()
    field('batchSeed').fill('4294967295')
    save('Batch')
    samples['Batch']=controls()
    stored=page.evaluate('StudioRecipes.read()')
    assert len(stored['items'])==3 and stored['favorite']=='Wallpaper'
    for item in stored['items']:
        assert not {'project','batchSeed','seed','locks'}.intersection(item['settings'])
    page.reload()
    expect(quick).to_contain_text('4K PNG')
    before=artwork()
    first=quick_image()
    assert before==artwork()
    page.get_by_label('Visual world lock').click()
    page.locator('#random').click()
    second=quick_image()
    assert first!=second
    changed=artwork()
    page.locator('#exportButton').click()
    d.locator('summary').click()
    for name,sample in samples.items():
        field('recipe').select_option(name)
        button('apply').click()
        assert controls()==sample,(controls(),sample)
        expect(field('batchSeed')).to_have_value('')
        if name=='Web':
            expect(d.locator('[data-estimate] small')).to_contain_text('90% quality',timeout=20000)
    button('favorite').click()
    field('recipeName').fill('Random 4K')
    button('rename').click()
    close()
    assert changed==artwork()
    page.set_viewport_size({'width':360,'height':760})
    expect(quick).to_contain_text('100 × 4K PNG')
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    page.evaluate("""()=>{window.showSaveFilePicker=async()=>{throw new DOMException('Canceled','AbortError')}}""")
    quick.click()
    expect(field('count')).to_have_value('100')
    expect(d.locator('[data-estimate] strong')).to_contain_text('Estimated ZIP',timeout=30000)
    d.locator('[type=submit]').click()
    expect(d.locator('output')).to_contain_text('canceled')
    d.locator('summary').click()
    assert d.evaluate('d=>d.scrollWidth<=d.clientWidth')
    page.once('dialog',lambda msg: msg.dismiss())
    button('delete').click()
    expect(field('recipe')).to_have_value('Random 4K')
    page.once('dialog',lambda msg: msg.accept())
    button('delete').click()
    close()
    expect(quick).to_contain_text('4K PNG')
    assert len(page.evaluate('StudioRecipes.read().items'))==2
    page.evaluate("""()=>{
      const data=StudioRecipes.read();
      data.items[0].settings.extension='svg';
      localStorage.setItem(StudioRecipes.key,JSON.stringify(data));
    }""")
    page.reload()
    page.locator('#search').fill('Resonant Plate')
    page.locator('.gen').first.click()
    quick.click()
    expect(d.locator('[data-recipes] small')).to_contain_text('Could not apply')
    close()
    page.evaluate("localStorage.setItem(StudioRecipes.key,'broken')")
    page.reload()
    expect(quick).to_be_hidden()
    page.locator('#exportButton').click()
    expect(d.locator('[data-recipes] small')).to_contain_text('damaged')
    assert page.evaluate('localStorage.getItem(StudioRecipes.key)')=='broken'
    assert not errors,errors
    print('PASS 3 recipes, offline reload, 2 distinct 4K PNGs, editor unchanged, batch preflight, cancel, mobile, rename, delete, incompatible and damaged data')
    browser.close()
