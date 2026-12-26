"""Normal URL without telemetry. Reopen a real tower save exported by city.py.
CHIME_PREVIEW_URL and CHIME_QA_ARTIFACTS as in arrival.py. Argument: save directory.
"""
import os
import sys
import json
import shutil
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
from arrival import BASE, DPR, shot

save_dir = Path(sys.argv[1])
url=urlsplit(BASE)
mobile='--touch' in sys.argv
angle=os.getenv('CHIME_ANGLE','swiftshader')
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or shutil.which('chromium'),
        args=['--use-angle='+angle,'--enable-unsafe-swiftshader','--use-gl=angle','--ignore-gpu-blocklist','--enable-webgl'])
    def opening(fixture=None):
        options={}
        if fixture:
            stored=json.loads((save_dir/(fixture+'.json')).read_text())
            options['storage_state']={'cookies':[],'origins':[{'origin':url.scheme+'://'+url.netloc,
                'localStorage':[{'name':k,'value':v} for k,v in stored.items()]}]}
        ctx=browser.new_context(viewport=dict(width=390,height=844) if mobile else dict(width=1100,height=660),
              device_scale_factor=DPR,has_touch=mobile,is_mobile=mobile,reduced_motion='reduce',**options)
        page=ctx.new_page()
        page.set_default_timeout(90000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(BASE)
        page.wait_for_selector('body.ready:not(.arriving)')
        assert page.evaluate('!window.chimeQA')
        print('opened',BASE,fixture or 'fresh',page.viewport_size,DPR,flush=True)
        return page
    def press(selector):
        node=page.locator('#'+selector)
        node.tap() if mobile else node.click()
    def wait_text(id, text):
        page.wait_for_function("([id,text])=>{const a=document.getElementById(id);return !a.hidden && a.textContent===text}",arg=[id,text])
    def checkpoint():
        return page.evaluate("""() => {
          const k=Object.keys(localStorage).find(k=>k.startsWith('chime.obs.v1.'));
          return k ? JSON.parse(localStorage[k]).stage : null
        }""")
    errors=[]
    page=opening()
    press('folio');press('study')
    page.wait_for_selector('#reader[open] article:not([hidden])')
    assert 'https://' in page.locator('#reader a').first.get_attribute('href')
    shot(page,'direct-course')
    press('reader-finish')
    assert checkpoint() is None
    assert not page.locator('#continue').is_visible()
    press('folio');press('study')
    wait_text('reader-finish','归还书本')
    press('reader-undo')
    wait_text('reader-finish','读完并归还')
    press('reader-close')
    print('PASS quick study, return, undo and close without unlocking tower')
    page.context.close()
    page=opening('open-core')
    press('continue')
    wait_text('act','接过书本')
    shot(page,'restored')
    press('act')
    page.wait_for_selector('#reader[open] article:not([hidden])')
    press('reader-finish')
    page.wait_for_selector('#fitting:visible')
    assert checkpoint()=='needle'
    shot(page,'assembly')
    press('leave')
    wait_text('act','装回秒针')
    page.reload()
    press('continue')
    wait_text('act','装回秒针')
    press('act')
    wait_text('stroke','23:59:59')
    press('pin');press('axle')
    wait_text('stroke','00:00:00')
    press('leave')
    wait_text('wander','漫步广场')
    assert checkpoint()=='awake'
    press('wander')
    wait_text('act','回到钟塔')
    shot(page,'return-city')
    press('act')
    wait_text('act','敲响第十三声')
    press('act')
    wait_text('stroke','ⅩⅢ')
    wait_text('voice','第十三声钟响')
    shot(page,'last')
    wait_text('act','漫步广场')
    assert checkpoint()=='finished'
    print('PASS read, postpone, reload, midnight, skip, city and last stroke')
    press('folio');press('reprise')
    wait_text('stroke','23:59:59')
    assert checkpoint()=='finished'
    press('sound')
    assert page.locator('#sound').get_attribute('aria-pressed')=='true'
    press('pin');press('axle')
    wait_text('stroke','00:00:00')
    press('leave')
    wait_text('act','敲响第十三声')
    press('act')
    wait_text('stroke','ⅩⅢ')
    press('leave')
    assert checkpoint()=='finished'
    press('folio')
    with page.expect_navigation():
        press('depart')
    press('continue')
    wait_text('act','漫步广场')
    assert checkpoint()=='finished'
    shot(page,'completed')
    print('PASS muted replay, fast finish, exit, restart, resume completed',errors,flush=True)
    assert not errors
    browser.close()
