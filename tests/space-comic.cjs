/* CHROMIUM_PATH=/usr/bin/chromium COMIC_REVIEW_DIR=/tmp/comic-review node tests/space-comic.cjs */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');

const dialog = '.comic-world';
const stage = dialog + ' .comic-stage';
const progressKey = 'ai_learning_tracker_v2';
const muteKey = 'ai_learning_space_muted';
const courseLink = 'https://www.bilibili.com/video/BV1ideg65EX6/';
const output = process.env.COMIC_REVIEW_DIR;

function watchPhases() {
  window.comicAudit = {phases: [], cues: [], pull: [], frames: [], turns: []};
  new MutationObserver(records => {
    for (const {target} of records) {
      if (!target.matches('.comic-world[open]')) continue;
      const {page, phase} = target.dataset;
      const samples = window.comicAudit.phases;
      if (samples.at(-1)?.page === Number(page) && samples.at(-1)?.phase === phase) continue;
      samples.push({page: Number(page), phase, ms: performance.now(),
        effects: target.querySelector('.comic-acting') !== null,
        leaf: !!target.querySelector('.comic-turn-leaf')});
      if (phase === 'turning') {
        const outgoing = target.querySelector('.comic-paper-face .comic-sheet');
        const incoming = target.querySelector('.comic-stage > .comic-sheet');
        window.comicAudit.turns.push({
          outgoing: Number(outgoing?.dataset.page), incoming: Number(incoming?.dataset.page),
          frozen: outgoing?.hasAttribute('data-frozen'),
          printed: outgoing?.querySelector('.comic-after')?.checkVisibility({visibilityProperty:true}),
          oldAnimations: outgoing?.getAnimations({subtree: true}).length,
          newAnimations: incoming?.getAnimations({subtree: true}).length
        });
      }
      if (phase !== 'acting') continue;
      const intervals = [];
      let previousFrame;
      window.comicAudit.frames.push({page: Number(page), intervals});
      function recordFrame(now) {
        if (target.dataset.phase !== 'acting') return;
        if (previousFrame !== undefined) intervals.push(now - previousFrame);
        previousFrame = now;
        requestAnimationFrame(recordFrame);
      }
      requestAnimationFrame(recordFrame);
      if (page !== '6') continue;

      const paper = target.querySelector('.comic-file');
      const front = target.querySelector('.comic-delivery-front');
      const pocket = target.querySelector('.comic-delivery-back');
      const firstFrame = performance.now();
      function record() {
        const box = paper.getBoundingClientRect();
        const edge = pocket.getBoundingClientRect();
        const style = getComputedStyle(paper);
        if (style.visibility === 'visible') window.comicAudit.pull.push({
          ms: performance.now() - firstFrame, top: box.top, bottom: box.bottom, width: box.width,
          opening: edge.top, aboveFront: Number(style.zIndex) > Number(getComputedStyle(front).zIndex),
          inert: paper.inert
        });
        if (target.dataset.phase === 'acting') requestAnimationFrame(record);
      }
      requestAnimationFrame(record);
    }
  }).observe(document, {subtree: true, attributes: true, attributeFilter: ['data-phase']});
  const nativeStart = AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start = function (when, ...options) {
    const active = document.querySelector('.comic-world[open]');
    if (active) window.comicAudit.cues.push({
      page: Number(active.dataset.page), phase: active.dataset.phase,
      delay: Math.round((when - this.context.currentTime) * 1000)
    });
    return nativeStart.call(this, when, ...options);
  };
}

async function ready(page, index) {
  await page.locator(`${dialog}[open][data-page="${index}"][data-phase="${index === 6 ? 'reading' : 'settled'}"]`).waitFor();
  assert.equal(await page.locator('.comic-sheet').count(), 1);
  assert.equal(await page.locator(stage).getAttribute('aria-busy'), 'false');
  assert.equal(await page.locator(stage).evaluate(element =>
    element.getAnimations({subtree: true}).some(animation => animation.playState === 'running')), false);
}

async function verifyProgress(page) {
  // Space counts its six lessons, excluding the two prelude stops.
  assert.equal(await page.locator('#count').innerText(), '2 / 6');
  assert.equal(await page.locator('#pct').innerText(), '33%');
}

async function twoFingers(context, page) {
  const {x,y,width,height} = await page.locator(stage).boundingBox();
  const primary = {id:1,x:x+width*.86,y:y+height*.5};
  const client = await context.newCDPSession(page);
  const touch = (type,...touchPoints) => client.send('Input.dispatchTouchEvent',{type,touchPoints});
  try {
    for (const top of [y+height*.25,y-8]) {
      const finger = {id:2,x:x+width*.37,y:top};
      await touch('touchStart',primary);
      await touch('touchStart',primary,finger);
      await touch('touchMove',{...primary,x:x+width*.14},finger);
      await touch('touchEnd',finger);
      await touch('touchEnd');
      assert.equal(await page.locator(dialog).getAttribute('data-phase'),'settled');
      assert.equal(await page.locator(dialog).getAttribute('data-page'),'1');
    }
  } finally {
    await client.detach();
  }
}

