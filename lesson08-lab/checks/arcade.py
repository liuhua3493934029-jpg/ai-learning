"""Check the side steps and camera against a real plaza facade."""
from playwright.sync_api import sync_playwright
import os, json
url=os.environ.get('CHIME_PLAZA_URL','http://127.0.0.1:8765/integration.html?stage=plaza&qa=1')
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/tmp/chromium'),
       args=['--no-sandbox','--single-process','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=b.new_page(viewport={'width':390,'height':844})
    errors=[]
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('console',lambda e: errors.append(e.text) if 'THREE.WebGLProgram: Shader Error' in e.text else None)
    page.goto(url)
    page.wait_for_function("window.chimeQA?.read().cameraDistance>4")
    page.keyboard.down('KeyW')
    page.wait_for_function('chimeQA.read().pose.x>-6.65')
    page.keyboard.up('KeyW')
    page.keyboard.down('KeyA')
    page.wait_for_function('chimeQA.read().pose.z<-4.28 && chimeQA.read().pose.y>1.01 && chimeQA.read().pose.grounded')
    page.keyboard.up('KeyA')
    page.mouse.move(38,402);page.mouse.down();page.mouse.move(298,402,steps=9);page.mouse.up()
    page.wait_for_function('chimeQA.read().cameraDistance<1.1')
    near=page.evaluate('chimeQA.read()')
    page.screenshot(path=os.environ.get('CHIME_ARCADE_SHOT','/tmp/chime-arcade.png'))
    page.mouse.move(298,402);page.mouse.down();page.mouse.move(38,402,steps=9);page.mouse.up()
    page.wait_for_function('chimeQA.read().cameraDistance>4.7')
    far=page.evaluate('chimeQA.read()')
    assert not near['travelerVisible'] and far['travelerVisible'],(near,far)
    assert near['pose']['grounded'] and near['pose']['resets']==0 and not errors,errors
    print(json.dumps(dict(stepsHeight=near['pose']['y'],cameraNear=near['cameraDistance'],
        cameraRestored=far['cameraDistance'],calls=far['calls'])))
    b.close()
