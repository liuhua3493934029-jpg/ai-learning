"""Fixed route on this host's Chromium SwiftShader; never an Android benchmark."""
import json, os
from playwright.sync_api import sync_playwright
URL=os.environ.get("CHIME_PLAZA_URL","http://127.0.0.1:8765/integration.html?qa=1&stage=plaza&perf=1")
with sync_playwright() as p:
    for w,h in [(390,844),(1200,750)]:
        for run in range(2):
            b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM","/tmp/chromium"),
                args=["--no-sandbox","--single-process","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            ctx=b.new_context(viewport={"width":w,"height":h},device_scale_factor=1,has_touch=w<500,is_mobile=w<500)
            page=ctx.new_page()
            sampler="""window.measuredFrames=[]; let prior=0;
                function tick(t){if(prior) measuredFrames.push(t-prior);prior=t;requestAnimationFrame(tick);}
                window.startFrameSampling=()=>requestAnimationFrame(tick);"""
            page.add_init_script(sampler)
            page.goto(URL)
            rule="window.chimeQA?.read().calls>0"
            page.wait_for_function(rule)
            page.evaluate("startFrameSampling()")
            page.keyboard.down("KeyE")
            page.wait_for_function("chimeQA.read().fountain>.55")
            page.keyboard.up("KeyE")
            page.keyboard.down("KeyW")
            page.wait_for_function("chimeQA.read().pose.x>-2.05")
            page.keyboard.up("KeyW")
            page.keyboard.down("KeyR")
            page.wait_for_function("chimeQA.read().bridge.time<.002")
            page.keyboard.up("KeyR")
            page.keyboard.down("KeyW")
            page.wait_for_function("chimeQA.read().pose.x>6.65")
            page.keyboard.up("KeyW")
            result=page.evaluate("""() => ({...chimeQA.read(), intervals:measuredFrames,
                resourceBytes:performance.getEntriesByType('resource').reduce((s,x)=>s+x.transferSize,0)
                   + (performance.getEntriesByType('navigation')[0]?.transferSize ?? 0)})""")
            assert result["pose"]["grounded"] and not result["pose"]["resets"]
            frames=sorted(result["intervals"])
            def pct(q): return round(frames[round((len(frames)-1)*q)],1)
            print(json.dumps(dict(width=w,height=h,run=run+1,samples=len(frames),
                p50=pct(.50),p95=pct(.95),p99=pct(.99),over50=sum(x>50 for x in frames),
                resourceBytes=result["resourceBytes"],calls=result["calls"],triangles=result["triangles"],
                firstFrameMs=result["perf"]["firstFrameMs"] if result["perf"] else None)),flush=True)
            b.close()
