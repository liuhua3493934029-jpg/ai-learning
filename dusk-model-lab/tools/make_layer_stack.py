"""Write GIMP/Krita OpenRaster with repair layers and hidden expression plates.

python3 make_layer_stack.py repaired/scene.json prior/scene.json out.ora
"""
from io import BytesIO
import json
from pathlib import Path
import sys
from xml.etree import ElementTree as ET
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile

from PIL import Image

repaired, prior, out = map(Path, sys.argv[1:])
base = json.loads(prior.read_text())['sleeve']
# The previously established neutral arm and hand are included as a reference.
# Expression switch drawings are editable but start hidden in the ORA.
paint = [(entry, repaired.parent) for entry in json.loads(repaired.read_text())['layers']]
paint += [(base['paint'], prior.parent), (base['hands'][0], prior.parent)]
paint.sort(key=lambda row: row[0]['order'], reverse=True)
xml = ET.Element('image', {'version': '0.0.3', 'w': '1024', 'h': '1536', 'name': '许栀 · 发根与头颈补绘'})
stack = ET.SubElement(xml, 'stack')
merged = Image.new('RGBA', (1024, 1536))


def png(im):
    result = BytesIO()
    im.save(result, format='PNG')
    return result.getvalue()


with ZipFile(out, 'w', compression=ZIP_DEFLATED, compresslevel=6) as archive:
    archive.writestr('mimetype', 'image/openraster', compress_type=ZIP_STORED)
    for index, (descriptor, directory) in enumerate(paint):
        x, y, x2, y2 = descriptor['bounds']
        art = Image.open(directory / descriptor['file']).convert('RGBA')
        if art.size != (x2 - x, y2 - y):
            raise ValueError(f"Artwork dimensions do not match {descriptor['file']}")
        src = f'data/{index:02d}.png'
        attrs = {'name': descriptor['name'], 'src': src, 'x': str(x), 'y': str(y),
                 'visibility': 'hidden' if 'intervals' in descriptor and descriptor != base['hands'][0] else 'visible',
                 'opacity': '1.0', 'composite-op': 'svg:src-over'}
        ET.SubElement(stack, 'layer', attrs)
        archive.writestr(src, png(art))
    for child, (descriptor, directory) in zip(reversed(list(stack)), reversed(paint)):
        if child.get('visibility') == 'visible':
            merged.alpha_composite(Image.open(directory / descriptor['file']).convert('RGBA'), tuple(descriptor['bounds'][:2]))
    archive.writestr('stack.xml', ET.tostring(xml, encoding='utf-8', xml_declaration=True))
    archive.writestr('mergedimage.png', png(merged))
    merged.thumbnail((256, 256), Image.Resampling.LANCZOS)
    archive.writestr('Thumbnails/thumbnail.png', png(merged))
