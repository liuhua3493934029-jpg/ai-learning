"""Browser regression for the *packaged* preview. Requires Python Playwright + Chromium.

bash lesson08-lab/prepare-preview.sh /tmp/chime-preview
python3 -m http.server --bind 127.0.0.1 --directory /tmp/chime-preview 8765
python3 lesson08-lab/checks/arrival.py

CHIME_PREVIEW_URL points at the directory with index.html. CHIME_QA_ARTIFACTS
enables screenshots. CHIME_DPR defaults to 1. All player movement uses keyboard
or Chromium touch events.
Only chimeQA.read() is used for telemetry. Mobile is emulated, not Android.
"""
import json
import os
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = os.getenv("CHIME_PREVIEW_URL", "http://127.0.0.1:8765").rstrip("/") + "/"
OUT = os.getenv("CHIME_QA_ARTIFACTS")
DPR = float(os.getenv("CHIME_DPR", "1"))


def shot(page, name):
    if OUT:
        Path(OUT).mkdir(parents=True, exist_ok=True)
        page.screenshot(path=Path(OUT) / (name + ".png"))


def state(page, condition="true"):
    result = page.wait_for_function(
        f"() => {{const s=window.chimeQA?.read(); return s && ({condition}) && s;}}"
    )
    value = result.json_value()
    result.dispose()
    return value


def point(page, selector, identifier, dy=0):
    rect = page.locator(selector).bounding_box()
    assert rect, selector
    return dict(id=identifier, x=rect["x"] + rect["width"]/2, y=rect["y"] + rect["height"]/2 + dy)


def touch(cdp, event, *points):
    cdp.send("Input.dispatchTouchEvent", {"type": "touch" + event, "touchPoints": list(points)})


def cancel_three(page, cdp):
    # Exercise all three owners. Return the camera to its heading for the narrow bridge.
    before = state(page)
    stick = point(page, "#stick", 1, -19)
    look = dict(id=2, x=220, y=350)
    flow = point(page, "#flow", 3)
    touch(cdp, "Start", stick, look, flow)
    touch(cdp, "Move", stick, {**look, "x": 254}, flow)
    state(page, f"s.orbit<{before['orbit']-.1} && s.power.flowing && s.pose.speed>.5")
    touch(cdp, "Move", stick, look, flow)
    state(page, f"Math.abs(s.orbit-({before['orbit']}))<.01")
    touch(cdp, "Cancel")
    end = state(page, "!s.power.flowing && s.pose.speed<.05")
    assert end["pose"]["x"] > before["pose"]["x"] and end["almanac"] > before["almanac"], end
    return end


def traverse(page, name, cdp):
    def hold(action):
        if cdp:
            touch(cdp, "Start", point(page, "#" + action, 1))
        else:
            page.keyboard.down({"flow": "e", "reverse": "r"}[action])

    def release(action):
        if cdp:
            touch(cdp, "End")
        else:
            page.keyboard.up({"flow": "e", "reverse": "r"}[action])

    route = []

    def forward(*targets, run=False):
        if cdp:
            touch(cdp, "Start", point(page, "#stick", 1, -48 if run else -32))
        else:
            if run:
                page.keyboard.down("Shift")
            page.keyboard.down("w")
        for x in targets:
            step = state(page, f"s.pose.x>{x}")["pose"]
            assert step["resets"] == 0 and step["grounded"] and step["x"] < x + 1, step
            route.append(round(step["x"], 3))
        if cdp:
            touch(cdp, "End")
        else:
            page.keyboard.up("w")
            if run:
                page.keyboard.up("Shift")
        return state(page, "s.pose.speed<.05 && s.pose.grounded")

    if name != "phase1":
        # Walk through the door. Sprint only after reaching the platform.
        forward(-31.1)
        shot(page, name + "-threshold")
        forward(-26, -20, -13, -10, -8.7, run=True)
    plaza = state(page)
    assert -10 < plaza["pose"]["x"] < -6 and plaza["almanac"] == plaza["fountain"] == plaza["rain"] == 0, plaza
    assert page.locator("#reverse").get_attribute("aria-disabled") == "true"
    shot(page, name + "-plaza")
    if cdp:
        plaza = cancel_three(page, cdp)
    hold("flow")
    state(page, f"s.fountain>{plaza['fountain']+.16} && s.almanac>{plaza['almanac']+.16} && s.rain>{plaza['rain']+.16} && s.power.flowing")
    release("flow")
    frozen = state(page, "!s.power.flowing")
    near = forward(-2.15)
    assert all(near[key] == frozen[key] for key in ("rain", "almanac", "fountain")), near
    assert near["bridge"]["time"] > 2 and near["bridge"]["near"], near
    assert page.locator("#reverse").get_attribute("aria-disabled") == "false"
    shot(page, name + "-broken")
    hold("reverse")
    state(page, "s.power.rewinding && s.bridge.time>0 && s.bridge.time<2.5")
    state(page, "s.bridge.time===0")
    release("reverse")
    state(page, "!s.power.rewinding")
    shot(page, name + "-mended")
    end = forward(.5, 2, 3.5, 5, 6.65)
    assert end["pose"]["resets"] == 0 and end["bridge"]["time"] == 0, end
    shot(page, name + "-crossed")
    return dict(xSamples=route, frozen=frozen["fountain"], end=end["pose"], perf=end["perf"],
                calls=end["calls"], triangles=end["triangles"], audio=end["audio"])


