"""Exercise the multi-stop editor and brightness center in the offline HTML."""
import base64
from io import BytesIO
import os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright, expect

url=(Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri()
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']) as browser:
        page=browser.new_page(offline=True,viewport={'width':768,'height':900})
        page.goto(url)
        initial_colors=page.evaluate("StudioModel.colors(StudioModel.create('silk'))")
        page.locator('#color').click()
        dialog=page.get_by_role('dialog',name='Color lab')
        dialog.get_by_text('Edit, import or export a palette').click()
        dialog.get_by_role('button',name='Color 2 lock',exact=True).press('Space')
        editor=dialog.locator('.lab-gradient')
        editor.locator('summary').press('Enter')
        rows=editor.locator('.lab-gradient-row')
        expect(rows).to_have_count(5)
        expect(rows.first.locator('input[type=number]')).to_be_disabled()
        expect(rows.last.locator('button')).to_be_disabled()
        start=rows.first.locator('input[type=color]')
        start.fill('#000000')
        rows.last.locator('input[type=color]').fill('#ffffff')
        # Make two stops red and blue, move to the same 50% position.
        first=rows.nth(1)
        first.locator('input[type=color]').fill('#ff0000')
        first.locator('input[type=number]').fill('50')
        first.locator('input[type=number]').press('Enter')
        rows.nth(2).locator('input[type=color]').fill('#0000ff')
        ramp=editor.get_by_role('img',name='OKLab gradient preview')
        pixels=Image.open(BytesIO(base64.b64decode(ramp.evaluate("c=>c.toDataURL().split(',')[1]")))).convert('RGB')
        assert pixels.getpixel((0,0))==(0,0,0)
        assert pixels.getpixel((200,0))==(0,0,255)
        assert pixels.getpixel((400,0))==(255,255,255)
        # Reordering twice preserves the tie order at 50%.
        move=rows.nth(1).locator('input[type=number]')
        move.fill('90')
        move.press('Enter')
        rows.nth(3).locator('input[type=number]').fill('50')
        rows.nth(3).locator('input[type=number]').press('Enter')
        assert ramp.evaluate("c=>Array.from(c.getContext('2d').getImageData(200,0,1,1).data)") == [0,0,255,255]
        editor.get_by_role('button',name='Add stop').press('Enter')
        expect(rows).to_have_count(6)
        editor.get_by_role('button',name='Remove stop 2',exact=True).press('Enter')
        expect(rows).to_have_count(5)
        for _ in range(11):
            editor.get_by_role('button',name='Add stop').click()
        expect(rows).to_have_count(16)
        expect(editor.get_by_role('button',name='Add stop')).to_be_disabled()
        editor.get_by_role('button',name='Reset from current palette').click()
        expect(rows).to_have_count(5)
        # Use a clearly different gradient on the unlocked swatches.
        rows.first.locator('input[type=color]').fill('#f000ff')
        rows.last.locator('input[type=color]').fill('#11ff00')
        old=dialog.locator('.lab-preview').evaluate('c=>c.toDataURL()')
        editor.get_by_role('button',name='Use gradient colors').press('Enter')
        page.wait_for_function('previous=>document.querySelector(".lab-preview")?.toDataURL()!==previous',arg=old)
        custom=dialog.locator('details').filter(has=page.get_by_text('Edit, import or export a palette',exact=True))
        pickers=custom.locator('input[type=color]')
        expect(pickers.nth(0)).to_have_value('#f000ff')
        expect(pickers.nth(1)).to_have_value(initial_colors[1])
        expect(pickers.nth(4)).to_have_value('#11ff00')
        # Verify the brightness center against actual preview pixels.
        tones=dialog.locator('details').filter(has=page.get_by_text('Preview tones',exact=True))
        tones.locator('summary').press('Enter')
        expect(tones.locator('output')).to_contain_text('Brightness center')
        calculated=page.evaluate("""() => {
          const c=document.querySelector('.lab-preview'), px=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
          const norm=v=>v/255<=.04045?v/255/12.92:((v/255+.055)/1.055)**2.4;
          let total=0,sx=0,sy=0;
          for(let index=0;index<px.length;index+=4){
            const w=(px[index+3]/255)*(.2126*norm(px[index])+.7152*norm(px[index+1])+.0722*norm(px[index+2]));
            const j=index/4;total+=w;
            sx+=w*(2*(j%c.width+.5)/c.width-1);
            sy+=w*(2*(Math.floor(j/c.width)+.5)/c.height-1);
          }
          function axis(v,n,p){return Math.abs(v)<.0005?'centered':(Math.abs(v)*100).toFixed(1)+'% '+(v<0?n:p);}
          return 'Brightness center · '+axis(sx/total,'left','right')+' · '+axis(sy/total,'up','down');
        }""")
        expect(tones.locator('output')).to_have_text(calculated)
        dialog.get_by_role('button',name='Apply palette').click()
        page.wait_for_function("StudioAutosave.read(localStorage).project.customColors?.[0]==='#f000ff'")
        saved=page.evaluate("StudioAutosave.read(localStorage).project")
        assert saved['customColors'][1]==initial_colors[1]
        assert saved['locks']['color-2']
        page.reload()
        assert page.evaluate("StudioAutosave.read(localStorage).project")==saved
        # The gradient editor remains keyboard-accessible at narrow widths.
        page.set_viewport_size({'width':360,'height':800})
        page.locator('#color').click()
        editor=page.locator('.lab-gradient')
        editor.locator('summary').press('Enter')
        expect(editor.get_by_role('button',name='Add stop')).to_be_visible()
        assert editor.evaluate('e=>e.scrollWidth<=e.clientWidth+1')
        print('PASS stable coincident gradient stops, add/remove/limit, locked swatches, brightness center, persistence, 360 px')
