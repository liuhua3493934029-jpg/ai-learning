"""Continue from the double-tree astrolabe using physical input only."""
from arrival import state,point,touch

def climb(page,cdp,start,stop,walk,report):
    if cdp:
        # Resolve touch coordinates before the run-up, outside the jump window.
        stick=point(page,'#stick',1,-47)
        jump_button=point(page,'#jump',2)
    def jump(label,launch,target):
        # Capturing lift-off on each animation frame avoids losing the
        # short positive velocity interval to a slow CDP round trip.
        page.evaluate("""() => {
          window.wingLaunch=null;
          const sample=()=>{
            const p=window.chimeQA.read().pose;
            if (!p.grounded && p.verticalSpeed>0) window.wingLaunch=p;
            else requestAnimationFrame(sample);
          };
          requestAnimationFrame(sample);
        }""")
        start('w')
        ready=state(page,f's.pose.x>{launch} || s.pose.resets>{resets}')
        assert ready['pose']['resets']==resets,ready['pose']
        if cdp:
            touch(cdp,'Start',stick,jump_button)
        else:
            page.keyboard.press('Space')
        print(label,'jump input',ready['pose']['x'],flush=True)
        state(page,f's.pose.x>{target} || s.pose.resets>{resets}')
        result=report(label,stop('w'))
        airborne=page.evaluate('window.wingLaunch')
        assert airborne and airborne['verticalSpeed']>0,(result['pose'],airborne)
        print(label,'lift-off',round(airborne['x'],3),'landing',result['flock'],flush=True)
        assert result['pose']['resets']==resets
        return result
    resets=0
    at=walk('cliff','w','s.pose.x>65.87')
    assert at['flock']['saved']==1 and at['flock']['time']==0
    start('e')
    rising=report('rise',state(page,'s.flock.time>.92'))
    assert rising['flock']['direction']==1
    state(page,'s.flock.time>2.48')
    frozen=report('freeze',stop('e'))
    assert abs(frozen['flock']['heights'][0]-.18)<.02
    first=jump('wing',67.3 if cdp else 67.64,69.94)
    assert first['flock']['support']==0 and first['flock']['time']==frozen['flock']['time']
    start('a')
    state(page,'s.pose.y>13.1 && !s.pose.grounded')
    restored=report('nest',stop('a'))
    resets=1
    assert restored['pose']['resets']==1 and abs(restored['pose']['x']-66.25)<.1
    assert restored['flock']['time']==first['flock']['time']
    ridden=jump('retry',67.3 if cdp else 67.64,69.94)
    start('e')
    mid=report('ride',state(page,'s.flock.time>4.25'))
    assert mid['flock']['direction']==1 and mid['flock']['support']==0
    state(page,'s.flock.time>5.68')
    if at.get("puzzles"):
        # Keep holding through a full orbit, including both low and high stops.
        samples=[report('held',state(page,'s.flock.time>=5.8')),state(page,'s.flock.time>11.65'),
                 state(page,'s.flock.time<.42'),state(page,'s.flock.time>6.05')]
        print("held orbit (game time, far wing)",[(s['flock']['time'],s['flock']['heights'][1]) for s in samples],flush=True)
        for s in samples:
            assert s['flock']['support']==0 and s['flock']['direction']==1 and s['flock']['dive']['time']==7.2
    high=report('glide',stop('e'))
    assert high['pose']['grounded'] and high['pose']['y']<ridden['pose']['y']-1.35
    if high.get("puzzles"):
        from puzzles import rescue
        rescue(page,cdp,high,report)
    second=jump('second',71.55,74.36)
    assert second['flock']['support']==1 and second['flock']['time']==high['flock']['time']
    peak=jump('peak',75.7,78.94)
    assert peak['flock']['saved']==2 and peak['pose']['y']<10
    end=walk('lookout','w','s.pose.x>81.5')
    assert end['pose']['resets']==1 and end['pose']['grounded']
    if end.get("tower"):
        from tower import tower
        return tower(page,cdp,start,stop,walk,report,end)
    return end
