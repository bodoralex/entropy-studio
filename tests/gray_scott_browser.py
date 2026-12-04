"""Select the simulation and render a named preset in the offline editor."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=os.getenv("CHROMIUM_PATH"), args=["--no-sandbox"]) as browser:
        page = browser.new_page()
        page.goto((Path(__file__).resolve().parents[1] / "Entropy-Studio.html").as_uri())
        page.wait_for_function("document.getElementById('dimensions').textContent.length > 0")
        page.locator("#search").fill("Reaction Garden")
        page.locator('[data-gen="gray-scott"]').click()
        expect(page.locator("#artName")).to_have_text("Reaction Garden")
        expect(page.locator("#presets button")).to_have_count(3)
        page.locator("#presets button").filter(has_text="Coral Colony").click()
        expected = page.evaluate("""() => {
            const {state} = StudioModel.presets('gray-scott')[1];
            const g = EntropyGenerators.find(entry => entry.id === state.generator);
            const ref = document.createElement('canvas'), art = document.getElementById('art');
            ref.width = art.width;
            ref.height = art.height;
            g.render(ref.getContext('2d'),ref.width,ref.height,state.params,state.seed,StudioModel.colors(state));
            return ref.toDataURL();
        }""")
        page.wait_for_function("image => document.getElementById('art').toDataURL() === image", arg=expected)
        print("PASS: Gray–Scott preset selection and preview pixels")
