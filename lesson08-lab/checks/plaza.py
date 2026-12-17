from playwright.sync_api import sync_playwright
from pathlib import Path
import json, os

BASE=os.environ.get("CHIME_PLAZA_URL","http://127.0.0.1:8765/integration.html?qa=1&stage=plaza")
OUT=Path(os.environ.get("CHIME_QA_ARTIFACTS","/tmp"))
OUT.mkdir(exist_ok=True,parents=True)
def chromium(p):
    return p.chromium.launch(executable_path=os.environ.get("CHROMIUM","/tmp/chromium"),
        args=["--no-sandbox","--single-process","--use-angle=swiftshader","--enable-unsafe-swiftshader"])

def boot(page,errors):
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.goto(BASE)
    page.wait_for_function("window.chimeQA?.read().traveler.bones===19 && chimeQA.read().calls>0")
    return page.evaluate("chimeQA.read()")

with sync_playwright() as p:
    errors=[]
    b=chromium(p)
    page=b.new_page(viewport={"width":1200,"height":750})
    init=boot(page,errors)
    assert init["fountain"]==0 and init["audio"]=="locked"
    page.screenshot(path=str(OUT/"chime-plaza-desktop.png"))
    page.keyboard.down("KeyE")
    page.wait_for_function("chimeQA.read().fountain>.18 && chimeQA.read().audio==='running' && chimeQA.read().traveler.power>.35")
    page.keyboard.up("KeyE")
    page.wait_for_function("chimeQA.read().power.flowing===0")
    now=page.evaluate("chimeQA.read().fountain")
    page.wait_for_function("chimeQA.read().traveler.power<.20")
    assert page.evaluate("chimeQA.read().fountain")==now
    paper=page.evaluate("chimeQA.read().almanac")
    assert paper>0
    page.wait_for_timeout(230)
    assert page.evaluate("chimeQA.read().almanac")==paper
    page.keyboard.down("KeyW")
    page.wait_for_function("chimeQA.read().pose.x>-2.05")
    page.keyboard.up("KeyW")
    page.keyboard.down("KeyR")
    page.wait_for_function("chimeQA.read().bridge.time<.002 && chimeQA.read().traveler.power>.60")
    page.keyboard.up("KeyR")
    page.keyboard.down("KeyW")
    page.wait_for_function("chimeQA.read().pose.x>6.65")
    page.keyboard.up("KeyW")
    end=page.evaluate("chimeQA.read()")
    assert end["pose"]["resets"]==0 and end["pose"]["grounded"],end
    b.close()
    print(json.dumps({"desktop":{"spawn":init,"crossed":end,"frozenFountainAt":now}},ensure_ascii=False))

    b=chromium(p)
    page=b.new_page(viewport={"width":390,"height":844},has_touch=True,is_mobile=True,device_scale_factor=1)
    init=boot(page,errors)
    page.screenshot(path=str(OUT/"chime-plaza-portrait.png"))
    c=page.context.new_cdp_session(page)
    def tp(i,x,y): return {"x":x,"y":y,"id":i}
    def btn(i,selector):
        r=page.locator(selector).bounding_box()
        return tp(i,r["x"]+r["width"]/2,r["y"]+r["height"]/2)
    def send(event,*points): c.send("Input.dispatchTouchEvent",{"type":event,"touchPoints":list(points)})
    j=btn(2,"#jump")
    move=btn(1,"#stick"); send("touchStart",move)
    move=tp(1,move["x"],move["y"]-32);send("touchMove",move)
    send("touchStart",move,j)
    page.wait_for_function("chimeQA.read().pose.y>1.09 && chimeQA.read().traveler.lift>.20")
    page.wait_for_function("chimeQA.read().pose.grounded && chimeQA.read().pose.speed>1")
    send("touchCancel")
    page.wait_for_function("chimeQA.read().pose.speed<.06")
    landed=page.evaluate("chimeQA.read()")
    assert landed["pose"]["x"]>init["pose"]["x"]+.5 and not errors,(landed,errors)
    send("touchStart",btn(2,"#flow"))
    page.wait_for_function("chimeQA.read().almanac>.18")
    send("touchEnd")
    page.wait_for_function("chimeQA.read().power.flowing===0")
    def move_forward():
        m=btn(1,"#stick");send("touchStart",m)
        send("touchMove",tp(1,m["x"],m["y"]-35))
    move_forward()
    page.wait_for_function("chimeQA.read().pose.x>-2.10")
    send("touchEnd")
    page.screenshot(path=str(OUT/"chime-plaza-broken-portrait.png"))
    send("touchStart",btn(2,"#reverse"))
    page.wait_for_function("chimeQA.read().bridge.time<.002")
    send("touchEnd")
    page.screenshot(path=str(OUT/"chime-plaza-mended-portrait.png"))
    move_forward()
    page.wait_for_function("chimeQA.read().pose.x>6.65",timeout=75000)
    send("touchEnd")
    crossed=page.evaluate("chimeQA.read()")
    assert crossed["pose"]["grounded"] and crossed["pose"]["resets"]==0 and not errors
    print(json.dumps({"mobileChromium":{"landed":landed,"crossed":crossed}},ensure_ascii=False))
    b.close()
