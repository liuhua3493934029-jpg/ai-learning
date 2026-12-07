"""Build the editable Blender scene and the matching runtime glTF from painted layers.

Usage: blender -b -t 4 --python dusk-model/tools/build_model.py -- art/scene.json out/
Canvas and guide positions use source pixels, origin at the top left.
"""

import json
import math
import struct
import sys
from pathlib import Path

import bpy
import numpy as np


FPS = 24
DURATION = 16
SCALE = 512
CENTER = (512, 768)
ARGS = sys.argv[sys.argv.index('--') + 1:]
MANIFEST = Path(ARGS[0]).resolve()
OUTPUT = Path(ARGS[1]).resolve()
DATA = json.loads(MANIFEST.read_text())
TURN = json.loads((MANIFEST.parent / DATA['turn']).read_text())['landmarks']


def clamp(value, low=0.0, high=1.0):
    return max(low, min(high, value))


def smooth(value):
    value = clamp(value)
    return value * value * (3 - 2 * value)


def coord(x, y, z=0):
    return ((x - CENTER[0]) / SCALE, (CENTER[1] - y) / SCALE, z)


def rotate(x, y, cx, cy, degrees):
    angle = math.radians(degrees)
    c, s = math.cos(angle), math.sin(angle)
    return cx + c * (x - cx) - s * (y - cy), cy + s * (x - cx) + c * (y - cy)


def chest(x, y, lean, lift):
    """Project a shift in the upper body from the anchored waist."""
    weight = smooth((1110 - y) / 565)
    return x + lean * weight, y + (lift + lean * (x - 545) / 850) * weight


def head_turn(x, y, degrees, near):
    """Drive projected depth with a separately painted and registered turn."""
    if near:
        total = dx = dy = 0
        for (sx, sy), (tx, ty) in TURN.values():
            distance = (x - sx)**2 + (y - sy)**2
            weight = math.exp(-distance / 4900) / (distance + 235)
            dx += (tx - sx) * weight
            dy += (ty - sy) * weight
            total += weight
        amount = degrees / 32
        return x + dx * amount / total, y + dy * amount / total
    u = (x - 539) / 280
    v = (y - 315) / 340
    front = math.exp(-2.7 * u * u - 0.95 * v * v)
    depth = 21 + 22 * front
    yaw = math.radians(degrees)
    displacement = (x - 539) * (math.cos(yaw) - 1) + depth * math.sin(yaw)
    # Far cheek narrows and the jaw rotates around the entry into the neck.
    neck = 1 - 0.53 * smooth((y - 460) / 145)
    return x + displacement * neck, y - 0.064 * displacement * u


def head(x, y, pose, near=True):
    x, y = head_turn(x, y, pose[0], near)
    x, y = rotate(x, y, 552, 523, pose[1])
    x, y = chest(x, y, pose[4], pose[5])
    return x + pose[2], y + pose[3]


def pony(x, y, pose):
    """Crown follows the skull. Ends settle progressively later than the root."""
    lag = smooth((y - 85) / 745)
    x, y = rotate(x, y, 661, 71, pose[6] * lag)
    x += pose[7] * lag
    return head(x, y, pose, False)


def accessory(x, y, pose, pivot, sign=1):
    x, y = rotate(x, y, *pivot, pose[6] * sign * 0.48)
    return head(x, y, pose, False)


def sample_curve(keys, time):
    for start, end in zip(keys, keys[1:]):
        if start[0] <= time <= end[0]:
            ratio = smooth((time - start[0]) / (end[0] - start[0]))
            return start[1] + (end[1] - start[1]) * ratio
    return keys[0][1] if time < keys[0][0] else keys[-1][1]