async function swipe(context, page, x0, y0, x1, y1) {
  const {x, y, width, height} = await page.locator(stage).boundingBox();
  const client = await context.newCDPSession(page);
  const point = (u, v) => ({x: Math.round(x + width * u), y: Math.round(y + height * v)});
  try {
    await client.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: [point(x0, y0)]});
    for (let step = 1; step <= 6; step++) {
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [point(x0 + (x1 - x0) * step / 6, y0 + (y1 - y0) * step / 6)]
      });
    }
    await client.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
  } finally {
    await client.detach();
  }
}

function verifyTiming({phases, pull, turns}) {
  const holds = [];
  for (let index = 1; index <= 6; index++) {
    const log = phases.filter(sample => sample.page === index);
    const hold = log.find(sample => sample.phase === 'holding');
    const act = log.find(sample => sample.phase === 'acting');
    assert.ok(hold && act, 'Page ' + index + ' must hold and act');
    assert.equal(hold.effects, false, 'The art remains still during the hold');
    assert.equal(hold.leaf, false, 'The turn was disposed before the rest started');
    assert.equal(act.effects, true);
    const dwell = Math.round(act.ms - hold.ms);
    assert.ok(dwell >= 485 && dwell <= 565, 'Page ' + index + ' dwell: ' + dwell);
    holds.push(dwell);
  }
  for (const turn of turns.filter(sample => sample.outgoing)) {
    if ([3,4,5].includes(turn.outgoing)) assert.equal(turn.printed, true, 'Keep the final drawing on the turning leaf');
    assert.equal(turn.frozen, true, 'The original outgoing image rides the paper');
    assert.equal(turn.oldAnimations, 0);
    assert.equal(turn.newAnimations, 0);
  }
  assert.ok(turns.filter(turn => turn.outgoing && turn.incoming).length >= 5);
  assert.ok(pull.length >= 8, 'Track the file across real rendered frames');
  assert.ok(pull.some(sample => sample.inert && !sample.aboveFront), 'The paper starts in the pocket');
  assert.ok(pull.some(sample => sample.inert && sample.aboveFront), 'The paper comes in front before controls become active');
  return holds;
}

async function verifyClearance(file) {
  // Check the authored crossover even when a slow compositor skips that frame.
  const geometry = await file.evaluate(paper => {
    const pocket = paper.parentElement.querySelector('.comic-delivery-back');
    const animations = [...paper.getAnimations(), ...pocket.getAnimations()];
    const crossover = animations.find(animation => animation.id === 'comic-file-depth').effect.getTiming().duration;
    const endWidth = paper.getBoundingClientRect().width;
    try {
      for (const animation of animations) animation.currentTime = crossover;
      function project(element, x, y) {
        const style = getComputedStyle(element);
        const [ox, oy] = style.transformOrigin.split(' ').map(parseFloat);
        const transformed = new DOMPoint(x - ox, y - oy).matrixTransform(new DOMMatrixReadOnly(style.transform));
        return [element.offsetLeft + transformed.x + ox, element.offsetTop + transformed.y + oy];
      }
      const [leftX, leftY] = project(pocket, 0, 0);
      const [rightX, rightY] = project(pocket, pocket.offsetWidth, 0);
      const gap = Math.max(...[0, paper.offsetWidth].map(x => {
        const [px, py] = project(paper, x, paper.offsetHeight);
        const opening = leftY + (rightY - leftY) * (px - leftX) / (rightX - leftX);
        return py - opening;
      }));
      return {gap, width: paper.getBoundingClientRect().width, endWidth};
    } finally {
      animations.forEach(animation => animation.finish());
    }
  });
  assert.ok(geometry.gap <= 2, 'Paper clears the mouth at the crossover: ' + geometry.gap);
  assert.ok(geometry.endWidth > geometry.width * 2, 'The file grows into a readable document');
}

