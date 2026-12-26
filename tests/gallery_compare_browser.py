"""Compare two saved aspect ratios, split pixels and shared zoom in the shipped HTML."""
import os
from pathlib import Path
from playwright.sync_api import expect, sync_playwright


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), args=['--no-sandbox'])
    page = browser.new_page()
    page.goto((Path(__file__).resolve().parents[1] / 'Entropy-Studio.html').as_uri())
    page.locator('#gallery').click()
    compare = page.locator('summary').filter(has_text='Compare artworks')
    compare.press('Enter')
    expect(page.get_by_text('Save two artworks to compare them.')).to_be_visible()
    page.get_by_label('Artwork title', exact=True).fill('Landscape')
    page.get_by_role('button', name='Save to gallery').click()
    page.get_by_role('button', name='Close', exact=True).click()
    page.get_by_role('spinbutton', name='Seed', exact=True).fill('821')
    page.get_by_role('spinbutton', name='Seed', exact=True).press('Tab')
    page.locator('#settingsButton').click()
    page.get_by_label('Canvas aspect ratio').select_option('9:16')
    page.get_by_role('button', name='Apply', exact=True).click()
    page.locator('#gallery').click()
    page.get_by_label('Artwork title', exact=True).fill('Portrait')
    page.get_by_role('button', name='Save to gallery').click()
    compare.press('Enter')
    left, right = page.get_by_label('Left artwork'), page.get_by_label('Right artwork')
    left.select_option(label='Landscape')
    right.select_option(label='Portrait')
    split = page.get_by_label('Split position')
    zoom = page.get_by_label('Shared zoom')
    canvas = page.get_by_role('img', name='Comparison of Landscape and Portrait')
    expect(canvas).to_be_visible()
    stored = page.evaluate("JSON.parse(localStorage.getItem('entropy.studio.gallery.v1'))")
    assert [item['aspectRatio'] for item in stored] == [9/16, 16/9]
    assert stored[0]['state']['seed'] == 821

    # Compare every output pixel against each complete side at the same zoom.
    def check_halves():
        for key, name in [('End', 'leftPixels'), ('Home', 'rightPixels')]:
            split.press(key)
            canvas.evaluate("(c,name)=>window[name]=c.getContext('2d').getImageData(0,0,c.width,c.height).data", name)
        split.fill('50')
        assert canvas.evaluate("""c=>{
            const rgb=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
            return !rgb.some((v,i)=>v!==((i>>2)%c.width<c.width/2 ? leftPixels : rightPixels)[i]);
        }""")
    check_halves()
    assert canvas.evaluate("""c=>{
        const i=(c.width*200+180)*4;
        return Array.from(rightPixels.slice(i,i+3)).join() === '17,20,18'
            && Array.from(leftPixels.slice(i,i+3)).join() !== '17,20,18';
    }""")
    canvas.evaluate("()=>{window.originalLeft=leftPixels;window.originalRight=rightPixels}")
    zoom.press('End')
    expect(zoom).to_have_attribute('aria-valuetext','300%')
    check_halves()
    assert page.evaluate("leftPixels.some((v,i)=>v!==originalLeft[i]) && rightPixels.some((v,i)=>v!==originalRight[i])")
    page.locator('article').filter(has_text='Portrait').get_by_role('button',name='Delete').click()
    expect(page.locator('details canvas.lab-preview')).to_be_hidden()
    expect(page.get_by_text('Save two artworks to compare them.')).to_be_visible()

    # Pre-aspect-ratio entries use their historical 16:9 thumbnail framing.
    page.evaluate("""items=>{
        delete items[1].aspectRatio;
        localStorage.setItem('entropy.studio.gallery.v1', JSON.stringify(items));
    }""", stored)
    page.reload()
    page.locator('#gallery').click()
    compare.press('Enter')
    left.select_option(label='Landscape')
    split.press('End')
    expect(canvas).to_be_visible()
    assert canvas.evaluate("""c=>{
        const rgb=c.getContext('2d').getImageData(0,0,32,c.height).data;
        return rgb.some((v,i)=>i%4===0 && v!==17);
    }""")
    browser.close()
    print('PASS gallery comparison, saved aspect ratios, legacy framing, split pixels and shared zoom.')