# yaw, roll, neck x and y, shoulder translation x and y. Painted sleeve
# guide weights use this same clock and torso mass, including the follow-through.
PERFORMANCE = [
    (0, 'Settle',          0,  0,  0,   0,   0,  0),
    (.62, 'Eye lead',      0, -.6, -1,  -1,  -2, -2),
    (1.05, 'Listening',    4, -1.0, 1,  -3,   1, -3),
    (1.82, 'Look at board', 16, 3.7, 9, -3,  14, -4),
    (2.33, 'Hold gaze',   18,  4.4, 9,  -4,  15, -5),
    (3.03, 'Thinking',    15,  2.9, 6,   0,  13, -2),
    (3.49, 'Eyes return', 15,  1.7, 5,   1,  11, -1),
    (4.14, 'Return',      -3, -3.5,-4,  -5,  -4, -4),
    (4.56, 'Listen',      -2, -2.5,-4,  -5,  -5, -3),
    (5.34, 'Inhale',       0, -1.1,-4,  -5,  -9, -7),
    (5.95, 'I have time',  4,  1.4, 0,  -2,  -2, -4),
    (6.75, 'Warm smile',   4,  2.8, 3,   1,   2, -1),
    (7.40, 'Anticipation', 0,  0,  0,  -1,  -5, -4),
    (8.12, 'Lift elbow',  -3, -1.4,-2,   0, -13, -5),
    (8.77, 'Offer palm',  -2, -3.0,-7,   8, -22,  1),
    (9.20, 'Weight forward', 0,-3,-6,  10, -25,  4),
    (10.0, 'Waiting',      2, -1.7,-2,  12, -22,  4),
    (10.89,'Listen for answer', 0,-2.9,-3, 8,-19,  1),
    (11.49,'Acknowledge', -3, -2.9,-6,   2, -16, -4),
    (12.08,'Wrist eases', -5,  -.2,-4,   1, -13, -4),
    (12.61,'Weight back', -2,  2.0,-4,   0,  -8, -1),
    (13.34,'Lower sleeve', 1,  1.6, 2,  -3,   5, -2),
    (14.11,'Settling',     1, -1.2, 1,  -3,   2, -3),
    (14.90,'Rest',         0,  -.4, 0,  -1,   0, -1),
    (DURATION, 'End',      0,  0,  0,   0,   0,  0),
]


def animate_value(data, field, frame, value=None, group=None):
    if value is not None:
        setattr(data, field, value)
    data.keyframe_insert(data_path=field, frame=frame, **({'group': group} if group else {}))


def frame(time):
    return 1 + round(time * FPS)


def plane_material(name, filename):
    picture = bpy.data.images.load(str(MANIFEST.parent / filename), check_existing=True)
    picture.pack()
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.surface_render_method = 'BLENDED'
    material.use_backface_culling = False
    graph = material.node_tree
    graph.nodes.clear()
    paint = graph.nodes.new('ShaderNodeTexImage')
    paint.image = picture
    paint.extension = 'CLIP'
    paint.location = (-485, 40)
    clear = graph.nodes.new('ShaderNodeBsdfTransparent')
    clear.location = (-215, 145)
    mix = graph.nodes.new('ShaderNodeMixShader')
    mix.location = (35, 120)
    output = graph.nodes.new('ShaderNodeOutputMaterial')
    output.location = (270, 120)
    graph.links.new(paint.outputs['Color'], mix.inputs[2])
    graph.links.new(paint.outputs['Alpha'], mix.inputs[0])
    graph.links.new(clear.outputs[0], mix.inputs[1])
    graph.links.new(mix.outputs[0], output.inputs['Surface'])
    return material


def plate(name, entry, collection, step=25):
    x1, y1, x2, y2 = entry['bounds']
    xs = max(2, math.ceil((x2 - x1) / step))
    ys = max(2, math.ceil((y2 - y1) / step))
    points = [(x1 + (x2 - x1) * c / xs, y1 + (y2 - y1) * r / ys)
              for r in range(ys + 1) for c in range(xs + 1)]
    faces = []
    for r in range(ys):
        for c in range(xs):
            top = r * (xs + 1) + c
            bottom = top + xs + 1
            faces.append((top, bottom, bottom + 1, top + 1))
    return painted_mesh(name, entry, collection, points, faces)


