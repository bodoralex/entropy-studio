"""PNG sequence integration against the actual offline build, including timeline pixel parity."""
from io import BytesIO
from pathlib import Path
import base64
import hashlib
import json
import os
import zipfile
from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"]) as browser:
        page = browser.new_page(accept_downloads=True)
        page_errors = []
        downloads = []
        page.on("pageerror", lambda error: page_errors.append(str(error)))
        page.on("download", lambda item: downloads.append(item.suggested_filename))
        page.goto((root / "Entropy-Studio.html").as_uri())
        page.locator("#animationButton").click()
        def find(control):
            return page.locator('#animationDialog [data-a="'+control+'"]')
        def change(control, text):
            find(control).fill(text)
            find(control).press("Tab")
        change("duration","0.5")
        change("fps","6")
        find("size").select_option("320")
        find("mode").select_option("pingpong")
        def export():
            with page.expect_download() as downloaded:
                find("sequence").click()
            return downloaded.value.path().read_bytes()
        first = export()
        assert hashlib.sha256(first).digest() == hashlib.sha256(export()).digest()
        with zipfile.ZipFile(BytesIO(first)) as archive:
            assert archive.testzip() is None
            manifest = json.loads(archive.read("manifest.json"))
            assert manifest["fps"] == 6 and manifest["duration"] == 1
            assert manifest["count"] == 6 and len(archive.namelist()) == 7
            assert manifest["animation"]["mode"] == "pingpong"
            frames = manifest["frames"]
            assert [f["file"] for f in frames] == sorted(archive.namelist())[:-1]
            assert [f["position"] for f in frames] == [0,1/3,2/3,1,2/3,1/3]
            pixels = []
            for frame in frames:
                img = Image.open(BytesIO(archive.read(frame["file"]))).convert("RGB")
                assert img.size == (320,180)
                pixels.append(img.tobytes())
                encoded = page.evaluate("""({clip,t})=>{
                    const s=StudioAnimation.sample(clip,t), c=document.createElement('canvas');
                    c.width=320;c.height=180;
                    EntropyGenerators.find(g=>g.id===s.generator).render(c.getContext('2d'),320,180,s.params,s.seed,StudioModel.colors(s));
                    return c.toDataURL().split(',')[1];
                }""", {"clip":manifest["animation"],"t":frame["position"]})
                reference = Image.open(BytesIO(base64.b64decode(encoded))).convert("RGB")
                assert ImageChops.difference(img,reference).getbbox() is None
            assert len(set(pixels))>1 and pixels[1]==pixels[5] and pixels[2]==pixels[4]
        change("fps","60")
        with zipfile.ZipFile(BytesIO(export())) as archive:
            manifest=json.loads(archive.read("manifest.json"))
            frames=manifest["frames"]
            assert manifest["fps"]==60 and manifest["duration"]==1 and len(frames)==60
            assert len(archive.namelist())==61 and archive.testzip() is None
            assert [f["seconds"] for f in frames]==[i/60 for i in range(60)]
            assert frames[30]["position"]==1 and frames[-1]["position"]==1/30
        change("duration","20")
        find("size").select_option("1920")
        change("fps","30")
        find("sequence").click()
        page.wait_for_function("document.querySelector('[data-a=message]').textContent.includes('300 megapixel')")
        assert find("sequence").is_enabled()
        find("size").select_option("320")
        find("mode").select_option("once")
        find("sequence").click()
        find("stop").click()
        page.wait_for_function("document.querySelector('[data-a=message]').textContent.includes('megszakítva')")
        assert len(downloads)==3
        find("sequence").click()
        find("close").click()
        page.locator("#animationDialog").wait_for(state="detached")
        page.wait_for_timeout(180)
        assert len(downloads)==3 and not page_errors, page_errors
        print("PASS: PNG ZIP reproducibility, CRC, frame order, exact pixels, limits and cancellation")