async function walk(browser, url, name, viewport, mobile) {
  const context = await browser.newContext({viewport, isMobile: mobile, hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1});
  try {
    await context.addInitScript(watchPhases);
    await context.route(courseLink, route => route.fulfill({
      contentType: 'text/plain; charset=utf-8', body: '课程原始链接已到达'
    }));
    const page = await context.newPage();
    const errors = [];
    const fetched = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.url() + ' ' + response.status());
      if (response.url().includes('/comic-assets/')) fetched.add(response.url().split('/comic-assets/')[1]);
    });
    await page.goto(url + '?theme=space&world=comic');
    const sound = page.locator(dialog + ' .comic-sound');
    await sound.click();
    await page.waitForFunction(() => document.querySelector('.comic-sound').getAttribute('aria-pressed') === 'true');
    const next = page.locator(dialog + ' .comic-next');

    for (let index = 1; index <= 6; index++) {
      await ready(page, index);
      if (index === 1) {
        assert.ok(fetched.has('art/roofs.webp'));
        assert.ok(![...fetched].some(name => name.startsWith('art/line-')), 'Distant pages stay unloaded');
        if (mobile) {
          await twoFingers(context, page);
          await swipe(context, page, .72, .38, .67, .39);
          await swipe(context, page, .64, .3, .58, .64);
          await ready(page, 1);
        }
      }
      if (output) await page.screenshot({path: path.join(output, name + '-' + index + '.png')});
      if (index === 6) break;
      if (index === 1 && mobile) {
        await swipe(context, page, .88, .52, .16, .52);
      } else if (index === 2 && !mobile) {
        await page.keyboard.press('ArrowRight');
      } else if (mobile) {
        await next.tap();
      } else {
        await next.click();
      }
      if (index === 1) {
        await page.locator(`${dialog}[data-page="2"][data-phase="holding"]`).waitFor();
        for (let attempt = 0; attempt < 3; attempt++) await next.dispatchEvent('click');
        await page.keyboard.press('ArrowRight');
        await ready(page, 2);
        await page.waitForTimeout(700);
        await ready(page, 2);
        await sound.click();
        assert.equal(await page.evaluate(key => localStorage.getItem(key), muteKey), 'true');
        const portrait = page.locator('.comic-turn-portrait');
        assert.equal(await portrait.locator('img:visible').count(), 0, 'Draw one cel without overlaying the source portraits');
        const painted = await portrait.locator('canvas').evaluate(canvas =>
          canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data[3]);
        assert.equal(painted, 255, 'The settled cel remains fully inked');
      }
    }

    const audit = await page.evaluate(() => window.comicAudit);
    const holds = verifyTiming(audit);
    assert.ok(audit.cues.some(cue => cue.phase === 'acting' && cue.page === 2 && cue.delay <= 40));
    assert.ok(!audit.cues.some(cue => cue.page >= 3 && cue.phase === 'acting'), 'Global mute cuts subsequent cues');

    const file = page.locator('.comic-file');
    await verifyClearance(file);
    const paperHeight = (await page.locator(stage).boundingBox()).height;
    const center = sample => (sample.top + sample.bottom) / 2;
    const crest = Math.min(...audit.pull.map(center));
    assert.ok(center(audit.pull[0]) - crest > paperHeight * .30, 'The paper has a distinct upward stroke');
    assert.ok(center(audit.pull.at(-1)) - crest > paperHeight * .23, 'The paper returns downward into the reading area');
    const scroller = file.locator('.comic-file-scroll');
    const toggle = file.locator('.comic-complete');
    const summary = file.locator('summary');
    assert.equal(await file.getAttribute('aria-hidden'), null);
    assert.equal(await file.locator('h2').innerText(), 'Codex + Skills 专项教程');
    assert.equal(await summary.evaluate(e => e.parentElement.open), true);
    const before = await file.boundingBox();
    await summary.click();
    assert.equal(await summary.evaluate(e => e.parentElement.open), false);
    assert.deepEqual(await file.boundingBox(), before);
    await toggle.click();
    assert.deepEqual(await file.boundingBox(), before);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    assert.equal(await file.locator('.comic-study-status').innerText(), '已完成');
    await verifyProgress(page);
    const statuses = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).statuses, progressKey);
    assert.equal(statuses['old-6'], 'done');
    assert.equal(statuses['old-3'], 'done');
    assert.equal(statuses['old-5'], undefined);
    const popup = page.waitForEvent('popup');
    await file.getByRole('link', {name: /打开课程/}).click();
    const opened = await popup;
    assert.equal(await opened.textContent('body'), '课程原始链接已到达');
    assert.equal(opened.url(), courseLink);
    await opened.close();
    assert.equal(await file.evaluate(el => el.scrollWidth <= el.clientWidth), true);

    if (mobile) {
      await page.setViewportSize({width: 844, height: 390});
      const landscape = await file.boundingBox();
      assert.ok(landscape.y >= 0 && landscape.y + landscape.height <= 390);
      await summary.click();
      assert.ok(await scroller.evaluate(e => e.scrollHeight > e.clientHeight));
      assert.ok((await toggle.boundingBox()).y + 43 < 390);
      if (output) await page.screenshot({path: path.join(output, 'mobile-landscape-reading.png')});
      await page.setViewportSize(viewport);
    }

    await page.locator(dialog + ' .comic-prev').click();
    await ready(page, 5);
    await next.click();
    await ready(page, 6);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    await page.keyboard.press('Escape');
    await page.locator(dialog + '[open]').waitFor({state: 'detached'});
    const course = page.locator('[data-course-id="old-6"]');
    await course.locator('.comic-entry').waitFor({state: 'attached'});
    assert.equal(await course.locator('.toggle').getAttribute('aria-pressed'), 'true');
    await page.reload();
    await verifyProgress(page);
    assert.equal(await page.locator(dialog + ' .comic-sound').getAttribute('aria-pressed'), 'false');
    assert.deepEqual(errors, []);
    const intervals = audit.frames.flatMap(frame => frame.intervals).sort((a, b) => a - b);
    const p95FrameMs = Math.round(intervals[Math.floor(intervals.length * .95)]);
    return {viewport, holds, p95FrameMs, requests: [...fetched].sort(), ...audit};
  } finally {
    await context.close();
  }
}

