const fiveMetaArt = {
  touch: { body: new URL('assets/five/touch.webp', import.meta.url), tip: [835, 1215] },
  catch: { body: new URL('assets/five/catch.webp', import.meta.url), front: new URL('assets/five/catch-front.webp', import.meta.url), tip: [836, 1209] },
  grip: { body: new URL('assets/five/grip.webp', import.meta.url), front: new URL('assets/five/grip-front.webp', import.meta.url), tip: [836, 1124] },
  pull: { body: new URL('assets/five/pull.webp', import.meta.url), front: new URL('assets/five/pull-front.webp', import.meta.url), tip: [837, 1084] },
  sweep: { body: new URL('assets/five/sweep.webp', import.meta.url), front: new URL('assets/five/sweep-front.webp', import.meta.url), tip: [845, 1030] },
  raise: { body: new URL('assets/five/raise.webp', import.meta.url), front: new URL('assets/five/raise-front.webp', import.meta.url), tip: [847, 983] },
  lift: { body: new URL('assets/five/lift.webp', import.meta.url), front: new URL('assets/five/lift-front.webp', import.meta.url), tip: [836, 942] },
  'hold-facing': { body: new URL('assets/direction/hold-facing.webp', import.meta.url), front: new URL('assets/five/lift-front.webp', import.meta.url), tip: [836, 942] },
  'envelope-pinch': { body: new URL('assets/direction/envelope-pinch.webp', import.meta.url), front: new URL('assets/direction/envelope-pinch-front.webp', import.meta.url), tip: [853, 969] },
  'envelope-clear': { body: new URL('assets/direction/envelope-clear.webp', import.meta.url), front: new URL('assets/direction/envelope-clear-front.webp', import.meta.url), tip: [846, 998] },
  offer: { body: new URL('assets/five/offer.webp', import.meta.url), front: new URL('assets/five/offer-front.webp', import.meta.url), tip: [852, 1018] },
};

const fiveMotion = {
  touch: 760,
  lift: 1240,
  hold: 0,
  offer: 1120,
  handover: 970,
};

const fiveLiftCels = ['touch', 'catch', 'grip', 'pull', 'sweep', 'raise', 'lift'];

const fiveMetaMouth = {
  closed: new URL('assets/five/meta-mouth-closed.webp', import.meta.url),
  open: new URL('assets/five/meta-mouth-open.webp', import.meta.url),
  quiet: new URL('assets/polish/meta-quiet-open.webp', import.meta.url),
  fondOpen: new URL('assets/polish/meta-fond-open.webp', import.meta.url),
  fondClosed: new URL('assets/polish/meta-fond-closed.webp', import.meta.url),
};

function easeFive(value) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

function interpolateFive(a, b, t) {
  return a + (b - a) * t;
}

