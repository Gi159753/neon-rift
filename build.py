"""Bundle local assets into a portable offline edition."""
import base64
from pathlib import Path

root = Path(__file__).resolve().parent
html = (root / 'index.html').read_text()
for name in ['vendor/three.min.js', 'sky.js', 'art.js', 'rig.js', 'game.js']:
    script = (root / name).read_text().replace('</script>', r'<\/script>')
    html = html.replace(f'<script src="{name}"></script>', f'<script>\n{script}\n</script>')
license_text = (root / 'vendor/LICENSE').read_text()
html = html.replace('</html>', f'<!-- Three.js\n{license_text} -->\n</html>')
image = 'data:image/png;base64,' + base64.b64encode((root / 'cover.png').read_bytes()).decode()
html = html.replace("portrait.src='cover.png'", "portrait.src=getComputedStyle($('menu')).backgroundImage.match(/data:image[^\"]+/)[0]")
html = html.replace('url(cover.png)', 'url("' + image + '")')
(root / '霓虹断层.html').write_text(html)