def painted_mesh(name, entry, collection, points, faces, origin=None):
    bounds = entry['bounds']
    depth = entry['order'] * .001
    x1, y1, x2, y2 = bounds
    origin = origin or (512, 768)
    ox, oy, _ = coord(*origin)
    coordinates = [(x - ox, y - oy, depth) for x, y, _ in (coord(*pt) for pt in points)]
    mesh = bpy.data.meshes.new(f'{name} | paint mesh')
    mesh.from_pydata(coordinates, [], faces)
    mesh.update()
    uv = mesh.uv_layers.new(name='Paint UV')
    for corner in mesh.loops:
        x, y = points[corner.vertex_index]
        uv.data[corner.index].uv = ((x - x1) / (x2 - x1), 1 - (y - y1) / (y2 - y1))
    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    obj.location = (ox, oy, 0)
    obj['paint_order'] = entry['order']
    obj['art_file'] = entry['file']
    obj.data.materials.append(plane_material(name, entry['file']))
    return obj, points


def keyform(obj, name, points):
    if obj.data.shape_keys is None:
        obj.shape_key_add(name='Basis', from_mix=False)
    shape = obj.shape_key_add(name=name, from_mix=False)
    ox, oy, _ = obj.location
    for target, xy in zip(shape.data, points):
        x, y, _ = coord(*xy)
        target.co.x = x - ox
        target.co.y = y - oy
    return shape


def morph_poses(obj, points, poses, deform):
    """One corrective cage per authored pose. Adjacent cages share a weight sum."""
    animated = []
    for time, label, values in poses:
        changes = [deform(x, y, values) for x, y in points]
        displacement = max(math.dist(src, dst) for src, dst in zip(points, changes))
        animated.append((time, keyform(obj, label, changes) if displacement > .05 else None))
    for i, (time, shape) in enumerate(animated):
        if shape is None:
            continue
        if i > 0:
            animate_value(shape, 'value', frame(animated[i - 1][0]), 0.0)
        animate_value(shape, 'value', frame(time), 1.0)
        if i + 1 < len(animated):
            animate_value(shape, 'value', frame(animated[i + 1][0]), 0.0)


def grouped_poses(rows):
    """A damped follow-through baked into editable hair and ribbon cage keys."""
    times = [row[0] for row in rows]
    drivers = [(row[0], .64 * row[3] + .039 * row[6]) for row in rows]
    look = [(row[0], row[2]) for row in rows]
    d = v = 0
    shift = shift_v = 0
    at = {}
    for tick in range((DURATION + 1) * 120):
        t = tick / 120
        target = sample_curve(drivers, t) * 1.7
        v += ((target - d) * 96 - 11 * v) / 120
        d += v / 120
        target_shift = -0.67 * sample_curve(look, t)
        shift_v += ((target_shift - shift) * 83 - 10.2 * shift_v) / 120
        shift += shift_v / 120
        at[tick] = (d - target, shift - target_shift)
    result = []
    for row in rows:
        t, label, *pose = row
        result.append((t, label, pose + list(at[round(t * 120)])))
    # Capture overshoot after the strongest head leads as a separate hair key.
    hair = result.copy()
    for t in (1.47, 2.05, 3.85, 4.35, 7.8, 8.55, 9.51, 12.9, 13.67):
        values = [sample_curve(list(zip(times, (row[axis] for row in rows))), t)
                  for axis in range(2, 8)]
        hair.append((t, f'Hair drag {t:.2f}', values + list(at[round(t * 120)])))
    return result, sorted(hair)


def sample_rail(rail, fraction):
    value = clamp(fraction) * (len(rail) - 1)
    a = min(len(rail) - 2, int(value))
    t = value - a
    return tuple(x + (y - x) * t for x, y in zip(rail[a], rail[a + 1]))


def sleeve_grid(rails, along, across):
    left, right = rails
    points = []
    for r in range(along + 1):
        a, b = sample_rail(left, r / along), sample_rail(right, r / along)
        for c in range(across + 1):
            weight = c / across
            points.append(tuple(x + (y - x) * weight for x, y in zip(a, b)))
    return points


