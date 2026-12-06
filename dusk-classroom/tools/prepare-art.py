"""Compress the source paintings and register the two painted face expressions."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates
from scipy.optimize import minimize


FACE = (384, 203, 256, 192)
REFERENCE = (255, 35, 518, 510)


def face_sheet(still, sources):
    x, y, width, height = FACE
    left, top, reference_width, reference_height = REFERENCE
    ys, xs = np.mgrid[y:y + height, x:x + width]
    base = np.asarray(still.convert('RGB'), dtype=float)[ys, xs]

    def feather(cx, cy, rx, ry, falloff=.34):
        distance = np.hypot((xs - cx) / rx, (ys - cy) / ry)
        alpha = np.clip((1 - distance) / falloff, 0, 1)
        return alpha * alpha * (3 - 2 * alpha)

    # Register against the nose, chin, and unaltered parts of the cheeks and hair.
    unchanged = (feather(508, 318, 23, 34) + feather(593, 301, 19, 24) +
                 feather(472, 309, 23, 24) + feather(510, 235, 45, 20) +
                 feather(544, 378, 28, 13)) > .5

    def register(name):
        edited = Image.open(sources / name).convert('RGB')
        data = np.asarray(edited.resize((reference_width, reference_height), Image.Resampling.LANCZOS), dtype=float)

        def warped(parameters):
            dx, dy, mx, my = parameters
            coords = ((ys - 306) * my + 306 - top + dy, (xs - 512) * mx + 512 - left + dx)
            return np.stack([map_coordinates(data[:, :, channel], coords, order=1) for channel in range(3)], -1)

        def error(parameters):
            difference = warped(parameters)[unchanged] - base[unchanged]
            return np.mean(np.abs(difference - np.median(difference, axis=0)))

        bounds = ((-8, 8), (-8, 8), (.96, 1.04), (.96, 1.04))
        shift = minimize(error, (0, 0, 1, 1), method='Powell', bounds=bounds).x
        patch = warped(shift)
        return np.clip(patch + np.median(base[unchanged] - patch[unchanged], axis=0), 0, 255)

    eyes = np.maximum(feather(449, 271, 46, 26, .42), feather(565, 253, 46, 28, .43))
    lips = feather(520, 353, 53, 25, .40)
    closed = register('xu-zhi-laugh.png')
    glance = register('xu-zhi-glance.png')

    sheet = Image.new('RGBA', (width, 4 * height))
    for index, (painting, matte) in enumerate(((closed, eyes), (glance, eyes), (glance, lips), (closed, lips))):
        patch = Image.fromarray(np.dstack((painting, 255 * matte)).astype('uint8'))
        sheet.paste(patch, (0, index * height))
    return sheet


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', type=Path, help='Directory extracted from the original art archive')
    args = parser.parse_args()
    assets = Path(__file__).resolve().parents[1] / 'assets'
    for name in ('classroom-wide', 'classroom-portrait'):
        with Image.open(args.sources / f'{name}.png') as plate:
            plate.save(assets / f'{name}.webp', quality=88, method=6)
    with Image.open(args.sources / 'xu-zhi.png') as portrait:
        portrait.save(assets / 'xu-zhi.webp', quality=91, method=6, exact=True)
        face_sheet(portrait, args.sources).save(assets / 'xu-zhi-face.webp', quality=94, alpha_quality=100, method=6, exact=True)


if __name__ == '__main__':
    main()
