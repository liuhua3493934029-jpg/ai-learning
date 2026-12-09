import { createRigBlinkClock, createRigRestSurface } from './rig-assist.js';
import { createChalk } from './chalk.js';

// All character images share the same 1024 × 1536 artboard and standing origin.
const stageCels = {
  greet: { source: new URL('assets/cels/greet.webp', import.meta.url), face: true },
  rest: { source: new URL('assets/cels/rest.webp', import.meta.url), face: true },
  board: { source: new URL('assets/cels/board.webp', import.meta.url), face: 'turned' },
  hip: { source: new URL('assets/cels/hip.webp', import.meta.url), face: true },
  ask: { source: new URL('assets/cels/ask.webp', import.meta.url), face: true },
  'ask-lower': { source: new URL('assets/polish/ask-lower.webp', import.meta.url), face: true },
  keys: { source: new URL('assets/cels/keys.webp', import.meta.url), face: true },
  'window-start': { source: new URL('assets/direction/window-turn-start.webp', import.meta.url) },
  'window-mid': { source: new URL('assets/direction/window-turn-mid.webp', import.meta.url) },
  'window-hold': { source: new URL('assets/direction/window-turn-hold.webp', import.meta.url), face: 'window' },
  'window-return': { source: new URL('assets/direction/window-turn-return.webp', import.meta.url) },
};

const stageInserts = {
  board: { wide: new URL('assets/stage/chalkboard.webp', import.meta.url) },
  'chalk-approach': { wide: new URL('assets/direction/chalk-approach.webp', import.meta.url) },
  'chalk-stroke': { wide: new URL('assets/direction/chalk-stroke.webp', import.meta.url) },
  'chalk-press': { wide: new URL('assets/direction/chalk-press.webp', import.meta.url) },
  'chalk-snap': { wide: new URL('assets/direction/chalk-snap.webp', import.meta.url) },
  'chalk-drop': { wide: new URL('assets/direction/chalk-drop.webp', import.meta.url) },
};

// Only cutaways and the ending CG select another camera. A pose or expression
// cue changes the character layer inside the room's single standing mark.
const stageTrack = {
  greet: [{ at: 0, pose: 'greet', mood: 'bright' }],
  rest: [{ at: 0, pose: 'rest' }],
  'turn-back': [{ at: 0, pose: 'board' }, { at: 610, pose: 'rest', mood: 'smile' }],
  'arrival-smile': [{ at: 0, pose: 'greet', mood: 'smile' }, { at: 1900, pose: 'rest', mood: 'hopeful' }],
  easy: [{ at: 0, pose: 'rest', mood: 'smile' }, { at: 1130, pose: 'rest', mood: 'proud' }],
  'show-cat': [
    { at: 0, pose: 'board' },
    { at: 520, insert: 'board' }, { at: 2070, pose: 'rest', mood: 'proud' },
  ],
  tease: [{ at: 0, pose: 'hip', mood: 'proud' }, { at: 1180, pose: 'hip', mood: 'closed-smile' }],
  pout: [{ at: 0, pose: 'rest', mood: 'pique' }, { at: 760, pose: 'hip', mood: 'pout' },
    { at: 2480, pose: 'hip', mood: 'flustered' }],
  indignant: [{ at: 0, pose: 'rest', mood: 'puzzled' }, { at: 670, pose: 'hip', mood: 'earnest' },
    { at: 2470, pose: 'hip', mood: 'proud' }],
  'draw-cat': [{ at: 0, pose: 'board' }, { at: 580, insert: 'chalk-approach' },
    { at: 1640, insert: 'chalk-stroke' }, { at: 2920, insert: 'chalk-press' }],
  'chalk-drop': [{ at: 0, insert: 'chalk-snap' }, { at: 87, insert: 'chalk-drop' },
    { at: 455, pose: 'rest', mood: 'surprise' }],
  caught: [{ at: 0, pose: 'rest', mood: 'flustered' }, { at: 480, pose: 'rest', mood: 'pique' },
    { at: 2080, pose: 'rest', mood: 'flustered' }],
  reach: [{ at: 0, pose: 'ask-lower', shot: 'reach', mood: 'smile' },
    { at: 245, pose: 'ask', shot: 'reach', mood: 'hopeful' }],
  beside: [{ at: 0, pose: 'ask', shot: 'reach', mood: 'hopeful' }],
  wait: [{ at: 0, pose: 'ask', shot: 'reach', mood: 'tender' },
    { at: 980, pose: 'ask', shot: 'reach', mood: 'puzzled' }],
  'draw-back': [{ at: 0, pose: 'ask', shot: 'reach', mood: 'puzzled' },
    { at: 105, pose: 'ask-lower', shot: 'reach', mood: 'relieved' },
    { at: 425, pose: 'rest', shot: 'reach', mood: 'relieved' }],
  withdraw: [{ at: 0, pose: 'rest', shot: 'reach', mood: 'relieved' },
    { at: 1390, pose: 'rest', shot: 'reach', mood: 'tender' }],
  know: [{ at: 0, pose: 'rest', mood: 'tender' }, { at: 2140, pose: 'rest', mood: 'earnest' }],
  outside: [{ at: 0, pose: 'rest', mood: 'earnest' }],
  'at-window': [{ at: 0, pose: 'rest', mood: 'tender' }, { at: 240, pose: 'window-start' },
    { at: 385, pose: 'window-mid' }, { at: 565, pose: 'window-hold' }],
  'back-to-player': [{ at: 0, pose: 'window-hold' }, { at: 295, pose: 'window-mid' },
    { at: 445, pose: 'window-return' }, { at: 665, pose: 'rest', mood: 'tender' },
    { at: 2000, pose: 'rest', mood: 'hopeful' }],
  'look-down': [{ at: 0, pose: 'rest', mood: 'puzzled' }, { at: 580, pose: 'rest', mood: 'down' }],
};