def check(browser, name, errors):
    mobile = name == "touch"
    page = browser.new_page(viewport=dict(width=390, height=844) if mobile else dict(width=800, height=450),
                            is_mobile=mobile, has_touch=mobile, device_scale_factor=DPR,
                            reduced_motion="reduce" if name == "reduced" else "no-preference")
    page.set_default_timeout(150000)  # SwiftShader can be much slower than real time.
    page.on("pageerror", lambda e: errors.append((name, str(e))))
    page.on("console", lambda m: errors.append((name, m.text)) if m.type == "error"
            and not m.location["url"].endswith("/favicon.ico") else None)
    path = {"plain": "?arrival=1", "phase1": "?qa=1"}.get(name, "?arrival=1&qa=1")
    page.goto(BASE + path)
    page.wait_for_selector("body.raincourt.ready canvas")
    skip = page.locator("#intro-skip")
    if name == "plain":
        assert page.evaluate("!window.chimeQA")
        skip.wait_for()
        sound = page.locator("#sound")
        if sound.is_visible():
            assert sound.evaluate("""b => {
                const r=b.getBoundingClientRect();
                return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
            }"""), "Skip button covers the sound control"
        skip.click()
        skip.wait_for(state="hidden")
        shot(page, name + "-skipped")
        page.goto(BASE)
        page.wait_for_selector("body.raincourt.ready canvas")
        assert page.evaluate("!window.chimeQA") and not skip.is_visible()
        shot(page, name + "-phase1")
        page.close()
        return {"path": path, "skipped": True, "root": True}
    cdp = page.context.new_cdp_session(page) if mobile else None
    initial = state(page, "s.calls>0")
    assert initial["stationSpike"] == (name != "phase1"), initial
    if name == "normal":
        skip.wait_for()
        page.locator("#sound").click()
        state(page, "s.audio==='running' && !s.muted")
        page.keyboard.down("w")
        page.keyboard.press("Space")
        state(page, "s.arrivalTime>2.2")
        shot(page, name + "-window")
        page.locator("#arrival-caption").wait_for()
        assert state(page)["pose"]["x"] == initial["pose"]["x"]
        shot(page, name + "-approach")
        skip.wait_for(state="hidden")
        page.keyboard.up("w")
    elif mobile:
        skip.wait_for()
        assert not page.locator("#stick").is_visible()
        skip.tap()
        skip.wait_for(state="hidden")
        page.locator("#stick").wait_for()
    else:
        assert not skip.is_visible()
    landed = state(page, "s.pose.grounded && s.travelerVisible")
    assert abs(landed["pose"]["x"] - initial["pose"]["x"]) < .02 and landed["pose"]["resets"] == 0, landed
    assert not page.locator("#arrival-caption").is_visible()
    cold = page.evaluate("""() => [...performance.getEntriesByType('resource'),...performance.getEntriesByType('navigation')]
        .reduce((bytes, item) => bytes + item.transferSize, 0)""")
    report = dict(path=path, spawn=landed["pose"], timeline=landed["arrivalTime"],
                  transferBytes=cold, atSpawn=[landed["calls"],landed["triangles"]])
    if name != "phase1":
        assert landed["pose"]["x"] < -32
        shot(page, name + "-cabin")
    if name == "reduced":
        assert initial["arrivalTime"] == landed["arrivalTime"], initial
        # Clicking the audio control must not steal subsequent WASD input.
        page.locator("#sound").click()
        state(page, "s.audio==='running' && s.muted")
        page.locator("#sound").click()
        state(page, "!s.muted")
        page.keyboard.down("w")
        report["afterSound"] = state(page, "s.pose.x>-31 && s.pose.grounded && !s.pose.resets")["pose"]["x"]
        page.keyboard.up("w")
    else:
        report.update(traverse(page, name, cdp))
    page.close()
    return report


if __name__ == "__main__":
    errors = []
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM") or shutil.which("chromium"),
                                    args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
        print(f"Chromium {browser.version}, SwiftShader, DPR {DPR}, emulated touch 390x844", flush=True)
        cases = {}
        for case in ("plain", "normal", "touch", "reduced", "phase1"):
            cases[case] = check(browser, case, errors)
            print(case, json.dumps(cases[case]), flush=True)
        browser.close()
    assert cases["normal"]["timeline"] == cases["touch"]["timeline"] == cases["reduced"]["timeline"]
    for case in ("touch", "reduced"):
        for axis in ("x", "y", "z"):
            assert abs(cases["normal"]["spawn"][axis] - cases[case]["spawn"][axis]) < .02
    assert not errors, errors
