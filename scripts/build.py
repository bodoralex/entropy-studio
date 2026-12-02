from pathlib import Path
root = Path(__file__).resolve().parents[1]
src = root / 'src'
order = ['boot','preview','fields','vectors','model','autosave','gpu','color-math','labs','graph','webm','animation','svg','monitor','export','ui']
scripts = '\n'.join(f'<script id="{name}">\n{(src / (name+".js")).read_text()}\n</script>' for name in order)
page = (src / 'template.html').read_text().replace('/*STYLE*/',(src / 'style.css').read_text()).replace('<!--SCRIPTS-->',scripts)
(root / 'Entropy-Studio.html').write_text(page)
