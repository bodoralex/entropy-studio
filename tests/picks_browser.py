"""Offline Random history and Quick Picks regression on the standalone HTML."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright,expect

key='entropy.studio.picks.v1'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    p=browser.new_page(viewport={'width':1366,'height':900})
    p.context.set_offline(True)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
    p.set_default_timeout(12000)
    def doc():
        with p.expect_download() as dl:
            p.locator('#saveFile').click()
        return json.loads(dl.value.path().read_text())
    def data():
        return p.evaluate('k=>JSON.parse(localStorage.getItem(k)).items',key)
    def matches(state):
        p.wait_for_function("""s=>{
          const c=document.querySelector('#art'),tmp=document.createElement('canvas');
          tmp.width=c.width;tmp.height=c.height;
          EntropyGenerators.find(g=>g.id===s.generator).render(tmp.getContext('2d'),c.width,c.height,s.params,s.seed,StudioModel.colors(s));
          return tmp.toDataURL()===c.toDataURL()
        }""",arg=state,polling=200)
    summary=p.locator('#picks summary')
    cards=p.locator('.pick-strip article')
    p.get_by_label('Visual world lock').click()
    p.locator('#random').click()
    summary.press('Enter')
    first=doc()['artwork']
    matches(first)
    cards.first.get_by_text('Pin',exact=True).click()
    p.evaluate("()=>{for(let i=0;i<24;i++)document.querySelector('#random').click()}")
    expect(cards).to_have_count(21)
    p.wait_for_function("k=>JSON.parse(localStorage.getItem(k))?.items.length===21",arg=key)
    recent=data()
    assert [r['state']['sequence'] for r in recent]==list(range(25,5,-1))+[1]
    assert recent[-1]['state']==first and recent[-1]['pinned']
    expect(p.locator('.pick-strip canvas[data-ready]')).to_have_count(21,timeout=40000)
    assert p.evaluate("""items=>items.every(({state:s},i)=>{
        const c=document.querySelectorAll('.pick-strip canvas')[i], tmp=document.createElement('canvas');
        tmp.width=c.width;tmp.height=c.height;
        EntropyGenerators.find(g=>g.id===s.generator).render(tmp.getContext('2d'),c.width,c.height,s.params,s.seed,StudioModel.colors(s));
        return c.width<=160 && c.height<=160 && tmp.toDataURL()===c.toDataURL()
    })""",recent)
    p.locator('#settingsButton').click()
    p.get_by_label('Canvas aspect ratio').select_option('1:1')
    p.get_by_role('button',name='Apply',exact=True).click()
    p.locator('#animationButton').click()
    duration=p.locator('[data-a="duration"]')
    duration.fill('7.5')
    duration.press('Tab')
    p.keyboard.press('Escape')
    before=doc()
    p.get_by_text('Jump to pinned').press('Enter')
    expect(cards.last.locator('button').first).to_be_focused()
    cards.last.locator('button').first.click()
    restored=doc()
    assert restored['artwork']==first
    assert restored['animation']==before['animation'] and restored['animation']['duration']==7.5
    assert restored['graph']==before['graph']
    expect(p.locator('#dimensions')).to_contain_text('16:9')
    matches(first)
    p.locator('#undo').click()
    assert doc()==before
    expect(p.locator('#dimensions')).to_contain_text('1:1')
    p.locator('#redo').click()
    assert doc()['artwork']==first and data()==recent
    p.reload()
    summary.click()
    expect(cards).to_have_count(21)
    cards.last.get_by_text('Save',exact=True).click()
    p.get_by_role('button',name='Save to gallery',exact=True).click()
    p.get_by_role('button',name='Close',exact=True).click()
    cards.last.get_by_text('×',exact=True).click()
    expect(cards).to_have_count(20)
    assert p.evaluate("JSON.parse(localStorage.getItem('entropy.studio.gallery.v1'))[0].state")==first
    p.get_by_label('Randomize unlocked palette colors').click()
    p.locator('#advanced').click()
    p.locator('#param-threads-randomize').click()
    p.wait_for_timeout(350)
    assert data()[0]['state']==doc()['artwork'] and data()!=recent
    stored=data()
    p.locator('#exportButton').click()
    d=p.locator('#entropy-export')
    for name,value in [('width','160'),('height','90'),('count','3')]:
        d.locator(f'[name={name}]').fill(value)
    with p.expect_download():
        d.locator('[type=submit]').click()
    p.keyboard.press('Escape')
    assert data()==stored
    p.evaluate("()=>{for(let i=0;i<11;i++)document.querySelector('.pick-strip [aria-pressed=false]').click()}")
    expect(p.locator('.pick-strip [aria-pressed=true]')).to_have_count(10)
    p.wait_for_timeout(350)
    p.evaluate('''k=>{
      const set=Storage.prototype.setItem;
      Storage.prototype.setItem=function(name,value){
        if(name===k)throw new DOMException('Full','QuotaExceededError');
        return set.call(this,name,value);
      };
    }''',key)
    p.locator('#random').click()
    expect(p.locator('#picks small')).to_contain_text('Could not save')
    p.reload()
    p.evaluate("k=>localStorage.setItem(k,'bad')",key)
    p.reload()
    p.locator('#random').click()
    summary.click()
    expect(cards).to_have_count(1)
    expect(p.locator('#picks small')).to_contain_text('unavailable')
    assert p.evaluate('k=>localStorage.getItem(k)',key)=='bad'
    p.set_viewport_size({'width':360,'height':760})
    assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
    assert not errors,errors
    print('PASS 25 draws, 21 pixel matches, restore, undo/redo, aspect, reload, gallery, batch isolation, pins, damaged storage, mobile')
    browser.close()
