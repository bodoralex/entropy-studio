"""One drag, one undo. Touch and keyboard access at both narrow breakpoints."""
from pathlib import Path
import json,os
from playwright.sync_api import sync_playwright,expect
url=(Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':1366,'height':900})
    p.context.set_offline(True)
    p.goto(url)
    slider=p.locator('#param-threads')
    def matches():
        p.wait_for_function("""()=>{
          const c=document.querySelector('#art'),tmp=document.createElement('canvas');
          tmp.width=c.width;tmp.height=c.height;
          const s=StudioModel.create('silk');
          s.params.threads=document.querySelector('#param-threads').valueAsNumber;
          EntropyGenerators.find(g=>g.id==='silk').render(tmp.getContext('2d'),tmp.width,tmp.height,s.params,s.seed,StudioModel.colors(s));
          return tmp.toDataURL()===c.toDataURL();
        }""",polling=250,timeout=20000)
    matches()
    start=slider.input_value()
    box=slider.bounding_box()
    def move(frac):
        p.mouse.move(box['x']+box['width']*frac,box['y']+box['height']/2,steps=6)
    move(.56)
    p.mouse.down()
    move(.2)
    assert slider.input_value()!=start
    matches()
    move(.85)
    p.mouse.up()
    final=slider.input_value()
    assert final!=start
    matches()
    p.locator('#undo').click()
    expect(slider).to_have_value(start)
    expect(p.locator('#undo')).to_be_disabled()
    matches()
    p.locator('#redo').click()
    expect(slider).to_have_value(final)
    matches()
    p.close()
    print('PASS drag preview, one undo, redo and exact pixel comparisons',flush=True)
    for width in [360,768]:
        p=browser.new_page(viewport={'width':width,'height':800},has_touch=True)
        p.context.set_offline(True)
        p.goto(url)
        p.locator('#scope').select_option('variation')
        expect(p.locator('#strengthValue')).to_have_text('20%')
        p.locator('#strength').press('Home')
        expect(p.locator('#strengthValue')).to_have_text('0.2%')
        p.locator('#strength').press('End')
        for action in ['tap','keyboard']:
            def activate(selector):
                item=p.locator(selector)
                item.scroll_into_view_if_needed()
                expect(item).to_be_in_viewport(ratio=.95)
                if action=='tap':item.tap()
                else:item.press('Enter')
            activate('#random')
            activate('#zoomIn')
            p.locator('#art').scroll_into_view_if_needed()
            expect(p.locator('#art')).to_be_in_viewport()
            with p.expect_download() as dl:
                activate('#saveFile')
            saved=json.loads(dl.value.path().read_text())
            assert saved['artwork']['sequence']==(1 if action=='tap' else 2)
            assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        print('PASS',width,'touch, keyboard, canvas, strength and saved projects',flush=True)
        p.close()
    browser.close()
