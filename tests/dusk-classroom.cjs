// Start the static server and run DUSK_BASE_URL=http://127.0.0.1:3000/dusk-classroom/ node tests/dusk-classroom.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const url = process.env.DUSK_BASE_URL || 'http://127.0.0.1:3000/dusk-classroom/';
const output = process.env.DUSK_REVIEW_DIR;
const scene = '#classroom';
const progress = 'ai_learning_tracker_v2';
const saved = JSON.stringify({ version: 2, statuses: { 'old-6': 'completed' } });

async function reading(page) {
  await page.waitForSelector('#dialogue[data-writing="false"]:visible');
}

async function activate(page, id, touch) {
  const button = page.locator(id);
  if (touch) await button.tap();
  else await button.click();
}

async function advance(page, touch) {
  // Input inside the advance window must stay on the current beat.
  await page.waitForTimeout(155);
  await activate(page, '#advance', touch);
  await reading(page);
}

async function fits(page) {
  return page.evaluate(() => {
    const viewport = document.documentElement.getBoundingClientRect();
    const rects = [...document.querySelectorAll('.hud-control, .choices, .dialogue, .speaker')]
      .filter(element => element.checkVisibility())
      .map(element => element.getBoundingClientRect());
    const choice = document.querySelector('.choices').getBoundingClientRect();
    const tab = document.querySelector('.speaker').getBoundingClientRect();
    return document.documentElement.scrollWidth === innerWidth && document.documentElement.scrollHeight === innerHeight &&
      rects.every(rect => rect.left >= 0 && rect.right <= viewport.width && rect.top >= 0 && rect.bottom <= viewport.height) &&
      (!choice.height || choice.bottom <= tab.top || choice.right <= tab.left || choice.left >= tab.right);
  });
}

function roomFrame(page) {
  return page.evaluate(() => {
    const figure = document.querySelector('#actor');
    const room = document.querySelector('#room-art');
    return {
      figure: figure.getBoundingClientRect().toJSON(),
      room: room.getBoundingClientRect().toJSON(),
      background: room.currentSrc,
      backdropTransform: getComputedStyle(document.querySelector('.classroom-set')).transform,
    };
  });
}

async function profile(page) {
  return page.evaluate(async () => {
    const frameTimes = [];
    await new Promise(resolve => {
      let first;
      let last;
      function frame(now) {
        first ??= now;
        if (last !== undefined) frameTimes.push(now - last);
        last = now;
        if (now - first < 2900) requestAnimationFrame(frame);
        else resolve();
      }
      requestAnimationFrame(frame);
    });
    frameTimes.sort((a, b) => a - b);
    const resources = performance.getEntriesByType('resource');
    return {
      renderer: document.querySelector('#actor').dataset.renderer,
      frameCount: frameTimes.length,
      medianFrameMs: frameTimes[Math.floor(frameTimes.length * 0.5)],
      p95FrameMs: frameTimes[Math.floor(frameTimes.length * 0.95)],
      contentfulPaintMs: performance.getEntriesByName('first-contentful-paint')[0]?.startTime,
      artAndPageBytes: resources.filter(row => !row.name.endsWith('.mp3'))
        .reduce((sum, row) => sum + row.encodedBodySize, 0),
      voiceBytes: resources.filter(row => row.name.includes('/assets/voice-dusk-'))
        .reduce((sum, row) => sum + row.encodedBodySize, 0),
      externalRequests: resources.filter(row => new URL(row.name).origin !== location.origin).length,
    };
  });
}

