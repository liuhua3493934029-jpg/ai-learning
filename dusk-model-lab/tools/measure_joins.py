"""Measure mismatch at common atlas coordinates using evaluated Blender meshes.

blender -b -t 1 --python measure_joins.py -- old.blend new.blend output.json
Source pixels are UV coordinates shared by two plates, not a measured gap width.
"""
import json
from math import dist
from pathlib import Path
import sys

import bpy

before, after, output = map(Path, sys.argv[sys.argv.index('--') + 1:])
head = 'Head | approved portrait'
neck = 'Neck continuity | upper skin skinned to skull, base to chest'
body = 'Uniform and hidden neckline'
forelock = 'Front lock | over headphones'
pony = 'Ponytail | behind shoulders'
bow = 'Satin ribbon'
checks = {
    'jaw-centre': ((549, 491), head, body, neck),
    'jaw-left': ((519, 479), head, body, neck),
    'front-lock': ((390, 492), head, forelock, forelock),
    'pony-root': ((655, 90), bow, pony, pony),
}


def source_uv(co):
    return co.x * 512 + 512, 768 - co.y * 512


def get_face(obj, xy):
    mesh = obj.data
    mesh.calc_loop_triangles()
    px, py = xy
    for triangle in mesh.loop_triangles:
        v = tuple(triangle.vertices)
        (ax, ay), (bx, by), (cx, cy) = [source_uv(mesh.vertices[i].co) for i in v]
        denominator = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
        if abs(denominator) < .0001:
            continue
        u = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / denominator
        v_weight = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / denominator
        w = 1 - u - v_weight
        if -.0001 <= min(u, v_weight, w):
            return v, (u, v_weight, w)
    raise ValueError(f'{obj.name} has no mesh at {xy}')


def projection(dependency, obj, uv_face):
    evaluated = obj.evaluated_get(dependency)
    mesh = evaluated.to_mesh()
    indices, weights = uv_face
    x = y = 0.
    for idx, weight in zip(indices, weights):
        a, b = source_uv(evaluated.matrix_world @ mesh.vertices[idx].co)
        x += a * weight
        y += b * weight
    evaluated.to_mesh_clear()
    return x, y


def inspect(path, is_repaired, series):
    bpy.ops.wm.open_mainfile(filepath=str(path.resolve()))
    scene = bpy.context.scene
    shared = {}
    for name, (xy, a, old_b, new_b) in checks.items():
        b = new_b if is_repaired else old_b
        pair = [scene.objects[a], scene.objects[b]]
        shared[name] = [(obj, get_face(obj, xy)) for obj in pair]
    if is_repaired:
        xy = (553, 591)
        pair = [scene.objects[neck], scene.objects[body]]
        shared['neck-base'] = [(obj, get_face(obj, xy)) for obj in pair]
    results = []
    for second in series:
        full = second * scene.render.fps + 1
        scene.frame_set(int(full), subframe=full % 1)
        dependency = bpy.context.evaluated_depsgraph_get()
        values = {'seconds': second}
        for name, pair in shared.items():
            p, q = [projection(dependency, *entry) for entry in pair]
            values[name] = {'distance': round(dist(p, q), 3), 'dx': round(p[0] - q[0], 3), 'dy': round(p[1] - q[1], 3)}
        results.append(values)
    return results


legacy = [0, .69, 1.8, 2.33, 3.35, 4.23, 6.25, 8.92, 10, 12.26, 15.9]
stress = [17, 19.17, 20.91, 22.9, 24.81, 26.47, 27.9, 28.8, 29.17, 30.23, 30.8, 31.8]
result = {'reference': 'Evaluated native Blender geometry with barycentric interpolation. Misalignment between artwork spaces, in 1024×1536 source pixels. Does not measure the width of a visible defect.',
          'points': {name: values[0] for name, values in checks.items()} | {'neck-base': (553, 591)},
          'before': inspect(before, False, legacy), 'repaired': inspect(after, True, legacy + stress)}
output.write_text(json.dumps(result, indent=2) + '\n')