def grid_faces(along, across):
    for row in range(along):
        for col in range(across):
            a = row * (across + 1) + col
            b = a + across + 1
            yield (a, b, b + 1, a + 1)


def sleeve_cue(time):
    schedule = DATA['sleeve']['cues']
    for a, b in zip(schedule, schedule[1:]):
        if a[0] <= time <= b[0]:
            ratio = smooth((time - a[0]) / (b[0] - a[0]))
            weights = {a[1]: 1 - ratio}
            weights[b[1]] = weights.get(b[1], 0) + ratio
            return weights
    return {schedule[-1][1]: 1}


def by_weight(values, weights):
    return tuple(sum(weights.get(key, 0) * value[axis] for key, value in values.items())
                 for axis in range(len(next(iter(values.values())))))


def sleeve_pose(guide_table, weights):
    return [[by_weight({name: pair[rail][i] for name, pair in guide_table.items()}, weights)
             for i in range(len(next(iter(guide_table.values()))[rail]))] for rail in range(2)]


def ease_keys(action):
    for curve in action.fcurves:
        for point in curve.keyframe_points:
            if point.interpolation != 'CONSTANT':
                point.handle_left_type = 'AUTO_CLAMPED'
                point.handle_right_type = 'AUTO_CLAMPED'


def exposure(obj, intervals):
    """Traditional replacement drawings. No animated hand or face opacity."""
    states = {1: 0, frame(DURATION): 0}
    for start, end in intervals:
        states[frame(start)] = 1
        states[frame(end)] = 0
    for tick, visible in sorted(states.items()):
        obj.scale = (float(visible),) * 3
        animate_value(obj, 'scale', tick, group='Drawing exposure')
    obj['step_exposure'] = True
    for curve in obj.animation_data.action.fcurves:
        if curve.data_path == 'scale':
            for point in curve.keyframe_points:
                point.interpolation = 'CONSTANT'


def core_poses_for(times):
    values = [[(row[0], row[c]) for row in PERFORMANCE] for c in range(2, 8)]
    return {t: tuple(sample_curve(keys, t) for keys in values) for t in times}


def animate_arm(body_collection, hand_collection, core):
    data = DATA['sleeve']
    guides = {key: value['rails'] for key, value in data['poses'].items()}
    wrists = {key: value['wrist'] for key, value in data['poses'].items()}
    along, across = 28, 14
    sleeve, points = painted_mesh('Sleeve continuous cage', data['paint'], body_collection,
                                  sleeve_grid(guides['rest'], along, across), list(grid_faces(along, across)))
    sleeve['description'] = 'Connected shoulder-to-cuff mesh. Pose rails measured from painted sleeve drawings.'
    sleeve['fold_cues'] = json.dumps(data['cues'])
    install_fold_paint(sleeve, data)
    arm_times = sorted({p[0] for p in data['cues']} | {t for t, _, _ in core})
    core_table = core_poses_for(arm_times)
    arm_frame = []
    for t in arm_times:
        w = sleeve_cue(t)
        xy = sleeve_grid(sleeve_pose(guides, w), along, across)
        pose = core_table[t]
        arm_frame.append((t, pose, w, xy))
    sequence = []
    for time, pose, _, posed in arm_frame:
        positioned = [chest(x, y, pose[4], pose[5]) for x, y in posed]
        changed = any(math.dist(a, b) > .07 for a, b in zip(points, positioned))
        sequence.append((time, keyform(sleeve, f'Sleeve pose {time:.2f}', positioned) if changed else None))
    for i, (time, shape) in enumerate(sequence):
        if shape:
            for j in range(max(0, i - 1), min(len(sequence), i + 2)):
                animate_value(shape, 'value', frame(sequence[j][0]), float(i == j))

    carrier = bpy.data.objects.new('Wrist control | left', None)
    hand_collection.objects.link(carrier)
    carrier.empty_display_type = 'CIRCLE'
    carrier.empty_display_size = .05
    carrier['runtime_control'] = True
    for t, pose, weight, _ in arm_frame:
        wx, wy, roll = by_weight(wrists, weight)
        wx, wy = chest(wx, wy, pose[4], pose[5])
        carrier.location = coord(wx, wy)
        carrier.rotation_euler.z = math.radians(-roll)
        animate_value(carrier, 'location', frame(t), group='Wrist trajectory')
        animate_value(carrier, 'rotation_euler', frame(t), group='Wrist trajectory')

    for entry in data['hands']:
        name = entry['name']
        x, y, angle = entry['wrist']
        obj, _ = plate_at(name, entry, hand_collection, (x, y))
        obj.parent = carrier
        obj.location = (0, 0, 0)
        obj.rotation_euler.z = math.radians(angle)
        if not entry.get('intervals'):
            obj.hide_render = True
            obj.hide_viewport = True
            obj['reference_only'] = True
            continue
        exposure(obj, entry['intervals'])


