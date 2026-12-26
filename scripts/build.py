"""Build the standalone studio using only local source files."""
import argparse
import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = (
    'boot', 'preview', 'fields', 'vectors', 'model', 'autosave', 'gpu', 'color-math',
    'labs', 'graph', 'webm', 'animation', 'svg', 'monitor', 'batch-cache', 'random-pool', 'export-recipes', 'export', 'quick-picks', 'palette-compare', 'ui',
)


def inventory(src):
    """Embed exact source revisions. No development packages are shipped."""
    names=['template.html','style.css',*(s+'.js' for s in SCRIPTS)]
    actual={p.name for p in src.iterdir() if p.suffix in {'.js','.css','.html'}}
    if set(names)!=actual or len(names)!=len(actual):
        raise ValueError('Unlisted, missing or duplicate runtime source')
    components=[{'source':'src/'+name,'sha256':hashlib.sha256((src/name).read_bytes()).hexdigest(),
                 'origin':'ENTROPY STUDIO','license':'NOASSERTION'} for name in names]
    return json.dumps({'version':1,'components':components},separators=(',',':'))


def build(output_dir):
    src = ROOT / 'src'
    scripts = '\n'.join(
        f'<script id="{name}">\n{(src / (name + ".js")).read_text(encoding="utf-8")}\n</script>'
        for name in SCRIPTS
    )
    scripts += '\n<script type="application/json" id="studio-components">'+inventory(src)+'</script>'
    template = (src / 'template.html').read_text(encoding='utf-8')
    style = (src / 'style.css').read_text(encoding='utf-8')
    page = template.replace('/*STYLE*/', style).replace('<!--SCRIPTS-->', scripts)
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / 'Entropy-Studio.html').write_bytes(page.encode('utf-8'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output-dir', type=Path, default=ROOT)
    build(parser.parse_args().output_dir)
