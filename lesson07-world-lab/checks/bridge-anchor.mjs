// Run after sh build.sh: node checks/bridge-anchor.mjs [dist]
import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const load = name => import(pathToFileURL(resolve(process.argv[2] || 'dist', name)));
const {Group, Vector3} = await load('phase1/vendor/three.module.js');
const {createWorld} = await load('prototype-base.js');
const {coords} = await load('zones.js');

function port(story) {
  const root = new Group(), world = createWorld(root, {story});
  try {
    const mesh = root.children.find(m => m.name === 'Town, harbour bridges, forests and mountains');
    const p = mesh.geometry.getAttribute('position'), v = new Vector3();
    const vertices = [];
    let maxRadius = 0;
    for (let i = 0; i < p.count; ++i) {
      v.fromBufferAttribute(p, i);
      maxRadius = Math.max(maxRadius, v.length());
      // Suspension span is ±20°; the mountain road starts at −24°.
      const [lon, lat] = coords(v);
      if (Math.abs(lon) < 21.5 && lat > -2 && lat < 18) vertices.push(v.x, v.y, v.z);
    }
    return {vertices, maxRadius};
  } finally {
    world.dispose();
  }
}

const plain = port(false), story = port(true);
assert(plain.vertices.length > 0, 'No harbour vertices found');
assert.equal(story.vertices.length, plain.vertices.length, 'Mountain road displaced part of the harbour');
for (let i = 0; i < plain.vertices.length; ++i) {
  assert.equal(story.vertices[i], plain.vertices[i], 'Harbour geometry moved at coordinate ' + i);
}
assert(story.maxRadius < 14.4, 'Static town geometry escaped the guided camera envelope');
console.log({unchangedHarbourVertices: story.vertices.length / 3, maxRadius: story.maxRadius});
