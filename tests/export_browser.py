"""Offline image export checks against actual bundled generators (Playwright/Pillow)."""
import argparse
import io
import json
import os
import shutil
import tempfile
import zipfile
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("--large", action="store_true", help="Include actual 8K and 16K renders")
args = parser.parse_args()
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    temp = Path(tmp)
    html = temp / "export.html"
    parts = ['<!doctype html><meta charset="utf-8"><title>Export teszt</title>']
    for name in ['boot','fields','vectors','model','svg','export']:
        parts.append(f'<script id="{name}">{(root/"src"/(name+".js")).read_text()}</script>')
    html.write_text('\n'.join(parts))
    browser = pw.chromium.launch(executable_path=os.environ.get("CHROMIUM") or shutil.which("chromium"), args=['--no-sandbox'])
    page = browser.new_page(accept_downloads=True)
    page.goto(html.as_uri())
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def show(world='silk'):
        page.evaluate("id=>openStudioExport(StudioModel.create(id),{width:3,height:2})",world)
    def image(fmt,w,h,count=1):
        for name,value in [('width',w),('height',h),('count',count)]:
            page.locator(f'[name={name}]').fill(str(value))
        page.locator('[name=format]').select_option(fmt)
        print(f'Export {w}×{h} {fmt} ×{count}', flush=True)
        with page.expect_download(timeout=180000) as download:
            page.locator('button[type=submit]').click()
        path=download.value.path()
        assert download.value.failure() is None
        return path.read_bytes()
    def close():
        page.get_by_role('button',name='Close').click()
    show()
    assert page.locator('[name=width]').input_value() == '1920'
    assert page.locator('[name=height]').input_value() == '1080'
    assert page.locator('[name=aspect]').input_value()==str(16/9)
    page.locator('[name=aspect]').select_option('preview')
    assert page.locator('[name=height]').input_value()=='1280'
    assert page.locator('[name=size] option[value="15360"]').evaluate('el => el.disabled')
    for fmt in ['png','jpg','webp']:
        with Image.open(io.BytesIO(image(fmt,300,200))) as im:
            assert im.size==(300,200) and len(im.convert('P').getcolors())>2
            assert im.format=={'png':'PNG','jpg':'JPEG','webp':'WEBP'}[fmt]
    import xml.etree.ElementTree as ET
    svg = ET.fromstring(image('svg',300,200))
    assert svg.tag=='{http://www.w3.org/2000/svg}svg' and len(list(svg.iter()))>2
    page.locator('[name=background]').select_option('alpha')
    rgba=Image.open(io.BytesIO(image('png',240,160))).convert('RGBA')
    assert rgba.getchannel('A').getextrema()[0]==0
    assert rgba.getchannel('A').getextrema()[1]>0
    page.locator('[name=background]').select_option('solid')
    page.locator('[name=count]').fill('3')
    page.locator('[name=mode]').select_option('variations')
    chunks=image('png',160,100,3)
    with zipfile.ZipFile(io.BytesIO(chunks)) as z:
        assert z.testzip() is None
        manifest=json.loads(z.read('manifest.json'))
        assert len(manifest['images'])==3 and manifest['width']==160
        for item in manifest['images']:
            assert item['project']['version']==1
            assert Image.open(io.BytesIO(z.read(item['file']))).size==(160,100)
    assert chunks==image('png',160,100,3)
    aborted_downloads = []
    def record_download(download):
        aborted_downloads.append(download)
    page.on('download', record_download)
    page.locator('[name=format]').select_option('svg')
    page.locator('[name=count]').fill('1000')
    page.locator('button[type=submit]').click()
    page.locator('[data-stop]').click()
    page.locator('output').get_by_text('Export canceled.').wait_for()
    assert not aborted_downloads
    page.remove_listener('download', record_download)
    vector_zip = image('svg',160,100,3)
    with zipfile.ZipFile(io.BytesIO(vector_zip)) as z:
        assert z.testzip() is None
        index = json.loads(z.read('manifest.json'))
        assert index['format']=='svg'
        assert (index['width'],index['height'])==(160,100)
        filenames = [item['file'] for item in index['images']]
        assert len(set(filenames))==len(filenames)==3
        assert set(z.namelist()) == set(filenames) | {'manifest.json'}
        for name in filenames:
            assert ET.fromstring(z.read(name)).tag=='{http://www.w3.org/2000/svg}svg'
    assert image('svg',160,100,3)==vector_zip
    close()
    show('veined-marble')
    assert page.locator('[name=format] option[value="svg"]').evaluate('el => el.disabled')
    page.locator('[name=size]').select_option('7680')
    page.locator('[name=aspect]').select_option('1.7777777777777777')
    page.locator('button[type=submit]').click()
    page.locator('[data-stop]').click()
    page.locator('output').get_by_text('Export canceled.').wait_for()
    # Long, shallow raster triggers streamed PNG while keeping the pixel count small.
    streamed=Image.open(io.BytesIO(image('png',9000,13))).convert('RGBA')
    snapshot=page.evaluate("""() => {
      const state=StudioModel.create('veined-marble'),c=document.createElement('canvas');
      c.width=9000;c.height=13;
      EntropyGenerators.find(g=>g.id===state.generator).render(c.getContext('2d'),9000,13,state.params,state.seed,StudioModel.colors(state));
      return c.toDataURL().split(',')[1];
    }""")
    import base64
    reference=Image.open(io.BytesIO(base64.b64decode(snapshot))).convert('RGBA')
    assert streamed.tobytes()==reference.tobytes()
    close()
    if args.large:
        import time
        show('silk')
        t=time.perf_counter()
        assert Image.open(io.BytesIO(image('png',7680,4320))).size==(7680,4320)
        print(f'8K silk PNG {time.perf_counter()-t:.2f} s')
        close()
        world='chladni-plate'
        show(world)
        t=time.perf_counter()
        data=image('png',15360,8640)
        # Pillow guards against loading huge inputs. Only the trusted expected header is read.
        import struct
        assert data[:8]==b'\x89PNG\r\n\x1a\n'
        assert struct.unpack('>II',data[16:24])==(15360,8640)
        assert data[-8:-4]==b'IEND'
        print(f'16K {world} PNG {time.perf_counter()-t:.2f} s; {len(data)/1048576:.1f} MiB')
        t=time.perf_counter()
        page.locator('[name=count]').fill('1000')
        page.locator('[name=mode]').select_option('variations')
        with zipfile.ZipFile(io.BytesIO(image('png',48,32,1000))) as z:
            assert len(z.namelist())==1001 and len(set(z.namelist()))==1001
            assert z.testzip() is None
            assert len(json.loads(z.read('manifest.json'))['images'])==1000
        print(f'1000 × 48×32 PNG batch {time.perf_counter()-t:.2f} s')
        close()
    page.evaluate("window.Worker=undefined")
    show()
    assert Image.open(io.BytesIO(image('png',180,120))).size==(180,120)
    close()
    assert not errors,errors
    browser.close()
    print('Browser export checks passed.')