export function createMeta(stage, effect, gesture) {
  const dialogue = stage.querySelector('#dialogue');
  const ordinary = stage.querySelector('#actor');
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
    ordinary.style.removeProperty('translate');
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
      ordinaryX: ordinaryBox.left - scene.left, ordinaryY: ordinaryBox.top - scene.top,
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
    const body = assets.get(sheet.body);
    const visible = Boolean(body?.ready);
    if (visible && shown !== name) {
      gesture(body.image, name);
      show(fingers, sheet.front);
      shown = name;
    }
    ordinary.style.translate = (left + slideX - layout.ordinaryX) + 'px ' + (top + slideY - layout.ordinaryY) + 'px';
    fingers.style.width = (1024 * scale) + 'px';
    fingers.style.transform = frame;
    pinch.style.left = liveX + 'px';
    pinch.style.top = liveY + 'px';
    if (stage.dataset.metaArt !== (visible ? name : 'waiting')) {
      stage.dataset.metaArt = visible ? name : 'waiting';
      stage.dataset.metaVisible = String(visible);
    }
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

  function measureEnvelope() {
    if (layout.envelope) return layout.envelope;
    card.style.clipPath = 'inset(0 0 100% 0)';
    card.hidden = false;
    layout.envelope = { width: card.offsetWidth, height: card.offsetHeight };
    cardGrip.hidden = false;
    return layout.envelope;
  }

  function placeCard(x, y, angle, factor = 1) {
    const { width, height } = measureEnvelope();
    card.style.transform = 'translate3d(' + (x - width / 2) + 'px,' + (y - height / 2) + 'px,0) rotate(' + angle + 'deg) scale(' + factor + ')';
  }

  function alignEnvelope(point, angle, factor) {
    const { width, height } = measureEnvelope();
    const radians = angle * Math.PI / 180;
    const x = width * .33 * factor;
    const y = -height * .34 * factor;
    return {
      x: point.x - (x * Math.cos(radians) - y * Math.sin(radians)),
      y: point.y - (x * Math.sin(radians) + y * Math.cos(radians)),
    };
  }

  function showEnvelope(point, angle, scale, hiddenPaper) {
    const center = alignEnvelope(point, angle, scale);
    placeCard(center.x, center.y, angle, scale);
    card.style.clipPath = hiddenPaper > 0 ? 'inset(0 0 ' + hiddenPaper + '% 0)' : 'none';
    return center;
  }

  function labelEnvelope(state) {
    if (stage.dataset.envelope !== state) stage.dataset.envelope = state;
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
      const rotation = easeFive((progress - .15) / .85);
      moveDialogue(point, rotation * -5.5);
      if (!lifted && elapsed >= (reduced ? 100 : 295)) {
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
      pose(stage.dataset.line === 'not-you' ? 'hold-facing' : 'lift');
      return;
    }
    if (phase === 'offer') {
      // Let the paper edge emerge from inside the real dialogue before the hand closes.
      const reveal = reduced ? 1 : easeFive((elapsed - 35) / 335);
      const extract = reduced ? 1 : easeFive((elapsed - 330) / 455);
      const forward = reduced ? 1 : easeFive((elapsed - 775) / 275);
      const name = reveal < .68 ? 'lift' : extract < .49 ? 'envelope-pinch' : forward < .44 ? 'envelope-clear' : 'offer';
      const hand = pose(name);
      const settle = reduced ? 1 : easeFive((elapsed - 615) / 390);
      const released = { x: interpolateFive(boxPoint.x, marker.x, settle), y: interpolateFive(boxPoint.y, marker.y, settle) };
      moveDialogue(released, -5.5 * (1 - settle));
      const corner = fiveMetaArt['envelope-pinch'].tip;
      const peek = Math.min(1, reveal / .68);
      const paper = reveal < .68 ? {
        x: interpolateFive(boxPoint.x + 12, layout.left + corner[0] * layout.scale, peek),
        y: interpolateFive(boxPoint.y - 24, layout.top + corner[1] * layout.scale, peek),
      } : hand;
      const hanging = Math.max(0, elapsed - 1010) / 540;
      const drift = reduced ? 0 : 1.6 * Math.sin(hanging * Math.PI * 2) * (1 - Math.min(1, hanging));
      const angle = 8 - 16 * extract + 4.5 * forward + drift;
      showEnvelope(paper, angle, .91 + .16 * forward, Math.max(0, 100 - 50 * reveal - 50 * extract));
      card.style.zIndex = extract >= .24 ? '5' : '2';
      labelEnvelope(forward > .94 ? 'held' : extract > .24 ? 'drawing' : reveal >= .68 ? 'pinched' : 'edge');
      if (!presented && reveal >= .68) {
        presented = true;
        effect('paper-offer');
      }
      return;
    }
    moveDialogue(marker, 0);
    const hand = pose('offer');
    const { x, y } = alignEnvelope(hand, -3.5, 1.07);
    const { width, height } = layout.envelope;
    const leave = reduced ? 0 : 125;
    const t = easeFive((elapsed - leave) / (reduced ? 260 : fiveMotion.handover - leave));
    const factor = interpolateFive(1.07, Math.max(layout.width / width, layout.height / height) * 1.23, t);
    labelEnvelope('handover');
    card.style.clipPath = 'none';
    // The paper stays in her pinch for the beat, then passes in front of the
    // finger layer as soon as it moves toward the viewer.
    card.style.zIndex = elapsed > leave ? '9' : '5';
    card.style.setProperty('--paper-fill', String(t));
    placeCard(interpolateFive(x, layout.width / 2, t), interpolateFive(y, layout.height / 2, t), -3.5 * (1 - t), factor);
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
    delete stage.dataset.envelope;
    ordinary.style.removeProperty('translate');
    choices.style.removeProperty('left');
    choices.style.removeProperty('top');
    delete choices.dataset.prop;
    choices.removeAttribute('aria-hidden');
    choices.inert = false;
    choices.hidden = true;
    mouth.hidden = fingers.hidden = card.hidden = cardGrip.hidden = true;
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
      if (!shown) return;
      const spoken = !reduce.matches && level > .36;
      const farewell = shown === 'offer';
      const quiet = shown === 'hold-facing' || shown === 'lift';
      const expression = farewell ? (spoken ? 'fondOpen' : 'fondClosed') :
        spoken ? (quiet ? 'quiet' : 'open') : 'closed';
      show(mouth, fiveMetaMouth[expression]);
    },
    shift(ms) { if (phase) started += ms; },
  };
}
