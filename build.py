from pathlib import Path
import re
root = Path(__file__).parent
parts = [p.read_text(encoding='utf-8') for p in sorted((root/'src').glob('*.html'))]
template = (root/'template.html').read_text(encoding='utf-8')
(root/'index.html').write_text(template.replace('<!-- CHAPTERS -->','\n\n'.join(parts)), encoding='utf-8')
print(f'Generado index.html con {len(parts)} archivos de capítulos.')
