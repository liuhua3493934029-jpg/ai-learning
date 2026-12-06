"""Pack approved art, painted limb cels and their pivots into one actor atlas."""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy.ndimage import binary_dilation, label


def select(painting, points, softness=1.2):
    mask = Image.new('L', painting.size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    layer = painting.copy()
    area = np.asarray(mask.filter(ImageFilter.GaussianBlur(softness)), dtype=float) / 255
    layer.putalpha(Image.fromarray(np.uint8(area * np.asarray(layer.getchannel('A')))))
    return layer


def sleeve(painting, crop, start, end, length, trim_cuff=False):
    # Align the axis once during packing. Runtime articulation uses rotations only.
    tile = painting.crop(crop)
    alpha = np.asarray(tile.getchannel('A'))
    regions, _ = label(alpha > 70)
    count = np.bincount(regions.ravel())
    component = regions == (np.argmax(count[1:]) + 1)
    cleaned = alpha * binary_dilation(component, iterations=2)
    tile.putalpha(Image.fromarray(cleaned.astype('uint8')))
    angle = math.atan2(end[0] - start[0], end[1] - start[1])
    inverse_scale = math.dist(start, end) / length
    c = math.cos(angle) * inverse_scale
    s = math.sin(angle) * inverse_scale
    origin_x, origin_y = 130, 69
    matrix = (c, s, start[0] - c * origin_x - s * origin_y - crop[0],
              -s, c, start[1] + s * origin_x - c * origin_y - crop[1])
    height = length + (72 if trim_cuff else 155)
    fitted = tile.transform((260, height), Image.Transform.AFFINE, matrix, Image.Resampling.BICUBIC)
    return fitted, (origin_x, origin_y)


def elbow_fold(painting, crop):
    # Use the cel's painted folds beneath the overlap at the hinge.
    fold = painting.crop(crop).resize((159, 148), Image.Resampling.LANCZOS)
    mask = Image.new('L', fold.size)
    ImageDraw.Draw(mask).ellipse((1, 1, 157, 146), fill=255)
    alpha = np.asarray(fold.getchannel('A'), dtype=float)
    fold.putalpha(Image.fromarray(np.uint8(alpha * np.asarray(mask.filter(ImageFilter.GaussianBlur(3))) / 255)))
    return fold


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('approved', type=Path)
    parser.add_argument('sleeves', type=Path)
    parser.add_argument('hands', type=Path, help='Directory with rig hand PNGs and sprite-anchors.json')
    args = parser.parse_args()
    target = Path(__file__).resolve().parents[1]
    hero = Image.open(args.approved).convert('RGBA')
    painting = Image.open(args.sleeves).convert('RGBA')

    # The mattes intersect only the original image. Its hair, face, accessories
    # and clothes remain the same artwork through every exposed hand drawing.
    body = select(hero, [(310, 540), (446, 509), (477, 479), (600, 477),
        (640, 496), (691, 517), (736, 554), (771, 618), (766, 719), (760, 826),
        (748, 947), (749, 1013), (773, 1090), (765, 1228),
        (786, 1303), (821, 1418), (853, 1536), (168, 1536),
        (164, 1410), (213, 1337), (208, 1303), (0, 1320), (0, 1005),
        (232, 968), (271, 905), (295, 809), (310, 717)])
    head = select(hero, [(230, 0), (1023, 0), (1023, 851), (829, 862), (810, 829),
        (808, 756), (818, 662), (747, 605), (698, 584), (637, 538), (616, 509),
        (602, 503), (567, 520), (537, 527), (494, 520), (459, 506), (428, 518),
        (404, 571), (367, 586), (328, 564), (303, 551), (284, 488), (281, 440), (230, 432)], 1.6)
    head_rgb = np.asarray(head.convert('RGB'), dtype=float)
    luma = .22 * head_rgb[:, :, 0] + .70 * head_rgb[:, :, 1] + .08 * head_rgb[:, :, 2]
    head_alpha = np.asarray(head.getchannel('A'), dtype=float).copy()
    head_alpha[515:, 647:] *= np.clip((187-luma[515:, 647:])/27, 0, 1)
    head.putalpha(Image.fromarray(np.uint8(head_alpha)))
    # Preserve both long, dark front locks where they cross the collar and bag strap.
    locks = select(hero, [(349, 476), (446, 445), (452, 487), (422, 550),
        (417, 619), (436, 655), (447, 716), (459, 774), (494, 801),
        (459, 861), (396, 868), (350, 806), (345, 750), (359, 704), (350, 657)], 1)
    lock_alpha = np.asarray(locks.getchannel('A'), dtype=float)
    lock_rgb = np.asarray(locks.convert('RGB'), dtype=float)
    luma = .22 * lock_rgb[:, :, 0] + .70 * lock_rgb[:, :, 1] + .08 * lock_rgb[:, :, 2]
    locks.putalpha(Image.fromarray(np.uint8(lock_alpha * np.clip((159-luma)/25, 0, 1))))

    parts = []
    for name, layer in [('body', body), ('head', head), ('locks', locks)]:
        left, top, right, bottom = layer.getchannel('A').getbbox()
        parts.append((name, layer.crop((left, top, right, bottom)), {'origin': [left, top]}))
    for name, bounds, start, end, length, trim in [
        ('leftUpper', (117, 8, 515, 652), (330, 90), (283, 576), 339, False),
        ('rightUpper', (174, 660, 545, 1312), (329, 746), (342, 1225), 366, False),
        ('leftLower', (708, 10, 1027, 502), (848, 90), (862, 470), 313, True),
        ('rightLower', (690, 659, 1027, 1181), (851, 753), (841, 1136), 324, True),
    ]:
        image, origin = sleeve(painting, bounds, start, end, length, trim)
        parts.append((name, image, {'pivot': origin}))
    parts.extend((name, elbow_fold(painting, area), {'pivot': [79, 77]}) for name, area in [
        ('leftElbow', (208, 397, 404, 548)), ('rightElbow', (244, 1051, 442, 1200))])

    hands = json.loads((args.hands / 'sprite-anchors.json').read_text())
    for name, info in hands.items():
        texture = Image.open(args.hands / (name + '.png')).convert('RGBA')
        scale = info['scaleToHero']
        texture = texture.resize(tuple(round(length * scale) for length in texture.size), Image.Resampling.LANCZOS)
        wrist = [round(at * scale, 1) for at in info['wrist']]
        axis = math.degrees(math.atan2(info['wrist'][1] - info['pivot'][1],
                                       info['wrist'][0] - info['pivot'][0]))
        parts.append((name, texture, {'pivot': wrist, 'axis': round(axis, 3)}))

    packed, atlas = {}, Image.new('RGBA', (2048, 2048))
    x = y = row = 0
    for name, texture, details in sorted(parts, key=lambda item: -item[1].height):
        if x + texture.width > atlas.width:
            x = 0
            y += row + 3
            row = 0
        assert y + texture.height <= atlas.height
        atlas.paste(texture, (x, y))
        packed[name] = {'rect': [x, y, texture.width, texture.height], **details}
        x += texture.width + 3
        row = max(row, texture.height)
    atlas.crop((0, 0, atlas.width, y + row)).save(target/'assets/actor-performance.webp', quality=93, method=6, exact=True)
    (target/'actor-art.js').write_text('// Source rectangles and pivots generated by tools/prepare-performance.py.\n'
        + 'export const actorArt = ' + json.dumps(packed, separators=(',', ':')) + ';\n')


if __name__ == '__main__':
    main()
