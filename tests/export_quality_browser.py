"""Check actual offline downloads against independent browser encodes."""
import hashlib
import io
import json
import os
from pathlib import Path
import zipfile

from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    page = browser.new_page(accept_downloads=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto((root/'Entropy-Studio.html').as_uri())
    page.context.set_offline(True)
    d = page.locator('#entropy-export')
    estimate = d.locator('[data-estimate]')
    quality = d.locator('[name=smaller]')

    def field(name):
        return d.locator(f'[name={name}]')

    def size():
        page.wait_for_function('document.querySelector("[data-estimate]").dataset.bytes',timeout=90000)
        return int(estimate.get_attribute('data-bytes'))

    def download():
        with page.expect_download(timeout=90000) as item:
            d.locator('button[type=submit]').click()
        return item.value.path().read_bytes()

    page.evaluate("""() => {
      const send=Worker.prototype.postMessage;
      window.samples=[];
      Worker.prototype.postMessage=function(msg,...args){
        if(msg.mime) samples.push(msg);
        return send.call(this,msg,...args);
      };
      window.art=StudioModel.create('veined-marble');
      window.before=StudioModel.serialize(art);
    }""")
    for worker in (True,False):
        if not worker:
            page.evaluate("window.Worker=undefined")
        page.evaluate("openStudioExport(art)")
        assert quality.is_hidden() and not quality.is_checked()
        field('width').fill('320')
        field('height').fill('180')
        for fmt, codec in [('jpg','JPEG'),('webp','WEBP')]:
            field('format').select_option(fmt)
            assert quality.is_visible()
            lengths = []
            for compact in (False,True):
                quality.set_checked(compact)
                expected = size()
                content = download()
                assert len(content) == expected
                with Image.open(io.BytesIO(content)) as im:
                    assert im.format == codec and im.size == (320,180)
                    im.load()
                digest = page.evaluate("""async ([type,quality,worker])=>{
                  const c=worker ? new OffscreenCanvas(320,180) : document.createElement('canvas');
                  c.width=320;c.height=180;
                  EntropyGenerators.find(g=>g.id===art.generator).render(c.getContext('2d'),
                    320,180,art.params,art.seed,StudioModel.colors(art));
                  const blob=worker ? await c.convertToBlob({type,quality}) :
                    await new Promise(done=>c.toBlob(done,type,quality));
                  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())));
                }""",['image/'+codec.lower(),.9 if compact else 1,worker])
                assert hashlib.sha256(content).digest() == bytes(digest)
                lengths.append(expected)
            assert lengths[0] > lengths[1], lengths
            print('Worker' if worker else 'Canvas', codec, lengths, flush=True)
        field('format').select_option('png')
        assert quality.is_hidden()
        d.locator('[data-random-4k]').click()
        page.evaluate('() => {window.showSaveFilePicker=async()=>{throw new Error("unexpected picker")}}')
        field('count').fill('121')
        assert '1000 megapixels' in estimate.inner_text()
        field('count').fill('100')
        field('format').select_option('jpg')
        if worker:
            page.evaluate('samples.length=0')
            page.wait_for_function('samples.length>0')
            assert 'ZIP32' in estimate.inner_text()
        else:
            page.wait_for_function('document.querySelector("[data-estimate]").innerText.includes("3.69")')
        field('width').fill('256')
        field('height').fill('144')
        field('count').fill('4')
        field('format').select_option('webp')
        page.evaluate('samples.length=0')
        expected=size()
        assert '192 MiB' in estimate.inner_text() and 'Full random' in estimate.inner_text()
        plan=page.evaluate('samples.slice()')
        data=download()
        assert len(data)==expected
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            manifest=json.loads(archive.read('manifest.json'))
            assert manifest['quality']==.9 and len(manifest['images'])==4
            if worker:
                assert len(plan)==4
                for sample, item in zip(plan,manifest['images']):
                    p=item['project']
                    assert (sample['id'],sample['seed'],sample['params'])==(p['generator'],p['seed'],p['params'])
        assert 'Last ZIP' in d.locator('[data-receipt]').inner_text()
        size()
        assert 'Next ZIP estimate' in estimate.inner_text()
        assert page.evaluate('StudioModel.serialize(art)===before')
        d.locator('.ex-close').click()
        d.wait_for(state='detached')
    page.evaluate("openStudioExport(StudioModel.create('silk'))")
    field('format').select_option('svg')
    assert quality.is_hidden() and not quality.is_checked()
    assert size()==len(download())
    assert not errors, errors
    browser.close()
