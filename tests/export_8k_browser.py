"""Opt-in measured UHD exports. Linux process tree RSS includes shared mappings."""
import os
import threading
import time
from pathlib import Path
if not os.environ.get('ENTROPY_8K'):
    print('Set ENTROPY_8K=1 to measure 8K downloads.')
    raise SystemExit
from PIL import Image
from playwright.sync_api import sync_playwright
import psutil

def rss():
    size=0
    for process in psutil.Process().children(recursive=True):
        try:
            if 'chrom' in process.name().lower():
                size+=process.memory_info().rss
        except psutil.NoSuchProcess:
            pass
    return size/1048576

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    for world in ['silk','chladni-plate']:
        p=browser.new_page()
        p.context.set_offline(True)
        p.goto((Path(__file__).resolve().parents[1]/'Entropy-Studio.html').as_uri())
        p.locator('#world select').select_option(world)
        p.locator('#exportButton').click()
        d=p.locator('#entropy-export')
        d.locator('[name=size]').select_option('7680')
        p.wait_for_function('document.querySelector("[data-estimate]").dataset.bytes',timeout=90000)
        samples=[rss()]
        assert samples[0]>0
        done=threading.Event()
        def sample():
            while not done.wait(.05):
                samples.append(rss())
        monitor=threading.Thread(target=sample)
        monitor.start()
        start=time.monotonic()
        try:
            with p.expect_download(timeout=180000) as dl:
                d.locator('[type=submit]').click()
            file=dl.value.path()
            elapsed=time.monotonic()-start
        finally:
            done.set()
            monitor.join()
        with Image.open(file) as im:
            assert im.size==(7680,4320) and im.format=='PNG'
            im.load()
            assert any(a!=b for a,b in im.getextrema())
        print(world,round(elapsed,2),'s',file.stat().st_size,'bytes',round(samples[0]),round(max(samples)),'MiB base/peak',len(samples),'samples',flush=True)
        p.close()
    browser.close()
