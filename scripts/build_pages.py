"""Build and validate the static GitHub Pages upload archive."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
from zipfile import ZipFile, ZIP_DEFLATED
import re

ROOT = Path(__file__).resolve().parents[1]


class References(HTMLParser):
    def __init__(self):
        super().__init__()
        self.urls = []

    def handle_starttag(self, tag, attrs):
        self.urls.extend(value for key, value in attrs if key in ('src', 'href') and value)


files = {ROOT / name for name in ('index.html', '.nojekyll', 'design/menu.html', 'prototype-wireframe.html')}
for folder in ('assets', 'design/assets'):
    files.update(path for path in (ROOT / folder).rglob('*') if path.is_file())
for name in ('maps/current/public-map-data.js', 'maps/proposed/menu-data.js'):
    files.add(ROOT / name)

# Check local HTML and CSS references against exactly what will be published.
missing = []
for path in sorted(files):
    urls = []
    if path.suffix == '.html':
        parser = References()
        parser.feed(path.read_text(encoding='utf-8'))
        urls = parser.urls
    elif path.suffix == '.css':
        urls = re.findall(r'url\(\s*[\'"]?([^\'"\)]+)', path.read_text(encoding='utf-8'))
    for url in urls:
        parts = urlsplit(url)
        if parts.scheme or parts.netloc or not parts.path:
            continue
        target = (path.parent / unquote(parts.path)).resolve()
        if target not in files:
            missing.append(f'{path.relative_to(ROOT)} -> {url}')
if missing:
    raise SystemExit('Missing published dependencies:\n' + '\n'.join(missing))

output = ROOT / 'publish' / 'amondsmith-pages.zip'
output.parent.mkdir(exist_ok=True)
with ZipFile(output, 'w', ZIP_DEFLATED) as archive:
    for path in sorted(files):
        archive.write(path, path.relative_to(ROOT).as_posix())
print(f'Validated local HTML/CSS references. Archived {len(files)} files: {output}')
