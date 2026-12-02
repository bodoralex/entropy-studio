"""Run after the offline build. Set CHROMIUM_PATH for a locally installed Chromium."""
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
with TemporaryDirectory() as work, sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"]) as browser:
        page = browser.new_page(viewport={"width": 1220, "height": 920}, accept_downloads=True)
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto((root / "Entropy-Studio.html").as_uri())
        # The isolated mode is for developing this workspace before rebundling the application.
        if os.getenv("ANIMATION_SOURCE_TEST"):
            page.add_script_tag(path=str(root / "src/animation.js"))
            def open_workspace():
                page.evaluate("openStudioAnimation(StudioModel.create('silk'),s=>window.appliedFrame=s) && true")
        else:
            def open_workspace():
                page.get_by_role("button", name="Animáció", exact=True).click()
        open_workspace()
        def find(control):
            return page.locator('#animationDialog [data-a="'+control+'"]')
        baseline = find("canvas").evaluate("c=>c.toDataURL()")
        find("scrub").fill("0.25")
        assert baseline != find("canvas").evaluate("c=>c.toDataURL()")
        find("track").select_option("fold")
        find("value").fill("1.66")
        find("add").click()
        find("duration").fill("0.6")
        find("duration").press("Tab")
        assert find("markers").locator("button").count() == 1
        find("wave").click()
        assert find("markers").locator("button").count() == 5
        find("play").click()
        page.wait_for_timeout(170)
        find("play").click()
        find("next").click()
        find("prev").click()
        with page.expect_download() as downloading:
            find("save").click()
        saved = Path(work) / "clip.json"
        downloading.value.save_as(saved)
        clip = json.loads(saved.read_text())
        assert len(clip["tracks"]) == 2 and clip["duration"] == .6
        find("file").set_input_files({"name":"broken.json","mimeType":"application/json","buffer":b'{"version":190}'})
        page.wait_for_function("document.querySelector('[data-a=message]').textContent.includes('Ismeretlen')")
        find("file").set_input_files(saved)
        page.wait_for_function("document.querySelector('[data-a=message]').textContent.includes('megnyitva')")
        find("mode").select_option("pingpong")
        page.screenshot(path=str(Path(os.environ.get("ENTROPY_TEST_SCREENSHOTS", root / "docs/screenshots")) / "animation.png"))
        if find("record").is_enabled():
            with page.expect_download(timeout=12000) as captured:
                find("record").click()
            data = captured.value.path().read_bytes()
            assert data.startswith(bytes.fromhex("1a45dfa3")) and len(data)>1000
            rec = Path(work) / "export.webm"
            captured.value.save_as(rec)
            import shutil, subprocess
            if shutil.which("ffprobe"):
                details = subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0","-show_entries","stream=width,height,codec_name","-of","json",str(rec)])
                stream = json.loads(details)["streams"][0]
                assert (stream["width"],stream["height"]) == (640,360)
                print("Verified WebM", stream, len(data), "bytes")
            find("record").click()
            find("stop").click()
            page.wait_for_function("document.querySelector('[data-a=message]').textContent.includes('megszakítva')")
        else:
            print("WebM codec unavailable in this browser.")
        find("close").click()
        open_workspace()
        assert find("mode").input_value()=="pingpong" and find("duration").input_value()=="0.6"
        find("apply").click()
        page.locator('#animationDialog').wait_for(state='detached')
        assert not errors, errors
        print("PASS: animation preview, tracks, scrub/play/step, JSON import/export, recovery, cancellation, frame application")
