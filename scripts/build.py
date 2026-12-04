"""Build the standalone studio using only local source files."""
import argparse
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS = (
    'boot', 'preview', 'fields', 'vectors', 'model', 'autosave', 'gpu', 'color-math',
    'labs', 'graph', 'webm', 'animation', 'svg', 'monitor', 'export', 'ui',
)


def build(output_dir):
    src = ROOT / 'src'
    scripts = '\n'.join(
        f'<script id="{name}">\n{(src / (name + ".js")).read_text(encoding="utf-8")}\n</script>'
        for name in SCRIPTS
    )
    template = (src / 'template.html').read_text(encoding='utf-8')
    style = (src / 'style.css').read_text(encoding='utf-8')
    page = template.replace('/*STYLE*/', style).replace('<!--SCRIPTS-->', scripts)
    output_dir.mkdir(parents=True, exist_ok=True)
    (output_dir / 'Entropy-Studio.html').write_bytes(page.encode('utf-8'))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--output-dir', type=Path, default=ROOT)
    build(parser.parse_args().output_dir)
