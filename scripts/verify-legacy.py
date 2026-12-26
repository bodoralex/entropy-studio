"""Compare a trusted previous offline release with this build, in one Chromium session."""
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
previous = Path(sys.argv[1]).resolve()
binary = os.getenv('CHROMIUM_PATH') or str(Path.home()/'.cache/entropy-studio/chromium-158.0.0/chromium')
with sync_playwright() as pw:
    with pw.chromium.launch(executable_path=binary, args=['--no-sandbox']) as browser:
        p = browser.new_page(offline=True)
        p.goto(previous.as_uri())
        states = p.evaluate('EntropyGenerators.map(g=>StudioModel.create(g.id))')
        paint = """async states=>{
          const c=document.createElement('canvas'),ctx=c.getContext('2d',{willReadFrequently:true});
          c.width=384;c.height=216;
          const rows=[];
          for (const raw of states) {
            const state=StudioModel.deserialize(JSON.stringify(raw));
            const g=EntropyGenerators.find(g=>g.id===state.generator);
            ctx.clearRect(0,0,c.width,c.height);
            g.render(ctx,c.width,c.height,state.params,state.seed,StudioModel.colors(state));
            const data=ctx.getImageData(0,0,c.width,c.height).data;
            rows.push([g.id,state,Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)))]);
          }
          return rows;
        }"""
        before = p.evaluate(paint,states)
        p.goto((root/'Entropy-Studio.html').as_uri())
        after = p.evaluate(paint,states)
        mismatches = [a[0] for a,b in zip(before,after,strict=True) if a!=b]
        if mismatches:
            raise ValueError(f'Legacy artwork changed for {mismatches}')
        print(f'PASS {len(before)} stored artworks and raw RGBA hashes at 384 × 216')
