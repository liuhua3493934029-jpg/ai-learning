// DUSK_SITE_URL=http://127.0.0.1:3000/ node tests/dusk-handoff.cjs
const assert = require('node:assert/strict');
const { chromium } = require('playwright');

const root = process.env.DUSK_SITE_URL || 'http://127.0.0.1:3000/';
const offline = process.env.DUSK_OFFLINE_URL;
const first = '喂——';
const second = '那边的同学，还没走吗？';
const progress = JSON.stringify({ version: 2, statuses: { 'old-11': 'done' } });
const next = '.room-next';
const room = '.room-world[open]';

async function reading(browser, url, width, height, touch, reduced = 'no-preference') {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, reducedMotion: reduced });
  await context.addInitScript(saved => {
    if (window !== window.top) return;
    localStorage.setItem('ai_learning_space_room_v1', 'cleared');
    localStorage.setItem('ai_learning_tracker_v2', saved);
  }, progress);
  const page = await context.newPage();
  return {
    page, context, enter: async () => {
      await page.goto(`${url}?theme=space&world=room`);
      await page.locator(next).waitFor();
    },
  };
}

async function activate(button, touch) {
  if (touch) await button.tap();
  else await button.click();
}

async function checkHandoff(browser, url, { width, height, touch, reduced, cancel = false }) {
  const { page, context, enter } = await reading(browser, url, width, height, touch, reduced);
  const frame = page.frameLocator('.room-dusk-frame');
  const advance = frame.locator('#advance');
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await enter();
    await frame.locator('#room-art').evaluate(image => image.decode());
    await activate(page.locator(next), touch);
    await frame.locator('#classroom[data-passage="prelude"]').waitFor();
    if (cancel) {
      await page.keyboard.press('Escape');
      await page.locator('.room-dusk-frame').waitFor({ state: 'detached' });
      assert.equal(await page.locator('.room-reader').evaluate(node => node.inert), false);
      await activate(page.locator(next), touch);
    }
    await frame.locator('#classroom[data-line="call"][data-ready-line="true"]').waitFor();
    assert.equal(await frame.locator('#line').innerText(), first);
    assert.equal(await page.locator(room).getAttribute('data-phase'), 'reading');
    assert.equal(await page.locator('.room-course').isVisible(), true);
    assert.equal(await frame.locator('.stage').evaluate(node => getComputedStyle(node).opacity), '0');
    assert(await page.locator('.room-dusk-frame').evaluate(node =>
      getComputedStyle(node).colorScheme === getComputedStyle(node.contentDocument.documentElement).colorScheme));
    await activate(advance, touch);
    await frame.locator('#classroom[data-line="linger"][data-ready-line="true"]').waitFor();
    assert.equal(await frame.locator('#line').innerText(), second);
    assert.equal(await page.locator(room).getAttribute('data-phase'), 'reading');
    const before = await frame.locator('#dialogue').evaluate(box => {
      window.preludeBox = box;
      return box.getBoundingClientRect().toJSON();
    });
    await frame.locator('#whiteout').evaluate(veil => {
      window.opacitySamples = [];
      const oldStage = window.parent.document.querySelector('.room-stage');
      window.whiteoutTransitions = [];
      const animate = veil.animate.bind(veil);
      veil.animate = (keyframes, options) => {
        const opacityBefore = Number(getComputedStyle(veil).opacity);
        const oldStageHidden = oldStage.hidden;
        const animation = animate(keyframes, options);
        const opacity = animation.effect.getKeyframes().map(frame => Number(frame.opacity));
        const duration = animation.effect.getTiming().duration;
        window.whiteoutTransitions.push({ opacityBefore, oldStageHidden, opacity, duration });
        return animation;
      };
      const deadline = performance.now() + 3600;
      function sample(now) {
        window.opacitySamples.push([veil.hidden ? 0 : Number(getComputedStyle(veil).opacity), oldStage.hidden]);
        if (now < deadline) requestAnimationFrame(sample);
      }
      requestAnimationFrame(sample);
    });
    await page.waitForTimeout(140);
    await activate(advance, touch);
    await frame.locator('#classroom[data-passage="classroom"]').waitFor();
    await frame.locator('#whiteout').waitFor({ state: 'hidden' });
    const after = await frame.locator('#dialogue').evaluate(box => ({
      same: box === window.preludeBox,
      bounds: box.getBoundingClientRect().toJSON(),
      samples: window.opacitySamples,
      transitions: window.whiteoutTransitions,
      roomReady: document.querySelector('#room-art').complete,
      actorReady: document.querySelector('#actor-art').complete,
    }));
    assert(after.same && after.roomReady && after.actorReady);
    assert.deepEqual(after.bounds, before);
    // A short reduced-motion fade can fit between paint samples in an offline run.
    // Inspect the browser's animation and the live opacity before each transition.
    assert.deepEqual(after.transitions.map(({ duration, ...state }) => state), [
      { opacityBefore: 0, oldStageHidden: false, opacity: [0, 1] },
      { opacityBefore: 1, oldStageHidden: true, opacity: [1, 0] },
    ]);
    assert(after.transitions.every(({ duration }) => duration > 0));
    if (reduced !== 'reduce') {
      assert(after.samples.some(([opacity, covered]) => opacity > 0.1 && opacity < 0.9 && !covered));
      assert(after.samples.find(([, covered]) => covered)?.[0] >= 0.99);
      assert(after.samples.some(([opacity, covered]) => opacity > 0.1 && opacity < 0.9 && covered));
    }
    assert.equal(await frame.locator('#line').innerText(), second);
    await page.waitForTimeout(160);
    await activate(advance, touch);
    await frame.locator('#classroom[data-line="invite"] #dialogue[data-writing="false"]').waitFor();
    assert.equal(await frame.locator('#line').innerText(), '来得正好，陪我待五分钟吧。');
    await activate(frame.locator('#sound'), touch);
    await page.waitForFunction(() => localStorage.getItem('ai_learning_space_muted') === 'true');
    await activate(frame.locator('.return-link'), touch);
    await page.locator(room).waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => localStorage.getItem('ai_learning_tracker_v2')), progress);
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function checkRetry(browser) {
  const { page, context, enter } = await reading(browser, root, 1040, 720, false, 'reduce');
  let release;
  const gate = new Promise(resolve => { release = resolve; });
  try {
    await page.route('**/assets/cels/greet.webp', async route => {
      await gate;
      await route.abort();
    }, { times: 1 });
    await enter();
    await page.locator(next).click();
    assert.equal(await page.locator(next).getAttribute('aria-busy'), 'true');
    release();
    await page.locator('.room-dusk-message').waitFor();
    assert.equal(await page.locator(room).getAttribute('data-phase'), 'reading');
    await page.locator(next).click();
    await page.frameLocator('.room-dusk-frame').locator('#classroom[data-passage="prelude"]').waitFor();
  } finally {
    release();
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--enable-unsafe-swiftshader'] });
  try {
    await checkHandoff(browser, root, { width: 1440, height: 900, touch: false, cancel: true });
    await checkHandoff(browser, root, { width: 390, height: 844, touch: true });
    await checkRetry(browser);
    if (offline) await checkHandoff(browser, offline, { width: 390, height: 844, touch: true, reduced: 'reduce' });
    console.log('PASS same dialogue and star reader, opaque handoff, desktop/touch, cancel/retry, muted preference, and progress.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
