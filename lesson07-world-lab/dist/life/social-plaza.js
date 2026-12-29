// The station's step and canopy are in a rotated tangent plot. Keep this
// low forecourt outside the orbital railway and between the existing trees.
import {Color,Matrix4,Vector3} from '../phase1/vendor/three.module.js';
import {quarterPlots} from './quarter-detail.js';
import {sphereNormal,coords} from '../zones.js';
const {PI,sin,cos}=Math;
const S=(t,a,b)=>{const p=Math.min(1,Math.max(0,(t-a)/(b-a)));return p*p*(3-2*p)};
const pulse=(t,a,b,c,d)=>S(t,a,b)-S(t,c,d);
const tint=(c,k=1.94)=>new Color(c).multiplyScalar(k);
const ink=tint(0x213753),sky=tint(0x64e8e2),cream=tint(0xfff1ca),navy=tint(0x25517c),
  red=tint(0xff4d36,2.4),amber=tint(0xffbb28,2.45),mint=tint(0x2dd4aa),
  pavement=tint(0xb0c7be,1.48),edge=tint(0x50808a,1.41),pink=tint(0xe74e82),
  lilac=tint(0x9564dd),lime=tint(0xc5f348),pine=tint(0x24484d);
const Y=.042;
function station(surface){
  const {lon,lat,x,z,yaw}=quarterPlots.station;
  const u=sphereNormal(lon,lat),e=sphereNormal(lon+90,0),s=new Vector3().crossVectors(e,u);
  const n=u.multiplyScalar(10.18).addScaledVector(e,x).addScaledVector(s,z).normalize();
  s.crossVectors(e,n).normalize();e.crossVectors(n,s);
  const radius=surface?.sampleRadius(...coords(n))??10.18;
  return new Matrix4().makeBasis(e,n,s).multiply(new Matrix4().makeRotationY(yaw)).setPosition(n.multiplyScalar(radius));
}
function forecourt(r,lod,count){
  r.frame();
  // Tiled wings flank the awning. The eastern rail is a wayfinding strip,
  // not a second path for the red orbital train.
  for(const sign of [-1,1]){
    r.box(edge,sign*.614,-.038,.437,.665,.126,.52);
    r.box(pavement,sign*.614,.033,.437,.668,.018,.52);
    r.box(cream,sign*.614,.029,.697,.672,.025,.024);
    r.box(navy,sign*.614,.038,.186,.665,.016,.028);
    if(lod){
      for(let j=0;j<3;j++)r.box(edge,sign*(.455+j*.172),.043,.44,.009,.003,.466);
      r.box(sky,sign*.613,.044,.663,.641,.004,.019);
    }
  }
  r.box(edge,0,-.023,.628,.563,.098,.152);
  r.box(pavement,0,.034,.628,.56,.016,.152);
  if(lod)for(let j=-2;j<=2;j++)r.box(cream,.088*j,.043,.622,.041,.003,.061);
  if(count>=4){
    // Orange soda kiosk, reservoir, three flavours, collection hatch.
    r.box(edge,-.87,Y+.172,.339,.159,.344,.257);
    r.box(red,-.859,Y+.343,.339,.197,.041,.282);
    r.box(sky,-.786,Y+.233,.339,.017,.139,.19);
    r.box(ink,-.786,Y+.108,.339,.018,.075,.128);
    // Adjacent cup return. Keep the main crossing free.
    r.box(mint,-.305,Y+.056,.406,.064,.112,.078);
    r.box(ink,-.305,Y+.111,.406,.056,.008,.062);
    if(lod){
      r.box(cream,-.866,Y+.217,.47,.111,.09,.011);
      r.box(red,-.866,Y+.217,.48,.062,.047,.012);
      for(const n of [-1,0,1])r.box([pink,amber,mint][n+1],-.77,Y+.22,.339+n*.055,.016,.079,.041);
      r.box(cream,-.858,Y+.361,.431,.124,.036,.075);
    }
  }
  if(count===6){
    // Linked amber route lamps and bench on the quieter side of the steps.
    r.box(navy,.626,Y+.022,.243,.48,.044,.105);
    r.box(amber,.626,Y+.054,.243,.492,.02,.11);
    r.box(ink,.626,Y+.099,.177,.484,.134,.026);
    r.box(navy,.912,Y+.173,.204,.036,.35,.036);
    r.box(cream,.873,Y+.335,.204,.157,.116,.041);
    r.box(navy,.873,Y+.336,.228,.128,.092,.014);
  }
}
// Every other 20-second passage, the friends have a little longer to wait.
// They meet and turn in succession towards the clockwork butterfly that
// lifts off at t=2.3 from the west flower and crosses to the east at 7.85.
function friends(r,t,lod){
  const a=(t+5)%40, q=a%20,short=a>=20;
  const arrival=S(q,.5,3.5),late=S(q,short?1.3:2.1,4.9);
  const leave=S(q,short?14.47:15.2,18.9),other=S(q,14.2,19.7);
  const x=.077+.313*(arrival-leave),bx=.851-.181*(late-other);
  const gaze=pulse(q,7.3,8.8,12.8,13.45),follow=pulse(q,7.96,9.49,12.3,13.5);
  const direction=2.17-.85*S(q,8.86,12.35);
  const yaw=direction*gaze-PI*S(q,14,short?14.5:15.14)+PI*S(q,19,20);
  const byaw=PI+(direction+.118-PI)*follow-PI*S(q,13.64,14.2)+PI*S(q,19.22,20);
  const wave=pulse(q,3.5,4,4.92,5.33)*(.94+.16*sin(11*q));
  const reply=pulse(q,4.39,4.86,5.74,6.16)*(.94+.17*cos(11*q));
  const point=pulse(q,7.35,8.2,10.33,11.14);
  const talk=pulse(q,5.5,5.9,6.67,7.12);
  r.socialPerson(x,Y,.59,yaw,red,cream,{size:.92,walk:sin(PI*4*arrival)-sin(PI*4*leave),wave,
    turn:talk*.21,scarf:sky,lean:.15*talk,pack:navy,
    left:point?[.094*point,.063+.177*point,-.071]:undefined});
  r.socialPerson(bx,Y,.573,byaw,sky,null,{size:.84,hair:ink,scarf:amber,
    walk:sin(PI*4*late)-sin(PI*4*other),wave:reply,
    turn:.036*follow,lean:talk*.24+.14*follow,reach:talk*(.63+.22*sin(7*q))});
  return gaze||follow?'watch-relay':wave||reply?'hello':talk?'reply':leave||other?'part':q<3.5?'approach':'wait';
}
function kiosk(r,time,lod){
  const q=(time+.7)%23.7;
  const a=S(q,1,4.1),b=S(q,10.7,14.2),p=a-b;
  const face=PI+PI*S(q,9.89,10.66)-PI*S(q,20.2,21.1);
  const key=pulse(q,4.1,4.64,5.13,5.43),lift=pulse(q,5.86,6.36,6.91,7.59);
  const sip=pulse(q,7.91,8.49,9.35,9.86)+pulse(q,16.92,17.62,18.66,19.35);
  const drop=pulse(q,19.35,19.77,20.04,20.4),cup=pulse(q,6.49,6.68,19.79,20.15);
  const hand=[.072+.047*lift+.034*key+.018*drop,.123+.084*key+.09*sip-.013*lift+.015*drop,.06-.022*sip-.02*drop];
  r.socialPerson(-.414-.248*p,Y,.369,face,lilac,amber,{size:.92,
    walk:sin(4*PI*a)-sin(4*PI*b),lean:.166*(lift+key+drop),right:hand,pack:pine});
  if(cup){
    r.box(amber,hand[0]+.016,hand[1]+.012-.062*(1-cup),hand[2],.048*cup,.065*cup,.048*cup);
    if(lod)r.box(cream,hand[0]+.016,hand[1]+.044-.062*(1-cup),hand[2],.056*cup,.011,.056*cup);
  }
  r.frame();
  const dispense=pulse(q,5.17,5.72,6.49,6.68);
  if(dispense)r.box(amber,-.761,Y+.11,.315,.052*dispense,.064*dispense,.047*dispense);
  if(lod)r.box(key>.4?cream:sky,-.767,Y+.177,.323,.019,.022,.045);
  // A runner doubles back at the edge of the crossing, not the soda queue.
  const u=(time+3)%13.6,out=S(u,.75,4.78),home=S(u,7.87,11.64);
  const pace=sin(10*PI*out)-sin(10*PI*home);
  r.socialPerson(-.849+.746*(out-home),Y,.608,PI*pulse(u,5.2,5.86,12.27,13),lime,ink,
    {walk:pace,lean:.13*Math.abs(pace),size:.76,scarf:red,turn:-.43*pulse(u,6,6.22,7.1,7.5)});
  return drop?'return-cup':sip?'sip':lift?'collect':key?'choose':'stroll';
}
function bench(r,time,lod){
  // Ring train uses phase = t * 2PI/18, track angle at the stop = -.287.
  const u=(time+18*.287/(2*PI))%18;
  const reply=pulse(u,3.4,3.85,4.7,5.12);
  const ask=pulse(u,2.2,2.67,3.48,3.94);
  const see=S(u,14.9,16.7)+1-S(u,.4,1.8);
  const stand=S(u,14.81,15.56)+1-S(u,.31,1.03);
  const yaw=-PI/2;
  r.socialPerson(.485,Y,.251,yaw,pink,null,{size:.91,sit:1,seat:.071,hair:pine,scarf:cream,
    turn:.78*reply+.59*ask+.73*see,lean:.19*ask,wave:.71*reply});
  r.socialPerson(.737,Y,.251+.102*stand,yaw-1.26*stand,amber,navy,{size:.83,sit:1-stand,seat:.078,
    turn:-.65*reply-.74*ask-.52*see,lean:ask*.24,wave:ask*.74+.86*see});
  if(lod){r.frame();for(let j=0;j<3;j++)r.box(see>.45?amber:sky,.834+j*.038,Y+.34,.239,.023,.023,.012)}
  return see?'tram':ask||reply?'chat':'rest';
}
export function makePlazaScenes({socialCount=6,surface}={}){
  const count=socialCount>=6?6:socialCount>=4?4:socialCount>=2?2:0;
  if(!count)return [];
  return [{id:'future-plaza',anchor:station(surface),radius:1.35,capacity:192,
    step(r,t,lod){
      forecourt(r,lod,count);
      const meeting=friends(r,t,lod);
      const soda=count>=4?kiosk(r,t,lod):null;
      const lounge=count===6?bench(r,t,lod):null;
      return {visibleResidents:count,highDetailResidents:lod===2?count:0,meeting,soda,lounge};
    }
  }];
}

