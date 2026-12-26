"""Continue city.py all the way to the last bell. No save injection or scene skips."""
import json, os
from pathlib import Path
from arrival import shot, state, touch, point


def ending(page, name, cdp, start, stop, errors):
    def click(id):
        item = page.locator('#' + id)
        item.tap() if cdp else item.click()

    def see(label, condition='true'):
        result = state(page, condition)
        s = result['story']
        print(label, s['mode'], s['stage'], s['count'], round(s['age'], 2),
              result['calls'],result['triangles'],result['perf'],flush=True)
        assert not errors, errors
        assert not page.locator('#hint').is_visible()
        shot(page, name + '-' + label)
        # Export only the isolated game's public checkpoints for the reload test.
        out=os.getenv('CHIME_QA_ARTIFACTS')
        if out and label in ('open-core','fit','awake','ending'):
            data=page.evaluate("Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('chime.obs.v1.')||k==='ai_learning_course_progress_v1'))")
            Path(out, label+'.json').write_text(json.dumps(data))

        return result

    assert state(page)['story'].get('saved') is None
    start('w')
    state(page,'s.pose.x>114.35 && s.story.near')
    entered=stop('w')
    assert entered['pose']['resets']==2 and entered['pose']['grounded']
    see('open-core','s.story.open===1')
    click('act')
    see('book', "s.story.mode==='read' && !!document.querySelector('#reader[open] article:not([hidden])')")
    assert page.locator('#reader h1').inner_text()
    print('course',page.locator('#reader h1').inner_text(),flush=True)
    click('reader-close')
    assert state(page,"s.story.mode==='play'")['story']['saved']=='tower'
    click('act')
    page.wait_for_selector('#reader[open] #reader-finish')
    click('reader-finish')
    see('paper', "s.story.mode==='fold'")
    s=see('fit', "s.story.mode==='fit'")['story']
    assert s['count']==0 and s['saved']=='needle'
    status=page.evaluate("JSON.parse(localStorage.getItem('ai_learning_course_progress_v1')).statuses")
    assert status[s['identity']]=='done'
    click('axle')
    assert state(page)['story']['mode']=='fit'
    if cdp:
        pin=point(page,'#pin',1)
        axle=point(page,'#axle',1)
        touch(cdp,'Start',pin)
        touch(cdp,'Move',{**pin,'x':pin['x']+38,'y':pin['y']+78})
        touch(cdp,'End')
        assert state(page)['story']['mode']=='fit'
        touch(cdp,'Start',pin)
        touch(cdp,'Move',axle)
        touch(cdp,'End')
    else:
        click('pin')
        click('axle')
    see('installed',"s.story.mode==='strike'")
    for n in [1,2,3,4,6,9,12]:
        seen=see('strike%02d'%n,'s.story.count>='+str(n))
        if n==2:
            rain=seen['rain']
            water=seen['fountain']
        if n==6:
            assert seen['rain']>rain and seen['fountain']!=water
    awake=see('awake',"s.story.mode==='awake'")
    assert awake['story']['count']==12 and awake['story']['saved']=='awake'
    assert not page.locator('#reader').is_visible()
    if page.locator('#wander:visible').count():
        click('wander')
    else:
        click('folio')
        click('plaza')
    live=see('free-plaza','s.pose.up>0 && s.pose.grounded && s.pose.x<0')
    start('w')
    state(page,'s.pose.x>-7.9')
    moving=stop('w')
    assert moving['story']['city']['walk']>live['story']['city']['walk']
    assert moving['story']['city']['windows']>0
    see('stroll')
    click('act')
    see('return','s.pose.up<0 && s.pose.grounded && s.story.near')
    click('act')
    see('silence','s.story.count===13 && s.story.look<1')
    see('look','s.story.look===1')
    see('traveler','s.story.age>5.1')
    result=see('ending',"s.story.mode==='finished'")
    s=result['story']
    assert s['saved']=='finished'
    assert list(range(1,14))==[v['n'] for v in s['shots']]
    print('ending',json.dumps(s),flush=True)
    assert all(v['audioTime'] is not None for v in s['shots'])
    click('act')
    gaze=see('watching','s.pose.up>0 && s.pose.grounded')
    assert gaze['story']['city']['look']==1
    assert gaze['story']['city']['walk']==s['city']['walk']
    return result
