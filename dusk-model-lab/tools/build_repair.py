"""Build an editable Blender rig and web model from an approved painted character.

blender -b -t 2 --python build_repair.py -- old.blend repaired/scene.json output
The previous .blend supplies the independent wrist/sleeve performance and license.
"""
from functools import lru_cache
import json
import math
from pathlib import Path
import struct
import sys

import bpy
import numpy as np
from mathutils import Matrix

PRIOR, MANIFEST, OUTPUT = map(Path, sys.argv[sys.argv.index('--') + 1:])
PROGRAM = json.loads((Path(__file__).parent / 'poses.json').read_text())
ART = json.loads(MANIFEST.read_text())
FPS = PROGRAM['fps']
END = PROGRAM['end']
FRAME_END = 1 + round(END * FPS)
PIVOT = (551, 513)


def clamp(x):
    return min(1., max(0., x))


def smooth(x):
    x = clamp(x)
    return x * x * (3 - 2 * x)


def atlas(x, y, depth=0):
    return (x - 512) / 512, (768 - y) / 512, depth


def frame(time):
    return 1 + round(time * FPS)


def chest_weight(y):
    return smooth((1110 - y) / 565)


def neck_weight(y):
    return 1 - smooth((y - 498) / 102)


def interpolated(keys, moment):
    for left, right in zip(keys, keys[1:]):
        if left[0] <= moment <= right[0]:
            ratio = smooth((moment - left[0]) / (right[0] - left[0]))
            return [a + (b - a) * ratio for a, b in zip(left[1:], right[1:])]
    return keys[-1][1:] if moment > keys[-1][0] else keys[0][1:]


@lru_cache(maxsize=1)
def yaw_guides():
    controls = json.loads((MANIFEST.parent / ART['turn']).read_text())['landmarks']
    # The approved direction drawing pins the face and the knot. Additional
    # guides extend the same field through hidden root paint and behind the chest.
    support = (
        ((292, 232), (300, 232)), ((256, 400), (261, 398)),
        ((327, 490), (336, 492)), ((376, 510), (394, 509)),
        ((406, 534), (423, 534)), ((434, 600), (445, 601)),
        ((398, 815), (411, 815)), ((707, 167), (718, 164)),
        ((778, 184), (792, 182)), ((719, 337), (733, 337)),
        ((816, 408), (835, 408)), ((825, 560), (840, 563)),
        ((930, 681), (945, 682)), ((907, 819), (925, 819)),
        ((575, 590), (578, 590)), ((641, 600), (644, 600)),
    )
    return (*controls.values(), *support)


@lru_cache(maxsize=60000)
def yaw_offset(x, y, direction):
    local_x = x if direction > 0 else 1092 - x
    denominator = dx = dy = 0.
    for (sx, sy), (tx, ty) in yaw_guides():
        dist = (local_x - sx)**2 + (y - sy)**2
        weight = math.exp(-dist / 4900) / (235 + dist)
        denominator += weight
        dx += (tx - sx) * weight
        dy += (ty - sy) * weight
    reference_fraction = 24 / 32
    return direction * dx / denominator * reference_fraction, dy / denominator * reference_fraction


def pitch_offset(x, y, direction):
    # A depth field estimated from cheek, nose, and lower jaw, shared by the
    # eyelids, mouth, skull and skin below the chin. Pitch is not a canvas lift.
    face = math.exp(-((x - 545) / 174.)**2 - ((y - 391) / 174.)**2)
    jaw = .52 * math.exp(-((x - 549) / 111.)**2 - ((y - 485) / 75.)**2)
    depth = 15. + 60. * face + 36. * jaw
    a = math.radians(15 * direction)
    shift_y = -depth * math.sin(a) + (y - 360) * (math.cos(a) - 1.) * face
    shift_x = (x - 545) * face * direction * .026
    return shift_x, shift_y


