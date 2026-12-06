"""Compress the source paintings and register localized face expressions."""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import binary_fill_holes, gaussian_filter, map_coordinates
from scipy.optimize import minimize


FACE = (396, 267, 292, 192)
REFERENCE = (360, 210, 360, 330)


def feather(xs, ys, cx, cy, rx, ry, falloff):
    distance = np.hypot((xs - cx) / rx, (ys - cy) / ry)
    alpha = np.clip((1 - distance) / falloff, 0, 1)
    return alpha * alpha * (3 - 2 * alpha)


def face_sheet(still, sources):
    x, y, width, height = FACE
    left, top, reference_width, reference_height = REFERENCE
    ys, xs = np.mgrid[y:y + height, x:x + width]
    base = np.asarray(still.convert('RGB'), dtype=float)

    # The bangs, pin, nose and chin give stable landmarks even when the eyes close.
    ref_y, ref_x = np.mgrid[top:top + reference_height:2, left:left + reference_width:2]
    landmarks = ((386, 276, 25, 38), (519, 275, 20, 39), (541, 371, 23, 22),
                 (454, 421, 26, 28), (641, 409, 28, 27), (555, 479, 48, 24))
    unchanged = sum(feather(ref_x, ref_y, *location, .5) for location in landmarks) > .56
    py, px = ref_y[unchanged], ref_x[unchanged]
    stable = base[py, px]

    def register(name):
        with Image.open(sources / name) as edited:
            data = np.asarray(edited.convert('RGB').resize((reference_width, reference_height), Image.Resampling.LANCZOS), dtype=float)

        def warped(x, y, shift):
            dx, dy, mx, my = shift
            coords = ((y - 366) * my + 366 - top + dy, (x - 540) * mx + 540 - left + dx)
            return np.stack([map_coordinates(data[:, :, channel], coords, order=1, mode='nearest')
                             for channel in range(3)], -1)

        def error(shift):
            difference = warped(px, py, shift) - stable
            return np.mean(np.abs(difference - np.median(difference, axis=0)))

        bounds = ((-15, 15), (-15, 15), (.93, 1.07), (.93, 1.07))
        shift = minimize(error, (0, 0, 1, 1), method='Powell', bounds=bounds).x
        cast = np.median(stable - warped(px, py, shift), axis=0)
        return np.clip(warped(xs, ys, shift) + cast, 0, 255)

    eyes = np.maximum(feather(xs, ys, 458, 345, 64, 42, .29),
                      feather(xs, ys, 610, 325, 63, 42, .29))
    lips = feather(xs, ys, 547, 425, 45, 32, .27)
    closed = register('xu-zhi-blink.png')
    glance = register('xu-zhi-glance.png')
    smile = register('xu-zhi-smile.png')

    sheet = Image.new('RGBA', (width, 4 * height))
    for index, (painting, matte) in enumerate(((closed, eyes), (glance, eyes), (glance, lips), (smile, lips))):
        patch = Image.fromarray(np.dstack((painting, 255 * matte)).astype('uint8'))
        sheet.paste(patch, (0, index * height))
    return sheet


def ribbon(source):
    # ImageGen supplied a neutral preview matte. Extract the painted ribbon's silhouette.
    with Image.open(source) as painting:
        rgb = np.asarray(painting.convert('RGB'))
    silhouette = binary_fill_holes(np.ptp(rgb, axis=2) > 16)
    matte = Image.fromarray(np.uint8(255 * gaussian_filter(silhouette.astype(float), .65)))
    art = Image.fromarray(rgb)
    art.putalpha(matte)
    art = art.crop(matte.getbbox())
    art.thumbnail((472, 84), Image.Resampling.LANCZOS)
    return art


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sources', type=Path, help='Directory extracted from the original art archive')
    args = parser.parse_args()
    assets = Path(__file__).resolve().parents[1] / 'assets'
    for framing in ('wide', 'portrait'):
        with Image.open(args.sources / f'classroom-{framing}.png') as plate:
            plate.save(assets / f'classroom-golden-{framing}.webp', quality=89, method=6)
    with Image.open(args.sources / 'xu-zhi.png') as portrait:
        portrait.save(assets / 'xu-zhi-golden.webp', quality=91, method=6, exact=True)
        face_sheet(portrait, args.sources).save(assets / 'xu-zhi-golden-face.webp', quality=94, alpha_quality=100, method=6, exact=True)
    ribbon(args.sources / 'bow-ornament.png').save(assets / 'bow-ornament.webp', quality=93, method=6, exact=True)


if __name__ == '__main__':
    main()
