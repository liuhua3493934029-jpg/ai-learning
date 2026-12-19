"""Wrong inputs before success, through the same controls as the old routes."""
from arrival import state, point, touch

def rescue(page,cdp,high,report):
    assert high['flock']['heights'][1]<-1.5
    assert high['flock']['support']==0 and high['flock']['dive']['time']==7.2
    assert page.locator('#reverse').get_attribute('aria-disabled')=='false'
    if cdp:
        touch(cdp,'Start',point(page,'#reverse',1))
    else:
        page.keyboard.down('r')
    rising=report('unwind',state(page,'s.flock.dive.time<5.78'))
    assert rising['flock']['dive']['direction']==-1
    state(page,'s.flock.dive.time<3.83')
    if cdp:
        touch(cdp,'End')
    else:
        page.keyboard.up('r')
    level=report('paired',state(page,'!s.power.rewinding'))
    print('two clocks',high['flock'],level['flock'],flush=True)
    assert level['flock']['time']==high['flock']['time']
    assert abs(level['flock']['heights'][1]-1.98)<.001

def counterweight(page,cdp,start,stop,walk,report):
    # First try powering the mechanism while standing on the central line.
    wall=walk('rack','w','s.pose.x>86.62')
    assert wall['works']['saved']==1 and wall['works']['plate']==-1
    start('e')
    state(page,'s.works.phase===0')
    raised=report('wrong',stop('e'))
    assert raised['works']['levels']==[3.8,3]
    blocked=walk('blocked-rack','w','s.pose.x>88 && s.pose.speed<.03')
    assert blocked['pose']['x']<88.5
    walk('trace','s','s.pose.x<84.38')
    tile=walk('weight','d','s.pose.z<4.63')
    print('pressure',tile['works'],flush=True)
    assert tile['works']['plate']==0
    start('e')
    mid=report('wheels',state(page,'s.works.phase>.45'))
    assert mid['works']['direction']==1
    state(page,'s.works.phase===1')
    # Intentionally forget to freeze on leaving the loaded tile. Track
    # the motion all the way to the upper stop rather than sleeping.
    if cdp:
        grip=point(page,'#flow',1)
        stick=point(page,'#stick',2)
        left={**stick,'x':stick['x']-32}
        touch(cdp,'Start',grip,left)
    else:
        page.keyboard.down('a')
    state(page,'s.works.plate===-1 && s.pose.z>5.65')
    if cdp:
        touch(cdp,'End',left)
    else:
        page.keyboard.up('a')
    state(page,'s.works.phase===0 && s.works.plate===-1')
    missed=report('rebound',stop('e'))
    print('left under power',missed['works'],flush=True)
    assert missed['works']['levels']==[3.8,3] and missed['pose']['x']<85
    again=walk('reload','d','s.pose.z<4.63')
    assert again['works']['plate']==0
    start('e')
    state(page,'s.works.phase===1')
    dock=report('joint',stop('e'))
    release=walk('leave','a','s.pose.z>5.7')
    assert release['works']['plate']==-1 and dock['works']['time']==release['works']['time']
    return dock
