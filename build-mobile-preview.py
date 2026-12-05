#!/usr/bin/env python3
"""Bundle the existing website into one offline HTML, without changing sources."""
import argparse
from base64 import b64encode
import json
from mimetypes import guess_type
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent


def build():
    parser = argparse.ArgumentParser(description='生成学习手记单文件手机预览')
    parser.add_argument('output', type=Path)
    parser.add_argument('--theme', choices=['classic', 'space', 'terrain', 'weft', 'form'], default='form',
                        help='首次打开预览时的主题')
    args = parser.parse_args()
    html = (ROOT / 'index.html').read_text()
    # A file opened directly has no theme query. Preserve the normal switcher
    # and stored preference, with the review theme as its initial default.
    html = html.replace('<html lang="zh-CN">', f'<html lang="zh-CN" data-theme="{args.theme}">', 1)
    renderer = (ROOT / 'form-renderer.js').read_text()
    worker = (ROOT / 'form-render-worker.js').read_text()
    worker, count = re.subn(r"importScripts\('form-renderer\.js[^']*'\);", lambda _: renderer, worker)
    assert count == 1, 'Worker import changed; review the bundler'

    def css(match):
        name = match.group(1).split('?')[0]
        assert name in {'space.css', 'weft.css', 'terrain.css', 'form.css', 'form-performance.css'}, name
        marker = ' data-form-styles' if name.startswith('form') else ''
        return '<style' + marker + '>\n' + (ROOT / name).read_text() + '\n</style>'

    def script(match):
        name = match.group(1).split('?')[0]
        assert name in {'space.js', 'space-worlds.js', 'terrain.js', 'weft.js', 'form.js', 'form-renderer.js', 'form-performance.js'}, name
        source = (ROOT / name).read_text()
        if name == 'space-worlds.js':
            catalog_path = 'space-world-assets/catalog.json'
            catalog = json.loads((ROOT / catalog_path).read_text())
            files = [catalog_path, 'space-worlds/kingdom.js', 'space-worlds/cell.js',
                     'space-worlds/vendor/three-gltf.min.js', 'space-worlds/comic.css', 'space-worlds/comic.js']
            files.extend(sorted(path.relative_to(ROOT).as_posix() for path in (ROOT / 'space-worlds').glob('dragon*')))
            files.extend(sorted(path.relative_to(ROOT).as_posix() for path in (ROOT / 'space-worlds').glob('room*')
                                if path.suffix in {'.js', '.css'}))
            files.extend(sorted(path.relative_to(ROOT).as_posix() for path in (ROOT / 'room-assets').rglob('*')
                                if path.suffix in {'.glb', '.webp', '.mp3'}))
            for scene in catalog['worlds'].values():
                for group in scene.values():
                    files.extend(group.values())
            for folder in ('comic-assets', 'dragon-assets/notebook'):
                files.extend(sorted(path.relative_to(ROOT).as_posix() for path in (ROOT / folder).rglob('*')
                                    if path.suffix in {'.webp', '.mp3', '.mp4', '.json', '.woff2'}))
            files.extend(sorted(path.relative_to(ROOT).as_posix() for path in (ROOT / 'dragon-assets').glob('*.mp3')))
            files.append('dragon-assets/actors.json')
            files.append('dragon-assets/notebook/OFL.txt')
            embedded = {}
            for path in files:
                media = {'js': 'text/javascript', 'glb': 'model/gltf-binary'}.get(
                    path.rsplit('.', 1)[1], guess_type(path)[0] or 'application/octet-stream')
                data = b64encode((ROOT / path).read_bytes()).decode('ascii')
                embedded[path] = f'data:{media};base64,{data}'
            source = 'globalThis.spaceEmbeddedAssets = ' + json.dumps(embedded) + ';\n' + source
        if name == 'space.js':
            def embed_room(asset):
                data = (ROOT / asset.group()).read_bytes()
                return 'data:image/webp;base64,' + b64encode(data).decode('ascii')

            source = re.sub(r'space-assets/[a-z-]+\.webp', embed_room, source)
        if name == 'form-performance.js':
            expression = 'URL.createObjectURL(new Blob([' + json.dumps(worker) + '],{type:"text/javascript"}))'
            source, count = re.subn(r'new URL\("form-render-worker\.js[^"\n]*",document.currentScript.src\)', lambda _: expression, source)
            assert count == 1, 'Worker URL changed; review the bundler'
        return '<script>\n' + re.sub(r'</script', r'<\\/script', source, flags=re.I) + '\n</script>'

    html, styles = re.subn(r'<link rel="stylesheet" href="([^"]+)"(?: data-form-styles)?\s*/?>', css, html)
    html, scripts = re.subn(r'<script src="([^"]+)"></script>', script, html)
    assert (styles, scripts) == (5, 7), (styles, scripts)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(html)
    print(f'生成单文件预览：{args.output} ({args.output.stat().st_size:,} bytes)')


if __name__ == '__main__':
    build()
