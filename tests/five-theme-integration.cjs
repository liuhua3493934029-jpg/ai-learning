/* The published editions and FIELDWORK must share data without sharing presentation. */
const pw = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const root = path.join(__dirname, '..');
const themes = ['classic', 'space', 'terrain', 'weft', 'form'];
const colors = ['#f6f6f0', '#080d17', '#e4e4da', '#e7e8e1', '#f3f0e8'];
const assets = new Set(['index.html', 'space.css', 'space.js', 'space-worlds.js', 'terrain.css', 'terrain.js', 'weft.css', 'weft.js', 'form.css', 'form.js', 'form-performance.css', 'form-performance.js', 'form-renderer.js', 'form-render-worker.js']);
for (const file of fs.readdirSync(path.join(root, 'space-assets'))) assets.add('space-assets/' + file);

(async () => {
  const engine = process.env.BROWSER || 'chromium';
  const records = [], errors = [], missing = [];
  const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://local').pathname.slice(1) || 'index.html';
    if (!assets.has(name)) { res.writeHead(404); return res.end(); }
    res.setHeader('Content-Type', name.endsWith('.webp') ? 'image/webp' : name.endsWith('.js') ? 'application/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html; charset=utf-8');
    res.end(fs.readFileSync(path.join(root, name)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = `http://127.0.0.1:${server.address().port}/`;
  let browser;
  try {
    browser = await pw[engine].launch(engine === 'chromium' ? {executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium', args: ['--no-sandbox', '--enable-unsafe-swiftshader']} : {});
    for (const width of [1440, 390, 320]) {
      const context = await browser.newContext({viewport: {width, height: 900}, hasTouch: width < 600, reducedMotion: 'reduce', acceptDownloads: true});
      const p = await context.newPage();
      p.on('pageerror', e => errors.push(e.message));
      p.on('response', r => { if (r.status() >= 400) missing.push(r.url()); });
      await p.addInitScript(() => {
        window.formPaints = 0;
        document.addEventListener('formrender', () => window.formPaints++);
        const clear = CanvasRenderingContext2D.prototype.clearRect;
        CanvasRenderingContext2D.prototype.clearRect = function(...args) {
          if (this.canvas.id === 'form-canvas') window.formPaints++;
          return clear.apply(this, args);
        };
      });
      await p.goto(url);
      const settled = () => p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const select = async theme => {
        if (await p.getAttribute('html', 'data-theme') === 'weft' && width < 581 && await p.locator('.theme-switch').isHidden()) await p.locator('.weft-theme-menu').click();
        await p.locator(`[data-theme-choice=${theme}]`).click();
        await settled();
        assert.equal(await p.getAttribute('html', 'data-theme'), theme);
        assert.equal(await p.locator('[data-theme-choice][aria-pressed=true]').count(), 1);
        assert.equal(await p.getAttribute('meta[name=theme-color]', 'content'), colors[themes.indexOf(theme)]);
        assert.equal(await p.locator('[data-form-styles]').evaluateAll(nodes => nodes.every(n => n.sheet?.disabled)), theme !== 'form');
      };
      await p.locator('[data-course-id=old-5] [data-action=toggle]').click();
      const progress = await p.evaluate(() => localStorage.getItem('ai_learning_tracker_v2'));
      assert.equal(await p.locator('#pct').textContent(), '40%');

      // Exercise all 20 directed pairs through the actual selector, from a
      // selected horizontal page in FIELDWORK or the same original card elsewhere.
      for (const from of themes) for (const to of themes) {
        if (from === to) continue;
        await select(from);
        await p.evaluate(() => {
          const card = document.querySelector('[data-course-id=old-6]');
          const grid = card.closest('[data-course-gallery]');
          if (document.documentElement.dataset.theme === 'form') grid.scrollTo({left: [...grid.children].indexOf(card) * grid.clientWidth, behavior: 'instant'});
        });
        await settled();
        await p.locator('[data-course-id=old-6]').evaluate(card => scrollTo({top: scrollY + card.getBoundingClientRect().top - 180, behavior: 'instant'}));
        await settled();
        const before = await p.locator('[data-course-id=old-6]').boundingBox();
        await select(to);
        const after = await p.locator('[data-course-id=old-6]').boundingBox();
        assert.ok(Math.abs(after.y - before.y) < 5, `${width}: ${from} → ${to} moved reading anchor ${before.y} → ${after.y}`);
        if (to === 'form') {
          assert.ok(after.x < width / 2 && after.x + after.width > width / 2, 'selected original course must be the visible horizontal page');
        } else {
          assert.equal(await p.locator('.course-art').first().isVisible(), false);
          assert.equal(await p.locator('.course-pager').first().isVisible(), false);
          assert.equal(await p.locator('.form-hero').isVisible(), false);
          const beforePaints = await p.evaluate(() => window.formPaints);
          await p.waitForTimeout(80);
          assert.equal(await p.evaluate(() => window.formPaints), beforePaints, 'inactive FIELDWORK must stop painting');
        }
        assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width}: ${to} overflow`);
        assert.equal(await p.evaluate(() => localStorage.getItem('ai_learning_tracker_v2')), progress, 'theme selection must never rewrite progress');
        records.push({width, from, to, anchorDelta: after.y - before.y});
      }

      // Multiple choices within one paint keep the original reading anchor.
      const rapidBefore = await p.locator('[data-course-id=old-6]').boundingBox();
      await p.evaluate(() => {
        for (const theme of ['classic', 'weft', 'terrain', 'space', 'form']) document.querySelector(`[data-theme-choice=${theme}]`).click();
      });
      await settled();
      const rapidAfter = await p.locator('[data-course-id=old-6]').boundingBox();
      assert.ok(Math.abs(rapidAfter.y - rapidBefore.y) < 5, 'batched selection retains the reading position');
      assert.equal(await p.getAttribute('html', 'data-theme'), 'form');

      for (const theme of themes) {
        await select(theme);
        if (theme === 'weft' && width < 581) await p.locator('.weft-theme-menu').click();
        assert.ok(await p.locator('[data-theme-choice=form]').isVisible(), 'fifth theme reachable');
        if (width < 600 && (theme === 'form' || theme === 'weft')) {
          const targets = await p.locator('[data-theme-choice]').evaluateAll(nodes => nodes.map(n => { const r = n.getBoundingClientRect(); return {x:r.x, right:r.right, width:r.width, height:r.height}; }));
          for (const target of targets) {
            assert.ok(target.width >= 44 && target.height >= 44, `${theme} touch target ${JSON.stringify(target)}`);
            assert.ok(target.x >= 0 && target.right <= width, 'five options fit the viewport');
          }
        }
        await p.reload();
        assert.equal(await p.getAttribute('html', 'data-theme'), theme, 'all five saved preferences reload');
        assert.equal(await p.locator('#pct').textContent(), '40%');
        for (const [tab, count] of Object.entries({core:10, optional:6, archive:4, skipped:2, all:22})) {
          await p.locator(`[data-tab=${tab}]`).click();
          assert.equal(await p.locator('#courses .card').count(), count);
        }
        assert.equal(await p.locator('#courses a[target=_blank][rel="noopener noreferrer"]').count(), 22);
        await p.locator('[data-tab=core]').click();
        await p.locator('[data-course-id=old-5] [data-action=toggle]').click();
        assert.equal(await p.locator('#pct').textContent(), '30%');
        await p.locator('[data-course-id=old-5] [data-action=toggle]').click();
        assert.equal(await p.locator('#pct').textContent(), '40%');
        const event = p.waitForEvent('download');
        await p.locator('#export').click();
        const backup = JSON.parse(fs.readFileSync(await (await event).path(), 'utf8'));
        assert.equal(backup.statuses['old-5'], 'done');
        await p.locator('.backup-details summary').click();
        await p.locator('#reset').click();
        await p.locator('#cancel-reset').click();
        assert.equal(await p.locator('#pct').textContent(), '40%');
        await p.locator('#file').setInputFiles({name:'progress.json', mimeType:'application/json', buffer:Buffer.from(JSON.stringify(backup))});
        await p.waitForFunction(() => document.getElementById('file').value === '');
        assert.equal(await p.locator('#pct').textContent(), '40%');
      }
      await context.close();
    }
    // First entry must initialize the gallery before restoring a short-screen
    // reading anchor, including when the theatre has never been opened.
    const short = await browser.newPage({viewport:{width:480,height:320}, reducedMotion:'reduce'});
    short.on('pageerror', e => errors.push(e.message));
    await short.goto(url);
    await short.locator('[data-course-id=old-6]').evaluate(card => scrollTo({top:scrollY+card.getBoundingClientRect().top-40,behavior:'instant'}));
    await short.locator('[data-theme-choice=form]').click();
    await short.waitForFunction(() => document.querySelector('[data-course-gallery]')?.dataset.currentCourse === 'old-6');
    assert.ok(await short.locator('[data-course-id=old-6] h3').evaluate(e => {const r=e.getBoundingClientRect();return r.top>=0&&r.bottom<innerHeight;}), 'first short-screen entry keeps the selected title visible');
    await short.close();
    assert.deepEqual(errors, []);
    assert.deepEqual(missing, []);
    if (process.env.FORM_REVIEW_DIR) {
      fs.mkdirSync(process.env.FORM_REVIEW_DIR, {recursive:true});
      fs.writeFileSync(path.join(process.env.FORM_REVIEW_DIR, `${engine}-five-theme.json`), JSON.stringify({engine, records, errors, missing}, null, 2));
    }
    console.log(`PASS ${engine}: 60 directed transitions at desktop/390/320, retained reading position, all five saved themes, shared completion/undo/backup/import/cancel, 22 original entries and inactive-renderer isolation.`);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
