const fiveMetaArt = {
  touch: { body: new URL('assets/five/touch.webp', import.meta.url), tip: [835, 1215] },
  catch: { body: new URL('assets/five/catch.webp', import.meta.url), front: new URL('assets/five/catch-front.webp', import.meta.url), tip: [836, 1209] },
  grip: { body: new URL('assets/five/grip.webp', import.meta.url), front: new URL('assets/five/grip-front.webp', import.meta.url), tip: [836, 1124] },
  pull: { body: new URL('assets/five/pull.webp', import.meta.url), front: new URL('assets/five/pull-front.webp', import.meta.url), tip: [837, 1084] },
  sweep: { body: new URL('assets/five/sweep.webp', import.meta.url), front: new URL('assets/five/sweep-front.webp', import.meta.url), tip: [845, 1030] },
  raise: { body: new URL('assets/five/raise.webp', import.meta.url), front: new URL('assets/five/raise-front.webp', import.meta.url), tip: [847, 983] },
  lift: { body: new URL('assets/five/lift.webp', import.meta.url), front: new URL('assets/five/lift-front.webp', import.meta.url), tip: [836, 942] },
  offer: { body: new URL('assets/five/offer.webp', import.meta.url), front: new URL('assets/five/offer-front.webp', import.meta.url), tip: [852, 1018] },
};

const fiveMotion = {
  touch: 760,
  lift: 1240,
  hold: 0,
  offer: 690,
  handover: 970,
};

const fiveLiftCels = ['touch', 'catch', 'grip', 'pull', 'sweep', 'raise', 'lift'];

const fiveMetaMouth = {
  closed: new URL('assets/five/meta-mouth-closed.webp', import.meta.url),
  open: new URL('assets/five/meta-mouth-open.webp', import.meta.url),
};

