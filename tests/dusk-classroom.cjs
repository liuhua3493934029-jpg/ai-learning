// Start the static server and run DUSK_BASE_URL=http://127.0.0.1:3000/dusk-classroom/ node tests/dusk-classroom.cjs
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require('playwright');

const url = process.env.DUSK_BASE_URL || 'http://127.0.0.1:3000/dusk-classroom/';
const output = process.env.DUSK_REVIEW_DIR;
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
      voiceBytes: resources.filter(row => row.name.includes('/assets/voice-five-'))
        .reduce((sum, row) => sum + row.encodedBodySize, 0),
      externalRequests: resources.filter(row => new URL(row.name).origin !== location.origin).length,
    };
  });
}

async function play(browser, width, height, touch, branch) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch });
  const page = await context.newPage();
  const errors = [];
  const voiceRequests = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.ok() && response.url().includes('/assets/voice-five-')) voiceRequests.add(new URL(response.url()).pathname);
    if (!response.ok() && response.url().includes('/dusk-classroom/')) errors.push(response.status() + ' ' + response.url());
  });
  try {
    await page.goto(url);
    await page.evaluate(([key, data]) => localStorage.setItem(key, data), [progress, saved]);
    await activate(page, '#start', touch);
    await page.locator('#classroom[data-line="call"][data-passage="prelude"][data-ready-line="true"]').waitFor();
    assert.equal(await page.locator('#line').textContent(), '喂——');
    await page.waitForTimeout(190);
    assert.equal(await page.locator('#line').textContent(), '喂——');
    await activate(page, '#autoplay', touch);
    await page.locator('#classroom[data-line="invite"]').waitFor();
    assert.equal(await page.locator('#classroom').getAttribute('data-passage'), 'classroom');
    const standing = await roomFrame(page);
    assert.equal(standing.backdropTransform, 'none');
    await page.locator('#classroom[data-insert="board"]').waitFor();
    await page.locator('#classroom[data-scene="choice"]').waitFor();
    assert.deepEqual(await roomFrame(page), standing);
    assert.equal(await page.locator('#actor').getAttribute('data-renderer'), 'cels');
    assert(await fits(page));
    assert.deepEqual(
      await page.locator('.choice').evaluateAll(buttons => buttons.map(button => button.lastChild.textContent)),
      ['明明更像你。', '……这是猫？']
    );
    const performance = await profile(page);
    assert.equal(performance.externalRequests, 0);
    if (output) await page.screenshot({ path: path.join(output, touch ? 'phone.jpg' : 'desktop.jpg'), quality: 87 });
    const insertsSeen = await page.locator('#classroom').evaluateHandle(stage => {
      const seen = [];
      const observer = new MutationObserver(() => {
        const insert = stage.dataset.insert;
        if (insert && seen.at(-1) !== insert) seen.push(insert);
        if (stage.dataset.scene === 'waiting') observer.disconnect();
      });
      observer.observe(stage, { attributes: true, attributeFilter: ['data-insert', 'data-scene'] });
      return seen;
    });

    if (touch) await page.locator('.choice').nth(branch).tap();
    else await page.keyboard.press(String(branch + 1));
    const reply = branch === 0 ? 'reply-round' : 'reply-art';
    await page.locator('#classroom[data-line="' + reply + '"]').waitFor();
    await reading(page);
    assert.equal(await page.locator('#line').textContent(), branch === 0 ?
      '才不像呢！我哪有这么圆？' : '你这人，还真是一点艺术鉴赏能力都没有。');
    await page.locator('#classroom[data-shot="reach"] #actor[data-pose="ask"]').waitFor();
    assert.deepEqual(await insertsSeen.jsonValue(), ['chalk-approach', 'chalk-stroke', 'chalk-press', 'chalk-snap', 'chalk-drop']);
    await insertsSeen.dispose();
    const art = page.locator('#actor-art');
    await art.evaluate(image => image.decode());
    assert.match(await art.getAttribute('src'), /cels\/ask\.webp$/);
    assert(await page.locator('#stage-insert').isHidden());
    await page.locator('#classroom[data-silence="still"]').waitFor();
    assert(await page.locator('#dialogue').isHidden());
    assert(await page.locator('.choices').isHidden());
    assert(await page.locator('#autoplay').isHidden());
    await page.locator('#classroom[data-line="cant-reach"]').waitFor();
    assert(voiceRequests.size >= 13);

    await activate(page, '#show-log', touch);
    assert(await page.locator('#log').isVisible());
    assert(await page.locator('#log-lines li').count() >= 11);
    if (touch) await activate(page, '#close-log', touch);
    else await page.keyboard.press('Escape');
    assert(!(await page.locator('#log').isVisible()));
    await activate(page, '#sound', touch);
    assert.equal(await page.locator('#sound').getAttribute('aria-pressed'), 'false');
    assert.equal(await page.evaluate(key => localStorage.getItem(key), progress), saved);
    assert.deepEqual(errors, []);
    return { width, height, touch, branch: branch + 1, ...performance };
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

async function checkExpressions(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    await page.goto(new URL('cels.html?expressions=1', url).href);
    await page.waitForSelector('#classroom[data-ready="true"][data-sample="0"]');
    const standing = await roomFrame(page);
    const frames = new Set();
    for (let index = 0; index < 9; index++) {
      await page.locator('#classroom[data-sample="' + index + '"] #actor[data-pose="rest"]').waitFor();
      assert.deepEqual(await roomFrame(page), standing);
      assert.match(await page.locator('#actor-art').getAttribute('src'), /cels\/rest\.webp$/);
      frames.add(await page.locator('#actor-face').evaluate(canvas => canvas.toDataURL()));
      if (index < 8) await page.locator('#cel-next').tap();
    }
    assert.equal(frames.size, 9, 'every expression must have distinguishable painted pixels');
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
    await page.locator('#autoplay').tap();
    await page.locator('#classroom[data-line="invite"][data-passage="classroom"]').waitFor();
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
    await checkExpressions(browser);
    await reducedViewport(browser, 320, 568);
    await reducedViewport(browser, 844, 390);
    const home = await browser.newPage();
    await home.goto(new URL('../?theme=space', url).href);
    assert(!(await home.evaluate(() => performance.getEntriesByType('resource').some(row => row.name.includes('/dusk-classroom/')))));
    await home.close();
    if (output) fs.writeFileSync(path.join(output, 'performance.json'), JSON.stringify(report, null, 2) + '\n');
    console.log(JSON.stringify(report, null, 2));
    console.log('PASS desktop and touch branches, fixed framing, chalk and CG, the unprompted pause, log, study storage, reduced motion, and image fallback.');
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
