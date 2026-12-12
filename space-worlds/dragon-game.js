/* Fourth Space lesson. All collision, timers and damage use world coordinates. */
const spaceDragonGame = (() => {
  const start = 178;
  const cave = 3650;
  const gate = 4180;
  const den = 4290;
  const princess = 5775;
  const tablet = 6080;
  const end = 6240;
  const dragonX = 5260;
  const maxHealth = 5;
  const enemyHealth = {moss:5,dragon:10};
  const arenaLeft=gate+24, arenaRight=dragonX-47;
  // Leave more than two melee reaches between neighboring patrol limits.
  const mossHomes = [1180,2380,3220];
  const points = [
    [0,430],[420,430],[730,448],[970,425],[1220,386],[1430,397],[1660,428],
    [1900,404],[2130,351],[2380,291],[2570,307],[2820,367],[3090,435],
    [3320,461],[3640,450],[3860,436],[4180,430],[end,430]
  ];
  const clamp = (x, lo, hi) => Math.max(lo,Math.min(hi,x));
  const mix = (a,b,t) => a+(b-a)*t;
  const ease = (a,b,x) => {
    const t = clamp((x-a)/(b-a),0,1);
    return t*t*(3-2*t);
  };

  const bossTiming = {frontTell:1.60,frontFire:1.16,skyTell:.96,skyFire:.68,warning:.98,fall:.49,recover:2.73};
  const bossEntrance={drawStart:.29,drawEnd:1.70,roar:2.30,end:3.36};
  const drawingStrokes=[.31,.50,.71,.92,1.13,1.35,1.56];
  const bossDamage=2;
  const hurtGrace=1.02;
  const knockback={moss:[210,-153],'front-fire':[270,-103],fireball:[156,155]};
  const bossArt = {height:216,scale:216/157.85,footY:237.16,mouthX:244,mouthY:173};
  const pose = (at,cel,foot,tilt,{claw=0,jaw=0,wing}={})=>({at,cel,foot,tilt,claw,jaw,wing});
  const bossCels = {
    arrival: [pose(1.85,1,72,-.04,{wing:0}),pose(1.96,4,72,-.09,{wing:1}),
      pose(2.09,6,67,-.18,{wing:2}),pose(2.21,8,72,-.23,{wing:2}),
      pose(bossEntrance.roar,12,102,-.29,{jaw:.72,wing:2}),pose(2.39,12,102,-.20,{jaw:1.13,wing:3}),
      pose(2.52,12,102,-.25,{jaw:.94,wing:2}),pose(2.67,12,102,-.16,{jaw:1.08,wing:3}),
      pose(2.83,12,102,-.12,{jaw:.53,wing:3}),pose(2.96,13,75,-.04,{wing:4}),
      pose(3.10,1,72,-.025,{wing:0})],
    'front-tell': [pose(0,1,72,-.025),pose(.25,4,72,-.073,{claw:.38}),
      pose(.62,6,67,-.105,{claw:.72}),pose(1.07,8,72,-.14,{claw:1})],
    'front-fire': [pose(0,12,96,.018,{jaw:.76}),pose(.10,12,105,.052,{jaw:1}),
      pose(.39,12,105,.022,{jaw:.88}),pose(.71,12,102,.042,{jaw:1})],
    'sky-tell': [pose(0,1,72,-.06),pose(.17,4,69,-.22),pose(.40,6,67,-.40),pose(.66,8,72,-.58)],
    'sky-fire': [pose(0,12,105,-.68,{jaw:.84}),pose(.10,12,105,-.76,{jaw:1}),
      pose(.35,12,105,-.71,{jaw:.95})],
    rain: [pose(0,13,73,-.49),pose(.11,4,70,-.27),pose(.22,1,72,-.10)],
    exposed: [pose(0,12,105,.035,{jaw:.34}),pose(.13,13,75,.007)]
  };
  // Distance along the flame, then the upper and lower edges in world units.
  const flameSections = [
    [0,-7,7],[.09,-13,15],[.19,-20,19],[.29,-17,32],[.39,-34,31],[.50,-27,42],
    [.61,-38,33],[.70,-24,46],[.80,-35,26],[.89,-16,32],[.95,-19,15],[1,-1,3]
  ];
  const flameProfiles = Array.from({length:4},(_,cel)=>flameSections.map(([along,top,bottom],i)=>
    i===0||i===flameSections.length-1?[along,top,bottom]:
      [along,top+((i*5+cel*3)%7-3)*1.8,bottom+((i*3+cel*5)%7-3)*1.8]));

  function bossPose(dragon) {
    const {phase,age,face,x}=dragon;
    if ((phase==='rain'||phase==='exposed') && age>=.32) return null;
    if (phase==='exposed' && dragon.nextAttack!=='sky') return null;
    const cels=bossCels[phase];
    if(!cels) return null;
    const frame=cels.findLast(cel=>age>=cel.at);
    return frame?{...frame,x:x-face*64,y:ground(x)+1}:null;
  }

  function bossMouth(dragon,frame) {
    const cos=Math.cos(frame.tilt), sin=Math.sin(frame.tilt);
    const dx=(bossArt.mouthX-frame.foot)*bossArt.scale;
    const dy=(bossArt.mouthY-bossArt.footY)*bossArt.scale;
    return {x:frame.x+dragon.face*(dx*cos-dy*sin),y:frame.y+dx*sin+dy*cos,face:dragon.face};
  }

  function frontFlame(dragon) {
    if (dragon.phase!=='front-fire') return null;
    const frame=Math.floor(dragon.age*12), t=frame/12;
    const length=340*ease(0,.22,t)*(1-ease(.88,1.09,t));
    if (length<1) return null;
    return {...bossMouth(dragon,bossPose(dragon)),length,profile:flameProfiles[frame%flameProfiles.length]};
  }

  function flameContact(flame,hero) {
    const distance=(hero.x-flame.x)*flame.face;
    if (distance<0||distance>flame.length) return null;
    const u=distance/flame.length;
    const profile=flame.profile;
    const i=profile.findIndex(([along],index)=>index>0&&u<=along);
    const [from,top,bottom]=profile[i-1], [to,nextTop,nextBottom]=profile[i];
    const t=(u-from)/(to-from);
    const upper=Math.max(hero.y-86,flame.y+mix(top,nextTop,t));
    const lower=Math.min(hero.y-10,flame.y+mix(bottom,nextBottom,t));
    return upper<lower?(upper+lower)*.5:null;
  }

  function canCounter(dragon) {
    return dragon.phase==='exposed' || (dragon.phase==='rain' && dragon.age>=bossTiming.warning);
  }

  function ground(x) {
    for (let i=1; i<points.length; i++) {
      const [right,y] = points[i];
      if (x <= right) {
        const [left,base] = points[i-1];
        return mix(base,y,ease(left,right,x));
      }
    }
    return points.at(-1)[1];
  }

  function create(emit, random = Math.random) {
    const hero = {x:start,y:ground(start),vx:0,vy:0,face:1,hp:maxHealth,grounded:true,
      coyote:0,queuedJump:0,strike:-1,connected:false,invincible:0,stagger:0,reaction:null,land:0,step:0};
    const mosses = mossHomes.map(home=>({x:home,home,hp:enemyHealth.moss,phase:'patrol',age:0,face:-1,hit:0}));
    const dragon = {x:dragonX,face:-1,hp:enemyHealth.dragon,phase:'sleeping',age:0,hit:0,cleared:false,round:0,
      nextAttack:'front',breathHit:false};
    const game = {hero,mosses,dragon,balls:[],mode:'play',time:0};

    function damage(amount, force, source='moss', contact) {
      if (hero.invincible > 0 || game.mode !== 'play') return false;
      const [across,vertical]=knockback[source];
      hero.hp = Math.max(0,hero.hp-amount);
      hero.invincible = hurtGrace;
      hero.stagger = .20;
      hero.reaction = {source,force,age:0};
      hero.strike = -1;
      hero.vx = force*across;
      hero.vy = vertical;
      hero.grounded = false;
      emit('hurt',{x:contact?.x??hero.x,y:contact?.y??hero.y-51,amount,source,force});
      if (hero.hp === 0) {
        game.mode = 'dead';
        emit('defeat',{x:hero.x,y:hero.y});
      }
      return true;
    }

    function setPhase(actor,phase) {
      actor.phase = phase;
      actor.age = 0;
    }

    function wave() {
      const lockedX=hero.x;
      const step=112;
      const leftOpen=lockedX-step>=arenaLeft, rightOpen=lockedX+step<=arenaRight;
      const escapeX=lockedX+(leftOpen&&(!rightOpen||random()<.5)?-step:step);
      // Keep a short move clear from this particular warning, including at the arena walls.
      const open=Array.from({length:8},(_,i)=>gate+94+i*121+(random()-.5)*16)
        .filter(x=>Math.abs(x-lockedX)>=78&&Math.abs(x-escapeX)>=78);
      const landing=[lockedX];
      const count = 3+Math.floor(random()*3);
      for (let i=1; i<count; i++) landing.push(open.splice(Math.floor(random()*open.length),1)[0]);
      game.balls = landing.map((x,i)=>({x,age:-i*.13,struck:false,burst:false,impact:false}));
      dragon.round++;
      emit('warning',{x:dragon.x-104,y:ground(dragon.x)-207,lockedX});
    }

    function sword() {
      if (hero.connected) return;
      const level = ground(hero.x)-hero.y;
      const moss = mosses.find(moss=>moss.hp && Math.abs(ground(moss.x)-hero.y)<95 &&
        Math.abs(moss.x-hero.x)<143 && (moss.x-hero.x)*hero.face>-29);
      if (moss) {
        hero.connected = true;
        moss.hp--;
        moss.hit = .25;
        moss.x += hero.face*30;
        setPhase(moss,moss.hp?'hurt':'down');
        emit(moss.hp?'hit':'moss-down',{x:moss.x,y:ground(moss.x)-42});
        return;
      }
      const target = dragon.x+dragon.face*94;
      if (dragon.hp && dragon.phase!=='sleeping' && dragon.phase!=='arrival' && level<148 &&
          Math.abs(target-hero.x)<157 && (target-hero.x)*hero.face>-44) {
        hero.connected = true;
        if (!canCounter(dragon)) {
          emit('guard',{x:target,y:ground(target)-110});
          return;
        }
        dragon.hp--;
        dragon.hit = .31;
        emit(dragon.hp?'hit':'dragon-down',{x:target,y:ground(target)-112,target:'dragon',phase:dragon.phase});
        if (!dragon.hp) {
          setPhase(dragon,'down');
          game.balls.length = 0;
        }
      }
    }

    function updateHero(dt,input) {
      hero.invincible = Math.max(0,hero.invincible-dt);
      hero.stagger = Math.max(0,hero.stagger-dt);
      if (hero.reaction) {
        hero.reaction.age+=dt;
        if (hero.reaction.age>=.34 || (!hero.stagger&&(input.attack||input.jump||Math.abs(input.move)>.06))) {
          hero.reaction=null;
        }
      }
      hero.land = Math.max(0,hero.land-dt);
      hero.coyote = hero.grounded ? .095 : Math.max(0,hero.coyote-dt);
      hero.queuedJump = input.jump ? .115 : Math.max(0,hero.queuedJump-dt);
      if (input.attack && hero.strike<0 && !hero.stagger) {
        hero.strike=0;
        hero.connected=false;
        emit('swipe',{x:hero.x,y:hero.y-55,face:hero.face});
      }
      if (hero.strike>=0) {
        hero.strike+=dt;
        if (hero.strike>.105 && hero.strike<.25) sword();
        if (hero.strike>.43) hero.strike=-1;
      }
      if (hero.queuedJump && hero.coyote && !hero.stagger) {
        hero.queuedJump=hero.coyote=0;
        hero.vy=-475;
        hero.grounded=false;
        emit('jump',{x:hero.x,y:hero.y});
      }
      if (!hero.stagger) {
        const goal = clamp(input.move,-1,1)*(hero.strike>=0?198:289);
        const acceleration = input.move?1740:2180;
        hero.vx += clamp(goal-hero.vx,-acceleration*dt,acceleration*dt);
        if (Math.abs(input.move)>.06 && hero.strike<0) hero.face=Math.sign(input.move);
      }
      moveHero(dt);
    }

    function moveHero(dt,footsteps=true) {
      const latched = dragon.phase!=='sleeping' && !dragon.cleared;
      const left = latched?arenaLeft:30;
      const right = latched?arenaRight:end;
      hero.x=clamp(hero.x+hero.vx*dt,left,right);
      const floor=ground(hero.x);
      if (hero.grounded) {
        hero.y=floor;
        if(!footsteps) return;
        if (Math.abs(hero.vx)>42) {
          hero.step+=dt;
          if (hero.step>.244) {
            hero.step=0;
            emit('step',{x:hero.x,y:hero.y});
          }
        } else hero.step=.115;
      } else {
        hero.vy+=1250*dt;
        hero.y+=hero.vy*dt;
        if (hero.vy>=0 && hero.y>=floor) {
          hero.y=floor;
          hero.grounded=true;
          hero.land=.135;
          hero.vy=0;
          if(footsteps) emit('land',{x:hero.x,y:hero.y});
        }
      }
    }

    function updateMoss(moss,dt) {
      moss.age+=dt;
      moss.hit=Math.max(0,moss.hit-dt);
      if (!moss.hp) return;
      const gap=hero.x-moss.x;
      const distance=Math.abs(gap);
      if (moss.phase==='patrol') {
        if (distance<240) setPhase(moss,'chase');
        else {
          if (moss.x<moss.home-78) moss.face=1;
          if (moss.x>moss.home+72) moss.face=-1;
          moss.x+=moss.face*27*dt;
        }
      } else if (moss.phase==='chase') {
        if (distance>390 || Math.abs(hero.x-moss.home)>490) setPhase(moss,'patrol');
        else if (distance<87 && hero.y>ground(moss.x)-115) {
          setPhase(moss,'windup');
          emit('moss-tell',{x:moss.x,y:ground(moss.x)-89});
        } else {
          moss.face=Math.sign(gap)||moss.face;
          moss.x+=moss.face*97*dt;
        }
      } else if (moss.phase==='windup' && moss.age>=.68) {
        setPhase(moss,'lunge');
        emit('lunge',{x:moss.x,y:ground(moss.x)-40});
        if (distance<111 && (gap*moss.face)>-27 && hero.y>ground(moss.x)-64) damage(1,moss.face);
      } else if (moss.phase==='lunge') {
        moss.x+=moss.face*165*dt;
        if (moss.age>.20) setPhase(moss,'recover');
      } else if ((moss.phase==='hurt' && moss.age>.24) || (moss.phase==='recover' && moss.age>.68)) {
        setPhase(moss,'chase');
      }
      moss.x=clamp(moss.x,moss.home-275,moss.home+290);
    }

    function nextBreath() {
      const move=dragon.nextAttack;
      setPhase(dragon,move+'-tell');
      dragon.nextAttack=move==='front'?'sky':'front';
      emit(move+'-tell',{x:dragon.x,y:ground(dragon.x)-170});
    }

    function lowerGuard() {
      setPhase(dragon,'exposed');
      emit('window',{x:dragon.x+dragon.face*94,y:ground(dragon.x)-108});
    }

    function updateDragon(dt) {
      const previousAge=dragon.age;
      dragon.age+=dt;
      dragon.hit=Math.max(0,dragon.hit-dt);
      if (dragon.phase==='sleeping' && hero.x>=den) {
        setPhase(dragon,'arrival');
        emit('gate',{x:gate,y:ground(gate)});
      } else if (dragon.phase==='arrival') {
        for(const at of drawingStrokes) {
          if(previousAge<at&&dragon.age>=at) emit('brush');
        }
        if(previousAge<bossEntrance.roar&&dragon.age>=bossEntrance.roar) {
          emit('roar',bossMouth(dragon,bossPose(dragon)));
        }
        if(dragon.age>=bossEntrance.end) nextBreath();
      } else if (dragon.phase==='front-tell' && dragon.age>=bossTiming.frontTell) {
        setPhase(dragon,'front-fire');
        dragon.breathHit=false;
        emit('front-fire',bossMouth(dragon,bossPose(dragon)));
      } else if (dragon.phase==='front-fire') {
        const flame=dragon.breathHit?null:frontFlame(dragon);
        const contact=flame?flameContact(flame,hero):null;
        if (contact!==null) {
          dragon.breathHit=damage(bossDamage,dragon.face,'front-fire',{x:hero.x,y:contact});
        }
        if (dragon.age>=bossTiming.frontFire) lowerGuard();
      } else if (dragon.phase==='sky-tell' && dragon.age>=bossTiming.skyTell) {
        setPhase(dragon,'sky-fire');
        emit('sky-fire',bossMouth(dragon,bossPose(dragon)));
      } else if (dragon.phase==='sky-fire' && dragon.age>=bossTiming.skyFire) {
        setPhase(dragon,'rain');
        wave();
      } else if (dragon.phase==='rain') {
        for (const ball of game.balls) {
          ball.age+=dt;
          if (ball.age<bossTiming.warning || ball.impact) continue;
          const y=fireY(ball);
          if (!ball.struck && Math.abs(hero.x-ball.x)<39 && y>=hero.y-86 && y<=hero.y+18) {
            ball.struck=true;
            ball.burst=damage(bossDamage,Math.sign(hero.x-ball.x)||-1,'fireball',{x:ball.x,y});
          }
          if (ball.age>=bossTiming.warning+bossTiming.fall) {
            ball.impact=true;
            if (!ball.burst) emit('impact',{x:ball.x,y:ground(ball.x)});
          }
        }
        if (game.balls.every(ball=>ball.impact)) {
          game.balls.length=0;
          lowerGuard();
        }
      } else if (dragon.phase==='exposed' && dragon.age>bossTiming.recover) {
        nextBreath();
      } else if (dragon.phase==='down' && dragon.age>.96 && !dragon.cleared) {
        dragon.cleared=true;
        emit('release',{x:gate,y:ground(gate)});
      }
    }

    function tick(dt,input) {
      if (game.mode!=='play') return;
      game.time+=dt;
      updateHero(dt,input);
      for (const moss of mosses) updateMoss(moss,dt);
      if (game.mode!=='play') return;
      updateDragon(dt);
      if (game.mode==='play' && dragon.cleared && hero.x>=princess-71) {
        game.mode='rescue';
        emit('rescue',{x:princess,y:ground(princess)});
      }
    }
    function fall(dt) {
      hero.vx*=Math.exp(-dt*9);
      moveHero(dt,false);
    }

    return {game,tick,fall};
  }

  function fireY(ball) {
    const t = clamp((ball.age-bossTiming.warning)/bossTiming.fall,0,1);
    return ground(ball.x)-570*(1-t*t);
  }

  function region(game) {
    if (game.dragon.cleared) return 4;
    if (game.hero.x >= cave) return 3;
    if (game.hero.x >= 2060) return 2;
    return game.hero.x >= 840 ? 1 : 0;
  }

  return {start,cave,gate,den,princess,tablet,end,maxHealth,enemyHealth,clamp,mix,ease,ground,fireY,region,create,
    bossTiming,bossEntrance,bossArt,bossPose,bossMouth,frontFlame,flameProfiles,canCounter,hurtGrace};
})();
