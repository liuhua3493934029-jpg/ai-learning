const chalkPlate = {
  hand: new URL('assets/polish/chalk-hand.webp', import.meta.url),
  stub: new URL('assets/polish/chalk-stub.webp', import.meta.url),
  chip: new URL('assets/direction/chalk-chip.webp', import.meta.url),
};

// Every mark and wrist position is registered to the one 1672 × 941 board.
const firstMark = [[748, 512], [781, 534], 1640, 2240];
const secondMark = [[770, 551], [807, 562], 2920, 3910];
const wrist = [
  [580, 875, 580, 5], [1260, 759, 520, 0], [1640, 748, 512, -2],
  [2240, 781, 534, -3], [2470, 794, 550, 3], [2680, 782, 556, 4],
  [2920, 770, 551, 1], [3910, 807, 562, -1], [4350, 807, 562, -4],
];

function clamp(value) { return Math.max(0, Math.min(1, value)); }
function ease(value) { const t = clamp(value); return t * t * (3 - 2 * t); }
function mix(a, b, t) { return a + (b - a) * t; }

function wristAt(time) {
  const index = wrist.findIndex(([at]) => time < at);
  if (index === 0) return wrist[0].slice(1);
  if (index === -1) return wrist.at(-1).slice(1);
  const [start, ...from] = wrist[index - 1];
  const [end, ...to] = wrist[index];
  return from.map((value, i) => mix(value, to[i], ease((time - start) / (end - start))));
}

function chalkLine(ink, [from, to, begin, end], time) {
  const progress = ease((time - begin) / (end - begin));
  if (!progress) return;
  ink.strokeStyle = '#f0ddb5cb';
  ink.lineWidth = 3;
  ink.lineCap = 'round';
  ink.beginPath();
  ink.moveTo(...from);
  ink.lineTo(mix(from[0], to[0], progress), mix(from[1], to[1], progress));
  ink.stroke();
  ink.fillStyle = '#f7e4c3aa';
  for (let i = 0; i <= Math.floor(progress * 31); i++) {
    const x = mix(from[0], to[0], i / 31);
    const y = mix(from[1], to[1], i / 31) + Math.sin(i * 7) * 2.15;
    ink.fillRect(x, y, 1 + (i % 2) * .8, 1);
  }
}

export function createChalk(canvas, imageFor) {
  const ink = canvas?.getContext('2d');
  return {
    available: Boolean(ink),
    warm() { if (ink) Object.values(chalkPlate).forEach(imageFor); },
    draw(beat, elapsed, reduced) {
      if (!ink) return;
      if (reduced || !beat?.startsWith('chalk-')) {
        canvas.hidden = true;
        return;
      }
      const broken = beat === 'chalk-snap' || beat === 'chalk-drop';
      const arm = imageFor(broken ? chalkPlate.stub : chalkPlate.hand);
      const chip = broken && imageFor(chalkPlate.chip);
      if (arm.state !== 'ready' || (chip && chip.state !== 'ready')) return;
      const time = broken ? wrist.at(-1)[0] : elapsed;
      let [x, y, angle] = wristAt(time);
      if (broken) {
        // Recoil comes after the fracture. The first broken pose still grips the
        // same spot as the intact chalk, with finger spacing baked into the art.
        const recoil = ease((elapsed - 18) / 285);
        x += recoil * 40;
        y += recoil * 19;
        angle += recoil * 12;
      }
      canvas.hidden = false;
      ink.clearRect(684, 390, 988, 551);
      chalkLine(ink, firstMark, time);
      chalkLine(ink, secondMark, time);
      ink.save();
      ink.translate(x, y);
      ink.rotate(angle * Math.PI / 180);
      ink.scale(.87, .87);
      ink.drawImage(arm.image, -30, -103);
      ink.restore();
      if (chip) {
        const fall = clamp((elapsed - 44) / 375);
        ink.save();
        ink.translate(828 - 43 * fall, 572 + 390 * fall * fall);
        ink.rotate(-.05 + fall * 3.2);
        ink.drawImage(chip.image, -30, -24, 58, 47);
        ink.restore();
      }
    },
  };
}
