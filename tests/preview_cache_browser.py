"""Verify undo reuses the actual completed worker bitmap in the offline release."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page()
    page.add_init_script("""localStorage.setItem('entropy.studio.view.v1',
        JSON.stringify({ratio:'3:2',quality:'Gyors',gpu:false}));""")
    page.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
    expect(page.locator('#performance')).to_contain_text('Canvas 2D')
    before = page.locator('#art').evaluate('c=>c.toDataURL()')
    page.locator('#random').click()
    page.wait_for_function('previous=>document.querySelector("#art").toDataURL() !== previous',arg=before)
    page.locator('#undo').click()
    expect(page.locator('#performance')).to_contain_text('Gyorsítótár')
    assert page.locator('#art').evaluate('c=>c.toDataURL()') == before
    browser.close()