def offsets(x, y, role):
    if role != 'body':
        blend = neck_weight(y) if role == 'neck' else 1.
        for key, axis, sign in (('Yaw left', 'yaw', -1), ('Yaw right', 'yaw', 1),
                                ('Pitch down', 'pitch', -1), ('Pitch up', 'pitch', 1)):
            dx, dy = yaw_offset(x, y, sign) if axis == 'yaw' else pitch_offset(x, y, sign)
            yield key, (dx * blend, dy * blend)
    if role in ('neck', 'body'):
        lower = 1 - neck_weight(y) if role == 'neck' else 1.
        base = chest_weight(y) * lower
        yield 'Chest lean', (30 * base, 30 * base * (x - 545) / 850)
        yield 'Chest lift', (0, 12 * base)
        yield 'Breath', ((x - 547) * .009 * smooth((1170 - y) / 480) * lower,
                         -3.8 * smooth((1170 - y) / 480) * lower)
    if role in ('pony', 'forelock', 'ribbon'):
        if role == 'pony':
            tail = smooth((y - 240) / 620)
            yield 'Hair yaw lag', (tail * 38, tail * .027 * (y - 330))
            yield 'Hair roll lag', (tail * (y - 240) * .066, -tail * (x - 658) * .062)
        elif role == 'forelock':
            tip = smooth((y - 533) / 319)
            yield 'Hair yaw lag', (tip * 12, tip * 4)
            yield 'Hair roll lag', (tip * (y - 533) * .068, tip * (x - 404) * .054)
        else:
            tip = smooth((y - 170) / 126)
            yield 'Hair yaw lag', (tip * 6, 0)
            yield 'Hair roll lag', (tip * 7, tip * 3)


def painted_material(name, filename):
    image = bpy.data.images.load(str((MANIFEST.parent / filename).resolve()), check_existing=True)
    image.pack()
    material = bpy.data.materials.new(name)
    material.use_nodes = True
    material.surface_render_method = 'BLENDED'
    graph = material.node_tree
    graph.nodes.clear()
    paint = graph.nodes.new('ShaderNodeTexImage')
    paint.image = image
    paint.extension = 'CLIP'
    clear = graph.nodes.new('ShaderNodeBsdfTransparent')
    mix = graph.nodes.new('ShaderNodeMixShader')
    out = graph.nodes.new('ShaderNodeOutputMaterial')
    paint.location = (-520, 80)
    clear.location = (-270, 165)
    mix.location = (-25, 120)
    out.location = (185, 120)
    graph.links.new(paint.outputs['Color'], mix.inputs[2])
    graph.links.new(paint.outputs['Alpha'], mix.inputs[0])
    graph.links.new(clear.outputs[0], mix.inputs[1])
    graph.links.new(mix.outputs[0], out.inputs['Surface'])
    return material


def paint_mesh(entry, layer, skeleton):
    x1, y1, x2, y2 = entry['bounds']
    role = entry['role']
    step = {'neck': 8, 'head': 13, 'forelock': 13, 'ribbon': 15, 'pony': 19, 'body': 34}[role]
    nx, ny = max(2, math.ceil((x2 - x1) / step)), max(2, math.ceil((y2 - y1) / step))
    points = [(x1 + (x2 - x1) * i / nx, y1 + (y2 - y1) * j / ny)
              for j in range(ny + 1) for i in range(nx + 1)]
    triangles = []
    for j in range(ny):
        for i in range(nx):
            a = (nx + 1) * j + i
            b = a + nx + 1
            triangles.extend(((a, b, b + 1), (a, b + 1, a + 1)))
    name = entry['name']
    mesh = bpy.data.meshes.new(f'{name} | registered paint')
    mesh.from_pydata([atlas(x, y, entry['order'] * .001) for x, y in points], [], triangles)
    mesh.update()
    uv = mesh.uv_layers.new(name='Approved atlas UV')
    for corner in mesh.loops:
        x, y = points[corner.vertex_index]
        uv.data[corner.index].uv = ((x - x1) / (x2 - x1), 1 - (y - y1) / (y2 - y1))
    obj = bpy.data.objects.new(name, mesh)
    layer.objects.link(obj)
    obj.data.materials.append(painted_material(name, entry['file']))
    obj['paint_order'] = entry['order']
    obj['rig_role'] = role
    obj['art_file'] = entry['file']
    if 'intervals' in entry:
        # A rigid bone child can change exposure in Blender and arbitrary glTF
        # readers. A skinned mesh's object-scale is ignored by the glTF skin.
        bone = skeleton.pose.bones['Skull']
        obj.parent = skeleton
        obj.parent_type = 'BONE'
        obj.parent_bone = bone.name
        parent = skeleton.matrix_world @ bone.matrix @ Matrix.Translation((0, bone.length, 0))
        obj.matrix_parent_inverse = parent.inverted()
        obj['step_exposure'] = True
    elif role != 'body':
        skull = obj.vertex_groups.new(name='Skull')
        chest = obj.vertex_groups.new(name='Chest') if role == 'neck' else None
        if chest is not None:
            for idx, (_, y) in enumerate(points):
                top = neck_weight(y)
                if top > .0001:
                    skull.add([idx], top, 'REPLACE')
                if top < .9999:
                    chest.add([idx], 1 - top, 'REPLACE')
        else:
            skull.add(list(range(len(points))), 1, 'REPLACE')
        modifier = obj.modifiers.new('Shared skull, jaw and chest', 'ARMATURE')
        modifier.object = skeleton
        obj.parent = skeleton
    basis = obj.shape_key_add(name='Basis', from_mix=False)
    shapes = {}
    for index, (x, y) in enumerate(points):
        for key, (dx, dy) in offsets(x, y, role):
            if key not in shapes:
                shapes[key] = obj.shape_key_add(name=key, from_mix=False)
                if key in ('Chest lean', 'Chest lift', 'Hair yaw lag', 'Hair roll lag'):
                    shapes[key].slider_min = -1.
            v = basis.data[index].co
            shapes[key].data[index].co = (v.x + dx / 512, v.y - dy / 512, v.z)
    return obj, shapes