async function entryAndRecovery(browser, url) {
  const context = await browser.newContext({reducedMotion: 'reduce', viewport: {width: 920, height: 640}});
  try {
    const page = await context.newPage();
    let comicRequests = 0;
    page.on('request', request => {
      if (request.url().includes('/comic-assets/')) comicRequests++;
    });
    await page.goto(url + '?theme=classic');
    await page.locator('[data-theme-choice="space"]').click();
    const entry = page.locator('[data-course-id="old-6"] .comic-entry');
    await entry.waitFor();
    assert.equal(comicRequests, 0);
    let failed = false;
    await page.route('**/comic-assets/art/roofs.webp', route => {
      if (!failed) {
        failed = true;
        return route.abort();
      }
      return route.continue();
    });
    await entry.click();
    await page.locator(dialog + '[data-phase="error"]').waitFor();
    await page.getByRole('button', {name: '重新加载'}).click();
    await ready(page, 1);
    const next = page.locator(dialog + ' .comic-next');
    await next.click();
    await page.locator(dialog + '[data-page="2"][data-phase="holding"]').waitFor();
    await page.locator(dialog + ' .comic-exit').click();
    await page.locator(dialog + '[open]').waitFor({state: 'detached'});
    assert.equal(await entry.evaluate(button => button === document.activeElement), true);
    await entry.click();
    await ready(page, 1);
    for (let index = 2; index <= 6; index++) {
      await next.click();
      await ready(page, index);
    }
    await next.click();
    await page.locator(dialog + '[open]').waitFor({state: 'detached'});
    await page.locator('.dragon-world[open]').waitFor();
    await page.locator('.dragon-world .dragon-exit').click();
    assert.ok(await page.locator('[data-course-id="new-spec"]').evaluate(card => {
      const {top, bottom} = card.getBoundingClientRect();
      return top >= -1 && bottom > 0 && top < innerHeight;
    }));
  } finally {
    await context.close();
  }
}

(async () => {
  const root = path.resolve(__dirname, '..');
  const server = spawn('python3', ['start-preview.py', '--port', '0', '--no-browser'], {cwd: root});
  let browser;
  try {
    const url = await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.once('exit', code => reject(Error('Preview server exited: ' + code)));
      server.stdout.on('data', chunk => {
        const match = chunk.toString().match(/http:\/\/127\.0\.0\.1:\d+\//);
        if (match) resolve(match[0]);
      });
    });
    if (output) fs.mkdirSync(output, {recursive: true});
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--no-sandbox', '--enable-unsafe-swiftshader']
    });
    const desktop = await walk(browser, url, 'desktop', {width: 1440, height: 900}, false);
    const mobile = await walk(browser, url, 'mobile', {width: 390, height: 844}, true);
    await entryAndRecovery(browser, url);
    if (output) fs.writeFileSync(path.join(output, 'browser-results.json'),
      JSON.stringify({browser: browser.version(), desktop, mobile, reducedMotion: 'pass'}, null, 2) + '\n');
    console.log('PASS Night Line desktop and mobile: manual turn and swipe, 500ms hold, one-shot motion and mute, document trajectory, original course actions and saved progress, landscape, reduced motion, retry, and return.');
    console.log('Measured holds (ms) ' + JSON.stringify({desktop: desktop.holds, mobile: mobile.holds}));
    console.log('Animation rAF p95 (ms) ' + JSON.stringify({desktop: desktop.p95FrameMs, mobile: mobile.p95FrameMs}));
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
