"""Register repainted joining parts against the previous rig's 1024×1536 atlas.

Usage: python3 prepare_art.py PRIOR_ATLAS REPAINTED_1024_PNGS OUTPUT_DIR
The prior atlas provides the unchanged face exposures, next to its scene.json.
"""
import json
from pathlib import Path
from shutil import copy2
import sys

from PIL import Image

previous, repainted, output = map(Path, sys.argv[1:4])
output.mkdir(parents=True, exist_ok=True)
manifest = json.loads((previous / 'scene.json').read_text())
parts = {}
for descriptor in manifest['layers']:
    name = descriptor['file']
    replacement = repainted / name
    if replacement.exists():
        art = Image.open(replacement).convert('RGBA')
        if art.size != (1024, 1536):
            raise ValueError(f'{replacement} does not match the original 1024×1536 atlas')
        box = art.getchannel('A').getbbox()
        if box is None:
            raise ValueError(f'{name} has empty alpha')
        box = [max(0, box[0] - 2), max(0, box[1] - 2), min(1024, box[2] + 2), min(1536, box[3] + 2)]
        art.crop(box).save(output / name, optimize=True)
        descriptor = {**descriptor, 'bounds': box}
    else:
        copy2(previous / name, output / name)
    parts[name] = descriptor
neck = repainted / 'neck.png'
if not neck.exists():
    raise ValueError('The repaired rig requires a continuous neck underlay')
paint = Image.open(neck).convert('RGBA')
assert paint.size == (1024, 1536)
box = paint.getchannel('A').getbbox()
paint.crop(box).save(output / 'neck.png', optimize=True)
parts['neck.png'] = {'name': 'Neck continuity | upper skin skinned to skull, base to chest',
                     'bounds': box, 'file': 'neck.png', 'order': 18, 'role': 'neck'}
manifest['layers'] = sorted(parts.values(), key=lambda item: item['order'])
for name in [manifest['turn'], *manifest['sleeve']['corrective'].values()]:
    copy2(previous / name, output / name)
(output / 'scene.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + '\n')
