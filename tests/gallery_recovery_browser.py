"""Gallery organization and deletion recovery in the shipped app."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH', '/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page()
    page.goto((Path(__file__).resolve().parents[1] / 'Entropy-Studio.html').as_uri())
    page.locator('#gallery').click()
    button = lambda name: page.get_by_role('button', name=name, exact=True)
    for offset, (title, tags) in enumerate((('Első','Éjszaka, Kék'), ('Második','ejszaka, Organikus'))):
        page.clock.set_fixed_time(1_800_000_000_000 + offset * 1000)
        page.get_by_label('Artwork title').fill(title)
        page.get_by_label('Tags (comma-separated)').fill(tags)
        button('Save to gallery').click()
    stored = page.evaluate("JSON.parse(localStorage.getItem('entropy.studio.gallery.v1'))")
    assert all(item['thumbnail'].startswith('data:image/webp;base64,') for item in stored)
    titles = page.locator('.lab-card strong')
    order = page.get_by_label('Sort by')
    expect(titles).to_have_text(['Második', 'Első'])
    order.select_option('oldest')
    expect(titles).to_have_text(['Első', 'Második'])
    order.select_option('name')
    expect(titles).to_have_text(['Első', 'Második'])
    first = page.locator('article').filter(has_text='Első')
    first.get_by_label('Collections: Első').fill('Portfólió, Nyomtatásra')
    first.get_by_role('button', name='Save collections').click()
    collection_filter = page.get_by_label('Collection filter')
    collection_filter.select_option(label='Portfólió')
    expect(titles).to_have_text(['Első'])
    page.get_by_label('Collections: Első').fill('Nyomtatásra')
    button('Save collections').click()
    expect(titles).to_have_text(['Első', 'Második'])
    collection_filter.select_option(label='Nyomtatásra')
    expect(titles).to_have_text(['Első'])
    collection_filter.select_option('')
    favorite = button('Favorite: Második')
    favorite.press('Space')
    expect(favorite).to_be_focused()
    expect(favorite).to_have_attribute('aria-pressed', 'true')
    page.get_by_label('Favorites first').check()
    expect(titles).to_have_text(['Második', 'Első'])
    page.get_by_label('Search gallery').fill('elso')
    expect(titles).to_have_text(['Első'])
    page.get_by_label('Search gallery').fill('')
    tag_filter = page.get_by_label('Filter by tags (select multiple)')
    expect(tag_filter.locator('option')).to_have_text(['Éjszaka','Kék','Organikus'])
    tag_filter.select_option(['ejszaka','kek'])
    expect(titles).to_have_text(['Első'])
    tag_filter.select_option(['ejszaka'])
    expect(titles).to_have_text(['Második','Első'])
    page.get_by_label('Favorite status').select_option('favorite')
    expect(titles).to_have_text(['Második'])
    page.get_by_label('Favorite status').select_option('all')
    page.get_by_label('Tags: Második').fill('Éjszaka, Városi')
    button('Save tags').first.click()
    expect(page.locator('article').filter(has_text='Második').locator('.lab-tag')).to_have_text(['Éjszaka','Városi'])
    page.reload()
    page.locator('#gallery').click()
    expect(favorite).to_have_attribute('aria-pressed', 'true')
    page.get_by_label('Filter by tags (select multiple)').select_option(['ejszaka','varosi'])
    expect(titles).to_have_text(['Második'])
    page.get_by_label('Filter by tags (select multiple)').select_option([])
    original = page.locator('article').filter(has=page.get_by_text('Első', exact=True))
    read_gallery = lambda: page.evaluate("JSON.parse(localStorage.getItem('entropy.studio.gallery.v1'))")
    original_data = next(item for item in read_gallery() if item['title'] == 'Első')
    original.get_by_role('button', name='Duplicate').press('Enter')
    copied = page.locator('article').filter(has=page.get_by_text('Első (copy)', exact=True))
    expect(copied.locator('summary')).to_be_focused()
    copied.locator('summary').press('Enter')
    copied.get_by_label('New title for Első (copy)').fill('Independent variation')
    copied.get_by_role('button', name='Save title').press('Enter')
    renamed = page.locator('article').filter(has_text='Independent variation')
    copy_data = next(item for item in read_gallery() if item['title'] == 'Independent variation')
    assert copy_data['id'] != original_data['id']
    for key in ('state','tags','collections','thumbnail'):
        assert copy_data[key] == original_data[key]
    renamed.get_by_label('Tags: Independent variation').fill('Solo')
    renamed.get_by_role('button', name='Save tags').click()
    renamed.get_by_role('button', name='Delete').click()
    page.reload()
    page.locator('#gallery').click()
    expect(renamed).to_have_count(0)
    assert next(item for item in read_gallery() if item['id'] == original_data['id']) == original_data
    original.get_by_role('button', name='Open').click()
    expect(page.get_by_role('spinbutton', name='Seed', exact=True)).to_have_value(str(original_data['state']['seed']))
    page.locator('#gallery').click()
    for title in ('Első', 'Második'):
        page.locator('article').filter(has_text=title).get_by_role('button', name='Delete').click()
    page.reload()
    page.locator('#gallery').click()
    expect(page.locator('.lab-card')).to_have_count(0)
    button('Undo deletion').click()
    expect(page.locator('.lab-card strong')).to_have_text('Második')
    page.clock.set_fixed_time(2_000_000_000_000)
    button('Undo deletion').click()
    expect(button('Undo deletion')).to_be_disabled()
    expect(page.locator('.lab-card')).to_have_count(1)
    # One hundred cached legacy-compatible cards must not call a generator again.
    page.get_by_role('button', name='Close').click()
    page.evaluate("""items => {
        const source=items.find(item=>item.deletedAt==null);
        const copies=Array.from({length:100},(_,i)=>({...source,id:'cached-'+i,title:'Quick '+i}));
        copies.push({...source,id:'missing',title:'Hiányzó',thumbnail:undefined});
        localStorage.setItem('entropy.studio.gallery.v1',JSON.stringify(copies));
        window.galleryRenders=0;
        const render=EntropyGenerators.find(g=>g.id===source.state.generator).render;
        EntropyGenerators.find(g=>g.id===source.state.generator).render=function(...args){window.galleryRenders++;return render.apply(this,args);};
    }""", stored)
    page.locator('#gallery').click()
    expect(page.locator('.lab-card')).to_have_count(101)
    page.wait_for_function("JSON.parse(localStorage.getItem('entropy.studio.gallery.v1')).find(x=>x.id==='missing').thumbnail?.startsWith('data:image/')")
    assert page.evaluate('window.galleryRenders') == 1
    expect(page.locator('.lab-card>img')).to_have_count(100)
    page.get_by_role('button', name='Close').click()
    page.evaluate("""items=>{
        const source=items[0];
        localStorage.setItem('entropy.studio.gallery.v1', JSON.stringify([
            {...source,id:'healthy',title:'Healthy',tags:['Blue'],collections:['Print']},
            {...source,id:'bad-tag',title:'Long tag',tags:['x'.repeat(33)],collections:['Print']},
            {...source,id:'bad-collection',title:'Long collection',tags:['Blue'],collections:['y'.repeat(49)]}
        ]));
    }""", stored)
    before = read_gallery()
    page.locator('#gallery').click()
    expect(titles).to_have_count(3)
    expect(page.get_by_text('Edit the saved tags.', exact=False)).to_be_visible()
    expect(page.get_by_text('Edit the saved collections.', exact=False)).to_be_visible()
    expect(page.get_by_label('Tags: Long tag')).to_have_value('x'*33)
    page.get_by_label('Collection filter').select_option(label='Print')
    expect(titles).to_have_count(2)
    assert read_gallery() == before
    page.get_by_label('Tags: Long tag').fill('Repaired')
    page.locator('article').filter(has_text='Long tag').get_by_role('button',name='Save tags').click()
    page.get_by_label('Collection filter').select_option('')
    page.get_by_label('Collections: Long collection').fill('Archive')
    page.locator('article').filter(has_text='Long collection').get_by_role('button',name='Save collections').click()
    before[1]['tags']=['Repaired']
    before[2]['collections']=['Archive']
    assert read_gallery() == before
    page.reload()
    page.locator('#gallery').click()
    expect(titles).to_have_count(3)
    expect(page.get_by_text('Edit the saved',exact=False)).to_have_count(0)
    page.get_by_label('Collection filter').select_option(label='Archive')
    expect(titles).to_have_text('Long collection')
    browser.close()
    print('PASS gallery collections, tags, combined filters, reload, deletion recovery, 100 cached previews and one repaired thumbnail.')