function easeFive(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function interpolateFive(a, b, t) {
  return a + (b - a) * t;
}

export function createMeta(stage, effect) {
  const dialogue = stage.querySelector('#dialogue');
  const ordinary = stage.querySelector('#actor');
  const figure = stage.querySelector('#meta-actor');
  const mouth = stage.querySelector('#meta-mouth');
  const fingers = stage.querySelector('#meta-grip');
  const edge = stage.querySelector('#meta-edge');
  const pinch = stage.querySelector('#meta-pinch');
  const choices = stage.querySelector('#choices');
  const card = stage.querySelector('#lesson-card');
  const cardGrip = stage.querySelector('#lesson-grip');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const assets = new Map();
  let phase;
  let started;
  let layout;
  let shown;
  let dusted = false;
  let tapped = false;
  let presented = false;
  let lifted = false;
  let dropped = [];
  let lastDraw;

  function preload(source) {
    if (!source || assets.has(source)) return;
    const image = new Image();
    const asset = { image, ready: false };
    assets.set(source, asset);
    image.src = source;
    image.decode().then(() => { asset.ready = true; }, () => {});
  }

  function warm() {
    for (const { body, front } of Object.values(fiveMetaArt)) {
      preload(body);
      preload(front);
    }
    Object.values(fiveMetaMouth).forEach(preload);
  }

  function show(node, source) {
    const asset = assets.get(source);
    if (!asset?.ready) { node.hidden = true; return false; }
    if (node.src !== asset.image.src) node.src = asset.image.src;
    node.hidden = false;
    return true;
  }

  function measure() {
    const scene = stage.getBoundingClientRect();
    const ordinaryBox = ordinary.getBoundingClientRect();
    dialogue.style.removeProperty('--lift-x');
    dialogue.style.removeProperty('--lift-y');
    dialogue.style.removeProperty('--lift-angle');
    const panel = dialogue.getBoundingClientRect();
    const scale = ordinaryBox.width / 1024;
    const [x, y] = fiveMetaArt.touch.tip;
    const fromLeft = ordinaryBox.left + x * scale - panel.left;
    const within = Math.max(46, Math.min(panel.width - 25, fromLeft));
    const contactX = panel.left - scene.left + within;
    const contactY = panel.top - scene.top;
    dialogue.style.setProperty('--contact-x', within + 'px');
    layout = {
      width: scene.width, height: scene.height, scale,
      left: contactX - x * scale, top: contactY - y * scale,
      contactX, contactY, panelLeft: panel.left - scene.left,
      panelTop: panel.top - scene.top, panelWidth: panel.width, panelHeight: panel.height,
    };
    return layout;
  }

  function pose(name, target) {
    const sheet = fiveMetaArt[name];
    const [x, y] = target ?? sheet.tip;
    const { left, top, scale, height } = layout;
    const slideX = (x - sheet.tip[0]) * scale;
    const minimumSlide = -Math.min(14, Math.max(0, top + 1536 * scale - height));
    const slideY = Math.max(minimumSlide, Math.min(14, (y - sheet.tip[1]) * scale));
    const liveX = left + sheet.tip[0] * scale + slideX;
    const liveY = top + sheet.tip[1] * scale + slideY;
    const frame = 'translate(' + (left + slideX) + 'px,' + (top + slideY) + 'px)';
    let visible = shown === name && !figure.hidden;
    if (!visible) {
      visible = show(figure, sheet.body);
      show(fingers, sheet.front);
      if (visible) shown = name;
    }
    fingers.style.width = mouth.style.width = figure.style.width = (1024 * scale) + 'px';
    fingers.style.transform = mouth.style.transform = figure.style.transform = frame;
    pinch.style.left = liveX + 'px';
    pinch.style.top = liveY + 'px';
    stage.dataset.metaArt = visible ? name : 'waiting';
    stage.dataset.metaVisible = String(visible);
    return { x: liveX, y: liveY };
  }

  function moveDialogue(point, angle) {
    dialogue.style.setProperty('--lift-x', point.x - layout.contactX + 'px');
    dialogue.style.setProperty('--lift-y', point.y - layout.contactY + 'px');
    dialogue.style.setProperty('--lift-angle', angle + 'deg');
  }

  function looseAnswers(point) {
    if (dusted) return;
    dusted = true;
    choices.inert = true;
    choices.setAttribute('aria-hidden', 'true');
    choices.dataset.prop = 'sliding';
    choices.style.left = layout.panelLeft + Math.min(34, .11 * layout.panelWidth) + 'px';
    choices.style.top = layout.panelTop + point.y - layout.contactY - 38 + 'px';
    choices.hidden = false;
    const travel = layout.height - point.y + 128;
    const pieces = [...choices.children];
    dropped = pieces.map((piece, index) => piece.animate([
      { transform: 'translate(0, 17px) rotate(0deg)', opacity: 0 },
      { transform: 'translate(' + (-6 - 10 * index) + 'px, 3px) rotate(-2deg)', opacity: 1, offset: .21 },
      { transform: 'translate(' + (12 + 28 * index) + 'px, ' + travel + 'px) rotate(' + (21 + 12 * index) + 'deg)', opacity: 1 },
    ], { duration: reduce.matches ? 210 : 700, delay: index * (reduce.matches ? 60 : 140), easing: 'cubic-bezier(.4, .03, .85, .57)', fill: 'both' }));
    Promise.all(dropped.map(drop => drop.finished)).then(() => {
      if (dusted) choices.hidden = true;
    }, () => {});
    effect('paper-fall');
  }

  function placeCard(x, y, angle, factor = 1) {
    card.hidden = false;
    card.style.left = x + 'px';
    card.style.top = y + 'px';
    card.style.transform = 'translate(-50%, -50%) rotate(' + angle + 'deg) scale(' + factor + ')';
  }

  function cardAtHand(point, progress, source = point) {
    card.hidden = false;
    const width = card.offsetWidth;
    const height = card.offsetHeight;
    // The pinched edge lies at 83% of the paper's width, in its upper half.
    const angle = -.10;
    const localX = width * .33;
    const localY = -height * .17;
    const heldX = point.x - (localX * Math.cos(angle) - localY * Math.sin(angle));
    const heldY = point.y - (localX * Math.sin(angle) + localY * Math.cos(angle));
    const initialX = Math.min(layout.width - width * .58, source.x - width * .31);
    const initialY = source.y + height * .28;
    const t = easeFive(progress);
    placeCard(interpolateFive(initialX, heldX, t), interpolateFive(initialY, heldY, t), -5.73 * t);
    cardGrip.hidden = false;
    return { x: heldX, y: heldY };
  }

  function openAt(kind, now) {
    if (kind === phase) return 0;
    phase = kind;
    started = now;
    stage.dataset.meta = kind;
    if (kind === 'touch') {
      warm();
      measure();
    }
    if (kind === 'hold') return 0;
    if (!reduce.matches) return fiveMotion[kind];
    if (kind === 'handover') return 260;
    return kind === 'lift' ? 650 : 300;
  }

  function draw(now) {
    if (!phase) return;
    lastDraw = now;
    if (!layout) measure();
    const elapsed = Math.max(0, now - started);
    const reduced = reduce.matches;
    const marker = { x: layout.contactX, y: layout.contactY };
    if (phase === 'touch') {
      const contactAt = reduced ? 120 : 500;
      if (elapsed < contactAt - (reduced ? 40 : 220)) return;
      const t = reduced ? 1 : easeFive((elapsed - contactAt + 220) / 220);
      const [x, y] = fiveMetaArt.touch.tip;
      pose('touch', [x, y - (1 - t) * 25]);
      if (elapsed >= contactAt && !tapped) {
        tapped = true;
        stage.dataset.metaContact = 'true';
        effect('frame-touch');
      }
      if (tapped && !reduced) {
        const impact = Math.max(0, (elapsed - contactAt) / 225);
        const rock = Math.sin(impact * Math.PI * 3) * Math.max(0, 1 - impact);
        moveDialogue(marker, rock * .95);
      }
      return;
    }
    if (phase === 'lift') {
      const progress = reduced ? 1 : easeFive((elapsed - 95) / 885);
      const stops = fiveLiftCels;
      const stop = progress * (stops.length - 1);
      const idx = Math.min(stops.length - 2, Math.floor(stop));
      const a = fiveMetaArt[stops[idx]].tip;
      const b = fiveMetaArt[stops[idx + 1]].tip;
      const t = stop - idx;
      const position = [interpolateFive(a[0], b[0], t), interpolateFive(a[1], b[1], t)];
      const point = pose(stops[Math.round(stop)], position);
      moveDialogue(point, progress * -5.5);
      if (!lifted && elapsed >= (reduced ? 100 : 250)) {
        lifted = true;
        effect('frame-lift');
      }
      if (progress >= .57 && elapsed >= (reduced ? 180 : 0)) looseAnswers(point);
      return;
    }
    const raised = fiveMetaArt.lift.tip;
    const boxPoint = { x: layout.left + raised[0] * layout.scale, y: layout.top + raised[1] * layout.scale };
    if (phase === 'hold') {
      moveDialogue(boxPoint, -5.5);
      pose('lift');
      return;
    }
    if (phase === 'offer') {
      if (!reduced && elapsed < 105) {
        moveDialogue(boxPoint, -5.5);
        pose('lift');
        return;
      }
      const t = reduced ? 1 : easeFive((elapsed - 105) / 525);
      const hand = pose('offer');
      const settle = reduced ? 1 : easeFive((elapsed - 235) / 400);
      const released = { x: interpolateFive(boxPoint.x, marker.x, settle), y: interpolateFive(boxPoint.y, marker.y, settle) };
      moveDialogue(released, -5.5 * (1 - settle));
      cardAtHand(hand, t, boxPoint);
      card.style.opacity = String(Math.min(1, t * 5.4));
      if (!presented && t >= .26) {
        presented = true;
        effect('paper-offer');
      }
      return;
    }
    moveDialogue(marker, 0);
    const hand = pose('offer');
    const { x, y } = cardAtHand(hand, 1);
    const t = easeFive(elapsed / (reduced ? 260 : fiveMotion.handover));
    const factor = 1 + t * (Math.max(layout.width / card.offsetWidth, layout.height / card.offsetHeight) * 1.23 - 1);
    card.style.opacity = '1';
    card.style.zIndex = '9';
    card.style.setProperty('--paper-fill', String(t));
    placeCard(interpolateFive(x, layout.width / 2, t), interpolateFive(y, layout.height / 2, t), -5.73 * (1 - t), factor);
  }

  function reset() {
    phase = layout = shown = lastDraw = undefined;
    tapped = lifted = dusted = presented = false;
    dropped.forEach(animation => animation.cancel());
    dropped = [];
    delete stage.dataset.meta;
    delete stage.dataset.metaArt;
    delete stage.dataset.metaContact;
    delete stage.dataset.metaVisible;
    choices.style.removeProperty('left');
    choices.style.removeProperty('top');
    delete choices.dataset.prop;
    choices.removeAttribute('aria-hidden');
    choices.inert = false;
    choices.hidden = true;
    figure.hidden = mouth.hidden = fingers.hidden = card.hidden = cardGrip.hidden = true;
    card.removeAttribute('style');
    for (const name of ['--contact-x', '--lift-x', '--lift-y', '--lift-angle']) dialogue.style.removeProperty(name);
  }

  window.addEventListener('resize', () => {
    if (!phase) return;
    measure();
    draw(lastDraw ?? performance.now());
  });

  return {
    warm, openAt, draw, reset,
    lip(level) {
      if (figure.hidden) return;
      show(mouth, fiveMetaMouth[!reduce.matches && level > .43 ? 'open' : 'closed']);
    },
    shift(ms) { if (phase) started += ms; },
  };
}
