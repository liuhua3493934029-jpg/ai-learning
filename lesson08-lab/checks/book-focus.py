"""Exercise an exported open-core.json checkpoint on an ordinary Chromium viewport.
Run without --frames for unpaced timing. --frames steps the real browser animation
frames one at a time for reproducible photographs, never for timing evidence.
"""
import argparse,os,json,shutil
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser()
p.add_argument('url')
p.add_argument('checkpoint',type=Path)
p.add_argument('out',type=Path)
p.add_argument('sizes',nargs='+')
p.add_argument('--frames',action='store_true')
p.add_argument('--short',action='store_true')
args=p.parse_args()
origin=args.url.rstrip('/')
stored=json.loads(args.checkpoint.read_text())
def run(size):
    w,h=map(int,size.split('x'))
    touch=w<=844
    out=args.out/size
    out.mkdir(parents=True,exist_ok=True)
    ctx=browser.new_context(viewport=dict(width=w,height=h),device_scale_factor=1,has_touch=touch,is_mobile=touch,
        storage_state={'cookies':[],'origins':[{'origin':origin,'localStorage':[dict(name=k,value=v) for k,v in stored.items()]}]})
    pg=ctx.new_page()
    pg.set_default_timeout(90000)
    errors=[]
    pg.on('pageerror',lambda e:errors.append(str(e)))
    pg.on('console',lambda m:errors.append(m.text) if 'Shader Error' in m.text else None)
    pg.add_init_script("""let frames=[],next=window.requestAnimationFrame.bind(window),clock=null,step=0;
    function record(now){
      let s=window.chimeQA?.read(); if(!s?.story)return;
      let {mode,age,count}=s.story;
      frames.push({time:now,mode,age,count,calls:s.calls,tri:s.triangles,focus:s.story.focus})
    }
    window.requestAnimationFrame=f=>next(t=>{
        if(f.name!=='frame'||!window.chimeQA)return f(t);
        if(clock!==null){if(!step){window.requestAnimationFrame(f);return};clock+=step;step=0;t=clock}
        f(t);record(t)
    });window.logframes=frames;window.stepped=()=>step===0;
    window.advance=ms=>{clock??=performance.now();step=ms}
    """)
    if args.frames:
        # Freeze the native CSS animations as well. Capture the intermediate
        # reveal and dismissal on actual DOM, independent of screenshot speed.
        pg.add_init_script("""document.addEventListener('animationstart',e=>{
            if(e.target.id==='reader')e.target.getAnimations().forEach(a=>a.pause())
        })""")
    def reveal(prefix):
        pg.wait_for_function("""()=>document.querySelector('#reader').getAnimations()
          .some(a=>a.playState==='paused')""")
        for t in [0.15,0.55]:
            pg.evaluate("t=>{const a=document.querySelector('#reader').getAnimations()[0];a.currentTime=t*a.effect.getTiming().duration}",t)
            shot(prefix+str(round(100*t)))
        pg.evaluate("document.querySelector('#reader').getAnimations().forEach(a=>a.finish())")
    def press(id):
        node=pg.locator('#'+id)
        node.tap() if touch else node.click()
    def wait(condition):
        pg.wait_for_function('()=>{let s=window.chimeQA.read().story;return '+condition+'}')
    def shot(label):
        assert not errors,errors
        print(size,label,pg.evaluate('window.logframes.at(-1)'),flush=True)
        pg.screenshot(path=out/(label+'.png'))
    def step(ms):
        pg.evaluate('ms=>advance(ms)',ms)
        pg.wait_for_function('()=>stepped()')
    def turn(name,blocks):
        for i,t in enumerate(blocks):
            step(t)
            shot(name+str(i))
    try:
        pg.goto(origin+'/?qa=1')
        pg.wait_for_selector('body.ready')
        if pg.locator('#intro-skip').is_visible(): press('intro-skip')
        press('continue')
        wait('s.near && s.open===1')
        assert pg.evaluate('innerWidth')==w and pg.evaluate('innerHeight')==h
        shot('00-room')
        if args.frames:step(16)
        press('act')
        if args.frames:turn('10-take',[70,300,300,300,300,300,300,300,300,300])
        wait('s.mode==="read"')
        pg.wait_for_selector('#reader[open] article:not([hidden])')
        if args.frames:reveal('15-ink')
        pg.wait_for_function("document.querySelector('#reader').getAnimations().every(a=>a.playState==='finished')")
        shot('20-read')
        assert pg.evaluate('document.querySelector("#reader-scroll").scrollWidth <= document.querySelector("#reader-scroll").clientWidth')
        if touch:
            cdp=ctx.new_cdp_session(pg)
            def finger(kind,pt=None):
                cdp.send('Input.dispatchTouchEvent',dict(type='touch'+kind,touchPoints=[pt] if pt else []))
            finger('Start',dict(x=w//2,y=h*.69))
            for d in [.63,.53,.4,.3]:finger('Move',dict(x=w//2,y=h*d))
            finger('End')
        else:pg.mouse.wheel(0,620)
        pg.locator('#reader-finish').scroll_into_view_if_needed()
        shot('21-return')
        press('reader-finish')
        if args.frames:reveal('25-shut')
        pg.wait_for_selector("#reader",state="hidden")
        if args.frames:turn('30-fold',[40,250,250,250,250,250,250,250,250,250,250,250])
        wait('s.mode==="fit"')
        shot('40-fit')
        if args.short:return
        if touch:
            def center(name):
                b=pg.locator('#'+name).bounding_box()
                return dict(x=b['x']+b['width']/2,y=b['y']+b['height']/2)
            finger('Start',center('pin'));finger('Move',center('axle'));finger('End')
        else:press('pin');press('axle')
        if args.frames:
            for _ in range(6):step(300)
        wait('s.count===1')
        shot('50-strike')
        for i in [3,5,7,11,12]:
            if args.frames:
                for _ in range(20):
                    if pg.evaluate('chimeQA.read().story.count')>=i:break
                    step(340)
            wait('s.count>='+str(i))
            shot('60-city%02d'%i)
        if args.frames:
            for _ in range(6):step(340)
        wait('s.mode==="awake"')
        press('act')
        if args.frames:
            for _ in range(11):step(310)
        wait('s.count===13 && s.look>.85')
        shot('70-gaze')
        if args.frames:
            for _ in range(8):step(310)
        wait('s.age>5.1')
        shot('80-traveler')
    finally:
        (out/'frames.json').write_text(json.dumps(dict(stepped=args.frames,errors=errors,frames=pg.evaluate('logframes'))))
        ctx.close()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--use-angle=gl-egl','--use-gl=angle','--ignore-gpu-blocklist','--enable-webgl'])
    for size in args.sizes:run(size)
    browser.close()
