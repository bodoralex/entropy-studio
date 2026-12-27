"""Fresh draws from a pre-upgrade file and one-step recovery in the offline editor."""
import json
import os
from pathlib import Path
import zipfile
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox']) as browser:
        p = browser.new_page(offline=True, accept_downloads=True, viewport={'width':1920, 'height':925})
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.goto((root/'Entropy-Studio.html').as_uri())
        legacy = p.evaluate("""() => StudioModel.validate({
            ...StudioModel.create('ikeda-knot'),rngVersion:3,seed:850713743,palette:'night-10',
            locks:{generator:true},params:{zoom:1.39,drive:.85,samples:38000,orbitDetail:0}
        })""")
        p.locator('#file').set_input_files({'name':'test.entropy','mimeType':'application/json','buffer':json.dumps(legacy).encode()})
        def saved(condition):
            p.wait_for_function('() => {const a=StudioAutosave.read(localStorage)?.project;return a && ('+condition+');}')
            return p.evaluate('StudioAutosave.read(localStorage).project')
        def check_canvas(state):
            p.wait_for_function("""a=>{
                const v=document.getElementById('art'),c=document.createElement('canvas');
                c.width=v.width;c.height=v.height;
                StudioModel.generator(a.generator,a.rngVersion).render(c.getContext('2d'),c.width,c.height,a.params,a.seed,StudioModel.colors(a));
                return c.toDataURL()===v.toDataURL();
            }""",arg=state)
        assert saved('a.rngVersion===3') == legacy
        check_canvas(legacy)
        back, random, upgrade = (p.locator('#'+k) for k in ['previousDraw','random','upgradeCatalog'])
        expect(upgrade).to_be_visible()
        assert back.evaluate("b=>b.nextElementSibling.id==='random' && b.getBoundingClientRect().right<=random.getBoundingClientRect().left")
        upgrade.click()
        manual = saved('a.rngVersion===6')
        assert manual['params']['orbitDetail']==100 and manual['params']['drive']==.85
        check_canvas(manual)
        occupancy = p.evaluate("""()=>{
          const c=document.getElementById('art'),ctx=c.getContext('2d'),w=c.width,h=c.height;
          const data=ctx.getImageData(0,0,w,h).data;
          let n=0;
          for(let i=0;i<data.length;i+=4) if(Math.abs(data[i]-data[0])>48)n++;
          return n/(w*h);
        }""")
        assert occupancy>.025,occupancy
        back.click()
        assert saved('a.rngVersion===3') == legacy
        random.click()
        first=saved('a.rngVersion===6')
        assert first['generator']=='ikeda-knot' and first['locks']['generator'] and 'lens' in first['params']
        back.click()
        assert saved('a.rngVersion===3') == legacy
        assert not p.locator('#picks').evaluate('d=>d.open')
        # A fresh Full random export upgrades its snapshot without editing the open file.
        p.locator('#exportButton').click()
        dialog=p.locator('#entropy-export')
        dialog.locator('[data-random-4k]').click()
        for name,value in [('count',2),('width',320),('height',180),('batchSeed',35)]:
            dialog.locator('[name='+name+']').fill(str(value))
        with p.expect_download(timeout=60000) as dl:
            dialog.locator('[type=submit]').click()
        with zipfile.ZipFile(dl.value.path()) as z:
            parts=json.loads(z.read('manifest.json'))['images']
            assert len(parts)==2
            for item in parts:
                s=item['project']
                assert s['generator']=='ikeda-knot' and s['rngVersion']==6 and s['params']['orbitDetail']==100
        if dialog.is_visible():
            p.keyboard.press('Escape')
        assert saved('a.rngVersion===3')==legacy
        world=p.locator('#world select')
        world.select_option('spiral-galaxy')
        saved("a.generator==='spiral-galaxy' && a.rngVersion===6")
        p.locator('#param-galaxies').press('End')
        expect(p.locator('#param-galaxies')).to_have_value('4')
        expect(p.locator('#param-zoom')).to_be_visible()
        world.select_option('quasicrystal')
        p.locator('#param-zoom').press('Home')
        p.locator('#param-facet').press('End')
        saved("a.generator==='quasicrystal' && a.params.zoom===.24 && a.params.facet===19")
        random.click()
        a=saved("a.generator==='quasicrystal' && a.sequence>0")
        random.click()
        saved('a.sequence>'+str(a['sequence']))
        p.reload()
        expect(back).to_be_enabled()
        back.click()
        assert saved('a.sequence==='+str(a['sequence']))==a
        assert not p.locator('#picks').evaluate('d=>d.open')
        assert not errors,errors
        print('PASS old Ikeda, new render, undo, locked batch, quick sliders and back after reload. Coverage',occupancy)
