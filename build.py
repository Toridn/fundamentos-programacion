from pathlib import Path
from hashlib import sha256

root = Path(__file__).parent
parts = [p.read_text(encoding='utf-8') for p in sorted((root/'src').glob('*.html'))]
extras = [p.read_text(encoding='utf-8') for p in sorted((root/'extras').glob('*.html'))]
template = (root/'template.html').read_text(encoding='utf-8')
# Version styles and scripts by their contents so a newly published chapter
# never relies on previously cached assets.
for asset in ('assets/styles.css', 'assets/app.js'):
    version = sha256((root/asset).read_bytes()).hexdigest()[:12]
    template = template.replace(f'"{asset}"', f'"{asset}?v={version}"')
(root/'index.html').write_text(template.replace('<!-- CHAPTERS -->', '\n\n'.join(parts)).replace('<!-- EXTRAS -->', '\n\n'.join(extras)), encoding='utf-8')
print(f'Generado index.html con {len(parts)} archivos de capítulos y {len(extras)} archivo(s) de material complementario.')