def make_skeleton(layer):
    bones = bpy.data.armatures.new('Xu Zhi | continuous head and neck binding')
    armature = bpy.data.objects.new('Xu Zhi rig', bones)
    layer.objects.link(armature)
    bpy.context.view_layer.objects.active = armature
    armature.show_in_front = True
    bpy.ops.object.mode_set(mode='EDIT')
    chest = bones.edit_bones.new('Chest')
    chest.head, chest.tail = atlas(551, 710), atlas(551, 620)
    skull = bones.edit_bones.new('Skull')
    skull.head, skull.tail = atlas(*PIVOT), atlas(PIVOT[0], 300)
    skull.parent = chest
    bpy.ops.object.mode_set(mode='OBJECT')
    bone = armature.pose.bones['Skull']
    bone.rotation_mode = 'XYZ'
    return armature, bone


def performance():
    original = PROGRAM['original']
    stress = [[time, yaw, pitch, roll] for time, _, yaw, pitch, roll in PROGRAM['stress']]
    sprung_x = sprung_r = velocity_x = velocity_r = 0.
    for tick in range((FRAME_END - 1) * 5 + 1):
        t = tick / 120
        if t <= 16:
            yaw, roll, nx, ny, lean, lift = interpolated(original, t)
            pitch = 0.
        else:
            yaw, pitch, roll = interpolated(stress, t)
            lean = yaw * .27 + roll * .19
            lift = -pitch * .19
            nx, ny = 0., -pitch * .085
        breathing, = interpolated(PROGRAM['breath'], t)
        target_x = .71 * yaw + .28 * roll
        target_r = .88 * roll + .16 * pitch
        velocity_x += (98 * (target_x - sprung_x) - 12 * velocity_x) / 120
        velocity_r += (80 * (target_r - sprung_r) - 10 * velocity_r) / 120
        sprung_x += velocity_x / 120
        sprung_r += velocity_r / 120
        if tick % 5:
            continue
        w = chest_weight(PIVOT[1])
        yield tick // 5 + 1, {
            'location': ((nx + lean * w) / 512, -(ny + lift * w - breathing * 1.8) / 512, 0.),
            'roll': math.radians(-roll), 'Yaw left': max(0., -yaw) / 24,
            'Yaw right': max(0., yaw) / 24, 'Pitch down': max(0., -pitch) / 15,
            'Pitch up': max(0., pitch) / 15, 'Hair yaw lag': (sprung_x - target_x) / 30,
            'Hair roll lag': (sprung_r - target_r) / 19, 'Chest lean': lean / 30,
            'Chest lift': lift / 12, 'Breath': breathing,
        }


def set_interpolation(action, kind):
    if action is not None:
        for curve in action.fcurves:
            for point in curve.keyframe_points:
                point.interpolation = kind


