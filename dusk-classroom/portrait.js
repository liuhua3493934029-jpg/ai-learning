import { createActingTrack } from './acting.js?v=acting-1';
import { actorArt } from './actor-art.js?v=acting-1';

const sheetWidth = 1320;
const sheetHeight = 1584;
const referenceOffset = [148, 28];
const neckJoint = [552, 527];
const weightCenter = [548, 1058];
const shoulders = [[316, 595], [742, 648]];
const length = [[339, 313], [366, 324]];
const radians = degrees => degrees * Math.PI / 180;
const degrees = turns => turns * 180 / Math.PI;
const limit = value => Math.min(1, Math.max(0, value));

function childOf([x, y], size, degrees) {
  const angle = radians(degrees);
  return [x + Math.cos(angle) * size, y + Math.sin(angle) * size];
}

function moveAround(context, [x, y], [dx, dy, degrees]) {
  context.translate(x + dx, y + dy);
  context.rotate(radians(degrees));
  context.translate(-x, -y);
}

function blinkAt(now) {
  return limit(now / 65) * limit((179 - now) / 88);
}

export function createPortrait(onReady) {
  const element = document.querySelector('#actor');
  const still = document.querySelector('#actor-art');
  const canvas = document.querySelector('#actor-mesh');
  const context = canvas.getContext('2d', { alpha: true });
  const narrow = matchMedia('(max-aspect-ratio: 4/5)');
  const paintings = new Image();
  const face = new Image();
  const track = createActingTrack();
  let handLimit = Infinity;

  paintings.src = new URL('assets/actor-performance.webp', import.meta.url);
  face.src = new URL('assets/xu-zhi-golden-face.webp', import.meta.url);
  const ready = Promise.all([still.decode(), paintings.decode(), face.decode()]).then(() => {
    if (context) element.dataset.renderer = 'rig';
    resize();
    onReady();
  });

  function resize() {
    const height = canvas.clientHeight;
    if (!height) return;
    const bounds = canvas.getBoundingClientRect();
    const stageRight = element.parentElement.getBoundingClientRect().right;
    handLimit = narrow.matches ? (stageRight - 8 - bounds.left) * sheetWidth / bounds.width - referenceOffset[0] : Infinity;
    const density = Math.min(window.devicePixelRatio || 1, 1.35, 1030 / height);
    const width = Math.round(canvas.clientWidth * density);
    const pixels = Math.round(height * density);
    if (canvas.width !== width || canvas.height !== pixels) {
      canvas.width = width;
      canvas.height = pixels;
    }
  }

  new ResizeObserver(() => {
    resize();
    onReady();
  }).observe(element);
  window.addEventListener('resize', resize);

  function fitProp(arm, wrist, current, roll) {
    if (!Number.isFinite(handLimit)) return arm;
    const art = actorArt['eraser-approved'];
    const [x, y] = art.pivot;
    const [, , width, height] = art.rect;
    const tilt = radians(roll);
    const angle = radians(roll + current.right[1] + current.right[2] - art.axis);
    const cosine = Math.cos(angle);
    const sine = Math.sin(angle);
    const reach = Math.max(-x * cosine, (width - x) * cosine) + Math.max(y * sine, (y - height) * sine);
    const projected = weightCenter[0] + current.body[0] + (wrist[0]-weightCenter[0])*Math.cos(tilt)
      - (wrist[1]-weightCenter[1])*Math.sin(tilt) + reach;
    if (projected <= handLimit) return arm;
    // This changes only the upper-arm rotation. The elbow, forearm and prop
    // follow at their original lengths while the wrist angle stays in character.
    const outer = Math.cos(radians(arm + roll)) - (projected - handLimit) / length[1][0];
    return Math.min(arm + 22, degrees(Math.acos(Math.max(-1, outer))) - roll);
  }

  function painting(name, x, y) {
    const [left, top, width, height] = actorArt[name].rect;
    context.drawImage(paintings, left, top, width, height, x, y, width, height);
  }

  function atOrigin(name) {
    painting(name, ...actorArt[name].origin);
  }

  function pivot(name, joint, degrees) {
    const [px, py] = actorArt[name].pivot;
    context.save();
    context.translate(...joint);
    context.rotate(radians(degrees));
    painting(name, -px, -py);
    context.restore();
  }

  function facePatch(row, amount) {
    if (amount <= .015) return;
    context.globalAlpha = amount;
    context.drawImage(face, 0, row * 192, 292, 192, 396, 267, 292, 192);
    context.globalAlpha = 1;
  }

  let nextBlink = 0;
  let speakingAt = -Infinity;
  let fallbackShape = 0;
  let syllables = 0;

  function render(now, reduced, speech) {
    if (element.dataset.renderer !== 'rig' || !canvas.clientHeight) return;
    const { current, follow, amused } = track.sample(now, reduced);
    const breath = reduced ? 0 : Math.sin(now / 610) * 2.5;
    const elastic = reduced ? 0 : Math.sin(now / 1040) * .55;
    if (now > nextBlink + 180) nextBlink = now + 2200 + Math.random() * 2100;
    const blink = reduced ? 0 : amused ? 1 : blinkAt(now - nextBlink);
    const elapsed = now - speakingAt;
    const typePulse = limit(elapsed / 25) * limit((123 - elapsed) / 71);
    const mouth = reduced ? 0 : speech ?? typePulse;
    const [gaze, grin] = current.expression;
    const smile = Math.max(grin * (amused ? 1 : .78), speakingAt === -Infinity || fallbackShape ? mouth : mouth * .55);
    const round = mouth * (1 - smile);
    const [leftTop, leftBend, leftRoll, hand] = current.left;
    const [rightAngle, rightBend, rightRoll] = current.right;
    const bodyRoll = current.body[2] + elastic;
    const proposed = childOf(childOf(shoulders[1], length[1][0], rightAngle), length[1][1], rightBend);
    const rightTop = fitProp(rightAngle, proposed, current, bodyRoll);
    const leftElbow = childOf(shoulders[0], length[0][0], leftTop);
    const rightElbow = childOf(shoulders[1], length[1][0], rightTop);
    const leftWrist = childOf(leftElbow, length[0][1], leftBend);
    const rightWrist = childOf(rightElbow, length[1][1], rightBend);
    const scaleX = canvas.width / sheetWidth;
    const scaleY = canvas.height / sheetHeight;

    context.resetTransform();
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.setTransform(scaleX, 0, 0, scaleY, referenceOffset[0]*scaleX, referenceOffset[1]*scaleY);
    moveAround(context, weightCenter, [current.body[0], current.body[1] - breath, bodyRoll]);

    // Shoulders tuck under the sweater. Elbows and cuffs overlap like separate
    // cels in a cutout rig, so a hand never inherits a stretch from its sleeve.
    pivot('leftElbow', leftElbow, leftTop - 90);
    pivot('rightElbow', rightElbow, rightTop - 90);
    pivot('leftUpper', shoulders[0], leftTop - 90);
    pivot('rightUpper', shoulders[1], rightTop - 90);
    atOrigin('body');

    context.save();
    moveAround(context, neckJoint, [follow.neck[0], follow.neck[1], follow.neck[2] * .45 - elastic]);
    atOrigin('locks');
    context.restore();

    context.save();
    moveAround(context, neckJoint, [current.neck[0], current.neck[1] - breath * .24, current.neck[2]]);
    atOrigin('head');
    facePatch(1, gaze * (1 - blink));
    facePatch(0, blink);
    facePatch(2, round);
    facePatch(3, smile);
    context.restore();

    pivot('rightLower', rightElbow, rightBend - 90);
    pivot('eraser-approved', rightWrist, rightBend + rightRoll - actorArt['eraser-approved'].axis);
    pivot('leftLower', leftElbow, leftBend - 90);
    pivot(hand, leftWrist, leftBend + leftRoll - actorArt[hand].axis);
  }

  return {
    ready,
    reset(now) {
      track.reset(now);
      nextBlink = now + 1390;
      speakingAt = -Infinity;
    },
    act(name, now) { track.play(name, now); },
    shift(ms) { track.shift(ms); speakingAt += ms; nextBlink += ms; },
    syllable(character, now) {
      if (now - speakingAt < 94) return;
      syllables++;
      speakingAt = now;
      fallbackShape = !/[哦口走都不]/.test(character) && syllables % 3 !== 0;
    },
    quiet() { speakingAt = -Infinity; },
    draw: render,
  };
}
