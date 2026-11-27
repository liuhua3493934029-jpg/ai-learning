#!/usr/bin/env python3
"""Bundle the existing website into one offline HTML, without changing sources."""
import argparse
from base64 import b64encode
import json
from pathlib import Path
import re


ROOT = Path(__file__).resolve().parent


def build():
    parser = argparse.ArgumentParser(description='生成学习手记单文件手机预览')
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    html = (ROOT / 'index.html').read_text()
    # A file opened directly has no theme query. Preserve the normal switcher
    # and stored preference, with the review theme as its initial default.
    html = html.replace('<html lang="zh-CN">', '<html lang="zh-CN" data-theme="form">', 1)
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
        assert name in {'space.js', 'terrain.js', 'weft.js', 'form.js', 'form-renderer.js', 'form-performance.js'}, name
        source = (ROOT / name).read_text()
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
    assert (styles, scripts) == (5, 6), (styles, scripts)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(html)
    print(f'生成单文件预览：{args.output} ({args.output.stat().st_size:,} bytes)')


if __name__ == '__main__':
    build()
