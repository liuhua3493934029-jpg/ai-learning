"""Run against a --city, --quarter, --birds, --tower or --puzzles package. The root page owns the route and costume.
Use CHIME_PREVIEW_URL, CHIME_QA_ARTIFACTS and CHIME_DPR as in arrival.py.
The only testing flag exposes read-only telemetry for these checks.
"""
import json
import os
import shutil
import sys
from playwright.sync_api import sync_playwright
from arrival import BASE, DPR, state, point, touch, shot, traverse


def entries(browser):
    # No testing parameter on the exact landing page used for publication.
    page = browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,
                            device_scale_factor=DPR)
    page.set_default_timeout(90000)
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(BASE)
    page.wait_for_selector("body.ready.arriving")
    assert page.evaluate("!window.chimeQA")
    page.locator("#intro-skip").tap()
    page.wait_for_selector("#stick:visible")
    quarter=page.locator("body.quarter").count()>0
    if quarter:
        assert not page.locator("#hint").is_visible()
    else:
        page.wait_for_function("document.querySelector('#status').innerText.includes('走下列车')")
    shot(page, "root-skipped")
    cdp=page.context.new_cdp_session(page)
    touch(cdp,"Start",point(page,"#stick",1,-48))
    # The second tutorial hint expires after 9 s of wall time, even at low fps.
    # The first one stays up until the player actually crosses x = -30.8.
    if quarter:
        # No hints or debug state on the new uninstrumented route.
        page.evaluate("""async()=>{for(let n=0;n<56;n++)await new Promise(requestAnimationFrame)}""")
    else:
        page.wait_for_function("!document.querySelector('#status').textContent.includes('走下列车')")
    touch(cdp,"End")
    shot(page, "root-walk")
    page.emulate_media(reduced_motion="reduce")
    modes=[('?quarter=0',True,False,True)] if quarter else []
    if page.locator("body[data-birds]").count():
        modes.append(('?birds=0',True,True,True))
    if page.locator("body[data-tower]").count():
        modes.append(('?tower=0',True,True,True))
    if page.locator("body[data-puzzles]").count():
        modes.append(('?puzzles=0',True,True,True))
    for query, city, candidate, train in modes+[
        ("?arrival=1&traveler=classic",True,False,True),
        ("?traveler=candidate",True,True,True),
        ("?city=0&arrival=1",False,True,True),
        ("?city=0",False,False,False),
    ]:
        page.goto(BASE+query+"&qa=1")
        snapshot=state(page,"s.pose.grounded && s.calls>0")
        assert not page.locator("#intro-skip").is_visible()
        assert (snapshot["city"],snapshot["candidate"],snapshot["stationSpike"])==(city,candidate,train)
        assert snapshot["traveler"]["triangles"]==(10898 if candidate else 9824)
        if query=="?puzzles=0":
            assert snapshot["tower"] and not snapshot["puzzles"] and not snapshot["flock"].get("dive")
        if query=="?tower=0":
            print("tower disabled",snapshot["birds"],snapshot["tower"],"works" in snapshot,snapshot.get("works"),flush=True)
            assert snapshot["birds"] and not snapshot["tower"] and snapshot.get("works") is None, (snapshot["birds"],snapshot["tower"],snapshot.get("works"))
        if query=="?birds=0":
            assert snapshot["quarter"] and not snapshot["birds"]
        if quarter and query.startswith("?arrival=1"):
            assert snapshot["quarter"] and not page.locator("#hint").is_visible()
            page.locator("#help").tap()
            page.wait_for_selector("#hint:visible")
            page.locator("#help").tap()
            page.wait_for_selector("#hint",state="hidden")
        print(query, snapshot["pose"]["x"], snapshot["traveler"]["triangles"], flush=True)
    assert not errors,errors
    page.close()


