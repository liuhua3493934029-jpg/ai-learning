// Joint angles are measured clockwise from screen-right, in the source painting's coordinates.
function pose(body, neck, left, right, expression = [0, 0]) {
  return { body, neck, left, right, expression };
}

const standing = pose([0, 0, 0], [0, 0, 0], [111, 76, 3, 'relaxed'], [79, 81, -2]);
const greeting = pose([-7, -7, -1], [3, -3, -3], [111, 271, 6, 'fist-approved'], [79, 81, -2], [0, .18]);
const raised = pose([-7, -12, -2], [0, -6, -4], [112, 281, 4, 'fist-approved'], [79, 80, -2], [0, .9]);
const yieldFist = pose([-5, 0, -.5], [-1, -1, 0], [117, 313, -12, 'fist-approved'], [80, 80, 0]);
const lowerFist = pose([-4, 0, 1], [0, 0, 2], [114, 380, 3, 'relaxed'], [79, 81, -2]);
const following = pose([-11, -2, 1.8], [11, -4, 6], [109, 72, 5, 'relaxed'], [82, 70, -3]);
const liftBoard = pose([-34, -3, 1.5], [10, -2, 6], [111, 74, 2, 'relaxed'], [108, 12, -7]);
const arcBoard = pose([-29, -8, 2], [13, -6, 7], [113, 75, 3, 'relaxed'], [95, -53, -7]);
const pointBoard = pose([-21, -13, 2.5], [13, -8, 8], [114, 78, 4, 'relaxed'], [69, -83, 3], [0, .3]);
const settleBoard = pose([-17, -10, 2], [13, -6, 7], [113, 81, 4, 'relaxed'], [72, -76, 5], [0, .15]);
const lowerBoard = pose([-30, -4, 2], [11, -4, 5], [111, 75, 3, 'relaxed'], [106, -25, -3]);

const startHip = pose([-5, -7, -1], [-2, -4, -2], [120, 61, -4, 'relaxed'], [79, 81, -2]);
const hip = pose([-18, -4, -3.2], [-2, -6, 2], [137, 28, -44, 'relaxed'], [80, 83, 0], [.42, 0]);
const readyLaugh = pose([-13, -15, -3], [8, -9, 2], [123, -16, -19, 'relaxed'], [79, 81, -2], [0, .12]);
const laughUp = pose([15, -21, 4.2], [19, -13, -3], [116, -61, -16, 'palm-ask'], [82, 80, 4], [0, 1]);
const laughFold = pose([20, 14, 5.1], [17, 13, 3], [119, -50, -20, 'palm-ask'], [84, 81, 5], [0, 1]);
const laughRest = pose([1, 0, .7], [3, 0, -3], [115, 56, -3, 'relaxed'], [81, 81, 0], [0, .18]);
const invite = pose([4, -5, 1], [9, -5, -6], [126, -23, -21, 'palm-cup'], [81, 81, 0], [0, .12]);
const gather = pose([2, -4, -.5], [1, -3, -4], [120, 34, -28, 'relaxed'], [80, 80, -3]);
const think = pose([-14, -3, -2.3], [2, -1, -8], [126, -39, -15, 'thinking'], [80, 82, -2], [.45, 0]);
const crownTop = pose([-7, -13, 1.5], [13, -9, 2], [111, 73, 3, 'relaxed'], [72, -84, 15], [0, .75]);
const crownTilt = pose([0, -8, 2.7], [14, -6, 7], [110, 76, 3, 'relaxed'], [60, -75, -12], [0, .6]);
const monitor = pose([-5, -13, -3.8], [-7, -5, -7], [142, 27, -52, 'relaxed'], [83, 80, 1], [.29, .12]);
const monitorNod = pose([-5, -2, -3.1], [-6, 9, -4], [141, 29, -49, 'relaxed'], [83, 79, 0], [.18, .27]);
const glanceDoor = pose([12, -9, 3], [13, -6, 9], [113, 65, -7, 'relaxed'], [88, 82, 4]);
const jump = pose([-10, -21, -3.8], [-8, -18, -5], [125, 50, -27, 'relaxed'], [79, 68, -2], [.3, .25]);
const checkPocket = pose([-8, 4, -1], [-7, 12, -8], [125, 34, -22, 'relaxed'], [84, 82, 0], [.8, 0]);
const reactPocket = pose([0, 1, .1], [1, 5, -4], [124, 34, -22, 'relaxed'], [82, 82, 0], [.55, .35]);
const askReach = pose([17, -9, 3.1], [16, -8, -4], [128, -22, -1, 'palm-cup'], [84, 82, 0], [0, .26]);
const askRest = pose([13, -3, 2.1], [9, -1, -3], [124, -20, -1, 'palm-cup'], [84, 82, 0], [0, .09]);

