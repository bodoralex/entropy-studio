"""Measure the shipped generators in a real browser, including both UHD PNG sizes."""
import csv
import json
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH') or which('chromium'),args=['--no-sandbox']) as browser:
        page=browser.new_page(accept_downloads=True)
        page.goto((root/'Entropy-Studio.html').as_uri())
        if not page.evaluate("typeof openStudioMonitor==='function'"):
            page.add_script_tag(path=str(root/'src'/'monitor.js'))
        page.evaluate("openStudioMonitor(StudioModel.create('radial-loom'))")
        box=page.locator('#entropy-monitor')
        def run():
            box.locator('[data-run]').click()
            box.locator('[data-result]').wait_for(timeout=120_000)
        def download(kind):
            with page.expect_download() as pending:
                box.locator('[data-'+kind+']').click()
            return pending.value.path().read_text()
        run()
        report=json.loads(download('json'))
        box.screenshot(path=str(Path(os.environ.get('ENTROPY_TEST_SCREENSHOTS', root/'docs/screenshots'))/'monitor.png'))
        assert report['status']=='complete' and report['width']==480 and report['warmups']==1
        assert report['backend']=='Worker · Canvas 2D' and report['workerStartMs']>=0
        assert len(report['samples'])==3 and report['summary']['renderMs']['max']>0
        rows=list(csv.DictReader(download('csv').splitlines()))
        assert len(rows)==3 and rows[0]['generator']=='radial-loom' and float(rows[0]['total_ms'])>=0
        for profile,width in [('uhd',3840),('uhd8',7680)]:
            box.locator('[data-profile]').select_option(profile)
            assert box.locator('[data-count]').is_disabled()
            run()
            report=json.loads(download('json'))
            assert report['width']==width and report['warmups']==0 and len(report['samples'])==1
            assert report['samples'][0]['pngBytes']>10000 and report['samples'][0]['encodeMs']>0
            print(f"{width} × {report['height']}: {report['samples'][0]}")
        box.locator('[data-profile]').select_option('uhd8')
        box.locator('[data-run]').click()
        box.locator('[data-stop]').click()
        box.locator('output').get_by_text('Benchmark canceled.',exact=False).wait_for()
        assert box.locator('[data-result]').is_hidden()
        page.keyboard.press('Escape')
        box.wait_for(state='detached')
        page.evaluate("globalThis.Worker=undefined;openStudioMonitor(StudioModel.create('radial-loom'))")
        box.locator('[data-count]').select_option('1')
        run()
        assert json.loads(download('json'))['backend']=='Main thread · Canvas 2D'
        box.locator('[data-profile]').select_option('uhd8')
        box.locator('[data-run]').click()
        box.locator('output').get_by_text('worker',exact=False).wait_for()
        assert box.locator('[data-result]').is_hidden()
        print('Monitor verified: profile reports, worker stop, local fallback and large-render guard.')
