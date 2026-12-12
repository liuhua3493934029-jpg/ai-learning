/* CHROMIUM_PATH=/usr/bin/chromium node tests/space-cell.cjs */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

const site = path.join(__dirname, '..', 'start-preview.py');
const courseURL = 'https://www.deeplearning.ai/courses/agent-skills-with-anthropic';
const book = '.space-book-next';
const world = '.space-world';
const phone = '.space-world-phone';
const ready = 'html[data-space-world=reading] .space-world-phone';
const playing = 'html[data-space-world=playing]';
const replay = '.space-world-replay';
const scan = new Set(['dark','look-left','look-right','turn-left']);
const muted = 'ai_learning_space_muted';
const progress = 'ai_learning_tracker_v2';

async function locateCourse(page, id) {
  await page.locator('#space-route').evaluate((range, id) => {
    const cards = [...document.querySelectorAll('#courses [data-course-id]')];
    range.value = cards.findIndex(card => card.dataset.courseId === id);
    range.dispatchEvent(new Event('input', {bubbles:true}));
  }, id);
}

async function dock(page) {
  await locateCourse(page, 'old-3');
  await page.locator(book).waitFor();
  assert.equal(await page.locator('[data-space-docked]').getAttribute('data-course-id'), 'old-3');
}

async function cleanReader(page) {
  await page.locator(ready).waitFor();
  await page.waitForFunction(() =>
    document.querySelector('.space-world-phone').style.getPropertyValue('--world-phone-w') !== '');
  assert.equal(await page.locator('.space-world-title').textContent(), 'Agent Skills with Anthropic');
  assert.equal(await page.locator(phone + ' .link').getAttribute('href'), courseURL);
  const box = await page.locator(phone).boundingBox();
  const viewport = page.viewportSize();
  assert.ok(box.x >= 0 && box.x + box.width <= viewport.width && box.y >= 0 && box.y + box.height <= viewport.height);
  assert.ok(Math.abs(box.width / box.height - 2.196) < .01, 'the reading area fits the phone display');
  const radius = await page.locator(phone).evaluate(screen => parseFloat(getComputedStyle(screen).borderRadius));
  assert.ok(Math.abs(radius / box.width - .038) < .002, 'the controls are clipped to the rounded glass');
}

