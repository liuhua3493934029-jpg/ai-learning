import * as T from '../preflight/package/build/three.module.js';
import {belfry,inHall,DECK,CX,DIAL} from './belfry.mjs';
import {CZ} from './gravity.mjs';
import {makeWaking} from './waking.mjs';
import {frameBook} from './book-shot.mjs';
import {makeReader} from './reader.mjs?v=9';

const ease=T.MathUtils.smoothstep;
const lines=['这座城市已经拥有了过去。','也曾经拥有现在。','但没有人知道，下一秒应该发生什么。'];
const place=(x,y,z)=>[x,DECK-y,CZ-z];
const focus=new T.Vector3(29.2,18,-.85);
const checkpoints=['tower','needle','awake','finished'];
const ledgers=['bridge','grille','bell','astrolabe','flock','dive','works'];
// Save only after walking onto the final floor. Reading from the train is
// independent of the story. Course progress belongs entirely to the reader.
export function makeFinale({scene,R,world,field,input,audio,player,reduced,travel}){
 const hall=belfry(scene,R,world,field),city=makeWaking(scene,field);
 const link=document.createElement('link');link.rel='stylesheet';
 link.href=new URL('./finale.css',import.meta.url);document.head.append(link);
 const ui=document.createElement('div');ui.id='midnight';
 ui.innerHTML=`
 <button id="folio" aria-label="随身书签">书签</button>
 <button id="continue" hidden></button>
 <button id="wander" hidden>漫步广场</button>
 <button id="cross" hidden>走入镜界</button>
 <button id="act" hidden></button>
 <output id="voice" aria-live="polite" hidden></output>
 <div id="fitting" hidden>
   <button id="pin" aria-label="拾起秒针"></button>
   <button id="axle" aria-label="嵌入钟轴"></button>
 </div>
 <output id="stroke" hidden></output>
 <button id="leave" hidden></button>
 <div id="curtain" hidden></div>
 <dialog id="bookmark" aria-label="随身书签">
  <button id="study">翻开课程</button><button id="resume">返回钟塔</button>
  <button id="plaza">漫步雨幕广场</button><button id="reprise">重听钟声</button>
  <button id="to-stars">返回空间站</button><button id="back">收起书签</button><button id="depart">重新进站</button>
 </dialog>`;
 document.body.append(ui);
 const el=id=>ui.querySelector('#'+id);
 let mode='play',age=0,time=0,open=0,count=0,awakeTime=0,look=0,visit=-1,lastLine=-1;
 let identity='',saved=null,near=false,achieved=false,stage='',quick=false,atTower=false;
 let offset=null,unit=1,grab=0,drag=null,latch=false,readingBack='play',shots=[],tour=0;
 const key=()=>'chime.obs.v1.'+identity;
 function save(next){
  stage=next;
  const clocks=Object.fromEntries(ledgers.map(id=>[id,field.get(id).time]));
  // Replays never destroy a completed checkpoint.
  if(saved&&checkpoints.indexOf(saved.stage)>checkpoints.indexOf(next))return;
  saved={stage,clocks};
  if(identity)try{localStorage.setItem(key(),JSON.stringify(saved));}catch{}
 }
 function change(next){
  input.reset();mode=next;age=0;offset=null;drag=null;latch=false;grab=0;
  if(document.activeElement instanceof HTMLElement)document.activeElement.blur();
  document.body.classList.toggle('cinema',!['play','awake','finished'].includes(next));
  document.body.classList.toggle('aligning',next==='fit');
  if(next!=='play')audio.narrate('');
 }
 const skin=player.getObjectByProperty('isSkinnedMesh',true);
 let shot=null;
 const sweep=reduced?.26:2.32,release=reduced?.38:2.42;
 const reader=makeReader({
  onReady(id){
   identity=id;
   if(achieved){save(stage);return;}
   try{
    const data=JSON.parse(localStorage.getItem(key()));
    if(checkpoints.includes(data?.stage)&&ledgers.every(k=>Number.isFinite(data.clocks?.[k])))saved=data;
   }catch{}
  },
  onClose(finished){
   if(!quick&&finished){save('needle');change('fold');}
   else change(quick?readingBack:'release');
  }
 });
 function read(shortcut){
  quick=shortcut;readingBack=shortcut?mode:'play';change('read');reader.open(!shortcut);
 }
 function go(roof){
  input.reset();travel(roof?{x:114.75,y:DECK-.93,z:CZ,up:-1}:{x:-9.6,y:.93,z:.15,up:1});
  atTower=roof;
 }
 function restore(){
  if(!saved)return;
  if(!achieved){
   achieved=true;stage=saved.stage;
   for(const k of ledgers)field.restore(k,saved.clocks[k]);
   count=stage==='awake'?12:stage==='finished'?13:0;
   if(count)awakeTime=18;
   look=count===13?1:0;
  }
  go(true);open=1;visit=time-10;
  change(count===13?'finished':count===12?'awake':'play');
 }
 function replay(){
  go(true);look=count=awakeTime=0;open=1;
  save('needle');change('fit');
 }
 function ring(n){
  count=n;
  const audioTime=audio.toll(n);
  shots.push({n,frame:performance.now(),audioTime});
  if(n===3)audio.wingbeat();
 }
 function finish(){
  change('finished');look=1;save('finished');
  // Keep free exploration available until the traveler chooses to cross.
  window.dispatchEvent(new CustomEvent('chime:after-thirteen',{detail:{slot:'08'}}));
 }
 function free(){change('awake');save('awake');}
 function start13(){
  if(!atTower){go(true);}
  change('thirteen');ring(13);
 }
 const menu=el('bookmark');
 function button(id,f){el(id).onclick=()=>{if(menu.open)menu.close();el(id).blur();input.reset();f();};}
 button('folio',()=>{
  el('plaza').hidden=count<12;
  el('resume').hidden=!saved;
  el('reprise').hidden=count<12;
  menu.showModal();
 });
 button('to-stars',()=>{top.location.href=new URL('../?theme=space&home=station',location.href).href;});
 button('back',()=>{});button('depart',()=>location.reload());
 button('study',()=>read(true));button('resume',restore);button('reprise',replay);
 button('plaza',()=>go(false));button('wander',()=>go(false));
 button('continue',restore);
 menu.onclose=()=>{el('folio').blur();input.reset();};
 function act(){
  if(mode==='awake'){
   if(!near){go(true);return;}
   start13();
  }else if(mode==='finished')go(atTower?false:true);
  else if(mode==='play'&&near){
   if(stage==='needle'){change('fit');}
   else {change('take');audio.ratchet();}
  }
 }
 button('act',act);
 let departure;
 button('cross',()=>{
  if(mode!=='finished'||!atTower)return;
  if(parent===window||location.hash!=="#rail"){location.assign(window.journeyNav.lessonURL(9));return;}
  change('crossing');
 });
 function leave(){
  if(mode==='take'){const from=age;change('release');age=Math.max(0,sweep-from);}
  else if(mode==='fit')change('play');
  else if(mode==='twelve'){count=12;awakeTime=18;free();}
  else if(mode==='thirteen')finish();
 }
 button('leave',leave);
 function install(){
  if(mode!=='fit')return;
  change('strike');audio.ratchet();shots=[];
 }
 const pin=el('pin'),axle=el('axle');
 function position(e){
  const b=axle.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
  const d=Math.hypot(dx,dy);
  grab=1-ease(d,18,Math.max(90,drag?.radius||140));
  offset={y:T.MathUtils.clamp(-dy/unit,-3,3)*(1-grab*.08),
   z:T.MathUtils.clamp(dx/unit,-3,3)*(1-grab*.08)};
  axle.classList.toggle('magnet',d<51);
  return d<51;
 }
 function pick(){offset=null;latch=true;grab=.32;axle.focus({preventScroll:true});}
 pin.onpointerdown=e=>{
  if(drag||e.button!==0)return;
  e.preventDefault();pin.setPointerCapture(e.pointerId);
  const b=axle.getBoundingClientRect();
  drag={x:e.clientX,y:e.clientY,id:e.pointerId,radius:Math.hypot(e.clientX-b.x-b.width/2,e.clientY-b.y-b.height/2)};
 };
 pin.onpointermove=e=>{if(drag?.id===e.pointerId)position(e);};
 pin.onpointerup=e=>{
  if(drag?.id!==e.pointerId)return;
  const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<12;
  const ok=position(e);drag=null;offset=null;
  if(ok)install();else if(tap)pick();else{grab=0;latch=false;}
 };
 pin.onlostpointercapture=()=>{if(drag){drag=null;offset=null;grab=0;latch=false;}};
 pin.onclick=e=>{if(e.detail===0)pick();};
 axle.onclick=()=>{if(latch)install();};
 window.addEventListener('keydown',e=>{
  if(e.repeat||menu.open||mode==='read')return;
  if(e.code==='Escape')leave();
  if(e.code==='KeyF'&&!el('act').hidden)act();
 });
 const output=(id,text)=>{
  const v=el(id);if(v.hidden!==!text)v.hidden=!text;if(text&&v.textContent!==text)v.textContent=text;
 };
 function view(camera,eye,target,inverted=false){
  camera.up.set(0,inverted?-1:1,0);camera.position.fromArray(eye);camera.lookAt(...target);
 }
 function update(dt,p,camera,intro,help){
  if(intro){ui.hidden=true;return;}
  ui.hidden=false;
  if(menu.open||mode==='read')dt=0;
  time+=dt;age+=dt;
  const inRoom=inHall(p);
  near=inRoom&&p.grounded&&Math.hypot(p.x-CX,p.z-CZ)<4.15;
  atTower=p.up<0&&p.x>=104;
  if(near&&!achieved){achieved=true;save('tower');visit=time;}
  if(visit>=0)open=ease(time-visit,0,reduced?.15:2);
  if(mode==='take'&&age>=sweep)read(false);
  if(mode==='release'&&age>=sweep)change('play');
  if(mode==='fold'&&age>=release){change('fit');}
  if(mode==='strike'&&age>1.32){change('twelve');tour=0;ring(1);}
  if(count>0&&(mode!=='twelve'||age>0))awakeTime+=dt;
  if(mode==='twelve'){
   tour=age;
   if(count<12&&tour>=count*1.5)ring(count+1);
   if(tour>=18)free();
  }
  if(mode==='thirteen'){
   look=ease(age,.45,3.65);
   if(age>7.35)finish();
  }
  const cine=!['play','awake','finished'].includes(mode);
  el('folio').hidden=cine;
  output('continue',!cine&&!achieved&&saved?'续行 · 钟塔':'');
  el('wander').hidden=mode!=='awake'||!atTower;
  el('cross').hidden=mode!=='finished'||!atTower;
  output('act',mode==='awake'?(near?'敲响第十三声':'回到钟塔'):
   mode==='finished'?(atTower?'漫步广场':'回到钟塔'):
   mode==='play'&&near?(stage==='needle'?'装回秒针':'接过书本'):'');
  output('leave',mode==='fit'?'稍后装回':mode==='twelve'?'自由探索':mode==='thirteen'?'回到塔顶':'');
  let voice='';
  if(mode==='play'&&stage==='tower'&&inRoom){
   const i=Math.floor((time-visit)/2.65);
   voice=lines[i]??'';
   if(i!==lastLine&&voice){lastLine=i;audio.narrate(voice);}
  }
  if(mode==='fit'&&help)voice='把发光的秒针拖向轴心，或依次轻点两处';
  if(mode==='thirteen'&&age>5.05)voice='第十三声钟响';
  output('voice',voice);
  el('fitting').hidden=mode!=='fit';
  const first=mode==='strike'?ease(age,.8,1.32):0;
  el('stroke').classList.toggle('timestamp',mode==='fit'||mode==='strike'||mode==='twelve'&&count===1);
  output('stroke',mode==='strike'||mode==='fit'?'23:59:59':mode==='twelve'?(count===1?'00:00:00':['','Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ','Ⅶ','Ⅷ','Ⅸ','Ⅹ','Ⅺ','Ⅻ'][count]):mode==='thirteen'?'ⅩⅢ':'');
  const held=mode==='fold'||mode==='read'&&!quick;
  const moving=held||mode==='take'||mode==='release';
  const path=held?1:mode==='take'?age/sweep:mode==='release'?1-age/sweep:0;
  const easeEdge=x=>10*x*x*(2-10*x);
  const reach=path<.1?easeEdge(path):path>.9?1-easeEdge(1-path):path;
  const close=mode==='fold'?Math.min(1,age/release):0;
  const fitting=mode==='fit'||mode==='strike';
  const inset=fitting||mode==='twelve'&&count===1&&age<.88;
  // The deck and skyline remain visible as the pin becomes interactive.
  // The same near plane is used on both sides of the handoff.
  const crossing=mode==='crossing';
  const pull=crossing?(reduced?1:ease(age,0,1.56)):0;
  if(crossing){
   // Settle on the physical brass dial before the host captures its pixels.
   departure??={eye:camera.position.clone(),rotation:camera.quaternion.clone()};
   view(camera,place(DIAL-5.85/Math.min(1,camera.aspect),3.48,0),place(DIAL,3.48,0),true);
   camera.position.lerp(departure.eye,1-pull);
   camera.quaternion.slerp(departure.rotation,1-pull);
   player.visible=false;
  }else if(inset){
   // Keep both interaction targets tied to the perspective projection,
   // including after a rotation or viewport resize.
   const dist=6.7/Math.min(1,camera.aspect);
   view(camera,place(DIAL-dist,3.48,0),place(DIAL,3.48,0),true);
   player.visible=false;
   unit=innerHeight/(2*Math.tan(camera.fov*Math.PI/360)*(dist-.32));
   pin.style.left=(innerWidth*.5-1.63*unit)+'px';
   pin.style.top=(innerHeight*.5+1.42*unit)+'px';
   pin.classList.toggle('picked',latch);
   axle.classList.toggle('chosen',latch);
  }else if(mode==='twelve'||mode==='thirteen'&&age<4.6){
   const n=count;
   if(n<=3){
    const flight=reduced?.25:ease(age,3,4.5);
    view(camera,[-9.2,2.85,-.35],[-4.72+flight*3.22,1.52+flight*2.59,-1.55+flight*.85]);
   }
   else if(n<=5)view(camera,[-6.6,1.65,-3.25],[-6.55,1.27,3.2]);
   else if(n<=8)view(camera,[1.3,1.8,-1.02],[-7,1,.7]);
   else if(n<13)view(camera,[-1.8,2.1,-.2],[-6.6,2.4,3.3]);
   else if(age<2.45)view(camera,[-3.35,1.8,.9],[-6.5,1.35,2.77]);
   else view(camera,[-5.94,2.1,2.07],[-6.98,1.48,2.4]);
  }else if(mode==='thirteen'){
   // Reverse shot under the arch. Leave open sky above the raised palm.
   const d=reduced?0:ease(age,4.6,7.3);
   const narrow=1-ease(camera.aspect,.46,1.24);
   const c=Math.cos(p.facing),s=Math.sin(p.facing),depth=2.02-.21*d+.29*narrow;
   view(camera,place(p.x-depth*s+c,1.61,CZ-p.z+depth*c+s),place(p.x-.16*s-.19*narrow*c,1.39,CZ-p.z+.16*c-.19*narrow*s),true);
  }
  const curtain=el('curtain');
  const cuts=mode==='twelve'?[.88,4.5,7.5,12,18]:mode==='thirteen'?[2.45,4.6,7.35]:[];
  const opacity=cuts.reduce((q,t)=>Math.max(q,1-ease(Math.abs(age-t),0,.29)),0);
  curtain.hidden=!opacity;curtain.style.opacity=opacity;
  shot=null;
  if(moving){
   const {center,width}=frameBook(camera,reach,close,time,innerWidth,innerHeight);
   if(skin)skin.material.opacity*=1-ease(reach,.04,.34);
   if(reach>=.34)player.visible=false;
   shot={turn:reach,fold:close,width,eye:camera.position.toArray(),spine:center.toArray()};
  }
  const catchLight=mode==='thirteen'&&age>4.6?ease(age,4.6,6.7):0;
  if(catchLight){
   const head=player.getObjectByName('head');
   head.rotation.x-=.15*ease(catchLight,.34,1);
   head.rotation.y+=.17*ease(catchLight,.28,1);
  }
  hall.render({p,remote:camera.position.x<30,time,opening:open,reach,fold:close,fitting,offset,catchLight,grab:mode==='strike'?1:grab,count,midnight:first,
   awakeTime:awakeTime-115*pull*pull,clockSeen:stage==='needle'&&mode!=='fold',player});
  city.update({count,dt,look,focus,camera});
 }
 return {update,get departing(){return mode==='crossing'&&(reduced||age>=1.56);},get reading(){return mode==='read';},get bells(){return count;},get cast(){return mode==='thirteen'&&age>4.35||mode==='take'||mode==='release'||mode==='fold'||mode==='read'&&!quick;},
  get busy(){return menu.open||!['play','awake','finished'].includes(mode);},
  state:()=>({focus:shot,mode,stage,open,near,age,count,look,identity,shots,city:city.state(),saved:saved?.stage})};
}