def install_fold_paint(sleeve, data):
    graph = sleeve.data.materials[0].node_tree
    output = next(node for node in graph.nodes if node.type == 'MIX_SHADER')
    paint = next(node for node in graph.nodes if node.type == 'TEX_IMAGE')
    color, alpha = paint.outputs['Color'], paint.outputs['Alpha']
    for stage in ('mid', 'open'):
        name = f'Fold paint | {stage}'
        texture = graph.nodes.new('ShaderNodeTexImage')
        texture.label = name
        texture.extension = 'CLIP'
        texture.image = bpy.data.images.load(str(MANIFEST.parent / data['corrective'][stage]))
        texture.image.pack()
        surface = graph.nodes.new('ShaderNodeMixRGB')
        surface.label = name
        graph.links.new(color, surface.inputs[1])
        graph.links.new(texture.outputs['Color'], surface.inputs[2])
        surface_alpha = graph.nodes.new('ShaderNodeMixRGB')
        surface_alpha.label = f'{name} coverage'
        graph.links.new(alpha, surface_alpha.inputs[1])
        graph.links.new(texture.outputs['Alpha'], surface_alpha.inputs[2])
        for blend in (surface, surface_alpha):
            for time, pose in data['cues']:
                # The mid color stays selected until the open color completely
                # covers it. This yields barycentric weights in the same mesh.
                blend.inputs[0].default_value = float(pose == stage or (stage == 'mid' and pose == 'open'))
                blend.inputs[0].keyframe_insert('default_value', frame=frame(time), group=name)
        color, alpha = surface.outputs[0], surface_alpha.outputs[0]
    graph.links.new(color, output.inputs[2])
    graph.links.new(alpha, output.inputs[0])


def reconnect_base_paint(obj):
    graph = obj.data.materials[0].node_tree
    base = next(node for node in graph.nodes if node.type == 'TEX_IMAGE' and not node.label)
    output = next(node for node in graph.nodes if node.type == 'MIX_SHADER')
    graph.links.new(base.outputs['Color'], output.inputs[2])
    graph.links.new(base.outputs['Alpha'], output.inputs[0])
    graph.animation_data_clear()