def play(browser, mobile, reduced=False, legacy=False, inverted=False, previous=False):
    name = "previous" if previous else "inverted" if inverted else "legacy" if legacy else "reduced" if reduced else "portrait" if mobile else "desktop"
    page = browser.new_page(viewport=dict(width=390, height=844) if mobile else dict(width=800, height=450),
                            has_touch=mobile, is_mobile=mobile, device_scale_factor=DPR)
    page.set_default_timeout(120000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type == 'error' else None)
    if reduced:
        page.emulate_media(reduced_motion="reduce")
    page.goto(BASE+("?puzzles=0&qa=1" if previous else "?birds=0&qa=1" if inverted else "?quarter=0&qa=1" if legacy else "?qa=1"))
    page.wait_for_selector("body.ready:not(.arriving)" if reduced else "body.ready.arriving")
    s = state(page)
    print('renderer',page.evaluate('''() => {
      const gl=document.querySelector('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
    }'''),flush=True)
    if previous:
        assert s["tower"] and not s["puzzles"]
    quarter = s.get("quarter",False)
    assert s["city"] and s["candidate"]==quarter and s["traveler"]["triangles"] == (10898 if quarter else 9824)
    if reduced:
        assert not page.locator("#intro-skip").is_visible()
        page.evaluate("""() => {
          window.observedRolls=new Set();
          function observe(){
            observedRolls.add(window.chimeQA.read().roll);
            requestAnimationFrame(observe);
          }
          observe();
        }""")
    else:
        page.locator("#sound").click()
        page.wait_for_selector("#arrival-caption")
        shot(page, name+"-train")
    page.wait_for_selector("body.ready:not(.arriving)")
    assert state(page,"s.pose.grounded")["pose"]["x"] < -33
    shot(page, name+"-door")
    cdp = page.context.new_cdp_session(page) if mobile else None
    previous = traverse(page, name, cdp)
    print(name, 'bridge', json.dumps(previous), flush=True)

    def start(direction):
        if mobile:
            dx,dy = {'w':(0,-47),'s':(0,32),'d':(32,0),'a':(-32,0),'e':(0,0)}[direction]
            pos = point(page, "#flow" if direction=='e' else "#stick", 1, dy)
            touch(cdp,"Start",{**pos,"x":pos["x"]+dx})
        else:
            if direction == "w":
                page.keyboard.down("Shift")
            page.keyboard.down(direction)

    def stop(direction):
        if mobile:
            touch(cdp,"End")
        else:
            page.keyboard.up(direction)
            if direction == "w":
                page.keyboard.up("Shift")
        return state(page, "s.pose.speed<.03 && s.pose.grounded && !s.power.flowing")

    def step(label, direction, condition):
        start(direction)
        state(page,condition)
        end = stop(direction)
        pose = end["pose"]
        assert pose["resets"] == 0, pose
        print(name,label,round(pose["x"],3),round(pose["y"],3),round(pose["z"],3),
              end["calls"],end["triangles"],flush=True)
        shot(page, name+"-"+label)
        return end

    step('lane','w','s.pose.x>15.6')
    if not mobile:
        step('court','a','s.pose.z < -5.55')
        moving=step('orrery','e','s.district.orrery.time>.84')
        assert moving['district']['lift']==0
        returned=step('return','d','s.pose.z > -.26')
        assert moving['district']['orrery']['time'] == returned['district']['orrery']['time']
    blocked=step('blocked','w','s.pose.x>18.66 && s.pose.speed<.03')
    assert blocked["pose"]["x"] < 19 and blocked["district"]["lift"] == 0
    opened=step('raised','e','s.district.lift>2.92')
    top=step('turn','w','s.pose.x>23.95')
    assert 23.9 < top['pose']['x'] < 26 and top['pose']['y']>2, top
    assert top['district']['lift'] == opened['district']['lift']
    step('terrace','d','s.pose.z>5.68')
    balcony=step('bell','w','s.pose.x>33.7')
    assert balcony['district']['bell']['time'] == 0
    result=step('rang','e','s.district.bell.time===2.4')
    assert result["district"]["saved"]==2
    assert not errors,errors
    if quarter:
        from quarter import invert
        result=invert(page,name,cdp,start,stop,errors)
        if result.get('story'):
            from finale import ending
            result=ending(page,name,cdp,start,stop,errors)
        if reduced:
            rolls=page.evaluate("Array.from(observedRolls)")
            assert rolls==[0,3.141592653589793],rolls
            print("reduced camera samples",rolls,flush=True)
    elif mobile:
        touch(cdp,"Start",dict(id=1,x=244,y=431))
        touch(cdp,"Move",dict(id=1,x=244,y=328))
        touch(cdp,"End")
    else:
        page.mouse.move(441,286)
        page.mouse.down()
        page.mouse.move(441,183)
        page.mouse.up()
    page.wait_for_timeout(1000)
    shot(page,name+"-vista")
    size=page.evaluate("""performance.getEntriesByType('resource').concat(performance.getEntriesByType('navigation'))
        .reduce((n,e)=>n+e.transferSize,0)""")
    print(name, 'result',json.dumps(dict(perf=result['perf'],bytes=size,pose=result['pose'],
          game=result['district'],errors=errors)),flush=True)
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        angle=os.getenv('CHIME_ANGLE','swiftshader')
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),
                                   args=["--use-angle="+angle,"--enable-unsafe-swiftshader","--use-gl=angle","--ignore-gpu-blocklist","--enable-webgl"])
        print(browser.version,angle,DPR,BASE,flush=True)
        for mode in (sys.argv[1:] or ["entries","desktop","portrait"]):
            if mode=="entries":
                entries(browser)
            elif mode=="previous":
                play(browser,True,reduced=True,previous=True)
            elif mode=="reduced-inverted":
                play(browser,True,reduced=True,inverted=True)
            elif mode in ("desktop","portrait","legacy","reduced","inverted"):
                play(browser,mode in ("portrait","reduced","legacy","inverted"),mode=="reduced",mode=="legacy",mode=="inverted")
            else:
                raise ValueError(mode)
        browser.close()