const performances = {
  greet: [[190, raised], [680, greeting], [1480, greeting], [1720, yieldFist], [1990, lowerFist], [2330, standing]],
  observe: [[190, following], [680, following]],
  board: [[140, following], [340, liftBoard], [580, arcBoard], [825, pointBoard], [1090, settleBoard],
    [6340, settleBoard], [6700, pointBoard], [7110, settleBoard], [7860, settleBoard], [8160, lowerBoard], [8500, standing]],
  hip: [[190, startHip], [660, hip]],
  laugh: [[180, readyLaugh], [425, laughUp], [670, laughFold], [945, laughUp],
    [1470, laughRest], [1790, standing]],
  invite: [[180, gather], [670, invite]],
  weigh: [[200, gather], [645, think]],
  crown: [[105, following], [340, liftBoard], [545, arcBoard], [735, crownTop],
    [1005, crownTilt], [1650, crownTilt], [2020, lowerBoard], [2470, standing]],
  monitor: [[170, startHip], [655, monitor], [1020, monitorNod], [1350, monitor], [2100, hip]],
  door: [[420, glanceDoor], [1540, glanceDoor], [2100, standing]],
  realize: [[245, jump], [740, checkPocket]],
  keys: [[220, checkPocket], [780, reactPocket], [1720, reactPocket], [2320, standing]],
  ask: [[210, gather], [540, invite], [930, askReach], [1360, askRest]],
};

const inOut = amount => amount * amount * (3 - 2 * amount);
const mix = (a, b, k) => a + (b - a) * k;
const blend = (a, b, k) => a.map((value, index) => mix(value, b[index], k));
const swing = (a, b, k) => a.map((value, index) => value + (((b[index] - value + 540) % 360) - 180) * k);

function between(a, b, fraction) {
  const k = inOut(fraction);
  return {
    body: blend(a.body, b.body, k),
    neck: blend(a.neck, b.neck, k),
    left: [...swing(a.left.slice(0, 3), b.left, k), fraction < .58 ? a.left[3] : b.left[3]],
    right: swing(a.right, b.right, k),
    expression: blend(a.expression, b.expression, k),
  };
}

export function createActingTrack() {
  let beats = [[0, greeting]];
  let start = 0;
  let playing = '';

  function sample(elapsed, reduced = false) {
    if (elapsed <= 0) return beats[0][1];
    const next = reduced ? -1 : beats.findIndex(([time]) => time > elapsed);
    if (next < 0) return beats.at(-1)[1];
    const [end, to] = beats[next];
    const [begin, from] = beats[next - 1];
    return between(from, to, (elapsed - begin) / (end - begin));
  }

  return {
    reset(now) {
      beats = [[0, greeting]];
      start = now;
      playing = '';
    },
    play(name, now) {
      const current = sample(now - start);
      beats = [[0, current], ...performances[name]];
      start = now;
      playing = name;
    },
    shift(ms) { start += ms; },
    sample(now, reduced) {
      const age = now - start;
      const current = sample(age, reduced);
      const follow = sample(age - 93, reduced);
      const amused = !reduced && playing === 'laugh' && age >= 370 && age < 1110;
      return { current, follow, amused };
    },
  };
}
