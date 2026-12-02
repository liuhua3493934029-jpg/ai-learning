#!/usr/bin/env python3
"""Run current release checks with frozen runtime hashes and separate reports."""
from pathlib import Path
import argparse
import hashlib
import json
import os
import subprocess


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    parser.add_argument('--suite', choices=['all', 'published', 'matrix', 'form'], default='all')
    parser.add_argument('--start-at', help='Resume at the first group with this test name')
    parser.add_argument('--only', help='Run only the named test in the selected suite')
    args = parser.parse_args()
    root = Path(__file__).resolve().parent.parent
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    assets = ['index.html', 'space.css', 'space.js', 'space-worlds.js', 'terrain.css', 'terrain.js',
              'weft.css', 'weft.js', 'form.css', 'form.js', 'form-performance.css',
              'form-performance.js', 'form-renderer.js', 'form-render-worker.js']
    assets += sorted(file.relative_to(root).as_posix() for file in (root / 'space-assets').glob('*.webp'))
    for directory in ['space-worlds', 'space-world-assets', 'comic-assets', 'dragon-assets']:
        assets += sorted(file.relative_to(root).as_posix() for file in (root / directory).rglob('*')
                         if file.is_file() and file.suffix not in {'.md', '.txt'})

    def hashes():
        return {name: hashlib.sha256((root / name).read_bytes()).hexdigest() for name in assets}

    initial = hashes()
    published = [('chromium', name) for name in ['space-smoke', 'space-cell', 'space-handoff', 'space-comic',
                                               'space-dragon', 'weft-smoke', 'interaction-smoke']]
    matrix = [(engine, 'five-theme-integration') for engine in ['chromium', 'webkit']]
    form = [(engine, name) for name in [
        'form-route-framing', 'form-course-pace', 'form-course-keyboard',
        'form-course-title-fit', 'form-short-courses', 'form-entry',
        'form-course-journey', 'form-course-theater', 'form-course-morph',
        'form-course-surface', 'form-course-confirmation', 'form-course-transitions',
        'form-daily', 'form-mobile-preview',
    ] for engine in ['chromium', 'webkit']]
    form += [('chromium', 'form-native-zoom'), ('chromium', 'form-smoke')]
    groups = {'all': published + matrix + form, 'published': published,
              'matrix': matrix, 'form': form}[args.suite]
    if args.start_at:
        start = next((i for i, (_, name) in enumerate(groups) if name == args.start_at), None)
        if start is None:
            parser.error('Unknown starting test')
        groups = groups[start:]
    if args.only:
        groups = [group for group in groups if group[1] == args.only]
        if not groups:
            parser.error('Unknown selected test')
    results = []
    for engine, name in groups:
        assert hashes() == initial, 'Runtime changed during verification'
        env = {**os.environ, 'BROWSER': engine, 'REVIEW_DIR': str(output / 'published'),
               'FORM_REVIEW_DIR': str(output / 'checks'), 'DRAGON_REVIEW_DIR': str(output / 'dragon'),
               'CHROMIUM_PATH': os.environ.get('CHROMIUM_PATH', '/usr/bin/chromium')}
        result = subprocess.run(['node', str(root / 'tests' / (name + '.cjs'))],
                                cwd=root, env=env, capture_output=True, text=True)
        row = {'engine': engine, 'test': name, 'exitCode': result.returncode,
               'output': result.stdout + result.stderr, 'runtimeSha256': initial}
        results.append(row)
        (output / 'regression.json').write_text(json.dumps(results, ensure_ascii=False, indent=2) + '\n')
        print(f"{engine} {name}: {result.returncode}\n{row['output']}", flush=True)
        assert hashes() == initial, 'Runtime changed during verification'
        if result.returncode:
            raise SystemExit(result.returncode)
    print(f'PASS {len(results)} release groups; all {len(assets)} runtime hashes unchanged.', flush=True)


if __name__ == '__main__':
    main()
