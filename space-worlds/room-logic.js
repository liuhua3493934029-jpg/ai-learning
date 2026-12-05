/* Room-local coordinates stay fixed as the scene rolls. The walker changes
 * support from the original floor to the original right-hand wall. */
const spaceRoomLogic = (() => {
  const halfWidth=4.8, halfDepth=4.05, height=5.8, radius=.26;
  const startFoot=[.95,0,2.55], startYaw=-.32, startPitch=-.065, standing=1.66;
  const table={min:[-2.82,0,-1.63],max:[-1.08,.80,-.51]};
  const chair={min:[-3.44,0,-1.51],max:[-2.86,.94,-.64]};
  const seat={min:chair.min,max:[chair.max[0],.45,chair.max[2]]};
  const chairBack={min:[chair.min[0],.45,chair.min[2]],max:[chair.min[0]+.12,.94,chair.max[2]]};
  const furniture=[table,chair];
  const surfaces=[table,seat,chairBack];
  const room={min:[-halfWidth,0,-halfDepth],max:[halfWidth,height,halfDepth]};
  const socket=[1.58,.36,-3.985], entrance=[3.55,height,-1.50];
  const lockNormal=[0,0,1], lockDirection=[1,0,0], floorNormal=[0,1,0];
  const fitRange=[.108,.226], keyReach=2.80;
  const hold=1.01, grabTime=.16, placeTime=.28, insertTime=.30;
  const stride=.59;
  const rotatedFoot=[halfWidth,1.89,-.86], rotatedYaw=1.35, rotatedPitch=-.09;
  const halfTurn=Math.PI/2;
  const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{
    const t=clamp((x-a)/(b-a));
    return t*t*(3-2*t);
  };
  const plus=(a,b)=>a.map((v,i)=>v+b[i]);
  const minus=(a,b)=>a.map((v,i)=>v-b[i]);
  const times=(a,n)=>a.map(v=>v*n);
  const tween=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  const magnitude=v=>Math.hypot(...v);
  const unit=v=>times(v,1/(magnitude(v)||1));
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const cross=(a,b)=>[
    a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]
  ];
  const shortest=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));

  function axes(yaw,pitch,rollAngle,bank=0) {
    const gravityUp=[-Math.sin(rollAngle),Math.cos(rollAngle),0];
    const right=[Math.cos(rollAngle),Math.sin(rollAngle),0];
    const horizontal=plus(times(right,Math.sin(yaw)),[0,0,-Math.cos(yaw)]);
    const forward=plus(times(horizontal,Math.cos(pitch)),times(gravityUp,Math.sin(pitch)));
    const levelRight=unit(cross(forward,gravityUp));
    const levelUp=cross(levelRight,forward);
    const up=plus(times(levelUp,Math.cos(bank)),times(levelRight,Math.sin(bank)));
    return {forward,up,right:cross(forward,up),horizontal,gravityUp,levelRight};
  }

  function rayBox(origin,ray,box) {
    let start=-Infinity, stop=Infinity, nearAxis=0, farAxis=0;
    for (let i=0;i<3;i++) {
      if (Math.abs(ray[i])<.00001) {
        if (origin[i]<box.min[i] || origin[i]>box.max[i]) return null;
        continue;
      }
      const a=(box.min[i]-origin[i])/ray[i], b=(box.max[i]-origin[i])/ray[i];
      const near=Math.min(a,b), far=Math.max(a,b);
      if (near>start) {start=near;nearAxis=i;}
      if (far<stop) {stop=far;farAxis=i;}
      if (start>stop) return null;
    }
    if (stop<=0) return null;
    const entry=start>.001, axis=entry?nearAxis:farAxis;
    const normal=[0,0,0];
    normal[axis]=(entry?-1:1)*Math.sign(ray[axis]);
    const depth=entry?start:stop;
    return {depth,normal,point:plus(origin,times(ray,depth)),box};
  }

  function contact(eye,direction) {
    let nearest=rayBox(eye,direction,room);
    if (nearest) nearest.normal=times(nearest.normal,-1);
    for (const surface of surfaces) {
      const hit=rayBox(eye,direction,surface);
      if (hit && (!nearest || hit.depth<nearest.depth)) nearest=hit;
    }
    return nearest;
  }

  function crossSection(eye,vec,axis,value) {
    if (Math.abs(vec[axis])<.00001) return null;
    const depth=(value-eye[axis])/vec[axis];
    return depth>.015?{depth,point:plus(eye,times(vec,depth))}:null;
  }

  function keyPose(position,length,normal=floorNormal,direction=[.94,0,-.34]) {
    return {position,length,normal,direction};
  }

  function axisBetween(from,to,t) {
    const a=unit(from), b=unit(to), cosine=clamp(dot(a,b),-1,1);
    if (cosine>.999) return unit(tween(a,b,t));
    const perpendicular=cosine<-.999
      ?unit(cross(a,Math.abs(a[1])<.9?[0,1,0]:[0,0,1]))
      :unit(minus(b,times(a,cosine)));
    const rad=Math.acos(cosine)*t;
    return plus(times(a,Math.cos(rad)),times(perpendicular,Math.sin(rad)));
  }

  function poseBetween(from,to,t,scale) {
    const normal=axisBetween(from.normal,to.normal,t);
    const aim=axisBetween(from.direction,to.direction,t);
    const flat=minus(aim,times(normal,dot(aim,normal)));
    const direction=magnitude(flat)>.01?unit(flat):unit(cross(normal,Math.abs(normal[1])<.9?[0,1,0]:[0,0,1]));
    return keyPose(tween(from.position,to.position,t),scale,normal,direction);
  }

  function clearFoot(point,rotated) {
    if (point[2]<-halfDepth+radius || point[2]>halfDepth-radius) return false;
    if (rotated) return point[1]>=radius && point[1]<=height-radius;
    if (point[0]<-halfWidth+radius || point[0]>halfWidth-radius) return false;
    return !furniture.some(({min,max})=>{
      const x=point[0]-clamp(point[0],min[0],max[0]), z=point[2]-clamp(point[2],min[2],max[2]);
      return x*x+z*z<radius*radius;
    });
  }

  function create({emit=()=>{},reduced=false}={}) {
    let phase,time,age,pose,angle,feet,yaw,pitch,velocity,eyeHeight,bob,walked,nextStep,stepSide;
    let storedKey,grab,release,projection,savedView,inserted,smallDoor,exitDoor,hasTried;
    const lessMotion=()=>typeof reduced==='function'?reduced():reduced;

    function usePhase(next) {
      phase=next;
      age=0;
      velocity=[0,0,0];
      bob=0;
    }

    function camera(eye,y,p,roll=0,bank=0) {
      pose={eye,...axes(y,p,roll,bank)};
    }

    function playerCamera(rotated) {
      const bank=rotated?halfTurn:0;
      const up=rotated?[-1,0,0]:floorNormal;
      const rise=lessMotion()?0:-Math.cos((walked-nextStep)*2*Math.PI/stride)*bob;
      camera(plus(feet,times(up,eyeHeight+rise)),yaw,pitch,bank);
    }

    function reset({rise=false}={}) {
      time=0;
      angle=0;
      feet=[...startFoot];
      yaw=startYaw;
      pitch=startPitch;
      eyeHeight=standing;
      walked=0;
      nextStep=.37;
      stepSide=1;
      storedKey=keyPose([-1.48,.84,-.80],.32);
      grab=release=projection=savedView=null;
      inserted=false;
      hasTried=false;
      smallDoor=exitDoor=0;
      usePhase(rise&&!lessMotion()?'rise':'explore');
      if (phase==='rise') camera([1.12,.21,2.69],-.29,-.125,0,-.42);
      else playerCamera(false);
    }

    function examine(up) {
      const at=minus(socket,feet);
      const distance=Math.hypot(at[0],at[2]);
      const toward=dot(up.horizontal,unit([at[0],0,at[2]]));
      return standing-.94*(1-smooth(.50,1.62,distance))*smooth(.18,.68,toward);
    }

    function walk(dt,input,rotated) {
      yaw+=input.lookX||0;
      pitch=clamp(pitch-(input.lookY||0),-1.46,1.46);
      const orientation=axes(yaw,0,rotated?halfTurn:0);
      const moveX=clamp(input.moveX||0,-1,1), moveY=clamp(input.moveY||0,-1,1);
      const direction=plus(times(orientation.levelRight,moveX),times(orientation.horizontal,moveY));
      const wanted=times(direction,2.40/Math.max(magnitude(direction),1));
      velocity=tween(velocity,wanted,1-Math.exp(-dt*14));
      const previous=feet;
      for (const axis of rotated?[1,2]:[0,2]) {
        const next=[...feet];
        next[axis]+=velocity[axis]*dt;
        if (clearFoot(next,rotated)) feet=next;
        else velocity[axis]=0;
      }
      const moved=magnitude(minus(feet,previous));
      walked+=moved;
      if (moved>.002 && walked>=nextStep) {
        nextStep=walked+stride;
        emit('step',{surface:rotated?'wall':'stone',weight:clamp(moved/Math.max(dt*2.4,.001),.36,1),pan:stepSide*.12});
        stepSide*=-1;
      }
      const lower=rotated?standing:examine(orientation);
      eyeHeight=mix(eyeHeight,lower,1-Math.exp(-dt*7));
      bob=mix(bob,.023*clamp(moved/Math.max(dt*2.4,.0001)),1-Math.exp(-dt*8));
      playerCamera(rotated);
    }

    function gripPose() {
      const center=plus(plus(pose.eye,times(pose.forward,hold)),
        plus(times(pose.right,.20),times(pose.up,-.205)));
      const direction=plus(times(pose.right,.85),times(pose.up,.527));
      return keyPose(center,projection*hold,times(pose.forward,-1),direction);
    }

    function keyInSight() {
      const point=minus(storedKey.position,pose.eye);
      const depth=dot(point,pose.forward);
      const slack=Math.max(.15,storedKey.length*.58);
      if (depth<.08 || magnitude(point)>keyReach || magnitude(minus(point,times(pose.forward,depth)))>slack) return false;
      const view=contact(pose.eye,pose.forward);
      return !view || view.depth>depth-.08;
    }

    function lockPlacement(surface) {
      const target=crossSection(pose.eye,pose.forward,2,socket[2]);
      if (!target || Math.hypot((target.point[0]-socket[0])/.22,(target.point[1]-socket[1])/.18)>1 ||
          (surface && surface.depth<target.depth-.025)) return null;
      const length=projection*target.depth;
      const fit=target.depth<=2.75 && length>=fitRange[0] && length<=fitRange[1];
      return {...keyPose([...socket],length,lockNormal,lockDirection),depth:target.depth,kind:'lock',fit};
    }

    function placement() {
      const surface=contact(pose.eye,pose.forward);
      const socketHit=lockPlacement(surface);
      if (socketHit) return socketHit;
      if (!surface || surface.normal[1]<.999 || surface.depth<=.35) return null;
      const length=projection*surface.depth;
      if (length<.033 || length>2.0) return null;
      const direction=unit([pose.right[0]+pose.horizontal[0]*.22,0,pose.right[2]+pose.horizontal[2]*.22]);
      const {point,box}=surface;
      const xPad=length*(.49*Math.abs(direction[0])+.18*Math.abs(direction[2]));
      const zPad=length*(.49*Math.abs(direction[2])+.18*Math.abs(direction[0]));
      if (point[0]-xPad<box.min[0] || point[0]+xPad>box.max[0] ||
          point[2]-zPad<box.min[2] || point[2]+zPad>box.max[2]) return null;
      // Keep the bow off the contact surface without changing the ray depth
      // used for measuring apparent size.
      return {...keyPose(plus(point,[0,.015+length*.024,0]),length,floorNormal,direction),
        depth:surface.depth,kind:'surface',fit:false};
    }

    function lookingAtExit() {
      const hit=crossSection(pose.eye,pose.forward,1,height);
      return Boolean(hit&&hit.depth<=2.62&&hit.point[0]>=2.35&&hit.point[0]<=4.72&&
        hit.point[2]>=-2.32&&hit.point[2]<=-.68);
    }

    function prompt() {
      if (phase==='explore') {
        if (release) return {label:'',possible:false,hint:''};
        if (projection!==null) {
          const target=placement();
          if (target?.kind==='lock') {
            let hint='对准锁孔，放入钥匙';
            if (target.depth>2.75) hint='向小门靠近';
            else if (target.length>fitRange[1]) hint='钥匙偏大 · 再靠近一些';
            else if (target.length<fitRange[0]) hint='钥匙偏小 · 往后一步';
            if (hasTried && target.length>fitRange[1]) hint='也可以先放在地上，退一步再拾起';
            return {label:'放入钥匙',possible:target.fit,kind:'lock',hint};
          }
          return {label:'放下钥匙',possible:Boolean(target),kind:'place',
            hint:'瞄准更远的表面会变大，靠近小门可以缩小'};
        }
        const possible=keyInSight();
        const door=crossSection(pose.eye,pose.forward,2,-halfDepth);
        const atDoor=door?.depth<2.65 && Math.abs(door.point[0]-1.35)<.40 && door.point[1]<.66;
        return {label:'拾取钥匙',possible,kind:'pickup',hint:possible?'':
          atDoor?'小门锁着，找一把能放进锁孔的钥匙':'桌上的钥匙似乎能打开那扇小门'};
      }
      if (phase==='rotated') {
        const possible=lookingAtExit();
        return {label:'打开出口',possible,kind:'exit',hint:possible?'':'沿着新的地面走向出口'};
      }
      return {label:'',possible:false,hint:''};
    }

    function openExit() {
      const vector=minus(entrance,pose.eye);
      savedView={eye:pose.eye,yaw,pitch,faceYaw:Math.atan2(vector[1],-vector[2]),
        facePitch:Math.atan2(-vector[0],Math.hypot(vector[1],vector[2]))};
      usePhase('reveal');
      emit('door');
    }

    function interact() {
      if (phase==='rotated' && lookingAtExit()) {openExit();return true;}
      if (phase!=='explore' || release) return false;
      if (projection===null) {
        if (!keyInSight()) return false;
        const depth=dot(minus(storedKey.position,pose.eye),pose.forward);
        projection=storedKey.length/depth;
        grab={pose:storedKey,age:0};
        emit('pickup',{length:storedKey.length,depth});
        return true;
      }
      const to=placement();
      if (!to || (to.kind==='lock'&&!to.fit)) {hasTried=true;return false;}
      release={from:visibleKey(),to,age:0};
      grab=null;
      projection=null;
      return true;
    }

    function unlock() {
      inserted=true;
      savedView={eye:pose.eye,yaw,pitch};
      usePhase('turn');
      emit('lock',{position:[...socket],length:storedKey.length});
    }

    function updateKey(dt) {
      if (grab) {
        grab.age+=dt;
        if (grab.age>=grabTime) grab=null;
      }
      if (!release) return;
      release.age+=dt;
      if (release.age<(release.to.kind==='lock'?insertTime:placeTime)) return;
      storedKey=release.to;
      release=null;
      if (storedKey.kind==='lock') unlock();
      else emit('place',{position:[...storedKey.position],length:storedKey.length,depth:storedKey.depth});
    }

    function visibleKey() {
      if (release) {
        const duration=release.to.kind==='lock'?insertTime:placeTime;
        const t=smooth(0,duration,release.age);
        const size=mix(release.from.length,release.to.length,t);
        return poseBetween(release.from,release.to,t,size);
      }
      if (projection===null) return storedKey;
      const visible=gripPose();
      if (!grab) return visible;
      const t=smooth(0,grabTime,grab.age);
      return poseBetween(grab.pose,visible,t,mix(grab.pose.length,visible.length,t));
    }

    function arcCue(previous,at,name,detail) {
      if (previous<at && age>=at) emit(name,detail);
    }

    function rotate(previous) {
      if (lessMotion()) {
        smallDoor=1;
        if (age<.32) return;
        angle=-halfTurn;
        feet=[...rotatedFoot];
        yaw=rotatedYaw;
        pitch=rotatedPitch;
        eyeHeight=standing;
        usePhase('rotated');
        emit('settle',{surface:'wall'});
        playerCamera(true);
        return;
      }
      arcCue(previous,.21,'rumble');
      arcCue(previous,.62,'rotate');
      arcCue(previous,2.67,'settle',{surface:'wall'});
      smallDoor=smooth(.08,.57,age);
      const tilt=smooth(.62,2.64,age);
      const follow=smooth(.65,2.65,age);
      const settle=smooth(2.60,3.04,age);
      const jolt=Math.sin((age-.21)*27)*.012*smooth(.21,.32,age)*(1-smooth(.52,.85,age));
      angle=-halfTurn*tilt-.025*Math.sin(settle*Math.PI)+jolt;
      const endEye=plus(rotatedFoot,[-standing,0,0]);
      const t=smooth(.64,2.69,age);
      const eye=tween(savedView.eye,endEye,t);
      eye[0]+=.06*Math.sin(settle*Math.PI);
      eye[1]+=.21*Math.sin(Math.PI*t)+jolt*.9;
      const gaze=smooth(.25,2.95,age);
      camera(eye,savedView.yaw+shortest(savedView.yaw,rotatedYaw)*gaze,mix(savedView.pitch,rotatedPitch,gaze),
        halfTurn*follow,-.13*Math.sin(Math.PI*follow));
      if (age<3.12) return;
      angle=-halfTurn;
      feet=[...rotatedFoot];
      yaw=rotatedYaw;
      pitch=rotatedPitch;
      eyeHeight=standing;
      usePhase('rotated');
      nextStep=walked+.37;
      playerCamera(true);
    }

    function read(skipped=false) {
      angle=-halfTurn;
      exitDoor=1;
      camera([3.18,7.10,-1.50],halfTurn,0,halfTurn);
      usePhase('reading');
      emit('read',{skipped});
    }

    function reveal(previous) {
      const short=lessMotion();
      arcCue(previous,short?.12:.64,'stars');
      exitDoor=smooth(0,short?.32:1.04,age);
      const end=[3.18,7.10,-1.50];
      const align=smooth(0,short?.25:.82,age);
      const approach=smooth(short?.1:.65,short?.65:2.62,age);
      const face=savedView.yaw+shortest(savedView.yaw,savedView.faceYaw)*align;
      const level=savedView.pitch+shortest(savedView.pitch,savedView.facePitch)*align;
      camera(tween(savedView.eye,end,approach),face+shortest(face,halfTurn)*approach,level*(1-approach),halfTurn);
      if (age>=(short?.65:2.65)) read();
    }

    function update(dt,input={}) {
      dt=clamp(Number.isFinite(dt)?dt:0,0,.08);
      const previous=age;
      time+=dt;
      age+=dt;
      if (phase==='explore'||phase==='rotated') {
        walk(dt,input,phase==='rotated');
        updateKey(dt);
      } else if (phase==='rise') {
        const rise=smooth(.58,1.88,age);
        camera(tween([1.12,.21,2.69],plus(startFoot,[0,standing,0]),rise),
          mix(-.29,startYaw,rise),mix(-.125,startPitch,rise),0,-.42*(1-rise));
        if (age>=1.94) {
          usePhase('explore');
          playerCamera(false);
          emit('ready');
        }
      } else if (phase==='turn') rotate(previous);
      else if (phase==='reveal') reveal(previous);
    }

    function skip() {
      if (phase==='reading') return;
      grab=release=projection=null;
      read(true);
    }

    function frame() {
      const key=visibleKey();
      const held=projection!==null&&!release;
      const destination=held?placement():null;
      return {
        eye:pose.eye,forward:pose.forward,up:pose.up,gravityUp:pose.gravityUp,angle,key:{...key,held,
          destination,fit:Boolean(destination?.fit),inserted},
        smallDoor,exitDoor,time,phase,phaseTime:age
      };
    }

    reset();
    return {update,interact,frame,prompt,reset,skip};
  }

  return {create};
})();
