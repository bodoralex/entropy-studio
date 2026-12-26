"""Check the desktop collection. Set ENTROPY_WALLPAPERS_4K to save the real PNG export."""
import hashlib
from io import BytesIO
import json
import os
from pathlib import Path
from zipfile import ZipFile

from PIL import Image
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
output = os.getenv('ENTROPY_WALLPAPERS_4K')
width, height = (3840,2160) if output else (640,360)
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        p = browser.new_page(offline=True, viewport=dict(width=1366, height=768))
        errors=[]
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto((root/'Entropy-Studio.html').as_uri())
        d = p.get_by_role('dialog', name='Preset browser')
        p.locator('#wallpapers').press('Enter')
        expect(d.get_by_role('status')).to_have_text('12 presets')
        expect(d.locator('canvas')).to_have_count(12)
        items=d.locator('canvas').evaluate_all('nodes=>nodes.map(c=>c.thumbProject)')
        assert len({s['generator'] for s in items})==len({s['palette'] for s in items})==12
        if os.getenv('ENTROPY_WALLPAPER_SCREEN'):
            p.wait_for_function("""()=>[...document.querySelectorAll('.preset-browser canvas')].every(c=>
              c.getContext('2d').getImageData(32,32,1,1).data[3]>0)""",timeout=6000)
            p.screenshot(path=os.environ['ENTROPY_WALLPAPER_SCREEN'])
        query=d.get_by_role('searchbox')
        query.fill('redline')
        query.press('Enter')
        expect(d).to_have_count(0)
        expect(p.locator('#wallpapers')).to_be_focused()
        p.wait_for_function('StudioAutosave.read(localStorage)?.project.palette==="study-pulse-red"')
        assert p.evaluate('StudioAutosave.read(localStorage).project')==next(s for s in items if s['generator']=='silk')
        p.get_by_label('Visual world lock').click()
        p.locator('#wallpapers').click()
        expect(d.get_by_role('status')).to_have_text('1 preset')
        p.keyboard.press('Escape')
        with p.expect_download(timeout=180000) as event:
            p.evaluate("""async ([width,height])=>{
              const m=StudioModel,io=StudioExportTools,worker=io.getWorker(),zip=new io.Zip();
              const signal=new AbortController().signal;
              const presets=EntropyGenerators.filter(g=>!g.retired).flatMap(g=>m.presets(g.id)).filter(p=>p.collection==='Wallpapers');
              const entries=[];
              try {
                for(const {name,state} of presets){
                  const image=await io.renderImage(worker,state,width,height,'image/png',false,signal,()=>{},1);
                  const text=m.serialize(state);
                  if(m.serialize(StudioProjectFile.parse(text).project)!==text)throw Error('Project mismatch');
                  await zip.add(name+'.png',image,signal);
                  await zip.add('Projects/'+name+'.entropy',new Blob([text]),signal);
                  entries.push({name,project:state});
                }
                await zip.add('manifest.json',new Blob([JSON.stringify({width,height,entries},null,2)]),signal);
                const a=document.createElement('a');
                a.href=URL.createObjectURL(zip.finish());a.download='Wallpapers.zip';a.click();
              } finally {worker?.terminate();}
            }""",[width,height])
        with ZipFile(event.value.path()) as z:
            assert len(z.namelist())==25 and z.testzip() is None
            manifest=json.loads(z.read('manifest.json'))
            assert [e['project'] for e in manifest['entries']]==items
            results=set()
            for item in manifest['entries']:
                name=item['name']
                assert json.loads(z.read('Projects/'+name+'.entropy'))==item['project']
                image=z.read(name+'.png')
                with Image.open(BytesIO(image)) as im:
                    assert im.size==(width,height) and im.format=='PNG'
                    im.load()
                    assert max(hi-lo for lo,hi in im.getextrema()[:3])>50
                results.add(hashlib.sha256(image).hexdigest())
            assert len(results)==12
        if output:
            event.value.save_as(output)
        assert not errors,errors
        print('PASS 12 distinct',width,'×',height,'PNGs, 12 editable projects, manifest, ZIP integrity, preset filter, keyboard, world lock')
