"""Export mixed worlds from the shipped file. ENTROPY_RANDOM_4K=1 exercises the full disk job."""
import hashlib
import json
import os
import zipfile
import tempfile
from io import BytesIO
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

codec = os.getenv('ENTROPY_RANDOM_4K','').lower()
shuffle = codec=='shuffle'
large = shuffle or codec in ('1','jpg','webp')
fmt = codec if codec in ('jpg','webp') else 'png'
expected_format = {'jpg':'JPEG','webp':'WEBP','png':'PNG'}[fmt]
size, count = ((3840, 2160), 100) if large else ((192, 108), 12)
with tempfile.TemporaryDirectory() as profile, sync_playwright() as pw:
    # The disk-picker substitute writes to OPFS. A private window can run out
    # of its in-memory quota before a 100-image archive reaches the central directory.
    if large:
        browser = pw.chromium.launch_persistent_context(profile,executable_path=os.environ.get('CHROMIUM_PATH'),
            args=['--no-sandbox'],accept_downloads=True)
        page = browser.new_page()
    else:
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
        page = browser.new_page(accept_downloads=True)
    html = Path(__file__).resolve().parents[1] / 'Entropy-Studio.html'
    if large:
        # A localhost origin gives the headless picker substitute a private filesystem.
        page.route('http://localhost/studio', lambda route: route.fulfill(path=html,content_type='text/html'))
        page.goto('http://localhost/studio')
        print('Disk test storage quota',page.evaluate('navigator.storage.estimate().then(s=>s.quota)'),flush=True)
    else:
        page.goto(html.as_uri())
    if fmt != 'png':
        page.evaluate('''() => {
            const random=crypto.getRandomValues.bind(crypto);
            crypto.getRandomValues=a=>{
                if (a instanceof Uint32Array && a.length===1) {a[0]=258705;return a;}
                return random(a);
            };
        }''')
        if fmt == 'jpg':
            count = 40
    page.locator('#exportButton').click()
    dialog = page.locator('#entropy-export')
    dialog.get_by_role('button',name='100 random 4K PNGs').click()
    for label,value in [('width','3840'),('height','2160'),('count','100'),('mode','random'),('format','png')]:
        assert dialog.locator(f'[name="{label}"]').input_value()==value
    if shuffle:
        dialog.get_by_label('Shuffle worlds before repeating').check()
        dialog.locator('[name=batchSeed]').fill('258705')
    if not large:
        page.evaluate('''() => {
            window.showSaveFilePicker = async () => { throw new DOMException('Canceled','AbortError'); };
        }''')
        dialog.get_by_role('button',name='Export',exact=True).click()
        dialog.get_by_text('Export canceled.',exact=True).wait_for()
        assert dialog.get_by_role('button',name='Export',exact=True).is_enabled()
    for label,value in [('Width (px)',size[0]),('Height (px)',size[1]),('Image count',count)]:
        dialog.get_by_label(label,exact=True).fill(str(value))
    dialog.get_by_label('Batch mode').select_option('random')
    assert dialog.get_by_label('Variation strength (%)').is_hidden()
    if fmt != 'png':
        dialog.locator('[name=format]').select_option(fmt)
        dialog.locator('[name=smaller]').set_checked(fmt=='webp')
    page.wait_for_function('document.querySelector("[data-estimate]").dataset.bytes',timeout=120000)
    estimate = int(dialog.locator('[data-estimate]').get_attribute('data-bytes'))
    if large:
        page.on('console', lambda message: print(message.text, flush=True) if message.text.startswith('Batch progress') else None)
        page.evaluate("""() => {
            const output=document.querySelector('#entropy-export output');
            let logged=0;
            new MutationObserver(()=>{
                const n=parseInt(output.textContent,10);
                if(n>logged && (n===1 || n%10===0)){console.log('Batch progress',n);logged=n;}
            }).observe(output,{childList:true});
        }""")
        # Replace only the interactive OS picker. Chromium writes a real file on disk.
        page.evaluate("""() => {window.showSaveFilePicker=async () => {
            const dir=await navigator.storage.getDirectory();
            window.testZip=await dir.getFileHandle('render.zip',{create:true});
            return testZip;
        }}""")
    with page.expect_download(timeout=3600000) as export:
        dialog.get_by_role('button',name='Export',exact=True).click()
        if large:
            page.wait_for_function("""() => {
                const text=document.querySelector('#entropy-export output').textContent;
                if(text==='ZIP saved.') return true;
                if(text && !text.includes(' / ')) throw Error(text);
                return false;
            }""",timeout=3600000)
            page.evaluate("""async () => { const a=document.createElement('a');
                a.href=URL.createObjectURL(await testZip.getFile());a.download='render.zip';a.click(); }""")
    with zipfile.ZipFile(export.value.path()) as archive:
        manifest=json.loads(archive.read('manifest.json'))
        if shuffle:
            order=[item['project']['generator'] for item in manifest['images']]
            available=page.evaluate('EntropyGenerators.filter(g=>!g.retired).map(g=>g.id)')
            assert manifest['shuffleWorlds'] is True
            assert set(order[:len(available)])==set(available)
            assert len(set(order[len(available):]))==count-len(available)
            assert all(a!=b for a,b in zip(order,order[1:]))
        assert manifest['format']==fmt
        assert manifest.get('quality')=={'jpg':1,'webp':.9,'png':None}[fmt]
        actual = export.value.path().stat().st_size
        print(f'Estimate {estimate} bytes, actual {actual}, error {(estimate/actual - 1):+.1%}')
        assert len(manifest['images'])==count and len(archive.namelist())==count+1
        digests=set()
        for item in manifest['images']:
            data=archive.read(item['file'])
            with Image.open(BytesIO(data)) as img:
                assert img.format==expected_format and img.size==size
                if shuffle: img.load()
                else: img.verify()
            digests.add(hashlib.sha256(data).digest())
        assert len(digests)==count
        for key in ('generator','palette','seed'):
            assert len({i['project'][key] for i in manifest['images']})>1
        print(f'PASS {count} unique {size} {expected_format} images, {len({i["project"]["generator"] for i in manifest["images"]})} worlds, {export.value.path().stat().st_size} ZIP bytes')
    browser.close()