def exposure(obj, windows):
    states = {1: 0., FRAME_END: 0.}
    for start, end in windows:
        states[frame(start)] = 1.
        states[frame(end)] = 0.
    for tick, visible in sorted(states.items()):
        obj.scale = (visible,) * 3
        obj.keyframe_insert('scale', frame=tick, group='Drawings by exposure')
    set_interpolation(obj.animation_data.action, 'CONSTANT')


def convert_legacy_sleeve(sleeve, stroke_path):
    # Old Blender source already has the pinned sleeve and wrist. Export one
    # recognizable sleeve shape and mix its two paint correctives in the viewer.
    graph = sleeve.data.materials[0].node_tree
    base = next(node for node in graph.nodes if node.type == 'TEX_IMAGE' and not node.label)
    out = next(node for node in graph.nodes if node.type == 'MIX_SHADER')
    graph.links.new(base.outputs['Color'], out.inputs[2])
    graph.links.new(base.outputs['Alpha'], out.inputs[0])
    graph.animation_data_clear()
    keys = sleeve.data.shape_keys
    if keys is None or len(keys.key_blocks) <= 4:
        return

    def coordinates(key):
        result = np.empty(len(key.data) * 3, np.float32)
        key.data.foreach_get('co', result)
        return result.astype(np.float64)

    originals = list(keys.key_blocks)
    base = coordinates(originals[0])
    delta = np.asarray([coordinates(key) - base for key in originals[1:]])
    u, singular, components = np.linalg.svd(delta, full_matrices=False)
    scale = u * singular
    for rank in range(1, len(singular) + 1):
        if np.max(np.abs(delta - scale[:, :rank] @ components[:rank])) * 512 < .08:
            break
    curves = {c.data_path: c for c in keys.animation_data.action.fcurves}
    frames = list(range(1, frame(PROGRAM['originalEnd']) + 1))
    weights = np.asarray([[curves[k.path_from_id('value')].evaluate(tick) for tick in frames]
                          for k in originals[1:]])
    blend = weights.T @ scale[:, :rank]
    sleeve.shape_key_clear()
    sleeve.shape_key_add(name='Basis', from_mix=False)
    for i in range(rank):
        shape = sleeve.shape_key_add(name=f'Sleeve web cage {i + 1}', from_mix=False)
        shape.slider_min = -1
        factor = np.max(np.abs(blend[:, i])) * 1.00001
        shape.data.foreach_set('co', (base + factor * components[i]).astype(np.float32))
        for tick, value in zip(frames, blend[:, i] / factor):
            shape.value = float(value)
            shape.keyframe_insert('value', frame=tick)
    set_interpolation(sleeve.data.shape_keys.animation_data.action, 'LINEAR')
    stroke_path.write_text(json.dumps({'maximumSourcePixelError': float(np.max(np.abs(delta - scale[:, :rank] @ components[:rank]))) * 512, 'basisCount': rank}) + '\n')


def normalize_clip(path):
    model = path.read_bytes()
    _, version, _ = struct.unpack_from('<III', model)
    length, kind = struct.unpack_from('<II', model, 12)
    doc = json.loads(model[20:20 + length])
    binary = bytearray(model[20 + length:])
    merged = {'name': 'Linked posture and dialogue', 'channels': [], 'samplers': []}
    seen = set()
    for animation in doc['animations']:
        offset = len(merged['samplers'])
        for channel in animation['channels']:
            target = channel['target']
            key = target['node'], target['path']
            exported = doc['nodes'][key[0]]
            extras = exported.get('extras', {})
            if key[1] == 'rotation' and extras.get('rig_role') == 'head' and extras.get('step_exposure'):
                # These planar drawing children only key scale. Blender's exporter
                # bakes an extra bone-tail axis rotation when scale is animated;
                # the bind orientation is identity and Skull supplies the motion.
                exported.pop('rotation', None)
                continue
            if key in seen:
                raise ValueError(f'Competing channels in exported clip: {key}')
            seen.add(key)
            if key[1] == 'scale' and extras.get('step_exposure'):
                animation['samplers'][channel['sampler']]['interpolation'] = 'STEP'
            channel['sampler'] += offset
            merged['channels'].append(channel)
        merged['samplers'].extend(animation['samplers'])
    for index in {sampler['input'] for sampler in merged['samplers']}:
        accessor = doc['accessors'][index]
        view = doc['bufferViews'][accessor['bufferView']]
        start = 8 + view.get('byteOffset', 0) + accessor.get('byteOffset', 0)
        stride = view.get('byteStride', 4)
        for n in range(accessor['count']):
            address = start + stride * n
            value, = struct.unpack_from('<f', binary, address)
            struct.pack_into('<f', binary, address, round((value - 1 / FPS) * FPS) / FPS)
        for key in ('min', 'max'):
            accessor[key] = [round((accessor[key][0] - 1 / FPS) * FPS) / FPS]
    doc['animations'] = [merged]
    data = json.dumps(doc, ensure_ascii=False, separators=(',', ':')).encode()
    data += b' ' * ((-len(data)) % 4)
    path.write_bytes(struct.pack('<4sIIII', b'glTF', version, 20 + len(data) + len(binary), len(data), kind) + data + binary)


