"""Offline batch replay and actual reload recovery. ENTROPY_RESUME_4K=1 runs 100 4K PNGs."""
import hashlib
import io
import json
import os
from pathlib import Path
import tempfile
import zipfile

from PIL import Image
from playwright.sync_api import sync_playwright, expect

html=Path(__file__).resolve().parents[1]/'Entropy-Studio.html'
large=os.getenv('ENTROPY_RESUME_4K')=='1'
n=100 if large else 10
w,h=(3840,2160) if large else (256,144)
with tempfile.TemporaryDirectory() as profile, sync_playwright() as pw:
    browser=pw.chromium.launch_persistent_context(profile,executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page()
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    if large:
        page.route('http://localhost/studio',lambda r:r.fulfill(path=html,content_type='text/html'))
        url='http://localhost/studio'
    else:
        page.context.set_offline(True)
        url=html.as_uri()
    page.add_init_script("""(() => {
      window.showSaveFilePicker=async()=>{
        const dir=await navigator.storage.getDirectory();
        window.fileHandle=await dir.getFileHandle('result.zip',{create:true});
        return fileHandle;
      };
      window.restored=new Set();
      window.rendered=new Set();
      window.addEventListener('DOMContentLoaded',()=>{
        new MutationObserver(()=>{
          const text=document.querySelector('#entropy-export output')?.textContent || '';
          if(!text.includes(' / '))return;
          const i=parseInt(text,10);
          if(text.includes('Restoring'))restored.add(i);
          if(text.includes('Rendering')&&!rendered.has(i)){
            rendered.add(i);
            if(i%10===0)console.log('Frame '+i);
            if(window.restartAt===i)location.reload();
            if(window.pauseAt===i)document.querySelector('[data-stop]').click();
          }
        }).observe(document.body,{subtree:true,childList:true});
      });
    })()""")
    page.on('console',lambda m:print(m.text,flush=True) if m.text.startswith('Frame ') else None)
    page.goto(url)
    print('Storage',page.evaluate('navigator.storage.estimate()'),flush=True)
    d=page.locator('#entropy-export')
    submit=d.locator('[type=submit]')
    def field(name):
        return d.locator(f'[name={name}]')
    def configure(mode='random'):
        d.locator('[data-random-4k]').click()
        field('count').fill(str(n))
        field('width').fill(str(w))
        field('height').fill(str(h))
        field('mode').select_option(mode)
        field('batchSeed').fill('258705' if large else '0')
    def collect(button):
        with page.expect_download(timeout=1800000) as dl:
            button.click()
            if large:
                page.wait_for_function("""()=>{
                  const text=document.querySelector('#entropy-export output').textContent;
                  if(text==='ZIP saved.')return true;
                  if(text && !text.includes(' / '))throw Error(text);
                  return false;
                }""",timeout=1800000)
                page.evaluate("""async()=>{
                  const a=document.createElement('a');
                  a.href=URL.createObjectURL(await fileHandle.getFile());
                  a.download='result.zip';a.click();
                }""")
        digests=[]
        with zipfile.ZipFile(dl.value.path()) as archive:
            manifest=json.loads(archive.read('manifest.json'))
            assert len(manifest['images'])==n
            for record in manifest['images']:
                data=archive.read(record['file'])
                with Image.open(io.BytesIO(data)) as img:
                    assert img.format=='PNG' and img.size==(w,h)
                    digests.append(hashlib.sha256(img.tobytes()).hexdigest())
        print('ZIP',dl.value.path().stat().st_size,'bytes',len(set(digests)),'distinct images',flush=True)
        assert len(set(digests))==n
        dl.value.delete()
        return manifest,digests
    page.locator('#exportButton').click()
    configure()
    if not large:
        reference=collect(submit)
        assert reference[0]['batchSeed']==0
        assert collect(submit)==reference
        configure('variations')
        variations=collect(submit)
        assert collect(submit)==variations and variations!=reference
        configure()
    field('recover').check()
    if large:
        d.locator('summary').click()
        field('recipeName').fill('Random series')
        d.locator('[data-recipe=save]').click()
        d.locator('.ex-close').click()
        if os.getenv('ENTROPY_POOL_4K')=='1':
            worlds=['truchet-arcs','division-print','sunflower-disc']
            page.locator('#worldPool').click()
            pool=page.locator('#poolPicker')
            pool.locator('[data-clear]').click()
            for world in worlds:
                pool.locator(f'input[value="{world}"]').check()
            pool.locator('[data-kind=palettes]').click()
            pool.locator('[data-clear]').click()
            pool.locator('input[value=abyss]').check()
            pool.locator('[data-apply]').click()
        page.get_by_label('Color palette lock').click()
        page.locator('#quickExport').click()
        expect(field('count')).to_have_value('100')
        expect(field('batchSeed')).to_have_value('')
        expect(field('recover')).to_be_checked()
        field('batchSeed').fill('258705')
        expect(d.locator('[data-estimate] strong')).to_contain_text('Estimated ZIP',timeout=30000)
    page.evaluate('rendered.clear();window.restartAt=2')
    with page.expect_navigation(timeout=90000):
        submit.click()
    page.locator('#exportButton').click()
    resume=d.get_by_role('button',name=f'Resume 1 / {n}',exact=True)
    expect(resume).to_be_visible(timeout=10000)
    print('Reloaded after first image',flush=True)
    result=collect(resume)
    assert page.evaluate('Array.from(restored)')==[1]
    assert page.evaluate('Array.from(rendered)')==list(range(2,n+1))
    page.wait_for_function('async ()=>(await StudioBatchCache.list()).length===0')
    if large:
        manifest=result[0]
        assert manifest['source']['locks']['palette'] and manifest['mode']=='random'
        assert manifest['batchSeed']==258705 and manifest['format']=='png'
        assert all(r['project']['palette']==manifest['source']['palette'] for r in manifest['images'])
        if os.getenv('ENTROPY_POOL_4K')=='1':
            assert {r['project']['generator'] for r in manifest['images']}==set(worlds)
            assert manifest['source']['palette'] not in manifest['pool']['palettes']
            print('PASS three selected worlds and a locked palette outside the pool')
        print('PASS 100-image recipe with a newly applied palette lock')
    else:
        assert result==reference
        page.evaluate("""()=>{
          rendered.clear();window.pauseAt=4;
          const original=StudioBatchCache;
          window.StudioBatchCache={...original,append(...args){
            if(args[0].done===2) throw new DOMException('Full','QuotaExceededError');
            return original.append(...args);
          }};
        }""")
        # A new dialog uses the storage adapter with a simulated quota failure.
        d.locator('.ex-close').click()
        page.locator('#exportButton').click()
        configure()
        field('recover').check()
        submit.click()
        expect(d.locator('output')).to_have_text('Batch paused.')
        resume=d.get_by_role('button',name='Resume 2 / 10',exact=True)
        expect(resume).to_be_visible()
        expect(d.locator('[data-saved] small')).to_contain_text('Remaining 3–10')
        page.evaluate("""async()=>{
          const [plan]=await StudioBatchCache.list();
          window.pauseAt=null;
          StudioBatchCache.exclusive(plan.id,()=>new Promise(resolve=>window.release=resolve));
        }""")
        page.wait_for_function('!!window.release')
        resume.click()
        expect(d.locator('output')).to_contain_text('another tab')
        page.evaluate('release()')
        assert collect(resume)==reference
        expect(d.locator('[data-saved]')).to_be_hidden()
        page.evaluate('rendered.clear();window.pauseAt=2')
        submit.click()
        expect(d.locator('output')).to_have_text('Batch paused.')
        resume=d.get_by_role('button',name='Resume 1 / 10',exact=True)
        expect(resume).to_be_visible()
        page.evaluate("""async()=>{
          const [plan]=await StudioBatchCache.list();
          const item=await StudioBatchCache.read(plan.id,0);
          item.crc ^= 1;
          await new Promise((resolve,reject)=>{
            const req=indexedDB.open('entropy.studio.batches.v1');
            req.onsuccess=()=>{
              const tx=req.result.transaction('images','readwrite');
              tx.objectStore('images').put(item,[plan.id,0]);
              tx.oncomplete=()=>{req.result.close();resolve()};
              tx.onabort=()=>reject(tx.error);
            };
          });
        }""")
        resume.click()
        expect(d.locator('output')).to_contain_text('checksum')
        page.once('dialog',lambda msg: msg.accept())
        d.get_by_role('button',name='Discard',exact=True).click()
        expect(d.locator('[data-saved]')).to_be_hidden()
        assert page.evaluate('StudioBatchCache.list()')==[]
        print('PASS pause, storage quota fallback, exclusive lock, CRC rejection and discard')
    assert not errors,errors
    print('PASS reload with cached item 1, remaining images rendered once, cache removed')
    browser.close()
