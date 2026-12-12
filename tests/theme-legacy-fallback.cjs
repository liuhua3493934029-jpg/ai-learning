/* Compatibility guard for the removed themes.
 *
 * Terrain (山海) and weft (织理) were deleted on 2026-12-07. Anyone who stored
 * one of those values, or kept a ?theme= link, must land on classic silently.
 * A first visit with no preference must not write storage, so the packaged
 * static data-theme still decides.
 *
 * Run: CHROMIUM_PATH=/path/to/chromium node tests/theme-legacy-fallback.cjs
 */
const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');

const root = path.resolve(__dirname, '..');
const KEY = 'ai_learning_visual_theme';
const VALID = ['classic', 'space', 'form'];
const REMOVED = ['terrain', 'weft'];
const GARBAGE = ['', 'nonsense', 'TERRAIN', 'weft ', 'classic ', 'null', 'undefined', '0'];

(async () => {
  const names = ['index.html', 'space.css', 'space.js','space-worlds.js', 'form.css', 'form.js',
    'form-performance.css', 'form-performance.js', 'form-renderer.js', 'form-render-worker.js'];
  const files = Object.fromEntries(names.map(name => ['/' + name, name]));
  files['/'] = 'index.html';
  for (const name of fs.readdirSync(path.join(root, 'space-assets'))) {
    if (name.endsWith('.webp')) files['/space-assets/' + name] = 'space-assets/' + name;
  }

  const server = http.createServer((request, response) => {
    const pathname = new URL(request.url, 'http://localhost').pathname;
    /* /packed.html mirrors what build-mobile-preview.py ships: the same markup
       with a static data-theme baked into <html>. */
    if (pathname === '/packed.html') {
      const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
        .replace('<html lang="zh-CN">', '<html lang="zh-CN" data-theme="form">');
      response.setHeader('Content-Type', 'text/html; charset=utf-8');
      response.end(html);
      return;
    }
    const file = files[pathname];
    if (!file) { response.writeHead(404); response.end(); return; }
    response.setHeader('Content-Type',
      file.endsWith('.js') ? 'application/javascript'
        : file.endsWith('.css') ? 'text/css' : file.endsWith('.webp') ? 'image/webp' : 'text/html; charset=utf-8');
    response.end(fs.readFileSync(path.join(root, file)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const base = `http://127.0.0.1:${server.address().port}`;

  let browser;
  const failures = [];
  let checks = 0;
  const check = (label, actual, expected) => {
    checks += 1;
    try { assert.deepEqual(actual, expected); }
    catch { failures.push(`${label}: got ${JSON.stringify(actual)}, want ${JSON.stringify(expected)}`); }
  };

  try {
    browser = await chromium.launch({
      executablePath: process.env.CHROMIUM_PATH || undefined,
      args: ['--no-sandbox', '--enable-unsafe-swiftshader']
    });

    /* One cold start per case, in a fresh context so storage never leaks. */
    async function coldStart({stored, query, viewport = {width: 1440, height: 900}, page_path = '/'}) {
      const context = await browser.newContext({viewport});
      const errors = [];
      if (stored !== undefined) {
        await context.addInitScript(([k, v]) => {
          try { localStorage.setItem(k, v); } catch {}
        }, [KEY, stored]);
      }
      const page = await context.newPage();
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
      page.on('response', response => {
        if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`);
      });
      await page.goto(base + page_path + (query ? `?theme=${encodeURIComponent(query)}` : ''), {waitUntil: 'load'});
      await page.waitForTimeout(300);
      const state = await page.evaluate(key => {
        let stored = null;
        try { stored = localStorage.getItem(key); } catch {}
        return {
          theme: document.documentElement.dataset.theme || null,
          stored,
          search: location.search,
          overflow: document.documentElement.scrollWidth - innerWidth
        };
      }, KEY);
      await context.close();
      return {...state, errors};
    }

    /* 1. Removed values: stored, then via query. Both must normalise to classic. */
    for (const value of REMOVED) {
      const stored = await coldStart({stored: value});
      check(`stored ${value}: theme`, stored.theme, 'classic');
      check(`stored ${value}: storage rewritten`, stored.stored, 'classic');
      check(`stored ${value}: no errors`, stored.errors, []);
      check(`stored ${value}: no overflow`, stored.overflow, 0);

      const linked = await coldStart({query: value});
      check(`?theme=${value}: theme`, linked.theme, 'classic');
      check(`?theme=${value}: storage rewritten`, linked.stored, 'classic');
      check(`?theme=${value}: query cleared`, linked.search, '');
      check(`?theme=${value}: no errors`, linked.errors, []);
    }

    /* 2. Removed value stored plus a stale link: still classic, link consumed. */
    for (const [storedValue, queryValue] of [['terrain', 'weft'], ['weft', 'terrain']]) {
      const mixed = await coldStart({stored: storedValue, query: queryValue});
      check(`${storedValue}+?${queryValue}: theme`, mixed.theme, 'classic');
      check(`${storedValue}+?${queryValue}: storage`, mixed.stored, 'classic');
      check(`${storedValue}+?${queryValue}: query cleared`, mixed.search, '');
      check(`${storedValue}+?${queryValue}: no errors`, mixed.errors, []);
    }

    /* 3. Corrupt / unknown values fall back too, including wrong case and padding. */
    for (const value of GARBAGE) {
      const stored = await coldStart({stored: value});
      check(`stored ${JSON.stringify(value)}: theme`, stored.theme, 'classic');
      check(`stored ${JSON.stringify(value)}: storage`, stored.stored, 'classic');
      check(`stored ${JSON.stringify(value)}: no errors`, stored.errors, []);

      if (value.trim() !== '') {
        const linked = await coldStart({query: value});
        check(`?theme=${JSON.stringify(value)}: theme`, linked.theme, 'classic');
        check(`?theme=${JSON.stringify(value)}: query cleared`, linked.search, '');
      }
    }

    /* 4. First visit, no preference: the inline script must stay out of the way.
          A packaged HTML with a baked-in data-theme keeps it; the plain repo page
          lets space.js default to classic. Either way storage must stay empty. */
    const fresh = await coldStart({});
    const staticTheme = await (async () => {
      const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
      const match = html.match(/<html[^>]*\bdata-theme="([^"]+)"/);
      return match ? match[1] : null;
    })();
    check('fresh visit: theme honours the packaged static value (else classic default)',
      fresh.theme, staticTheme === null ? 'classic' : staticTheme);
    check('fresh visit: theme is a supported value',
      VALID.includes(fresh.theme), true);
    check('fresh visit: storage untouched', fresh.stored, null);
    check('fresh visit: no errors', fresh.errors, []);
    check('fresh visit: no overflow', fresh.overflow, 0);

    /* 4b. Packaged page with a baked-in static theme and no stored preference:
           the static theme survives and nothing is written to storage. */
    const packed = await coldStart({page_path: '/packed.html'});
    check('packaged static theme: kept', packed.theme, 'form');
    check('packaged static theme: storage untouched', packed.stored, null);
    check('packaged static theme: no errors', packed.errors, []);
    check('packaged static theme: no overflow', packed.overflow, 0);

    /* 4c. Packaged page, but the visitor carries a removed value: classic wins
           over the static theme and the stored value is repaired. */
    const packedStale = await coldStart({page_path: '/packed.html', stored: 'terrain'});
    check('packaged + stored terrain: classic', packedStale.theme, 'classic');
    check('packaged + stored terrain: storage repaired', packedStale.stored, 'classic');
    check('packaged + stored terrain: no errors', packedStale.errors, []);

    /* 5. Valid values still win, so the fallback did not break the happy path. */
    for (const value of VALID) {
      const stored = await coldStart({stored: value});
      check(`stored ${value}: honoured`, stored.theme, value);
      check(`stored ${value}: kept`, stored.stored, value);

      const linked = await coldStart({query: value});
      check(`?theme=${value}: honoured`, linked.theme, value);
      check(`?theme=${value}: persisted`, linked.stored, value);
      check(`?theme=${value}: query cleared`, linked.search, '');
      check(`?theme=${value}: no errors`, linked.errors, []);
    }

    /* 6. Mobile viewport, removed value: same contract, no horizontal overflow. */
    const mobile = await coldStart({stored: 'weft', viewport: {width: 390, height: 844}});
    check('mobile stored weft: theme', mobile.theme, 'classic');
    check('mobile stored weft: no overflow', mobile.overflow, 0);
    check('mobile stored weft: no errors', mobile.errors, []);
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }

  if (failures.length) {
    console.error(`theme legacy fallback: ${failures.length} of ${checks} checks failed`);
    for (const failure of failures) console.error(' - ' + failure);
    process.exit(1);
  }
  console.log(`theme legacy fallback: ${checks} checks passed`);
})();