def reduce_export_shapes(obj):
    """Bake compact orthogonal shape keys for WebGL; preserve the original .blend.

    Measure the bound in original art pixels for every authored shape. The
    converted tracks reconstruct the motion from these same component vectors.
    """
    keys = obj.data.shape_keys
    if keys is None or len(keys.key_blocks) <= 4:
        return
    originals = list(keys.key_blocks)
    count = len(originals[0].data) * 3

    def points(key):
        values = np.empty(count, dtype=np.float32)
        key.data.foreach_get('co', values)
        return values.astype(np.float64)

    basis = points(originals[0])
    delta = np.array([points(key) - basis for key in originals[1:]])
    u, singular, components = np.linalg.svd(delta, full_matrices=False)
    amplitude = u * singular
    error = 0.0
    for rank in range(1, len(singular) + 1):
        error = float(np.max(np.abs(delta - amplitude[:, :rank] @ components[:rank]))) * SCALE
        if error < .07:
            break
    if rank == len(singular):
        return
    frames = list(range(1, frame(DURATION) + 1))
    curves = {curve.data_path: curve for curve in keys.animation_data.action.fcurves}
    authored = np.array([[curves[key.path_from_id('value')].evaluate(tick) for tick in frames]
                         for key in originals[1:]])
    blend = authored.T @ amplitude[:, :rank]
    obj['export_original_cages'] = len(originals) - 1
    obj['export_form_error_px'] = error
    obj['export_motion_error_px'] = float(np.max(np.abs(authored.T @ delta - blend @ components[:rank]))) * SCALE
    obj.shape_key_clear()
    obj.shape_key_add(name='Basis', from_mix=False)
    for index in range(rank):
        key = obj.shape_key_add(name=f'Web shape {index + 1}', from_mix=False)
        factor = np.max(np.abs(blend[:, index])) * 1.00001
        key.data.foreach_set('co', (basis + components[index] * factor).astype(np.float32))
        key.slider_min = -1
        for tick, value in zip(frames, blend[:, index] / factor):
            animate_value(key, 'value', tick, float(value))
    action = obj.data.shape_keys.animation_data.action
    for curve in action.fcurves:
        for point in curve.keyframe_points:
            point.interpolation = 'LINEAR'


def plate_at(name, entry, collection, pivot):
    x1, y1, x2, y2 = entry['bounds']
    return painted_mesh(name, entry, collection,
                        [(x1, y1), (x1, y2), (x2, y2), (x2, y1)], [(0, 1, 2, 3)], pivot)


def rest_breath(obj, points, role):
    """Sparse continuous chest and cloth expanding by different amounts."""
    shifted = []
    for x, y in points:
        weight = smooth((1170 - y) / 480)
        ym = -3.8 * weight if role != 'head' else -1.8
        xm = (x - 547) * .009 * weight if role == 'body' else 0
        shifted.append((x + xm, y + ym))
    shape = keyform(obj, 'Breath volume', shifted)
    for t, w in ((0, .26), (.88, .73), (2.44, .27), (3.55, .11), (5.39, .90),
                 (6.55, .24), (7.34, .32), (8.88, .08), (10.55, .54), (12.22, .86),
                 (13.48, .42), (14.58, .16), (16, .26)):
        animate_value(shape, 'value', frame(t), w)


def create_collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def normalize_web_clip(path):
    """Join Blender's independent object curves into one synchronized web clip.

    Blender samples combined TRS channels as LINEAR. Change only marked
    drawing scales to STEP. Wrist rotations and positions remain continuous.
    """
    model = path.read_bytes()
    magic, version, _ = struct.unpack_from('<III', model)
    length, kind = struct.unpack_from('<II', model, 12)
    document = json.loads(model[20:20 + length])
    binary = bytearray(model[20 + length:])
    merged = {'name': 'After school', 'channels': [], 'samplers': []}
    seen = set()
    for animation in document['animations']:
        offset = len(merged['samplers'])
        for entry in animation['channels']:
            target = entry['target']
            channel = (target['node'], target['path'])
            if channel in seen:
                raise ValueError(f'Competing animation channels for {channel}')
            seen.add(channel)
            extra = document['nodes'][target['node']].get('extras', {})
            if target['path'] == 'scale' and extra.get('step_exposure'):
                animation['samplers'][entry['sampler']]['interpolation'] = 'STEP'
            entry['sampler'] += offset
            merged['channels'].append(entry)
        merged['samplers'].extend(animation['samplers'])
    document['animations'] = [merged]
    for index in {sampler['input'] for sampler in merged['samplers']}:
        accessor = document['accessors'][index]
        view = document['bufferViews'][accessor['bufferView']]
        start = 8 + view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
        stride = view.get('byteStride', 4)
        for i in range(accessor['count']):
            offset = start + stride * i
            timestamp, = struct.unpack_from('<f', binary, offset)
            struct.pack_into('<f', binary, offset, round((timestamp - 1 / FPS) * FPS) / FPS)
        for field in ('min', 'max'):
            accessor[field] = [round((accessor[field][0] - 1 / FPS) * FPS) / FPS]
    content = json.dumps(document, ensure_ascii=False, separators=(',', ':')).encode()
    content += b' ' * ((-len(content)) % 4)
    path.write_bytes(struct.pack('<IIIII', magic, version, 20 + len(content) + len(binary), len(content), kind)
                     + content + binary)


