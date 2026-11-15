/* BROWSER=webkit or CHROMIUM_PATH=/usr/bin/chromium node tests/form-mobile-preview.cjs */
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { pathToFileURL } = require('node:url');
const { execFileSync } = require('node:child_process');

(async () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'form-mobile-'));
  const file = path.join(directory, 'learning-preview.html');
  execFileSync('python3', [path.join(__dirname, '..', 'build-mobile-preview.py'), file]);
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.end(fs.readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const engine = process.env.BROWSER || 'chromium';
  let browser;
  try {
    browser = await (engine === 'webkit' ? webkit : chromium).launch(engine === 'webkit' ? {} : {
      executablePath: process.env.CHROMIUM_PATH,
      args: ['--no-sandbox', '--enable-unsafe-swiftshader'],
    });
    const p = await browser.newPage({ viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
    const errors = [], dependencies = [];
    p.on('pageerror', error => errors.push(error.message));
    p.on('request', request => {
      if (/^https?:/.test(request.url()) && !request.isNavigationRequest()) dependencies.push(request.url());
    });
    // Managed Chromium blocks file navigation. Test the identical single file
    // over loopback there; WebKit independently exercises its file URL.
    await p.goto(engine === 'webkit' ? pathToFileURL(file).href : `http://127.0.0.1:${server.address().port}`);
    assert.equal(await p.locator('html').getAttribute('data-theme'), 'form');
    await p.waitForFunction(() => document.querySelector('#form-poster').dataset.formSurface);
    for (const act of [1, 2, 0]) {
      await p.locator(`[data-performance-chapter="${act}"]`).tap();
      await p.waitForFunction(act => document.querySelector('#form-poster').dataset.performanceAct === String(act), act);
    }
    await p.locator('#performance-play').tap();
    await p.waitForFunction(() => document.querySelector('#form-poster').dataset.performanceAct === '1');
    for (const theme of ['classic', 'space', 'terrain', 'weft', 'form']) {
      if (await p.locator('.weft-theme-menu').isVisible()) await p.locator('.weft-theme-menu').tap();
      await p.locator(`[data-theme-choice="${theme}"]`).tap();
      assert.equal(await p.locator('html').getAttribute('data-theme'), theme);
    }
    await p.locator('[data-tab="all"]').tap();
    assert.equal(await p.locator('#courses .card').count(), 22);
    await p.locator('[data-tab="core"]').tap();
    await p.locator('[data-course-id="old-5"] [data-action="toggle"]').tap();
    assert.equal(await p.locator('#pct').innerText(), '40%');
    await p.reload();
    assert.equal(await p.locator('#pct').innerText(), '40%');
    await p.locator('[data-course-id="old-5"] [data-action="toggle"]').tap();
    assert.equal(await p.locator('#pct').innerText(), '30%');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    assert.deepEqual(dependencies, []);
    console.log(`PASS ${engine}: self-contained preview, native touch chapters/play/themes, 22 courses, progress reload/undo, no overflow or external dependencies. ${engine === 'webkit' ? 'File URL tested.' : 'HTTP used; file navigation blocked by managed browser policy.'}`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
    fs.rmSync(directory, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
