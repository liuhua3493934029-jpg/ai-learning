"""360-degree touch orbit at the packaged game's playable raincourt entry."""
import math, os
from playwright.sync_api import sync_playwright
URL=os.environ.get("CHIME_PLAZA_URL","http://127.0.0.1:8765/integration.html?qa=1&stage=plaza")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM","/tmp/chromium"),
        args=["--no-sandbox","--single-process","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    page=b.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,device_scale_factor=1)
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto(URL)
    page.wait_for_function("window.chimeQA?.read().calls>0")
    page.wait_for_function("document.querySelector('#status').textContent.includes('让眼前的雨落下')")
    page.locator("#sound").tap()
    page.wait_for_function("chimeQA.read().audio==='running' && chimeQA.read().muted")
    page.locator("#sound").tap()
    page.wait_for_function("!chimeQA.read().muted")
    c=page.context.new_cdp_session(page)
    angle=page.evaluate("chimeQA.read().orbit")
    total=0.
    for n in range(5):
        before=page.evaluate("chimeQA.read().orbit")
        for event,x in [("touchStart",53),("touchMove",293),("touchEnd",None)]:
            c.send("Input.dispatchTouchEvent",{"type":event,"touchPoints":[] if x is None else [{"x":x,"y":400,"id":9}]})
        page.wait_for_function("""a=>Math.atan2(Math.sin(chimeQA.read().orbit-a),Math.cos(chimeQA.read().orbit-a))<-1.36""",arg=before)
        after=page.evaluate("chimeQA.read().orbit")
        total+=math.atan2(math.sin(after-angle),math.cos(after-angle))
        angle=after
    assert total < -2*math.pi, total
    page.bring_to_front()
    assert not errors,errors
    print("touch orbit",round(math.degrees(total),1),"deg; proximity cue + mute/unmute passed")
    b.close()
