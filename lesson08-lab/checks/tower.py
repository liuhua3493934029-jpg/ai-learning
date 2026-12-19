"""Walk from the lookout without jumping, including release and fall recovery."""
from arrival import state

def tower(page,cdp,start,stop,walk,report,lookout):
    assert abs(lookout['works']['phase']-(.43 if lookout.get('puzzles') else 0))<.001 and not lookout['works']['direction']
    counter=lookout['flock']['time']
    if lookout.get("puzzles"):
        from puzzles import counterweight
        dock=counterweight(page,cdp,start,stop,walk,report)
    else:
        edge=walk('rack','w','s.pose.x>86.4')
        assert edge['works']['saved']==1 and edge['works']['near']
        start('e')
        mid=report('wheels',state(page,'s.works.phase>.45'))
        assert mid['works']['direction']==1
        state(page,'s.works.phase===1')
        dock=report('joint',stop('e'))
    assert dock['works']['levels']==[0,0]
    on=walk('bridgework','w','s.pose.x>90.35')
    assert on['works']['support']==0
    hub=walk('hub','w','s.pose.x>95.68')
    assert hub['works']['saved']==2 and hub['pose']['resets']==1
    lift=walk('hoist','w','s.pose.x>100.38')
    assert lift['works']['support']==1 and lift['works']['time']==dock['works']['time']
    start('a')
    state(page,'!s.pose.grounded && s.pose.y>11.6')
    saved=report('recover',stop('a'))
    assert saved['pose']['resets']==2 and abs(saved['pose']['x']-96.75)<.05
    assert saved['works']['time']==dock['works']['time']
    boarded=walk('aboard','w','s.pose.x>100.38')
    start('e')
    rising=report('winding-up',state(page,'s.works.phase<.56'))
    assert rising['works']['support']==1 and rising['works']['direction']==1
    state(page,'s.works.phase===0')
    high=report('balance',stop('e'))
    assert high['works']['support']==1 and abs(boarded['pose']['y']-high['pose']['y']-3)<.03
    top=walk('tower','w','s.pose.x>107.26')
    assert top['works']['saved']==3 and top['flock']['time']==counter
    assert top['pose']['grounded'] and top['pose']['resets']==2
    print('tower end',top['works'],flush=True)
    return top