const stageExpressionMap = new URL('assets/cels/face.webp', import.meta.url);
const polishExpressions = new URL('assets/polish/expression.webp', import.meta.url);
const polishSpeech = new URL('assets/polish/expression-speech.webp', import.meta.url);
const expressionRows = { proud: 0, pique: 1, flustered: 2, puzzled: 3, earnest: 4, relieved: 5, tender: 6, hopeful: 7 };
const stagePuff = new URL('assets/five/puff.webp', import.meta.url);
const stageGate = { width: 292, height: 214, legacyHeight: 192 };
const windowMouth = new URL('assets/direction/window-turn-hold-mouth.webp', import.meta.url);

export function createStaging(stage) {
  const actor = stage.querySelector('#actor');
  const actorImage = stage.querySelector('#actor-art');
  const face = stage.querySelector('#actor-face');
  const veil = stage.querySelector('#whiteout');
  const insert = stage.querySelector('#stage-insert');
  let insertImage = insert.querySelector('img');
  const ink = face.getContext('2d');
  const chalk = createChalk(insert.querySelector('#chalk-piece'), imageFor);
  const blinkClock = createRigBlinkClock();
  const stageRestRig = createRigRestSurface(actor, actorImage);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const narrow = matchMedia('(max-aspect-ratio: 4/5)');
  const loaded = new Map();
  const identity = stageTrack.greet[0];
  const ready = actorImage.decode();
  const original = { image: actorImage.cloneNode(), state: 'loading' };
  original.image.removeAttribute('id');
  original.ready = ready.then(() => {
    original.state = 'ready';
  }, () => { original.state = 'failed'; });
  loaded.set(String(stageCels.greet.source), original);
  let active = identity;
  let requested;
  let started = 0;
  let take = stageTrack.greet;
  let cursor = 0;
  let revision = 0;
  let mouthUntil = 0;
  let mouthIsRound = false;
  let bodyStarted;
  let frameName = '';
  let gestureFrame;
  let insertFade;
  let plate;

  function showBody(image) {
    if (actorImage.src === image.src) return;
    // A decoded source may still be pending on the displayed img. Show that
    // exact plate at the standing mark until the persistent node can paint it.
    plate?.remove();
    plate = image;
    plate.decoding = 'sync';
    actorImage.after(plate);
    actor.dataset.plate = '';
    actorImage.src = image.src;
    actorImage.decode().then(() => {
      if (plate !== image) return;
      plate.remove();
      plate = undefined;
      delete actor.dataset.plate;
    }, () => {});
  }

  function imageFor(source) {
    if (!source) return null;
    const path = String(source);
    if (loaded.has(path)) return loaded.get(path);
    const image = new Image();
    image.alt = '';
    image.src = path;
    const art = { image, state: 'loading' };
    art.ready = image.decode().then(() => { art.state = 'ready'; }, () => { art.state = 'failed'; });
    loaded.set(path, art);
    return art;
  }

  function insertFor(beat) {
    const art = stageInserts[beat.insert];
    if (chalk.available && !motion.matches && beat.insert?.startsWith('chalk-')) return stageInserts.board.wide;
    return art && (narrow.matches && art.phone ? art.phone : art.wide);
  }

  function warm(actions) {
    for (const action of actions) {
      for (const part of stageTrack[action] ?? []) {
        if (part.pose !== 'greet') imageFor(stageCels[part.pose]?.source);
        imageFor(insertFor(part));
        if (part.mood === 'pout') imageFor(stagePuff);
        if (part.insert?.startsWith('chalk-')) chalk.warm();
        if (part.pose === 'window-hold') imageFor(windowMouth);
      }
    }
    imageFor(stageExpressionMap);
    imageFor(polishExpressions);
    imageFor(polishSpeech);
    if (!motion.matches && actions.some(action => stageTrack[action]?.some(beat => beat.pose === 'rest'))) stageRestRig.warm();
  }

  function commit(beat, still, body) {
    const poseChanged = active.pose !== beat.pose;
    const hadInsert = Boolean(active.insert);
    active = beat;
    if (beat.pose !== 'rest') stageRestRig.draw(null);
    if (still) {
      if (insertImage !== still.image) {
        insertImage.replaceWith(still.image);
        insertImage = still.image;
      }
      insert.hidden = false;
      stage.dataset.insert = beat.insert;
      stage.dataset.shot = 'insert';
      if (!hadInsert) {
        insertFade?.cancel();
        if (!motion.matches) {
          insertFade = insert.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 185, easing: 'ease-out' });
        }
      }
    } else {
      delete stage.dataset.insert;
      stage.dataset.shot = beat.shot ?? 'room';
      if (hadInsert) {
        insertFade?.cancel();
        if (motion.matches) insert.hidden = true;
        else {
          insertFade = insert.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: 'ease-in' });
          insertFade.finished.then(() => { if (!active.insert) insert.hidden = true; }, () => {});
        }
      }
    }
    if (body && !gestureFrame) {
      showBody(body.image);
      actor.dataset.pose = beat.pose;
    }
    frameName = '';
    if (poseChanged) {
      delete actor.dataset.face;
      face.hidden = true;
    }
  }

  function request(beat) {
    requested = beat;
    const serial = ++revision;
    const body = imageFor(stageCels[beat.pose]?.source);
    const still = imageFor(insertFor(beat));
    function show() {
      if (serial !== revision) return;
      if (body?.state === 'failed' || still?.state === 'failed') {
        commit({ pose: actor.dataset.pose || 'greet' }, null, null);
      } else {
        commit(beat, still, body);
      }
    }
    const pending = [body, still].filter(art => art?.state === 'loading');
    if (pending.length) return Promise.all(pending.map(art => art.ready)).then(show);
    show();
    return Promise.resolve();
  }

  function drawFace(now, reduced, voiceMouth) {
    const faceType = stageCels[active.pose]?.face;
    const protect = ['down', 'pout', 'pique', 'relieved', 'flustered', 'earnest'].includes(active.mood);
    const blink = blinkClock.row(now, !reduced && !active.insert && !gestureFrame && faceType === true && !protect && veil?.hidden !== false);
    if (gestureFrame) return;
    if (!ink || active.insert || !faceType) return;
    if (faceType === 'window') {
      const mouth = imageFor(windowMouth);
      const open = !reduced && voiceMouth > .36 && mouth.state === 'ready';
      if (frameName === open) return;
      frameName = open;
      ink.clearRect(0, 0, stageGate.width, stageGate.height);
      if (open) ink.drawImage(mouth.image, 0, stageGate.height - stageGate.legacyHeight);
      face.hidden = !open;
      return;
    }
    const map = loaded.get(String(stageExpressionMap));
    if (map?.state !== 'ready') return;
    const elapsed = now - started;
    const expression = faceType === true && expressionRows[active.mood];
    const expressionArt = Number.isInteger(expression) && imageFor(polishExpressions);
    const expressionReady = expressionArt?.state === 'ready';
    let eyes = -1;
    if (faceType !== 'turned') {
      if (blink >= 0) eyes = blink;
      else if (active.mood === 'closed-smile' || (active.mood === 'laugh' && elapsed > 330 && elapsed < 780)) eyes = 0;
      else if (active.mood === 'side') eyes = 4;
      else if (active.mood === 'down') eyes = 8;
    }
    const speech = voiceMouth ?? (now < mouthUntil ? (mouthIsRound ? .38 : .68) : 0);
    const puff = active.mood === 'pout' && imageFor(stagePuff);
    const puffReady = puff?.state === 'ready';
    const talking = !reduced && speech > .24;
    const speechAtlas = talking && expressionReady && imageFor(polishSpeech);
    const customSpeech = speechAtlas?.state === 'ready';
    const warmMood = active.mood === 'proud' || active.mood === 'hopeful' || active.mood === 'tender';
    const authoredMouth = customSpeech ? (warmMood ? (speech > .58 && active.mood !== 'tender' ? 3 : 2) : (speech > .53 ? 1 : 0)) : -1;
    let mouth = talking && !customSpeech ? (speech > .57 ? 3 : 2) :
      active.mood === 'surprise' || (active.mood === 'pout' && !puffReady) ? 2 :
      ['laugh', 'smile', 'closed-smile'].includes(active.mood) || (active.mood === 'bright' && elapsed < 340) ? 3 : 0;
    if (faceType === 'turned' && mouth) mouth += 4;
    const signature = `${eyes}-${mouth}${expressionReady ? '-' + active.mood : ''}${puffReady ? '-puff' : ''}${customSpeech ? '-speech' + authoredMouth : ''}`;
    if (signature === frameName) return;
    frameName = signature;
    ink.clearRect(0, 0, stageGate.width, stageGate.height);
    const offset = stageGate.height - stageGate.legacyHeight;
    if (expressionReady) {
      ink.drawImage(expressionArt.image, 0, expression * stageGate.height, stageGate.width, stageGate.height,
        0, 0, stageGate.width, stageGate.height);
    }
    if (puffReady) ink.drawImage(puff.image, 0, offset);
    function expose(row) {
      ink.drawImage(map.image, 0, row * stageGate.legacyHeight, stageGate.width, stageGate.legacyHeight,
        0, offset, stageGate.width, stageGate.legacyHeight);
    }
    if (eyes >= 0) expose(eyes);
    if (mouth) expose(mouth);
    if (customSpeech) {
      ink.drawImage(speechAtlas.image, 0, authoredMouth * stageGate.height, stageGate.width, stageGate.height,
        0, 0, stageGate.width, stageGate.height);
    }
    actor.dataset.face = signature;
    face.hidden = eyes < 0 && !mouth && !puffReady && !expressionReady;
  }

  actor.dataset.renderer = 'cels';
  actor.dataset.pose = 'greet';
  narrow.addEventListener('change', () => { if (requested?.insert) request(requested); });

  return {
    ready,
    warm,
    prepareCels() {
      const images = Object.entries(stageCels).filter(([pose]) => !pose.startsWith('window-')).map(([, pose]) => imageFor(pose.source));
      images.push(imageFor(stageExpressionMap), imageFor(polishExpressions));
      return Promise.all(images.map(image => image.ready)).then(() => images.every(image => image.state === 'ready'));
    },
    inspect(pose, mood, now) {
      take = [{ at: 0, pose, mood }];
      cursor = 0;
      started = now;
      return request(take[0]);
    },
    reset(now) {
      gestureFrame = null;
      started = now;
      bodyStarted = now;
      blinkClock.reset();
      cursor = 0;
      take = stageTrack.greet;
      request(identity);
    },
    act(action, now, reduced) {
      take = stageTrack[action] ?? stageTrack.greet;
      started = now;
      stage.dataset.beat = action;
      cursor = reduced ? take.length - 1 : 0;
      return request(take[cursor]);
    },
    gesture(image, name) {
      if (gestureFrame === image) return;
      gestureFrame = image;
      stageRestRig.draw(null);
      showBody(image);
      actor.dataset.pose = name;
      face.hidden = true;
    },
    draw(now, reduced, voiceMouth) {
      const elapsed = now - started;
      let next = cursor;
      while (next + 1 < take.length && (reduced || elapsed >= take[next + 1].at)) next++;
      if (next !== cursor) {
        cursor = next;
        request(take[cursor]);
      }
      if (!reduced && !plate && !active.insert && !active.shot && !stage.dataset.meta && active.pose === 'rest') {
        stageRestRig.draw(now - (bodyStarted ??= now));
      } else stageRestRig.draw(null);
      chalk.draw(active.insert, elapsed, reduced);
      drawFace(now, reduced, voiceMouth);
    },
    quiet() { mouthUntil = 0; },
    shift(ms) {
      started += ms;
      if (bodyStarted !== undefined) bodyStarted += ms;
      mouthUntil += ms;
    },
    syllable(character, now) {
      mouthIsRound = /[哦喔我口说不]/.test(character);
      mouthUntil = now + 85;
    },
    showsRoom() { return !active.insert; },
  };
}
