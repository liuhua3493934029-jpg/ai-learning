"""Isolated reader check against a served --finale bundle, not a playthrough.

Usage: python checks/reader.py http://127.0.0.1:8000/ OUTPUT
An in-memory document replaces the game loop and keeps integration CSS.
The synthetic long lesson, errors and script tag are never put in the build.
"""
import os
import time
from pathlib import Path
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

root, output = sys.argv[1:]
out = Path(output)
out.mkdir(exist_ok=True, parents=True)
probe = urljoin(root, 'reader-test.html')
harness = """
<button id="read" style="position:fixed;top:64px;left:80px">试读</button>
<script type="module">
import {makeReader} from './src/reader.mjs';
window.log = [];
document.addEventListener('course:reading-complete', e=>log.push(e.detail));
window.addEventListener('keydown', e=>log.push(e.code));
const reader=makeReader({onReady:i=>log.push(i), onClose:i=>log.push(i)});
document.querySelector('#read').onclick=reader.open;
</script></body></html>
"""

def check(browser, w, h):
    mobile = w < 1000
    page = browser.new_page(viewport={'width':w,'height':h}, has_touch=mobile, is_mobile=mobile)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    head = page.request.get(root).text().split('</head>')[0]
    page.route(probe, lambda r:r.fulfill(content_type='text/html', body=head+'</head><body>'+harness))
    click = page.tap if mobile else page.click
    def start():
        page.goto(probe)
        click('#read')
        page.wait_for_selector('#reader-finish')
        page.wait_for_function("document.querySelector('#reader').getAnimations().every(a=>a.playState==='finished')")
    start()
    assert page.evaluate('log') == ['new-eval@1']
    assert page.eval_on_selector('#reader-scroll','e=>e.scrollWidth===e.clientWidth')
    page.screenshot(path=out/f'component-{w}.png')
    page.keyboard.press('Escape')
    assert page.evaluate('log') == ['new-eval@1',False]
    click('#read')
    click('#reader-finish')
    assert page.evaluate('log') == ['new-eval@1',False,{'slot':'08','courseId':'new-eval'},True]
    start()
    click('#reader-undo')
    assert page.evaluate('log') == ['new-eval@1']
    click('#reader-close')
    assert page.evaluate('log') == ['new-eval@1',False]
    if w == 390:
        # Delay module evaluation past the old 12s deadline. The course
        # request must still get its own time budget after the scene boots.
        def delayed_loader(route):
            time.sleep(13)
            route.continue_()
        page.route('**/catalog.mjs', delayed_loader, times=1)
        start()
        print('slow loader recovered without manual retry')
        click('#reader-close')
        # Simulate first unavailable loader and then malformed HTML.
        page.route('**/catalog.mjs', lambda r:r.abort(), times=1)
        page.route('**/new-eval.html',lambda r:r.fulfill(body='<script>log.push(0)</script>'), times=1)
        page.goto(probe)
        click('#read')
        click('#reader-retry')
        click('#reader-retry')
        page.wait_for_selector('#reader-finish')
        assert page.evaluate('log') == ['new-eval@1']
        click('#reader-finish')
        def replacement(r):
            manifest = r.fetch().json()
            manifest['slots']['08'].update(title='测试长文',progressVersion=2)
            r.fulfill(json=manifest)
        page.route('**/pack.json',replacement)
        page.route('**/new-eval.html', lambda r:r.fulfill(body='<p>长文测试</p>'*120))
        start()
        assert page.evaluate('log') == ['new-eval@2']
        assert page.is_hidden('#reader-undo')
        page.keyboard.press('PageDown')
        page.wait_for_function("document.querySelector('#reader-scroll').scrollTop > 100")
        click('#reader-close')
        saved = page.evaluate("Number(localStorage.getItem('ai_learning_bookmark_v1/new-eval@2'))")
        assert 0 < saved < 1
        start()
        actual = page.eval_on_selector('#reader-scroll','e=>e.scrollTop/(e.scrollHeight-e.clientHeight)')
        assert abs(saved - actual) < .002, (saved,actual)
        print('recovered from two failures, version isolated, bookmark', saved, actual)
    assert not errors, errors
    print('reader',w,h,'passed',flush=True)
    page.close()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_PATH','/usr/bin/chromium'))
    for size in [(390,844),(1200,800),(844,390),(320,500)]:
        check(browser,*size)
    browser.close()
