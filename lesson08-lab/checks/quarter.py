"""Continue the city regression using only real movement and button events."""
from arrival import state, shot, point, touch
import math

def invert(page,name,cdp,start,stop,errors):
    def report(label,s):
        p=s['pose']
        print(name,label,*[round(p[k],3) for k in ('x','y','z','up','resets')],
              'roll',round(s['roll'],2),'g',s['gravityY'],s['calls'],s['triangles'],flush=True)
        shot(page,name+'-'+label)
        assert not errors,errors
        assert not page.locator('#hint').is_visible()
        return s

    def walk(label,key,until):
        start(key)
        state(page,until)
        return report(label,stop(key))

    pad=walk('dial','w','s.pose.x>44.05')
    assert pad['gravity']['near'] and pad['pose']['resets']==0
    start('e')
    report('winding',state(page,'s.gravity.charge>.34'))
    mid=report('turning',state(page,'s.gravity.flight && s.roll>1.1'))
    assert 2.2<mid['pose']['y']<12 and mid['gravityY']>0
    top=report('land',state(page,'s.pose.up<0 && s.pose.grounded && !s.gravity.flight'))
    stop('e')
    assert top['gravity']['flips']==1 and abs(top['roll']-math.pi)<.001
    assert abs(top['pose']['y']-12.215)<.025
    if cdp:
        touch(cdp,'Start',point(page,'#jump',1))
        touch(cdp,'End')
    else:
        page.keyboard.press('Space')
    report('jump',state(page,'!s.pose.grounded && s.pose.y<11.8'))
    state(page,'s.pose.grounded && s.pose.y>12.18')
    walk('span','w','s.pose.x>50.4')
    garden=walk('garden','w','s.pose.x>56.2')
    assert garden['pose']['resets']==0 and garden['pose']['up']==-1
    finished=walk('orbit','e','s.starTime===1.8')
    assert finished['starTime']==1.8 and not page.locator('body.resonate').count()
    if finished.get('birds'):
        from birds import climb
        return climb(page,cdp,start,stop,walk,report)
    walk('back','s','s.pose.x<52.3')
    start('d')
    fallen=state(page,'s.pose.y>13.4 && !s.pose.grounded')
    assert fallen['pose']['z']<3.9
    report('fall',fallen)
    restored=report('restored',stop('d'))
    assert restored['pose']['resets']==1 and restored['pose']['up']==-1
    assert abs(restored['pose']['x']-45)<.1 and abs(restored['pose']['z']-6)<.1
    start('e')
    report('return-flight',state(page,'s.gravity.flight && s.pose.up===1 && s.roll<2.2'))
    state(page,'s.pose.up===1 && !s.gravity.flight && s.pose.grounded')
    back=report('lower',stop('e'))
    assert back['gravity']['flips']==2 and abs(back['pose']['y']-2.025)<.02
    assert back['starTime']==1.8
    assert back['gravityY']<0 and back['roll']==0
    result=walk('home','s','s.pose.x<35')
    assert result['pose']['resets']==1
    return result
