"""Exercise the standalone file, comparing the decoded frame against a native export."""
import io,json,os,zipfile
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image,ImageChops
from playwright.sync_api import sync_playwright,expect

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    p=b.new_page()
    p.context.set_offline(True)
    p.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
    p.locator('#exportButton').click()
    d=p.locator('#entropy-export')
    def f(name):
        return d.locator(f'[name={name}]')
    def get(w,h,mode):
        f('width').fill(str(w))
        f('height').fill(str(h))
        f('framing').select_option(mode)
        with p.expect_download(timeout=20000) as dl:
            d.locator('[type=submit]').click()
        return dl.value.path().read_bytes()
    def png(*args):
        return Image.open(io.BytesIO(get(*args))).convert('RGBA')
    expect(f('framing')).to_have_value('native')
    f('aspect').select_option(str(21/9))
    expect(f('height')).to_have_value('823')
    f('background').select_option('alpha')
    for w,h in [(192,192),(144,256),(256,192),(448,192)]:
        for mode in ('fit','crop'):
            scale=(min if mode=='fit' else max)(w/16,h/9)
            sw,sh=int(16*scale),int(9*scale)
            source=png(sw,sh,'native')
            expected=Image.new('RGBA',(w,h))
            expected.paste(source,((w-sw)//2,(h-sh)//2))
            actual=png(w,h,mode)
            assert all(x==(0,0) for x in ImageChops.difference(actual,expected).getextrema()),(w,h,mode)
    f('format').select_option('svg')
    svg=ET.fromstring(get(144,256,'crop'))
    assert svg.attrib['viewBox']=='0 0 144 256'
    inner=svg.find('{http://www.w3.org/2000/svg}svg')
    assert int(inner.attrib['x'])<0 and int(inner.attrib['height'])==256
    f('format').select_option('png')
    f('count').fill('3')
    z=zipfile.ZipFile(io.BytesIO(get(192,192,'fit')))
    manifest=json.loads(z.read('manifest.json'))
    assert manifest['frame']=={'mode':'fit','ratio':16/9}
    for r in manifest['images']:
        im=Image.open(io.BytesIO(z.read(r['file'])))
        assert im.getpixel((90,0))[3]==0
    d.locator('summary').click()
    f('recipeName').fill('Fit sample')
    d.locator('[data-recipe=save]').click()
    f('framing').select_option('native')
    d.locator('[data-recipe=apply]').click()
    expect(f('framing')).to_have_value('fit')
    p.keyboard.press('Escape')
    p.locator('#world select').select_option('chladni-plate')
    p.evaluate('window.Worker=undefined')
    p.locator('#exportButton').click()
    source=png(256,144,'native')
    assert png(144,144,'crop').tobytes()==source.crop((56,0,200,144)).tobytes()
    print('PASS 8 exact frame comparisons, SVG, transparent batch, recipe, raster fallback')
    b.close()
