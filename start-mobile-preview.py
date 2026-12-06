#!/usr/bin/env python3
"""Temporary, read-only preview origin for an HTTPS tunnel.

Only the site's runtime files are served, under a random preview path.
Run cloudflared tunnel --url http://127.0.0.1:8010 separately, then append
the printed preview path to its HTTPS address. No source is uploaded.
"""
import argparse
import json
import mimetypes
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import secrets
import socket
from urllib.parse import urlsplit


ROOT = Path(__file__).resolve().parent
ASSETS = frozenset((
    'index.html', 'space.css', 'space.js', 'space-worlds.js', 'form.css', 'form.js',
    'form-performance.css', 'form-performance.js', 'form-renderer.js',
    'form-render-worker.js', 'terrain.css', 'terrain.js', 'weft.css', 'weft.js', 'dusk-classroom/index.html',
))
ASSETS |= frozenset(
    file.relative_to(ROOT).as_posix()
    for directory in ('space-assets', 'space-worlds', 'space-world-assets', 'comic-assets', 'dragon-assets', 'room-assets', 'dusk-classroom')
    for file in (ROOT / directory).rglob('*')
    if file.is_file() and file.suffix in {'.js', '.css', '.json', '.webp', '.glb', '.gz', '.mp3', '.mp4', '.woff', '.woff2'}
)


def main():
    parser = argparse.ArgumentParser(description='学习手记手机临时预览源站')
    parser.add_argument('--port', type=int, default=8010)
    parser.add_argument('--host', default='127.0.0.1',
                        help='默认仅本机；电脑与手机在同一 Wi-Fi 时使用 0.0.0.0')
    parser.add_argument('--connection-file', type=Path,
                        help='将本次本地地址及随机预览路径保存到指定 JSON 文件')
    args = parser.parse_args()
    prefix = '/preview-' + secrets.token_urlsafe(18) + '/'

    class Handler(BaseHTTPRequestHandler):
        def do_GET(self):
            self.serve(body=True)

        def do_HEAD(self):
            self.serve(body=False)

        def serve(self, body):
            path = urlsplit(self.path).path
            name = path[len(prefix):] if path.startswith(prefix) else None
            if name == '':
                name = 'index.html'
            elif name == 'dusk-classroom/':
                name += 'index.html'
            if name not in ASSETS:
                self.send_error(404)
                return
            try:
                data = (ROOT / name).read_bytes()
            except OSError:
                self.send_error(404)
                return
            self.send_response(200)
            content_type = mimetypes.guess_type(name)[0] or 'application/octet-stream'
            self.send_header('Content-Type', content_type + '; charset=utf-8')
            self.send_header('Content-Length', str(len(data)))
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            self.send_header('X-Robots-Tag', 'noindex, nofollow, noarchive')
            self.send_header('Referrer-Policy', 'no-referrer')
            self.end_headers()
            if body:
                self.wfile.write(data)

        def log_message(self, format, *args):
            pass

    server = ThreadingHTTPServer((args.host, args.port), Handler)
    port = server.server_address[1]
    info = {'origin': f'http://127.0.0.1:{port}',
            'path': prefix, 'query': '?theme=form&review=mobile-q5'}
    if args.connection_file:
        args.connection_file.write_text(json.dumps(info, indent=2) + '\n')
    print(f"预览源站：{info['origin']}", flush=True)
    print(f"手机 HTTPS 地址后追加：{prefix}{info['query']}", flush=True)
    if args.host == '0.0.0.0':
        try:
            addresses = sorted({item[4][0] for item in
                                socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)
                                if not item[4][0].startswith('127.')})
        except OSError:
            addresses = []
        for address in addresses:
            print(f"同一 Wi-Fi 的手机可尝试：http://{address}:{port}{prefix}{info['query']}", flush=True)
        print('若地址不可达，请使用电脑的局域网 IPv4 地址；云环境地址不能直接供手机访问。', flush=True)
    print('仅开放网页资源；停止程序后预览失效。按 Ctrl+C 停止。', flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
