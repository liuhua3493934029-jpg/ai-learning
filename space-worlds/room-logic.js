/* Room-local coordinates stay fixed as the scene rolls. The walker changes
 * support from the original floor to the original right-hand wall. */
const spaceRoomLogic = (() => {
  const halfWidth=4.8, halfDepth=4.05, height=5.8, radius=.26;
  const startFoot=[.95,0,2.55], startYaw=-.32, startPitch=-.065, standing=1.66;
  const arrivalEye=[1.15,.18,2.70], arrivalYaw=-.66, arrivalPitch=-.145, arrivalBank=-.30;
  const table={min:[-2.82,0,-1.63],max:[-1.08,.80,-.51]};
  const chair={min:[-3.44,0,-1.51],max:[-2.86,.94,-.64]};
  const seat={min:chair.min,max:[chair.max[0],.45,chair.max[2]]};
  const chairBack={min:[chair.min[0],.45,chair.min[2]],max:[chair.min[0]+.12,.94,chair.max[2]]};
  const furniture=[table,chair];
  const fallenFurniture=[{min:[0,.15,-2.68],max:[0,1.23,-1.78]}];
  const surfaces=[table,seat,chairBack];
  const room={min:[-halfWidth,0,-halfDepth],max:[halfWidth,height,halfDepth]};
  const socket=[1.58,.36,-3.985], entrance=[3.55,height,-1.50];
  const helmCenter=Object.freeze([1.35,.325,-4.064]);
  const lockNormal=[0,0,1], lockDirection=[1,0,0], floorNormal=[0,1,0];
  const fitRange=[.108,.226], keyReach=2.80;
  const hold=1.01, grabTime=.16, placeTime=.28, insertTime=.30;
  const stride=.59;
  const rotatedFoot=[halfWidth,1.89,-.86], rotatedYaw=1.35, rotatedPitch=-.09;
  const readingEye=[3.18,7.10,-1.50];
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
    const side=rotated?1:0;
    const minimum=rotated?0:-halfWidth, maximum=rotated?height:halfWidth;
    if (point[side]<minimum+radius || point[side]>maximum-radius) return false;
    return !(rotated?fallenFurniture:furniture).some(({min,max})=>{
      const edge=point[side]-clamp(point[side],min[side],max[side]), z=point[2]-clamp(point[2],min[2],max[2]);
      return edge*edge+z*z<radius*radius;
    });
  }

  function create({emit=()=>{},reduced=false}={}) {
    let phase,time,age,pose,angle,feet,yaw,pitch,velocity,eyeHeight,bob,walked,nextStep,stepSide;
    let storedKey,grab,release,projection,savedView,inserted,doorAge,smallDoor,exitDoor,hasTried,turned;
    let wheelAngle,wheelMotion,landing;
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

    function face(eye,direction,roll,bank=0) {
      const support=axes(0,0,roll);
      const aim=unit(direction);
      camera(eye,Math.atan2(dot(aim,support.levelRight),-aim[2]),
        Math.asin(clamp(dot(aim,support.gravityUp),-.985,.985)),roll,bank);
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
      turned=false;
      doorAge=smallDoor=exitDoor=wheelAngle=wheelMotion=0;
      landing=null;
      usePhase(rise&&!lessMotion()?'rise':'explore');
      if (phase==='rise') camera(arrivalEye,arrivalYaw,arrivalPitch,0,arrivalBank);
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
      if(inserted) return false;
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

    function exitTarget() {
      const hit=crossSection(pose.eye,pose.forward,1,height);
      return hit&&hit.depth<=2.62&&hit.point[0]>=2.35&&hit.point[0]<=4.72&&
        hit.point[2]>=-2.32&&hit.point[2]<=-.68?hit.point:null;
    }

    function helmInSight() {
      const hit=crossSection(pose.eye,pose.forward,2,helmCenter[2]);
      return hit&&hit.depth<2.70&&Math.hypot((hit.point[0]-helmCenter[0])/.31,
        (hit.point[1]-helmCenter[1])/.30)<=1?hit:null;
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
            return {label:'放入钥匙',possible:target.fit,kind:'lock',hint,point:socket};
          }
          return {label:'放下钥匙',possible:Boolean(target),kind:'place',
            hint:'瞄准更远的表面会变大，靠近小门可以缩小',point:target?.position||null};
        }
        if(inserted) {
          const helm=helmInSight();
          const possible=Boolean(helm&&helm.depth<1.75&&smallDoor===1);
          return {label:'握住轮盘',kind:'helm',possible,point:helm?helmCenter:null,
            hint:helm&&smallDoor===1&&!possible?'靠近小门里的轮盘':''};
        }
        const possible=keyInSight();
        const door=crossSection(pose.eye,pose.forward,2,-halfDepth);
        if (!possible && door?.depth<2.65 && Math.abs(door.point[0]-1.35)<.40 && door.point[1]<.66) {
          return {label:'小门锁着',possible:false,kind:'door',point:door.point,hint:'找一把能放进锁孔的钥匙'};
        }
        return {label:'拾取钥匙',possible,kind:'pickup',point:possible?storedKey.position:null,
          hint:possible?'':'桌上的钥匙似乎能打开那扇小门'};
      }
      if (phase==='rotated') {
        const point=exitTarget();
        return {label:'打开出口',possible:Boolean(point),kind:'exit',point,hint:point?'':'沿着新的地面走向出口'};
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
      if (phase==='rotated' && exitTarget()) {openExit();return true;}
      if (phase!=='explore' || release) return false;
      if(inserted) {
        if(smallDoor!==1||!(helmInSight()?.depth<1.75)) return false;
        savedView={eye:pose.eye,forward:pose.forward};
        usePhase('turn');
        emit('wheel-grip');
        return true;
      }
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
      emit('lock',{position:[...socket],length:storedKey.length});
    }

    function updateKey(dt) {
      if(inserted&&smallDoor<1) {
        doorAge+=dt;
        smallDoor=smooth(.045,.57,doorAge);
      }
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

    function rise(previous) {
      arcCue(previous,1.09,'rise-brace');
      arcCue(previous,1.85,'rise-shift');
      const brace=smooth(1.07,1.42,age);
      const crouch=smooth(1.37,2.02,age);
      const stand=smooth(1.94,2.62,age);
      const steady=smooth(2.61,2.81,age);
      const breath=Math.sin(age*5.8)*.007*(1-stand);
      const eye=[
        mix(arrivalEye[0]+.12*brace-.19*crouch,startFoot[0],stand),
        arrivalEye[1]+.12*brace+.58*crouch+.78*stand+breath-.015*Math.sin(steady*Math.PI),
        mix(arrivalEye[2]-.17*brace-.11*crouch,startFoot[2],stand)
      ];
      camera(eye,mix(arrivalYaw+.13*crouch,startYaw,stand),
        mix(arrivalPitch-.28*brace+.24*crouch,startPitch,stand)+.037*Math.sin(steady*Math.PI),
        0,arrivalBank+.22*brace+.12*crouch-.04*stand+.02*Math.sin(steady*Math.PI));
      if (age<2.82) return;
      usePhase('explore');
      playerCamera(false);
      emit('ready');
    }

    function landOnWall() {
      angle=-halfTurn;
      turned=true;
      feet=[...rotatedFoot];
      yaw=rotatedYaw;
      pitch=rotatedPitch;
      eyeHeight=standing;
      usePhase('rotated');
      nextStep=walked+.37;
      playerCamera(true);
    }

    function settleTurn(previous) {
      const duration=lessMotion()?.30:1.04;
      const contact=duration*.72;
      const elapsed=age-landing.at;
      arcCue(previous,landing.at+contact,'settle',{surface:'wall',weight:lessMotion()?.65:1.12});
      const endEye=plus(rotatedFoot,[-standing,0,0]);
      const travel=smooth(0,contact,elapsed);
      const recovery=smooth(contact,duration,elapsed);
      const impact=lessMotion()?0:.58*travel*(1-recovery);
      const eye=plus(tween(landing.eye,endEye,travel),[impact,-.09*impact,0]);
      const tilt=mix(landing.roll,halfTurn,smooth(0,duration,elapsed));
      const endAim=axes(rotatedYaw,rotatedPitch-.19*impact,halfTurn).forward;
      const aim=axisBetween(landing.forward,endAim,smooth(0,duration*.94,elapsed));
      face(eye,aim,tilt,-.10*impact);
      if(elapsed>=duration) landOnWall();
    }

    function rotate(dt,previous,input) {
      if(landing) {
        wheelMotion=0;
        settleTurn(previous);
        return;
      }
      const prior=wheelAngle/halfTurn;
      const requested=Number.isFinite(input.turn)?Math.max(0,input.turn):0;
      const progress=clamp(prior+requested);
      wheelAngle=progress*halfTurn;
      angle=0-wheelAngle;
      const travel=progress-prior;
      wheelMotion=travel>0?clamp(travel/(Math.max(dt,.012)*1.35),.2,1):wheelMotion*Math.exp(-dt*24);
      if(wheelMotion<.004) wheelMotion=0;
      if(travel>0) {
        if(prior===0) emit('wheel-start');
        const tooth=Math.floor(progress*10);
        if(tooth!==Math.floor(prior*10)&&progress<1) emit('wheel-tooth',{tooth});
        if(prior<.30&&progress>=.30) emit('roll-drag');
        if(prior<.91&&progress>=.91) emit('roll-drop');
        if(prior<.96&&progress>=.96) emit('roll-rattle');
      }
      const align=smooth(0,lessMotion()?.17:.38,age);
      const shake=lessMotion()?0:Math.sin(time*37)*wheelMotion;
      const reach=[1.42,.805+.009*shake,-2.99];
      const eye=tween(savedView.eye,reach,align);
      const aim=axisBetween(savedView.forward,minus(helmCenter,eye),align);
      const headRoll=wheelAngle*.79;
      face(eye,aim,headRoll,shake*.012);
      if(progress===1) {
        landing={at:age,eye:pose.eye,forward:pose.forward,roll:headRoll};
        wheelMotion=0;
        emit('wheel-latch');
      }
    }

    function read(skipped=false) {
      angle=-halfTurn;
      exitDoor=1;
      camera(readingEye,halfTurn,0,halfTurn);
      usePhase('reading');
      emit('read',{skipped});
    }

    function reveal(previous) {
      const short=lessMotion();
      arcCue(previous,short?.13:.64,'stars');
      exitDoor=smooth(0,short?.33:1.13,age);
      const align=smooth(0,short?.25:.89,age);
      const face=savedView.yaw+shortest(savedView.yaw,savedView.faceYaw)*align;
      const level=savedView.pitch+shortest(savedView.pitch,savedView.facePitch)*align;
      const through=smooth(short?.08:.29,short?.47:1.52,age);
      const approach=smooth(short?.32:1.22,short?.70:3.10,age);
      const eye=tween(tween(savedView.eye,[3.26,6.03,-1.55],through),readingEye,approach);
      const parallax=short?0:Math.sin(approach*Math.PI);
      eye[0]-=.21*parallax;
      eye[2]+=.18*parallax;
      if (pose.eye[1]<height && eye[1]>=height) emit('threshold');
      const outward=smooth(short?.25:.74,short?.65:2.86,age);
      camera(eye,face+shortest(face,halfTurn)*outward+.09*parallax,
        level*(1-outward)-.036*parallax,halfTurn,.026*parallax);
      if (age>=(short?.71:3.17)) read();
    }

    function update(dt,input={}) {
      const walking=phase==='explore'||phase==='rotated';
      // Keep collision steps small. Camera paths can advance farther in a slow frame.
      dt=clamp(Number.isFinite(dt)?dt:0,0,walking?.08:.18);
      const previous=age;
      time+=dt;
      age+=dt;
      if (walking) {
        walk(dt,input,phase==='rotated');
        updateKey(dt);
      } else if (phase==='rise') rise(previous);
      else if (phase==='turn') rotate(dt,previous,input);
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
      const reveal=phase==='reading'?{threshold:1,approach:1}:{
        threshold:phase==='reveal'?smooth(5.68,6.15,pose.eye[1]):0,
        approach:phase==='reveal'?smooth(6.03,readingEye[1],pose.eye[1]):0
      };
      const progress=wheelAngle/halfTurn;
      const shake=lessMotion()?0:Math.sin(time*36)*wheelMotion;
      const roll={progress,jolt:shake,release:wheelMotion,slide:smooth(.18,.90,progress),
        fall:smooth(.37,.94,progress),settle:landing&&!turned&&!lessMotion()?
          Math.sin((age-landing.at)*28)*Math.exp(-(age-landing.at)*9)*.37:0};
      return {
        eye:pose.eye,forward:pose.forward,up:pose.up,gravityUp:pose.gravityUp,angle,key:{...key,held,
          destination,fit:Boolean(destination?.fit),inserted},
        smallDoor,exitDoor,time,phase,phaseTime:age,roll,reveal,
        wheel:{angle:wheelAngle,motion:wheelMotion,latched:landing!==null}
      };
    }

    reset();
    return {update,interact,frame,prompt,reset,skip};
  }

  return {create,helmCenter};
})();
