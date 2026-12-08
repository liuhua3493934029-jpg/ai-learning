// All character images share the same 1024 × 1536 artboard and standing origin.
const stageCels = {
  greet: { source: new URL('assets/cels/greet.webp', import.meta.url), face: true },
  rest: { source: new URL('assets/cels/rest.webp', import.meta.url), face: true },
  board: { source: new URL('assets/cels/board.webp', import.meta.url), face: 'turned' },
  hip: { source: new URL('assets/cels/hip.webp', import.meta.url), face: true },
  ask: { source: new URL('assets/cels/ask.webp', import.meta.url), face: true },
  keys: { source: new URL('assets/cels/keys.webp', import.meta.url), face: true },
};

const stageInserts = {
  board: { wide: new URL('assets/stage/chalkboard.webp', import.meta.url) },
  clock: { wide: new URL('assets/stage/clock.webp', import.meta.url) },
  'crown-sketch': { wide: new URL('assets/stage/proposal-crown.webp', import.meta.url) },
  'monitor-sketch': { wide: new URL('assets/stage/proposal-monitor.webp', import.meta.url) },
  ask: {
    wide: new URL('assets/stage/ask-wide.webp', import.meta.url),
    phone: new URL('assets/stage/ask-phone.webp', import.meta.url),
    cg: true,
  },
};

// Only cutaways and the ending CG select another camera. A pose or expression
// cue changes the character layer inside the room's single standing mark.
const stageTrack = {
  greet: [
    { at: 0, pose: 'greet', mood: 'bright' },
    { at: 4440, pose: 'rest' },
  ],
  observe: [{ at: 0, insert: 'board' }],
  board: [
    { at: 0, pose: 'board' },
    { at: 6020, insert: 'board' },
  ],
  hip: [{ at: 0, pose: 'hip', mood: 'side' }],
  laugh: [{ at: 0, pose: 'hip', mood: 'laugh' }],
  invite: [{ at: 0, pose: 'rest', mood: 'bright' }],
  'crown-sketch': [{ at: 0, insert: 'crown-sketch' }],
  'monitor-sketch': [{ at: 0, insert: 'monitor-sketch' }],
  crown: [{ at: 0, pose: 'board' }],
  monitor: [{ at: 0, pose: 'hip', mood: 'bright' }],
  door: [
    { at: 0, pose: 'rest', mood: 'side' },
    { at: 2260, insert: 'clock' },
  ],
  realize: [{ at: 0, pose: 'hip', mood: 'surprise' }],
  keys: [
    { at: 0, pose: 'rest', mood: 'wry' },
    { at: 420, pose: 'keys', mood: 'down' },
  ],
  ask: [
    { at: 0, pose: 'ask', mood: 'bright' },
    { at: 2730, insert: 'ask' },
  ],
};

const stageExpressionMap = new URL('assets/cels/face.webp', import.meta.url);
const stageGate = { width: 292, height: 192 };

