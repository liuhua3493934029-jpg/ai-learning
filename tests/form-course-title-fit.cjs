/* Native course turns: long titles must fit the actual short-screen stage. */
const pw = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const assert = require('node:assert/strict');

(async () => {
  const root = path.join(__dirname, '..');
  const engine = process.env.BROWSER || 'chromium';
  const out = process.env.FORM_REVIEW_DIR;
  const records = [], errors = [];
  const assets = new Set(['index.html', 'space.css', 'space.js', 'space-worlds.js','terrain.css','terrain.js','weft.css','weft.js', 'form.css', 'form.js', 'form-performance.css', 'form-performance.js', 'form-renderer.js', 'form-render-worker.js']);
  const server = http.createServer((req, res) => {
    const name = new URL(req.url, 'http://local').pathname.slice(1) || 'index.html';
    if (!assets.has(name)) { res.writeHead(404); return res.end(); }
    res.setHeader('Content-Type', name.endsWith('.js') ? 'application/javascript' : name.endsWith('.css') ? 'text/css' : 'text/html;charset=utf-8');
    res.end(fs.readFileSync(path.join(root, name)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await pw[engine].launch(engine === 'chromium' ? {
      executablePath: process.env.CHROMIUM_PATH || '/usr/bin/chromium',
      args: ['--no-sandbox', '--enable-unsafe-swiftshader']
    } : {});
    for (const [width, height] of [[430, 320], [480, 320], [701, 320], [740, 320], [844, 390], [1024, 320]]) {
      const page = await browser.newPage({ viewport: { width, height }, isMobile: true, hasTouch: true });
      page.setDefaultTimeout(15000);
      page.on('pageerror', error => errors.push(error.message));
      await page.addInitScript(() => localStorage.setItem('ai_learning_form_cover', 'compact'));
      await page.goto(`http://127.0.0.1:${server.address().port}/?theme=form`);
      const saved = await page.evaluate(() => localStorage.getItem('ai_learning_tracker_v2'));
      await page.locator('[data-tab="all"]').click();
      await page.waitForFunction(() => document.querySelectorAll('[data-course-gallery]').length === 4);
      assert.equal(await page.locator('.card[data-course-id]').count(), 22);
      for (const id of ['new-spec', 'new-mcp', 'new-smol', 'old-4']) {
        const grid = page.locator(`[data-course-id="${id}"]`).locator('..');
        const book = grid.locator('..');
        const direction = await grid.evaluate((grid, id) => {
          const index = [...grid.children].findIndex(card => card.dataset.courseId === id);
          grid.style.scrollSnapType = 'none';
          grid.scrollTo({ left: (index > 0 ? index - 1 : 1) * grid.clientWidth, behavior: 'instant' });
          scrollTo({ top: grid.getBoundingClientRect().top + scrollY - 90, behavior: 'instant' });
          return index > 0 ? '下一课' : '上一课';
        }, id);
        await page.waitForTimeout(140);
        await book.locator(`+ .course-pager [aria-label="${direction}"]`).tap();
        await page.waitForFunction(id => {
          const book = document.querySelector(`[data-course-id="${id}"]`).parentElement.parentElement;
          return book.dataset.courseCamera === 'true' && +book.dataset.performancePhase > .35 && +book.dataset.performancePhase < .65;
        }, id);
        const frame = await book.evaluate(book => {
          const caption = book.querySelector('.course-stage-caption').getBoundingClientRect();
          const pager = book.nextElementSibling.getBoundingClientRect();
          const art = book.querySelector('.course-art');
          const canvas = art.querySelector('canvas');
          const rect = canvas.getBoundingClientRect();
          const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          let occupied = 0, overlap = 0;
          for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
            if (pixels[(y * canvas.width + x) * 4 + 3] <= 160) continue;
            occupied++;
            const px = rect.x + (x + .5) / canvas.width * rect.width;
            const py = rect.y + (y + .5) / canvas.height * rect.height;
            if (px > caption.left - 8 && px < caption.right + 8 && py > caption.top - 8 && py < caption.bottom + 8) overlap++;
          }
          const title = book.querySelector('.course-stage-title');
          return { surface: art.dataset.courseSurface, title: title.textContent, caption: caption.toJSON(), pager: pager.toJSON(), occupied, overlap, textClipped: title.scrollWidth > title.clientWidth + 1 };
        });
        records.push({ width, height, id, ...frame });
        assert.equal(frame.surface, 'ribbon-webgl', 'test samples actual GPU course artwork');
        assert.ok(frame.occupied > 100, 'sculpture has actual opaque pixels');
        assert.equal(frame.overlap, 0, 'long title clears actual sculpture pixels by 8px');
        assert.ok(frame.caption.top >= 8 && frame.caption.bottom <= frame.pager.top - 8, 'whole title remains visible above the original pager');
        assert.equal(frame.textClipped, false);
        assert.equal(frame.title, await page.locator(`[data-course-id="${id}"] h3`).textContent());
        if (out) {
          fs.mkdirSync(out, { recursive: true });
          await page.screenshot({ path: path.join(out, `${engine}-${width}-${id}.png`) });
        }
        await page.waitForFunction(id => {
          const grid = document.querySelector(`[data-course-id="${id}"]`).parentElement;
          return grid.dataset.currentCourse === id && !grid.dataset.performing && !grid.parentElement.dataset.courseCamera;
        }, id);
      }
      assert.equal(await page.evaluate(() => localStorage.getItem('ai_learning_tracker_v2')), saved, 'browsing long titles does not write progress');
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'no root horizontal overflow');
      await page.close();
    }
    assert.deepEqual(errors, []);
    console.log(`PASS ${engine}: 24 actual long-title course turns, six short-screen layouts, 8px art/title/navigation clearance, original titles and unchanged progress.`);
  } finally {
    if (out) {
      fs.mkdirSync(out, { recursive: true });
      fs.writeFileSync(path.join(out, `${engine}-title-fit.json`), JSON.stringify({ records, errors }, null, 2) + '\n');
    }
    await browser?.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
