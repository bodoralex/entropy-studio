"""Measure estimates against real offline downloads with several reproducible batch seeds."""
import json
import os
import sys
import zipfile
from pathlib import Path
from statistics import mean
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
binary = os.getenv('CHROMIUM_PATH') or str(Path.home()/'.cache/entropy-studio/chromium-158.0.0/chromium')
seeds = [76, 310, 71519, 53129, 0, 4294967295]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=binary, args=['--no-sandbox']) as browser:
        p = browser.new_page(offline=True,accept_downloads=True)
        def estimate(path,seed):
            p.goto(path.resolve().as_uri())
            p.locator('#exportButton').click()
            dialog=p.locator('#entropy-export')
            dialog.locator('[data-random-4k]').click()
            dialog.locator('[name=shuffleWorlds]').check()
            for field,value in [('count',32),('width',384),('height',216),('batchSeed',seed)]:
                dialog.locator(f'[name={field}]').fill(str(value))
            p.wait_for_function('document.querySelector("[data-estimate]").dataset.bytes',timeout=60000)
            return int(dialog.locator('[data-estimate]').get_attribute('data-bytes'))
        errors=[]
        for seed in seeds:
            sizes=[estimate(Path(arg),seed) for arg in sys.argv[1:]]
            sizes.append(estimate(root/'Entropy-Studio.html',seed))
            with p.expect_download(timeout=120000) as download:
                p.locator('#entropy-export [type=submit]').click()
            path=download.value.path()
            with zipfile.ZipFile(path) as archive:
                manifest=json.loads(archive.read('manifest.json'))
                assert manifest['batchSeed']==seed and manifest['shuffleWorlds']
                assert len(manifest['images'])==32 and archive.testzip() is None
            actual=path.stat().st_size
            errors.append([abs(size/actual-1)*100 for size in sizes])
            print(seed,sizes,actual,flush=True)
        print('Mean absolute percentage error', [round(mean(v),2) for v in zip(*errors)])
