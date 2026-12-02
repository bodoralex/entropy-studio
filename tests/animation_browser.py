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
        assert find("fps").get_attribute("max")=="60"
        find("fps").fill("60")
        find("fps").press("Tab")
        find("sampling").select_option("continuous")
        find("seam").select_option("smooth")
        find("mode").select_option("pingpong")
        page.screenshot(path=str(Path(os.environ.get("ENTROPY_TEST_SCREENSHOTS", root / "docs/screenshots")) / "animation.png"))
        if find("record").is_enabled():
            with page.expect_download(timeout=90000) as captured:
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
                if find("record").inner_text().startswith("WebM"):
                    output=json.loads(subprocess.check_output(["ffprobe","-v","error","-select_streams","v:0",
                        "-show_frames","-show_entries","frame=best_effort_timestamp_time:format=duration",
                        "-of","json",str(rec)]))
                    timestamps=[float(f["best_effort_timestamp_time"]) for f in output["frames"]]
                    assert len(timestamps)==72 and abs(float(output["format"]["duration"])-1.2)<.000002
                    assert max(abs(value-i/60) for i,value in enumerate(timestamps))<=.000001
                    print("Verified 72 decoded frames at 60 FPS over 1.2 s, all timestamps within 1 microsecond")
                print("Verified WebM", stream, len(data), "bytes")
            find("record").click()
            find("stop").click()
            page.wait_for_function("document.querySelector('[data-a=message]').textContent.includes('megszakítva')")
        else:
            print("WebM codec unavailable in this browser.")
        find("close").click()
        open_workspace()
        assert find("mode").input_value()=="pingpong" and find("duration").input_value()=="0.6"
        assert find("fps").input_value()=="60" and find("seam").input_value()=="smooth"
        find("apply").click()
        page.locator('#animationDialog').wait_for(state='detached')
        assert not errors, errors
        print("PASS: animation preview, tracks, scrub/play/step, JSON import/export, recovery, cancellation, frame application")

        # A light vector scene makes it practical to inspect every editor step.
        page.get_by_label('Vizuális világ',exact=True).select_option('moire-plates')
        open_workspace()
        for fps in [24,30,60]:
            find('duration').fill('10')
            find('duration').press('Tab')
            find('fps').fill(str(fps))
            find('fps').press('Tab')
            find('scrub').fill('0')
            page.evaluate("""fps=>{
                const get=k=>document.querySelector('[data-a='+k+']');
                for(let i=1;i<=100;i++){
                    get('next').click();
                    if(Math.abs(get('scrub').valueAsNumber-i/(10*fps))>.000001)
                        throw Error('Incorrect step '+i+' at '+fps+' FPS');
                }
            }""",fps)
        find('scrub').fill('0')
        page.evaluate("""()=>{
            const get=k=>document.querySelector('[data-a='+k+']');
            const originalRAF=window.requestAnimationFrame, originalClock=performance.now;
            let tick,now=1000;
            try {
                window.requestAnimationFrame=f=>{tick=f;return 0;};
                performance.now=()=>now;
                get('play').click();
                // Slightly alternating display intervals and a missed half-second.
                for(const i of [...Array.from({length:60},(_,i)=>i),90,91]){
                    now=1000+i*1000/60+(i%2?.02:.01);tick(now);
                    if(Math.abs(get('scrub').valueAsNumber-i/600)>.000001)
                        throw Error('Preview missed its clock at frame '+i);
                }
                get('play').click();
            } finally {window.requestAnimationFrame=originalRAF;performance.now=originalClock;}
        }""")
        find('close').click()
        assert not errors,errors
        print('PASS 100 single-frame steps at 24, 30 and 60 FPS and drift-free preview after a delayed display frame')

        # Older browsers can keep their existing live encoder without advertising
        # frame-exact output. Chromium exercises that path with WebCodecs disabled.
        legacy = browser.new_page(accept_downloads=True)
        legacy.add_init_script("Object.defineProperty(window,'VideoEncoder',{value:undefined,configurable:true})")
        legacy.goto((root/'Entropy-Studio.html').as_uri())
        legacy.locator('#animationButton').click()
        record = legacy.locator('[data-a=record]')
        if legacy.evaluate("typeof MediaRecorder!=='undefined' && !!HTMLCanvasElement.prototype.captureStream"):
            assert record.inner_text()=='Élő WebM · 640 × 360'
            duration = legacy.locator('[data-a=duration]')
            duration.fill('0.5')
            duration.press('Tab')
            with legacy.expect_download(timeout=20000) as captured_live:
                record.click()
            assert captured_live.value.path().read_bytes().startswith(bytes.fromhex('1a45dfa3'))
            print('PASS live WebM fallback with WebCodecs disabled')
        legacy.close()
