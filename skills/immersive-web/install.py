#!/usr/bin/env python3
"""Install selected skill folders without overwriting any existing skill."""
import argparse
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
SOURCE = ROOT / 'library'
DEFAULT = [
    'immersive-web','immersive-art-direction','cinematic-web-motion','immersive-3d-scenes',
    'web-game-foundations','interactive-narrative','immersive-audio',
    'agentic-web-production','immersive-web-qa','gsap-core','gsap-timeline',
    'gsap-scrolltrigger','gsap-performance','nb3-live2d-studio'
]

def valid_source(path):
    return (path / 'SKILL.md').is_file() and (path / 'agents' / 'doubao.yaml').is_file()

def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument('--target', type=Path, required=True, help='Existing or new host-specific skills directory')
    p.add_argument('--skill', action='append', choices=DEFAULT, help='Install only this skill; repeat for multiple')
    p.add_argument('--dry-run', action='store_true')
    args = p.parse_args()
    selected = args.skill or DEFAULT
    errors = []
    for name in selected:
        src, dst = SOURCE / name, args.target / name
        if not valid_source(src): errors.append(f'{name}: invalid source package')
        if dst.exists(): errors.append(f'{name}: target exists; refusing to overwrite {dst}')
    if errors:
        print('\n'.join(errors), file=sys.stderr); return 2
    if not args.dry_run:
        args.target.mkdir(parents=True, exist_ok=True)
        for name in selected:
            shutil.copytree(SOURCE / name, args.target / name)
    for name in selected:
        print(('WOULD INSTALL' if args.dry_run else 'INSTALLED') + f' {name} -> {args.target / name}')
    print('Next: run the host validator and invoke a selected skill in a fresh agent/session. Copying alone does not prove host registration.')
    return 0
if __name__ == '__main__':
    raise SystemExit(main())
