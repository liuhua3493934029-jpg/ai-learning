// No browser dependency: exercise the private clock with regular and stalled timestamps.
const fs = require('node:fs'), vm = require('node:vm'), assert = require('node:assert/strict');
const source = fs.readFileSync(require.resolve('../space-worlds.js'), 'utf8');
const advance = vm.runInNewContext(source.replace('return {create};', 'return {advanceDive};') + '\nspaceWorlds.advanceDive');
const replay = (samples, offset = 12345) => {
  const session = {};
  let previous = 0;
  for (const elapsed of samples) {
    advance(session, elapsed + offset);
    assert.ok(session.diveTime >= previous && session.diveTime <= elapsed + 1e-6);
    assert.ok(elapsed-session.diveTime <= 480 + 1e-6);
    if (elapsed >= 2040) assert.ok(session.diveTime >= 1560);
    previous = session.diveTime;
  }
  return previous;
};
for (const rate of [24, 30, 60, 90, 120, 144]) {
  const samples = Array.from({length: 3 * rate}, (_, i) => i * 1000 / rate);
  assert.ok(Math.abs(replay(samples)-samples.at(-1)) < 1e-6);
}
assert.equal(replay([0,16,32,240]), 96);
assert.equal(replay([0,16,32,1707]), 1227);
assert.equal(replay([0,16,32,1707,1740,1930,2040]), 1560);
assert.equal(replay([0,5000]), 4520);
assert.equal(replay([0,250,500,750,1000,1250,1500,1750,2000,2040]), 1560);
const state={};
advance(state,0); advance(state,16);
for (const key of ['diveStart','lastDive']) state[key] += 4000;
advance(state,4032);
assert.equal(state.diveTime,32);
console.log('PASS: normal cadence, spikes, repeated stalls, resumed clock, total lag <=480ms');