def build():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = 'After school | Xu Zhi'
    scene.frame_start = 1
    scene.frame_end = frame(DURATION)
    scene.render.fps = FPS
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1536
    scene.render.resolution_percentage = 100
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.render.film_transparent = True
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    OUTPUT.mkdir(parents=True, exist_ok=True)
    art = create_collection('01 | Underpainting, uniform and hair')
    anatomy = create_collection('02 | Shoulder to wrist')
    acting = create_collection('03 | Hand drawings and face exposures')
    studio = create_collection('04 | Camera and guides')
    native, hair = grouped_poses(PERFORMANCE)
    shaders = {
        'body': lambda x, y, p: chest(x, y, p[4], p[5]),
        'head': head,
        'pony': pony,
        'ribbon': lambda x, y, p: accessory(x, y, p, (641, 73)),
        'forelock': lambda x, y, p: accessory(x, y, p, (387, 446), -1),
    }
    for entry in DATA['layers']:
        role = entry['role']
        is_face = 'intervals' in entry
        group = acting if is_face else art
        obj, points = plate(entry['name'], entry, group, 16 if role == 'head' else 31)
        morph_poses(obj, points, hair if role in {'pony', 'ribbon', 'forelock'} else native, shaders[role])
        if role in {'body', 'head'}:
            rest_breath(obj, points, role)
        if is_face:
            exposure(obj, entry['intervals'])
    animate_arm(anatomy, acting, native)
    for action in bpy.data.actions:
        ease_keys(action)
    for name, t in (('Eyes lead', .63), ('Blackboard', 1.82), ('Line starts', 6),
                    ('Lift elbow', 8.12), ('Palm open', 8.77), ('Lower', 12.3)):
        scene.timeline_markers.new(name, frame=frame(t))
    camera_data = bpy.data.cameras.new('Original art gate')
    camera_data.type = 'ORTHO'
    camera_data.ortho_scale = 3
    cam = bpy.data.objects.new('Art gate | 1024 x 1536', camera_data)
    studio.objects.link(cam)
    cam.location = (0, 0, 8)
    scene.camera = cam
    scene['license_notes'] = 'See ASSETS.md. Source paintings and original character are project assets.'
    scene['runtime'] = '16-second keyed performance. See source layer manifest and OpenRaster stack.'
    scene.frame_set(scene.frame_start)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == 'VIEW_3D':
                area.spaces.active.region_3d.view_perspective = 'CAMERA'
                area.spaces.active.shading.type = 'MATERIAL'
                area.spaces.active.overlay.show_overlays = False
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(OUTPUT / 'xu-zhi.blend'))
    for obj in bpy.context.scene.objects:
        obj.select_set((obj.type == 'MESH' and not obj.get('reference_only')) or obj.get('runtime_control', False))
        if not obj.select_get() or obj.type != 'MESH':
            continue
        reduce_export_shapes(obj)
        if 'fold_cues' in obj:
            reconnect_base_paint(obj)
    scene.frame_set(scene.frame_start)
    glb = OUTPUT / 'xu-zhi.glb'
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', use_selection=True,
                              export_yup=False, export_extras=True, export_animations=True,
                              export_animation_mode='SCENE', export_morph=True, export_morph_animation=True,
                              export_morph_normal=False, export_force_sampling=True, export_frame_step=1)
    normalize_web_clip(glb)


build()