async function play(browser, width, height, touch, branch) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  const errors = [];
  const musicRequests = [];
  const voiceRequests = new Set();
  page.on('request', request => {
    if (request.url().endsWith('classroom-golden-theme.mp3')) musicRequests.push(request);
  });
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.ok() && response.url().includes('/assets/voice-dusk-')) voiceRequests.add(new URL(response.url()).pathname);
    if (!response.ok() && response.url().includes('/dusk-classroom/')) errors.push(`${response.status()} ${response.url()}`);
  });
  try {
    await page.goto(url);
    await page.evaluate(([key, data]) => localStorage.setItem(key, data), [progress, saved]);
    assert.equal(musicRequests.length, 0);
    const [music] = await Promise.all([
      page.waitForResponse(response => response.url().endsWith('classroom-golden-theme.mp3')),
      activate(page, '#start', touch),
    ]);
    assert(music.ok());
    await page.waitForFunction(() => document.querySelector('#line').textContent.startsWith('你还') &&
      document.querySelector('#dialogue').dataset.writing === 'true');
    await activate(page, '#advance', touch);
    await reading(page);
    assert.match(await page.locator('#line').innerText(), /^你还没走/);
    await page.waitForTimeout(800);
    assert.match(await page.locator('#line').innerText(), /^你还没走/);
    const standing = await roomFrame(page);
    assert.equal(standing.backdropTransform, 'none');
    const beats = [
      '[data-insert="board"]',
      '[data-beat="board"]',
      '[data-shot="room"] #actor[data-pose="hip"]',
      '[data-shot="room"] #actor[data-pose="hip"]',
      '[data-shot="room"] #actor[data-pose="rest"]',
    ];
    for (const selector of beats) {
      await advance(page, touch);
      await page.waitForSelector(`${scene}${selector}`);
      assert.deepEqual(await roomFrame(page), standing);
    }
    assert.equal(await page.locator(scene).getAttribute('data-scene'), 'choice');
    assert.equal(await page.locator('#actor').getAttribute('data-renderer'), 'cels');
    assert(await fits(page));
    if (output) await page.screenshot({ path: path.join(output, touch ? 'phone.png' : 'desktop.png') });
    const performance = await profile(page);
    assert.equal(performance.externalRequests, 0);
    const audioBytes = Number(await music.headerValue('content-length'));
    assert(audioBytes > 0);

    if (touch) await page.locator('.choice').nth(branch).tap();
    else await page.keyboard.press(String(branch + 1));
    await reading(page);
    const sketch = branch === 0 ? 'crown-sketch' : 'monitor-sketch';
    await page.waitForSelector(`#classroom[data-insert="${sketch}"] #stage-insert img`);
    await advance(page, touch);
    assert.match(await page.locator('#line').innerText(), branch === 0 ? /也可以当国王/ : /也算它头上/);
    for (let index = 0; index < 4; index++) await advance(page, touch);
    assert.equal(await page.locator(scene).getAttribute('data-scene'), 'close');
    assert.equal(await page.locator('#line').innerText(), '那还来得及。递我一支粉笔？');
    await page.waitForSelector('#classroom[data-shot="cg"][data-insert="ask"] #stage-insert img');
    await page.locator('#stage-insert img').evaluate(image => image.decode());
    assert.match(await page.locator('#stage-insert img').getAttribute('src'), touch ? /ask-phone\.webp$/ : /ask-wide\.webp$/);
    assert(await fits(page));
    await page.waitForFunction(() => performance.getEntriesByType('resource')
      .some(entry => entry.name.endsWith('voice-dusk-closing-3.mp3')));
    assert.equal(voiceRequests.size, 8);

    await activate(page, '#show-log', touch);
    assert.equal(await page.locator('#log-lines li').count(), 12);
    assert(await page.locator('#log').isVisible());
    if (touch) await activate(page, '#close-log', touch);
    else await page.keyboard.press('Escape');
    assert(!(await page.locator('#log').isVisible()));
    await activate(page, '#sound', touch);
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');
    await activate(page, '#replay', touch);
    assert.equal(await page.locator(scene).getAttribute('data-scene'), 'opening');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), progress), saved);
    assert.deepEqual(errors, []);
    return { width, height, touch, branch: branch + 1, ...performance, audioBytes, audioRequests: musicRequests.length };
  } finally {
    await context.close();
  }
}

async function checkRehearsal(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 500, isMobile: width < 500 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  try {
    await page.goto(new URL('cels.html', url).href);
    await page.waitForSelector('#classroom[data-ready="true"][data-sample="0"]');
    const standing = await roomFrame(page);
    const initial = await page.locator('#actor-art').getAttribute('src');
    const poses = ['rest', 'rest', 'rest', 'rest', 'rest', 'greet', 'hip', 'board', 'keys', 'ask', 'rest'];
    for (const [index, pose] of poses.entries()) {
      await page.locator('#cel-timeline').evaluate((slider, t) => {
        slider.value = String(t);
        slider.dispatchEvent(new Event('input', { bubbles: true }));
      }, index * 1.8 + .06);
      await page.waitForSelector(`#classroom[data-sample="${index}"][data-shot="room"] #actor[data-pose="${pose}"]`);
      assert.deepEqual(await roomFrame(page), standing);
      assert(await page.locator('#stage-insert').isHidden());
      const img = page.locator('#actor-art');
      assert.deepEqual(await img.evaluate(el => [el.naturalWidth, el.naturalHeight]), [1024, 1536]);
      if (pose === 'rest') assert.equal(await img.getAttribute('src'), initial);
    }
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
}

async function reducedViewport(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: true, isMobile: true });
  try {
    await page.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (kind, ...args) {
        return kind === '2d' && this.id === 'actor-face' ? null : original.call(this, kind, ...args);
      };
    });
    await page.goto(url);
    await page.locator('#sound').tap();
    await page.locator('#start').tap();
    await reading(page);
    for (let i = 0; i < 5; i++) await advance(page, true);
    assert.equal(await page.locator('#actor').getAttribute('data-renderer'), 'cels');
    assert.equal(await page.locator('#actor-face').isHidden(), true);
    assert(await fits(page));
    assert(!(await page.evaluate(() => performance.getEntriesByType('resource').some(row => row.name.endsWith('.mp3')))));
    if (output) await page.screenshot({ path: path.join(output, `${width}x${height}.png`) });
  } finally {
    await page.close();
  }
}

(async () => {
  if (output) fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  });
  try {
    const report = [];
    report.push(await play(browser, 1440, 900, false, 0));
    report.push(await play(browser, 390, 844, true, 1));
    await checkRehearsal(browser, 1440, 900);
    await checkRehearsal(browser, 390, 844);
    await reducedViewport(browser, 320, 568);
    await reducedViewport(browser, 844, 390);
    const home = await browser.newPage();
    await home.goto(new URL('../?theme=space', url).href);
    assert(!(await home.evaluate(() => performance.getEntriesByType('resource').some(row => row.name.includes('/dusk-classroom/')))));
    await home.close();
    if (output) fs.writeFileSync(path.join(output, 'performance.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
    console.log('PASS desktop and touch branches, fixed rehearsal framing, CG separation, replay, log, storage isolation, reduced motion, and image fallback.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
