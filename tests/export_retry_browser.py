"""Cancel halfway, verify rollback and retry the original random sequence."""
import json
import os
from pathlib import Path
import zipfile

from playwright.sync_api import sync_playwright

html = Path(__file__).resolve().parents[1] / 'Entropy-Studio.html'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    page = browser.new_page(accept_downloads=True)
    page.route('http://localhost/studio', lambda route: route.fulfill(path=html,content_type='text/html'))
    page.goto('http://localhost/studio')
    downloads, errors = [], []
    page.on('download', lambda item: downloads.append(item))
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.evaluate("""async () => {
      const dir=await navigator.storage.getDirectory();
      window.dest=await dir.getFileHandle('target.zip',{create:true});
      const w=await dest.createWritable();
      await w.write('keep existing file');
      await w.close();
      window.showSaveFilePicker=async()=>dest;
      const send=Worker.prototype.postMessage;
      Worker.prototype.postMessage=function(msg,...args){
        if(msg.mime && window.recording) window.plan.push(msg);
        return send.call(this,msg,...args);
      };
    }""")
    for disk in (False, True):
        page.evaluate("""() => openStudioExport(StudioModel.toggleLock(StudioModel.create('silk'),'generator'))""")
        dialog = page.locator('#entropy-export')
        for field,value in [('width',3000 if disk else 256),('height',1650 if disk else 144),('count',10)]:
            dialog.locator(f'[name={field}]').fill(str(value))
        dialog.locator('[name=format]').select_option('jpg')
        dialog.locator('[name=smaller]').check()
        dialog.locator('[name=mode]').select_option('random')
        page.evaluate("""() => {
          const d=document.getElementById('entropy-export'), out=d.querySelector('output');
          window.plan=[];
          window.recording=false;
          d.querySelector('form').addEventListener('submit',()=>{window.recording=true;},{capture:true});
          const observer=new MutationObserver(()=>{
            if(!out.textContent.startsWith('6 / 10'))return;
            observer.disconnect();
            window.progressText=d.querySelector('[data-estimate]').innerText;
            d.querySelector('[data-stop]').click();
          });
          observer.observe(out,{childList:true});
        }""")
        n=len(downloads)
        submit=dialog.locator('[type=submit]')
        submit.click()
        dialog.get_by_text('Export canceled.',exact=True).wait_for(timeout=90000)
        assert submit.is_enabled() and dialog.locator('[data-stop]').is_hidden()
        assert '5 of 10' in dialog.locator('[data-estimate]').inner_text()
        assert all(label in page.evaluate('progressText') for label in ('so far','total','5 / 10 complete','Last','Avg','remaining'))
        assert len(downloads)==n
        assert page.evaluate('async () => (await dest.getFile()).text()')=='keep existing file'
        plan=page.evaluate('plan.slice(0,5)')
        assert len(plan)==5
        with page.expect_download(timeout=120000) as download:
            submit.click()
            if disk:
                dialog.get_by_text('ZIP saved.',exact=True).wait_for(timeout=120000)
                page.evaluate("""async () => {
                  const a=document.createElement('a');
                  a.href=URL.createObjectURL(await dest.getFile());a.download='target.zip';a.click();
                }""")
        with zipfile.ZipFile(download.value.path()) as archive:
            assert archive.testzip() is None
            m=json.loads(archive.read('manifest.json'))
            assert len(m['images'])==10 and m['quality']==.9
            for sample,item in zip(plan,m['images']):
                p=item['project']
                assert p['generator']==sample['id']=='silk'
                assert p['seed']==sample['seed'] and p['params']==sample['params']
                assert page.evaluate('p=>StudioModel.colors(p)',p)==sample['colors']
        print('PASS', 'disk' if disk else 'memory', 'cancel at 5/10, retry with matching projects and valid ZIP')
        dialog.locator('.ex-close').click()
        dialog.wait_for(state='detached')
    # Failure while discarding must never display a successful rollback.
    page.evaluate("""() => {
      window.showSaveFilePicker=async()=>({createWritable:async()=>({
        write:async()=>{throw Error('Disk write failed');},
        abort:async()=>{throw Error('Discard failed');}
      })});
      openStudioExport(StudioModel.toggleLock(StudioModel.create('silk'),'generator'));
    }""")
    dialog.locator('[name=width]').fill('512')
    dialog.locator('[name=height]').fill('256')
    dialog.locator('[name=count]').fill('400')
    dialog.locator('[name=mode]').select_option('random')
    n=len(downloads)
    dialog.locator('[type=submit]').click()
    dialog.get_by_text('Check the destination file',exact=True).wait_for()
    assert dialog.locator('output').inner_text()=='Disk write failed'
    assert dialog.locator('[type=submit]').is_enabled() and len(downloads)==n
    print('PASS write failure plus failed cleanup warns about the destination')
    assert not errors,errors
    browser.close()
