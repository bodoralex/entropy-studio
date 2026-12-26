"""Interactive Random and Evolution skip real flat images without changing the saved project."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

url=(Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri()
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox']) as browser:
        page=browser.new_page(offline=True,viewport={'width':960,'height':900})
        page.goto(url)
        make="""flat=>{
          let state=StudioModel.create('silk');
          if(flat)state=StudioModel.setCustomColors(state,Array(5).fill('#000000'));
          for(const k of ['generator','palette','seed',...StudioModel.colorLocks,...Object.keys(state.params)])
            state=StudioModel.toggleLock(state,k);
          return state;
        }"""
        def import_state(flat):
            state=page.evaluate(make,flat)
            page.locator('#file').set_input_files({'name':'test.entropy','mimeType':'application/json','buffer':json.dumps(state).encode()})
            expect(page.locator('#notice')).to_contain_text('Project opened')
            page.wait_for_function('s=>StudioAutosave.read(localStorage)?.project.palette===s.palette',arg=state)
            return state
        stored=lambda:page.evaluate('StudioAutosave.read(localStorage).project')
        flat=import_state(True)
        expect(page.get_by_role('checkbox',name='Skip flat previews')).not_to_be_checked()
        page.get_by_role('checkbox',name='Skip flat previews').check()
        page.locator('#random').press('Enter')
        expect(page.locator('#notice')).to_contain_text('No detailed result in 4 attempts')
        assert stored()==flat
        # The filter does not block explicit manual draws when disabled.
        page.get_by_role('checkbox',name='Skip flat previews').uncheck()
        page.locator('#random').click()
        page.wait_for_function('StudioAutosave.read(localStorage).project.sequence===1')
        # Real detailed artwork with the same locks is accepted on attempt one.
        detailed=import_state(False)
        page.get_by_role('checkbox',name='Skip flat previews').check()
        expected=page.evaluate('s=>StudioModel.randomize(s,"all",1)',detailed)
        page.locator('#random').click()
        expect(page.locator('#notice')).to_contain_text('Accepted after 1 of 4 attempts')
        page.wait_for_function('s=>StudioAutosave.read(localStorage).project.sequence===s.sequence',arg=expected)
        assert stored()==expected
        page.locator('#undo').click()
        page.wait_for_function('StudioAutosave.read(localStorage).project.sequence===0')
        assert stored()==detailed
        # The retry count is observable with actual detailed and flat renderer output.
        page.evaluate("""() => {
          const g=EntropyGenerators.find(x=>x.id==='silk'),render=g.render;
          window.filterSamples=0;
          g.render=function(ctx,w,h,params,seed,colors){
            if(w===160 && h===90 && ++window.filterSamples<=2) {
              render(ctx,w,h,params,seed,Array(5).fill('#000000'));
            } else render(ctx,w,h,params,seed,colors);
          };
        }""")
        expected=page.evaluate('s=>StudioModel.randomize({...s,sequence:2},"all",1)',detailed)
        page.locator('#random').click()
        expect(page.locator('#notice')).to_contain_text('Accepted after 3 of 4 attempts')
        page.wait_for_function('StudioAutosave.read(localStorage).project.sequence===3')
        assert stored()==expected and page.evaluate('window.filterSamples')==3
        # Evolution uses the same filter but retains the original generation on zero matches.
        flat=import_state(True)
        page.get_by_role('button',name='Evolution',exact=True).click()
        lab=page.get_by_role('dialog',name='Evolution lab')
        lab.get_by_label('Population').select_option('4')
        lab.get_by_role('checkbox',name='Skip flat previews').check()
        lab.get_by_role('button',name='Next generation').click()
        expect(lab.locator('.lab-status')).to_contain_text('No detailed children in 16 attempts')
        expect(lab.get_by_role('heading',name='Generation 01')).to_be_visible()
        expect(lab.locator('.lab-card')).to_have_count(6)
        lab.get_by_role('button',name='Close').click()
        lab.wait_for(state='detached')
        import_state(False)
        page.get_by_role('button',name='Evolution',exact=True).click()
        lab=page.get_by_role('dialog',name='Evolution lab')
        lab.get_by_label('Population').select_option('4')
        lab.get_by_role('checkbox',name='Skip flat previews').check()
        lab.get_by_role('button',name='Next generation').click()
        expect(lab.locator('.lab-status')).to_have_text('4 of 4 children accepted · 0 skipped in 4 attempts.')
        expect(lab.locator('.lab-card')).to_have_count(4)
        expect(lab.get_by_role('heading',name='Generation 02')).to_be_visible()
        lab.get_by_role('button',name='Close').click()
        lab.wait_for(state='detached')
        page.set_viewport_size({'width':360,'height':800})
        expect(page.get_by_role('checkbox',name='Skip flat previews')).to_be_visible()
        print('PASS Random: 4 rejects, default-off, first/third attempt, exact undo and locks; Evolution: 16 rejects, 4 accepted; 360 px')