export function createStaging(stage) {
  const actor = stage.querySelector('#actor');
  let actorImage = stage.querySelector('#actor-art');
  const face = stage.querySelector('#actor-face');
  const insert = stage.querySelector('#stage-insert');
  let insertImage = insert.querySelector('img');
  const ink = face.getContext('2d');
  const narrow = matchMedia('(max-aspect-ratio: 4/5)');
  const loaded = new Map();
  const identity = stageTrack.greet[0];
  const ready = actorImage.decode();
  const original = { image: actorImage, state: 'loading' };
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
  let blinkAt = 0;
  let blinkBegan = -Infinity;
  let frameName = '';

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
    return art && (narrow.matches && art.phone ? art.phone : art.wide);
  }

  function warm(actions) {
    for (const action of actions) {
      for (const part of stageTrack[action] ?? []) {
        if (part.pose !== 'greet') imageFor(stageCels[part.pose]?.source);
        imageFor(insertFor(part));
      }
    }
    imageFor(stageExpressionMap);
  }

  function commit(beat, still, body) {
    const poseChanged = active.pose !== beat.pose;
    active = beat;
    if (still) {
      if (insertImage !== still.image) {
        insertImage.replaceWith(still.image);
        insertImage = still.image;
      }
      insert.hidden = false;
      stage.dataset.insert = beat.insert;
      stage.dataset.shot = stageInserts[beat.insert].cg ? 'cg' : 'insert';
    } else {
      insert.hidden = true;
      delete stage.dataset.insert;
      stage.dataset.shot = 'room';
    }
    if (body) {
      if (body.image !== actorImage) {
        body.image.id = 'actor-art';
        actorImage.replaceWith(body.image);
        actorImage = body.image;
      }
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
    if (!ink || active.insert || !faceType) return;
    const map = loaded.get(String(stageExpressionMap));
    if (map?.state !== 'ready') return;
    const elapsed = now - started;
    if (!reduced && now >= blinkAt) {
      blinkBegan = now;
      blinkAt = now + 2890 + Math.random() * 1460;
    }
    const blinkAge = now - blinkBegan;
    let eyes = -1;
    if (faceType !== 'turned') {
      if (!reduced && blinkAge < 165) eyes = blinkAge < 43 || blinkAge > 123 ? 5 : 0;
      else if (active.mood === 'closed-smile' || (active.mood === 'laugh' && elapsed > 330 && elapsed < 780)) eyes = 0;
      else if (active.mood === 'side') eyes = 4;
      else if (active.mood === 'down') eyes = 8;
    }
    const speech = voiceMouth ?? (now < mouthUntil ? (mouthIsRound ? .38 : .68) : 0);
    let mouth = !reduced && speech > .24 ? (speech > .57 ? 3 : 2) :
      active.mood === 'surprise' || (active.mood === 'wry' && elapsed > 250 && elapsed < 945) ? 2 :
      ['laugh', 'smile', 'closed-smile'].includes(active.mood) || (active.mood === 'bright' && elapsed < 340) ? 3 : 0;
    if (faceType === 'turned' && mouth) mouth += 4;
    const signature = `${eyes}-${mouth}`;
    if (signature === frameName) return;
    frameName = signature;
    ink.clearRect(0, 0, stageGate.width, stageGate.height);
    function expose(row) {
      ink.drawImage(map.image, 0, row * stageGate.height, stageGate.width, stageGate.height,
        0, 0, stageGate.width, stageGate.height);
    }
    if (eyes >= 0) expose(eyes);
    if (mouth) expose(mouth);
    actor.dataset.face = signature;
    face.hidden = eyes < 0 && !mouth;
  }

  actor.dataset.renderer = 'cels';
  actor.dataset.pose = 'greet';
  narrow.addEventListener('change', () => { if (requested?.insert) request(requested); });

  return {
    ready,
    warm,
    prepareCels() {
      const images = [...Object.values(stageCels).map(pose => imageFor(pose.source)), imageFor(stageExpressionMap)];
      return Promise.all(images.map(image => image.ready)).then(() => images.every(image => image.state === 'ready'));
    },
    inspect(pose, mood, now) {
      take = [{ at: 0, pose, mood }];
      cursor = 0;
      started = now;
      return request(take[0]);
    },
    reset(now) {
      started = now;
      blinkAt = now + 1460;
      blinkBegan = -Infinity;
      cursor = 0;
      take = stageTrack.greet;
      request(identity);
    },
    act(action, now, reduced) {
      take = stageTrack[action] ?? stageTrack.greet;
      started = now;
      stage.dataset.beat = action;
      cursor = reduced ? take.length - 1 : 0;
      request(take[cursor]);
    },
    draw(now, reduced, voiceMouth) {
      const elapsed = now - started;
      let next = cursor;
      while (next + 1 < take.length && (reduced || elapsed >= take[next + 1].at)) next++;
      if (next !== cursor) {
        cursor = next;
        request(take[cursor]);
      }
      drawFace(now, reduced, voiceMouth);
    },
    quiet() { mouthUntil = 0; },
    shift(ms) {
      started += ms;
      blinkAt += ms;
      blinkBegan += ms;
      mouthUntil += ms;
    },
    syllable(character, now) {
      mouthIsRound = /[哦喔我口说不]/.test(character);
      mouthUntil = now + 85;
    },
    showsRoom() { return !active.insert; },
  };
}