(async () => {
  const server = spawn('python3', ['-u', site, '--port', '0', '--no-browser'], {stdio:['ignore','pipe','inherit']});
  let browser;
  try {
    const url = await new Promise((resolve, reject) => {
      server.on('error', reject);
      server.on('exit', code => reject(Error('Preview server exited with ' + code)));
      server.stdout.on('data', bytes => {
        const address = bytes.toString().match(/http:\/\/127\.0\.0\.1:\d+\//);
        if (address) resolve(address[0] + '?theme=space');
      });
    });
    browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args:['--no-sandbox','--enable-unsafe-swiftshader']});
    const errors = [];
    const watch = page => {
      page.on('pageerror', error => errors.push(error.message));
      page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
    };

    const desktop = await browser.newPage({viewport:{width:1080,height:720}});
    watch(desktop);
    await desktop.goto(url);
    await desktop.locator('html[data-space-ready=true]').waitFor({state:'attached'});
    await desktop.mouse.wheel(0, 320);
    await desktop.waitForFunction(() => scrollY >= 280);
    await desktop.mouse.wheel(0, -360);
    await desktop.waitForFunction(() => scrollY === 0);
    await dock(desktop);
    const anchor = await desktop.evaluate(() => scrollY);
    await desktop.mouse.wheel(0, 220);
    await desktop.waitForTimeout(120);
    assert.equal(await desktop.evaluate(() => scrollY), anchor);
    await desktop.evaluate(() => {
      const scene = document.querySelector('.space-world');
      const picture = scene.querySelector('.space-world-picture');
      window.pageTurnTimes = {};
      new MutationObserver(() => {
        const beat = scene.dataset.beat;
        if (beat === 'black-page' || beat === 'page-dive') window.pageTurnTimes[beat] ??= performance.now();
        if (beat === 'black-page') window.blackPageClip = picture.style.clipPath;
      }).observe(scene, {attributes:true,attributeFilter:['data-beat']});
    });
    await desktop.mouse.wheel(160, 0);
    await desktop.waitForFunction(() => window.blackPageClip !== undefined);
    assert.equal(await desktop.evaluate(() => window.blackPageClip), '');
    await desktop.locator(playing).waitFor({state:'attached'});
    const dwell = await desktop.evaluate(() => window.pageTurnTimes['page-dive'] - window.pageTurnTimes['black-page']);
    // The one-second hold may extend while the original 3D entry prepares its shaders.
    assert.ok(dwell >= 985, 'the page stays black for at least one second before entry: ' + dwell);
    assert.ok(scan.has(await desktop.locator(world).getAttribute('data-beat')));
    await desktop.mouse.wheel(480, 760);
    await desktop.keyboard.press('ArrowDown');
    assert.ok(scan.has(await desktop.locator(world).getAttribute('data-beat')));
    assert.equal(await desktop.evaluate(() => scrollY), anchor);
    const sound = desktop.locator('.space-world-sound');
    if (await sound.getAttribute('aria-pressed') !== 'true') await sound.click();
    await desktop.waitForFunction(() => document.querySelector('.space-world-sound').getAttribute('aria-pressed') === 'true');
    await sound.click();
    assert.equal(await desktop.evaluate(key => localStorage.getItem(key), muted), 'true');
    await desktop.keyboard.press('Escape');
    await cleanReader(desktop);
    await desktop.locator(replay).click();
    await desktop.locator(playing).waitFor({state:'attached'});
    assert.equal(await desktop.locator(world).getAttribute('data-space-direct-play'), '');
    assert.equal(await sound.getAttribute('aria-pressed'), 'false');
    await desktop.keyboard.press('Escape');
    await cleanReader(desktop);
    await desktop.getByRole('button', {name:'返回航线'}).click();
    await desktop.locator(book).waitFor();
    assert.equal(await desktop.locator('[data-space-docked]').getAttribute('data-course-id'), 'old-3');
    assert.equal(await desktop.evaluate(() => scrollY), anchor);
    assert.equal(await desktop.locator(book).evaluate(button => button === document.activeElement), true);

    await locateCourse(desktop, 'old-5');
    await cleanReader(desktop);
    assert.equal(await desktop.locator(replay).textContent(), '播放剧情');
    await desktop.mouse.move(540, 393);
    await desktop.mouse.wheel(0, 400);
    assert.equal(await desktop.locator(world).getAttribute('data-beat'), 'reading');
    await desktop.mouse.wheel(-155, 0);
    await desktop.locator(world + '[open]').waitFor({state:'detached'});
    await desktop.locator(book).waitFor();
    assert.equal(await desktop.locator('[data-space-docked]').getAttribute('data-course-id'), 'old-3');

    await locateCourse(desktop, 'old-5');
    await cleanReader(desktop);
    await desktop.evaluate(() => {
      for (const deltaX of [-34, -72, -36, -22]) {
        window.dispatchEvent(new WheelEvent('wheel', {deltaX,cancelable:true}));
      }
    });
    await desktop.locator(world + '[open]').waitFor({state:'detached'});
    await desktop.locator(book).waitFor();
    await desktop.waitForTimeout(350);
    assert.equal(await desktop.locator('[data-space-docked]').getAttribute('data-course-id'), 'old-3');

    await locateCourse(desktop, 'old-6');
    await desktop.locator('[data-course-id=old-6][data-space-docked]').waitFor();
    const entry = desktop.locator('[data-course-id=old-5]');
    const distance = await entry.evaluate(card => Math.round(card.getBoundingClientRect().top));
    await desktop.mouse.wheel(0, distance);
    await desktop.locator('[data-course-id=old-5][data-space-docked]').waitFor();
    assert.equal(await entry.locator('.space-site-name').textContent(), '未知囚室入口');
    await entry.getByRole('button', {name:'播放剧情'}).click();
    await desktop.locator(playing).waitFor({state:'attached'});
    await desktop.keyboard.press('Escape');
    await cleanReader(desktop);
    await desktop.getByRole('button', {name:'返回航线'}).click();
    await desktop.locator('[data-course-id=old-5][data-space-docked]').waitFor();
    await entry.getByRole('button', {name:'播放剧情'}).click();
    await desktop.locator(playing).waitFor({state:'attached'});
    await desktop.keyboard.press('Escape');
    await desktop.locator('[data-turn="1"]').click();
    await desktop.locator('.comic-world[open][data-phase=settled][data-page="1"]').waitFor();
    await desktop.locator('.comic-exit').click();
    await desktop.locator('[data-course-id=old-6][data-space-docked]').waitFor();
    await desktop.close();

    const context = await browser.newContext({viewport:{width:390,height:844},deviceScaleFactor:3,hasTouch:true,isMobile:true});
    await context.route(courseURL, route => route.fulfill({body:'Course link reached'}));
    const mobile = await context.newPage();
    watch(mobile);
    await mobile.goto(url);
    await mobile.locator('html[data-space-ready=true]').waitFor({state:'attached'});
    await dock(mobile);
    const client = await context.newCDPSession(mobile);
    await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:328,y:422}]});
    for (const x of [289,234,181,113,65]) {
      await client.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x,y:422}]});
    }
    await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await mobile.locator('.space-world[data-beat=black-page]').waitFor();
    await mobile.getByRole('button', {name:'跳过剧情'}).tap();
    await cleanReader(mobile);
    const toggle = mobile.locator(phone+' .toggle');
    assert.ok((await toggle.boundingBox()).height >= 44);
    await toggle.tap();
    await mobile.waitForFunction(key => JSON.parse(localStorage.getItem(key)).statuses['old-5'] === 'done', progress);
    assert.equal(await mobile.evaluate(key => JSON.parse(localStorage.getItem(key)).statuses['old-3'], progress), 'done');
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    const popup = mobile.waitForEvent('popup');
    await mobile.locator(phone+' .link').tap();
    const course = await popup;
    await course.waitForURL(courseURL);
    await course.close();
    await mobile.locator(replay).tap();
    await mobile.locator(playing).waitFor({state:'attached'});
    await mobile.getByRole('button', {name:'跳过剧情'}).tap();
    await cleanReader(mobile);
    assert.equal(await toggle.getAttribute('aria-pressed'), 'true');
    await mobile.locator(world+' [data-turn="-1"]').tap();
    await mobile.locator(book).waitFor();
    assert.equal(await mobile.locator('[data-space-docked]').getAttribute('data-course-id'), 'old-3');
    await mobile.reload();
    assert.equal(await mobile.locator('#pct').textContent(), '40%');
    await context.close();
    assert.deepEqual(errors, []);
    console.log('PASS Space Cell inputs, replay, return destinations, mute, and shared course progress.');
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