def build():
    OUTPUT.mkdir(parents=True, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=str(PRIOR.resolve()))
    scene = bpy.context.scene
    scene.name = 'Xu Zhi | linked skull and neck'
    scene.frame_end = FRAME_END
    scene.render.fps = FPS
    scene['repair_design'] = 'Shared skull transform and contact weights; torso interpolation at collar. Registered original paint with local underpainting.'
    scene['reference_scope'] = 'Frames 1-385 match the legacy performance. 409 onward are stress directions and combined keyforms.'
    layer = bpy.data.collections.new('05 | Repaired skull, neck and hair')
    scene.collection.children.link(layer)
    for entry in ART['layers']:
        prior = bpy.data.objects.get(entry['name'])
        if prior is not None:
            bpy.data.objects.remove(prior, do_unlink=True)
    skeleton, skull = make_skeleton(layer)
    meshes = [paint_mesh(entry, layer, skeleton) for entry in ART['layers']]
    states = list(performance())
    for tick, pose in states:
        skull.location = pose['location']
        skull.rotation_euler.z = pose['roll']
        skull.keyframe_insert('location', frame=tick, group='Skull to chest')
        skull.keyframe_insert('rotation_euler', frame=tick, group='Skull to chest')
        for _, shapes in meshes:
            for name, shape in shapes.items():
                shape.value = pose[name]
                shape.keyframe_insert('value', frame=tick, group='Painting keyforms')
    set_interpolation(skeleton.animation_data.action, 'LINEAR')
    for entry, (obj, _) in zip(ART['layers'], meshes):
        set_interpolation(obj.data.shape_keys.animation_data.action, 'LINEAR')
        if 'intervals' in entry:
            windows = list(entry['intervals'])
            if entry['file'] == 'eyes-blink.png':
                windows += [(17.53, 17.62), (22.77, 22.85), (25.23, 25.32), (31.35, 31.45)]
            exposure(obj, windows)
    # Preserve the existing raised/return drawings through the unchanged part.
    rest = bpy.data.objects['Whole hand | rest']
    rest.scale = (1.,) * 3
    rest.keyframe_insert('scale', frame=frame(16.06), group='Drawing exposure')
    rest.keyframe_insert('scale', frame=FRAME_END, group='Drawing exposure')
    set_interpolation(rest.animation_data.action, 'CONSTANT')
    for time, label, *_ in PROGRAM['stress']:
        scene.timeline_markers.new(label, frame=frame(time))
    scene.frame_set(1)
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str((OUTPUT / 'xu-zhi-linked.blend').resolve()))
    sleeve = bpy.data.objects['Sleeve continuous cage']
    convert_legacy_sleeve(sleeve, OUTPUT / 'sleeve-check.json')
    for obj in scene.objects:
        obj.select_set((obj.type == 'MESH' and not obj.get('reference_only')) or
                       obj.get('runtime_control', False) or obj == skeleton)
    scene.frame_set(1)
    model = (OUTPUT / 'xu-zhi-linked.glb').resolve()
    bpy.ops.export_scene.gltf(filepath=str(model), export_format='GLB', use_selection=True,
                              export_yup=False, export_extras=True, export_animations=True,
                              export_skins=True, export_animation_mode='SCENE', export_morph=True,
                              export_morph_animation=True, export_morph_normal=False,
                              export_force_sampling=True, export_frame_step=1)
    normalize_clip(model)


if __name__ == '__main__':
    build()
