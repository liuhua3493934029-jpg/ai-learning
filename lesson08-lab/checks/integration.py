from playwright.sync_api import sync_playwright
import os

base=os.environ.get('CHIME_TEST_URL','http://127.0.0.1:8765/integration.html?qa=1')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),
     args=['--no-sandbox','--single-process','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 errors=[]
 desktop=b.new_page(viewport={'width':1100,'height':680})
 desktop.on('pageerror',lambda e:errors.append(str(e)))
 desktop.goto(base);desktop.wait_for_function('window.chimeQA?.read().calls > 0')
 d=desktop
 d.keyboard.down('KeyW')
 d.wait_for_function('chimeQA.read().pose.x > -2.1')
 d.keyboard.up('KeyW')
 d.keyboard.down('KeyR')
 d.wait_for_function('chimeQA.read().bridge.time <= 0.01')
 d.keyboard.up('KeyR')
 d.keyboard.down('KeyW')
 d.wait_for_function('chimeQA.read().pose.x > 6.4')
 d.keyboard.up('KeyW')
 assert d.evaluate('chimeQA.read().pose.resets') == 0
 print('desktop manual input: rewound then crossed real bridge',d.evaluate('chimeQA.read()'))
 b.close()
 b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM","/tmp/chromium"),
     args=["--no-sandbox","--single-process","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
 mobile=b.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True,device_scale_factor=1)
 mobile.on('pageerror',lambda e:errors.append(str(e)))
 mobile.goto(base);mobile.wait_for_function('window.chimeQA?.read().calls > 0')
 c=mobile.context.new_cdp_session(mobile)
 def tp(id,x,y): return {'x':x,'y':y,'id':id}
 def send(t,*points): c.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':list(points)})
 before=mobile.evaluate('chimeQA.read()')
 send('touchStart',tp(1,76,732))
 send('touchMove',tp(1,76,704))
 send('touchStart',tp(1,76,704),tp(2,275,540))
 send('touchMove',tp(1,76,704),tp(2,308,519))
 send('touchStart',tp(1,76,704),tp(2,308,519),tp(3,340,717))
 mobile.wait_for_function('(a)=>Math.abs(chimeQA.read().orbit-a.orbit) > .09 && chimeQA.read().pose.x > a.pose.x+.15 && chimeQA.read().power.flowing>0',arg=before)
 send('touchCancel')
 mobile.wait_for_function('chimeQA.read().power.flowing===0 && chimeQA.read().pose.speed<.035')
 print('touch: simultaneous move, look and held flow; cancellation cleared all',mobile.evaluate('chimeQA.read()'))
 assert not errors,errors
 mobile.screenshot(path='/tmp/chime-vertical.png')
 b.close()
