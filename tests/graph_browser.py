"""Canvas DAG integration tests, including pixel effects, graph import safety and 4K export."""
import json
import os
import struct
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
src=root/'src'
with tempfile.TemporaryDirectory() as td, sync_playwright() as pw:
    path=Path(td)/'graph.html'
    scripts=''.join(f'<script id="{name}">'+(src/f'{name}.js').read_text()+'</script>' for name in ['boot','fields','vectors','model','graph'])
    path.write_text('<!doctype html><meta charset="utf-8">'+scripts)
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':1360,'height':920})
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(path.as_uri())
    p.evaluate('window.current=StudioModel.create();openStudioGraph(current,s=>window.current=s);void 0')
    def button(txt): return p.get_by_role('button',name=txt,exact=True)
    def add(t):
        p.get_by_label('Csomópont típusa').select_option(t)
        button('Csomópont hozzáadása').click()
    def data():
        return p.evaluate("JSON.parse(localStorage.getItem('entropy.studio.graph.v1'))")
    def fingerprint():
        return p.locator('.g-preview canvas').evaluate('c=>c.toDataURL()')
    p.locator('.g-preview canvas').wait_for()
    fp=fingerprint()
    p.locator('button[data-id="2"]').click()
    p.get_by_label('Fényerő',exact=True).fill('0.4');p.get_by_label('Fényerő',exact=True).press('Enter')
    p.wait_for_function('previous=>document.querySelector(".g-preview canvas").toDataURL()!==previous',arg=fp)
    add('source');p.get_by_label('Seed',exact=True).fill('2345');p.get_by_label('Seed',exact=True).press('Enter')
    add('blend')
    button('Kapcsolás a kimenetre').click()
    add('luminance');add('mask')
    g=data()
    assert len(g['nodes'])==7
    assert next(n for n in g['nodes'] if n['type']=='output')['inputs']==[7]
    assert p.locator('.g-board svg path').count()==7
    previewMask=fingerprint()
    p.locator('button[data-id="6"]').click();p.get_by_label('Maszk megfordítása').check()
    p.wait_for_function('s=>document.querySelector(".g-preview canvas").toDataURL()!==s',arg=previewMask)
    p.locator('button[data-id="2"]').click()
    # Mask's luminance currently depends on node #5, whose second input is #1.
    # First connect blend's base to #2; then attempts to read #7 back into #2 must fail.
    p.locator('button[data-id="5"]').click()
    p.get_by_label('Alap · kép').select_option('2')
    p.locator('button[data-id="2"]').click()
    p.get_by_label('Forrás · kép').select_option('7')
    assert 'körkörös' in p.locator('.g-error').inner_text()
    assert next(n for n in data()['nodes'] if n['id']==2)['inputs']==[1]
    add('blur');assert len(data()['nodes'])==8
    button('Visszavonás').click();assert len(data()['nodes'])==7
    button('Újra').click();assert len(data()['nodes'])==8
    before=data()
    bad=dict(before);bad['nodes']=[dict(n) for n in before['nodes']];bad['nodes'][1]['inputs']=[999]
    p.locator('input[type=file]').set_input_files({'name':'test.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
    p.wait_for_function('document.querySelector(".g-error").textContent.includes("Sikertelen import")')
    assert data()==before
    p.locator('input[type=file]').set_input_files({'name':'ok.json','mimeType':'application/json','buffer':json.dumps(before).encode()})
    p.wait_for_function('!document.querySelector(".g-error").textContent')
    p.get_by_label('PNG mérete').select_option('3840')
    button('Kimenet exportálása PNG-be').click();button('Megszakítás').click()
    assert 'megszakítva' in p.locator('.g-error').inner_text()
    with p.expect_download(timeout=60000) as dl:button('Kimenet exportálása PNG-be').click()
    png=Path(dl.value.path()).read_bytes()
    assert png[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',png[16:24])==(3840,2160)
    button('Bezárás').click();p.locator('dialog').wait_for(state='detached')
    p.evaluate('openStudioGraph(current,s=>window.current=s);void 0')
    assert p.locator('.g-node').count()==8
    p.locator('.g-layers summary').click()
    button('Műhely képe új rétegen').click()
    top=p.locator('.g-layer-row').first
    top.get_by_label('Rétegmód').select_option('multiply')
    top.get_by_label('Fedettség (%)').fill('37')
    top.get_by_label('Fedettség (%)').press('Tab')
    top.get_by_label('Látható').uncheck()
    node=next(n for n in data()['nodes'] if n['id']==next(n for n in data()['nodes'] if n['type']=='output')['inputs'][0])
    assert node['mode']=='multiply' and node['opacity']==.37 and not node['enabled']
    top.get_by_label('Réteg lejjebb').click()
    assert data()['nodes']!=g['nodes']
    assert not errors,errors
    print('PASS graph typed ports/cycles, grade/mask pixel effects, generator editing, undo/redo, validation/round-trip, persisted reopening, cancel, 3840 × 2160 output.')
    browser.close()
