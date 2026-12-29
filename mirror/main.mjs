import {drive,tension} from './motion.mjs'
import {voyage,trace,point,direction} from './return-path.mjs'
import {room} from './return-rooms.mjs?v=11'
import * as T from './vendor/three.module.js'
import {resolution,meter} from './pacing.mjs?v=11'
import {materials} from './light.mjs'
import {vista} from './vista.mjs'
import {horizon,staircase,canal} from './palace.mjs?v=11'
import {tide} from './tide.mjs?v=11'
import {harbor} from './harbor.mjs?v=11'
import {pulls} from './controls.mjs?v=11'
import {V} from './craft.mjs'
import {breakDial,signals} from './jewelry.mjs?v=11'
import {courier,bearing,seat,joint,foot,ray,socket,clamp,pools,lips,tips,parallax,swivel,catchLens,detent,captureTurn,captureLift} from './space.mjs?v=6'
import {createPassage,landing} from './passage.mjs?v=11'
import {createWave,WAVE_MS} from './wave.mjs'
const $=id=>document.getElementById(id),canvas=$('view')
const hosted=parent!==window&&['#rail','#through'].includes(location.hash)
let reading=false,reader
const params=new URLSearchParams(location.search)
const mode=['light','sharp'].includes(params.get('quality'))?params.get('quality'):'auto'
const density=resolution(mode),panel=meter($('fps'),canvas,mode,params.get('fps')==='1'||hosted&&new URLSearchParams(parent.location.search).get('fps')==='1')
const qa=params.get('qa')==='1'
const courierLight=courier()
const ferry=tide()
let quay=null,construction=null
// Prepare only CPU geometry on the approach. Do not draw or upload the next room.
function prepareQuay(finish=false){
 if(quay)return
 construction??=harbor(scene,m)
 do{
   const part=construction.next()
   if(part.done){quay=part.value;construction=null;return}
 }while(finish)
}
let paused=false,interrupted=false
let contact=null
const rest=landing(),passage=createPassage(WAVE_MS),wave=createWave($('ripple'));let unavailable=false
const motor=drive()
let latched='',pulse=0
function clearPassage(keepWave=false,keepMotion=false){
 if(!keepMotion)motor.axes.clear()
 latched='';pulse=0
 rest.reset();contact=null;passage.reset();$('feedback').hidden=true;if(!keepWave)wave.cancel()}
function failed(){
 if(hosted)emit('failed')
 unavailable=true;clearPassage()
 $('dawn').hidden=true;$('hud').hidden=true
 $('end').hidden=false;$('result').textContent='镜境载入中断，请检查网络和 WebGL 2 支持。'
 $('again').textContent='重新载入';$('again').onclick=()=>location.reload()
 $('close').hidden=true
}

function emit(action,detail={}){
 const msg={channel:'mirror-realm',version:1,action,...detail}
 window.dispatchEvent(new CustomEvent('mirror:'+action,{detail:msg}))
 if(parent!==window)parent.postMessage(msg,location.origin)
}
// A missing stone texture must leave only the retry surface alive.
let renderer,m
const scene=new T.Scene()
try{
 renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 m=await materials()
}catch(error){
 console.warn('Mirror renderer or texture unavailable',error)
 renderer?.dispose()
 renderer?.forceContextLoss()
 failed()
}
if(m)run()
function run(){
const camera=new T.OrthographicCamera(-1,1,1,-1,.3,115)
scene.add(m.sky)
const dust=horizon(scene,m),bridge=staircase(scene,m),sea=canal(scene,m)
const render=vista(renderer,scene,camera,m.sky,scene.getObjectByName('terrace'))
const controls=pulls(scene,m,camera)
const signalsAt=signals(scene,m,camera)
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
let dirty=true,firstFrame=0,activeUntil=0
let focus=0, swing=null, baseDensity=1, quality=1,previousBusy=false
let sceneId=0,stage=0,a=-.09,h=.54,az=.08,pitch=.55,zoom=1,t=0,age=0,ending=false,skipped=false,W,H,span,ready=false
function resize(){
 dirty=true
 if(W&&H&&(W!==innerWidth||H!==innerHeight)){
   settle();pointers.clear()
   if(wave.phase!=='reveal')clearPassage()
 }
 W=innerWidth;H=innerHeight
 baseDensity=Math.min(devicePixelRatio,1.85,Math.sqrt(1560000/(W*H)))
 quality=density.resize(W,H,devicePixelRatio)/baseDensity
 renderer.setPixelRatio(baseDensity*quality)
 renderer.setSize(W,H,false)
 m.U.ratio.value=W/H
}
let viewAz,viewPitch,viewWidth,viewHeight,viewScene,viewStage,viewFocus,viewZoom,viewKey=''
function view(){
 if(viewAz===az&&viewPitch===pitch&&viewScene===sceneId&&viewStage===stage&&viewFocus===focus&&viewZoom===zoom&&viewWidth===W&&viewHeight===H)return
 viewAz=az;viewPitch=pitch;viewWidth=W;viewHeight=H;viewScene=sceneId;viewStage=stage;viewFocus=focus;viewZoom=zoom
 viewKey=[sceneId,stage,az,pitch,zoom,focus,W,H].join('|')
 const tall=H>W
 const width=sceneId>=3?Math.max(12.65,11.65*W/H):(Math.max(sceneId?13.65:11.9,(sceneId===2?15:sceneId?13.3:14.6)*W/H)*(1-focus)+focus*Math.max(6.1,7.65*W/H))/zoom
 span=width
 camera.right=width/2;camera.left=-width/2;camera.top=width*H/W/2;camera.bottom=-camera.top
 camera.updateProjectionMatrix()
 const target=sceneId>=3?V(0,.3,0):V(sceneId===1&&stage===0?-1.22:0,sceneId===2?1.71:sceneId?(stage===0?4.58:1.12):1.37,0).lerp(V(...pools[2]).add(V(0,.48,0)),focus)
 const eye=m.U.eye.value.set(...ray(az,pitch))
 camera.position.copy(target).addScaledVector(eye,48)
 camera.lookAt(target);camera.updateMatrixWorld()
 m.U.court.value=sceneId
 m.U.pan.value.set(az*.33,(.52-pitch)*.35)
 m.U.sun.value.set(tall?-.152:-.82,tall?.665:.66)
}
function project(x){
 const pt=V(...x).project(camera)
 return [(pt.x+1)*W*.5,(1-pt.y)*H*.5]
}
const hud=$('hud'),next=$('next'),prior=$('prior'),guide=$('guide')
const roads=[voyage(true),voyage(false)],rooms=[]
const road=()=>roads[sceneId-3]
let preview=-1
const undo=$('undo'),cue=$('cue')
function step(d){
 if(road()&&!blocked()&&wave.phase==='idle'){
  road().move(d)
  wake()
 }
}
undo.onclick=()=>{if(road()&&!pointers.size){interrupted=false;road().undo();wake()}}
const levers=[]
let scale=1
function layout(q){
 const short=Math.min(W,H),px=clamp(short*.072,26,48)
 scale=px*span/W
 levers.length=0
 function pin(i,key,[left,top],vertical=false){
   const r=px*(i===2?1.24:1)
   left=clamp(left,r+5,W-r-5);top=clamp(top,r+6,H-r-6)
   levers[i]={key,left,top,vertical,r:Math.max(30,r*1.12),x:2*left/W-1,y:1-2*top/H}
 }
 if(sceneId===0){
   pin(0,'mirror',project([0,8.65,.45]))
   pin(1,'rise',project([-3.9,h+.81,3.3]),true)
 }else if(sceneId===2){
   const wide=W/H>1.32
   pin(0,'turn',wide?[W*.183,H*.6]:[W*.305,H*.78])
   pin(1,'lift',wide?[W*.817,H*.6]:[W*.695,H*.78],true)
 }else if(sceneId===1&&stage<2){
   pin(2,'lens',W/H>1.32?[Math.max(.225*H,W/2-H*.59),H*.61]:[W*.5,H*.81])
 }
 controls(levers,pointers.size?action:'',sceneId===2?[q.turn*Math.PI/2,q.level*Math.PI,0]:[-a*4,h*1.4,az*2.2+pitch],scale,t,sceneId===2&&q.water<1,latched,pulse)
}
function settleMagnet(dt){
 pulse=Math.max(0,pulse-dt)
 motor.step(dt,(key,u,v,seated)=>{
   if(key==='lens'){az=u;pitch=v}
   if(key==='mirror')a=u
   if(key==='rise')h=v
   if(seated){latched=key;pulse=.27}
 },reduced.matches)
}
function update(elapsed=0,paint=true){
 settleMagnet(elapsed)
 if(sceneId===2&&!paused)ferry.update(elapsed)
 const s=sceneId===2&&ferry.frame()
 view();layout(s)
 bridge.g.visible=sceneId===0;sea.g.visible=sceneId===1
 if(quay)quay.g.visible=sceneId===2
 let error=0
 if(sceneId>=3){
   if(!paused)road().tick(elapsed)
   const status=road().state()
   ready=status.arrived
   rooms[sceneId-3].paint(status,t,preview,reduced.matches)
   const lock=!status.undo||!!status.trip||status.arrived
   if(undo.disabled!==lock)undo.disabled=lock
   const note=ready?'':status.flash>0?(sceneId===3?'断桥 · 换个方向':'碰到挡边了'):
      sceneId===3?'点亮环同行 · 双影同抵拱门':status.bits===3?'双印已亮 · 滚入中央':'滑动倾斜星盘 · 停在两枚星印'
   if(cue.textContent!==note)cue.textContent=note
 }else if(!sceneId){
   const j=joint(a,h)
   error=Math.hypot(j.rise,j.plan);ready=j.fit&&!motor.active&&!(action&&drag.strain)
   courierLight.move(a,h,elapsed,!paused&&!interrupted&&(!blocked()||courierLight.state.departed&&!j.fit),ready);bridge.update(a,h,t,ready)
 }else if(sceneId===2){
   ready=s.arrived
   quay.update(s,t)
 }else{
   const target=parallax(Math.min(stage,1),az,pitch)
   ready=stage===2||!motor.active&&target.miss<1e-6&&target.fit
   error=target.miss
   sea.update(stage,t,age)
 }
 signalsAt(sceneId,sceneId>=2?2:stage,a,h,t,ready,error,courierLight.state,age,elapsed);
 m.U.focus.value=focus;m.U.time.value=t;dust(t,az,pitch)
 const hide=!(sceneId===1&&stage===2)
 if(next.hidden!==hide)next.hidden=hide
 if(prior.hidden!==!sceneId)prior.hidden=!sceneId
 const text=hosted?'翻开书本':'合上镜界'
 if(next.textContent!==text)next.textContent=text
 if(hosted){
   if($('folio').hidden!==(stage===2))$('folio').hidden=stage===2
   const locked=!!swing||wave.phase!=='idle'
   if(next.disabled!==locked)next.disabled=locked
 }
 if(paint)draw()
}
function draw(){
 render(viewKey)
}
function hint(show){
 guide.hidden=!show;$('help').setAttribute('aria-expanded',String(show))
 guide.textContent=sceneId===3?'点任一侧相邻的亮环，另一位会镜像跟随。缺口会让一位留步。让两位同时站到拱门下。':sceneId===4?'上下左右滑动星盘，明珠会一直滚到挡边。停在金、青两枚星印上，中央的锁就会打开。':sceneId===2?'横轮转桥，竖轮升降。点亮环让提灯使过桥。水能托起浮台，日轮能开门。':stage===2?'镜海已经抵达书庭。可拖动环视，或回到上一步。':!sceneId?'横拖拱顶金轮，竖拖阶端金轮。让倒影的尖晶与远岸金环相接。':'拖动四向观星仪，让水帘末端的青色水滴落入金环中心。'
}
function start(id=0,step=0,keepWave=false){
 resume()
 courierLight.reset();interrupted=false;clearPassage(keepWave);pointers.clear();sceneId=id;stage=step;age=0;zoom=1;focus=0;swing=null
 action='';ferry.reset()
 preview=-1
 rooms.forEach(r=>r.root.visible=false)
 cue.hidden=undo.hidden=id<3
 if(id>=3){
   const i=id-3
   rooms[i]??=room(scene,m,id===3)
   rooms[i].root.visible=true
   road().reset()
 }
 if(id===2)prepareQuay(true)
 a=-.09;h=.54;az=id===2?0:id?.065:.08;pitch=id===2?.66:id?.4:.55
 if(id>=3){az=0;pitch=id===3?.87:1.05}
 if(step===1){[az,pitch]=bearing(0);age=2}
 if(step===2){[az,pitch]=bearing(1);swing=[az,pitch,zoom]}
 ending=false;skipped=false;$('end').hidden=true;hud.hidden=false;hint(false)
 update()
}
function finish(skip){
 settle();clearPassage();$("dawn").hidden=true;pointers.clear();ending=true;skipped=skip;hud.hidden=true
 $('result').textContent=skip?'已离开探索 · 未记录学习进度':(hosted?'书已归庭':'提灯使已抵达书庭 · 讲义尚未开放')
 $('close').textContent=hosted?'回到书庭':parent===window?'回到场景':'退出'
 $('end').hidden=false;emit('end',{skipped:skip})
}
// The shortcut never changes the puzzle. Closing the last book keeps
// the courtyard and optional replay available until explicit departure.
async function readBook(){
 if(reading||ending||pointers.size||wave.phase!=='idle'||passage.pending||swing||motor.active)return
 reading=true;hint(false)
 const back=()=>{reading=false;last=0;wake()}
 try{
  if(!reader){
   const {makeReader}=await import('../midnight/src/reader.mjs?v=9')
   reader=makeReader({slot:'09',name:'第九课',onClose(done){
    back()
    if(done&&sceneId===1&&stage===2)finish(false)
   }})
  }
  reader.open(true)
 }catch{
  back()
  guide.textContent='书页未能打开，点书签重试。';guide.hidden=false
 }
}
function advance(auto=false){
 if(ending||pointers.size||!ready)return
 if(!sceneId&&(!joint(a,h).fit||courierLight.state.phase!=='arrived'))return
 if(sceneId===2&&!ferry.snapshot().arrived)return
 if(sceneId===1&&stage<2&&!parallax(stage,az,pitch).fit)return
 clearPassage(auto)
 if(!sceneId){
   start(1,0,auto)
 }
 else if(sceneId===2||sceneId===3)start(sceneId+1,0,auto)
 else if(sceneId===4){
   start(1,2,auto)
 }
 else if(stage===1)start(2,0,auto)
 else if(stage===2){if(hosted)readBook();else finish(false)}
 else {
   pointers.clear();stage++;age=0;hint(false)

   update()
 }
 if(auto)wave.reveal(performance.now())
}
if(hosted){
 document.body.classList.add('on-rail')
 $('skip').hidden=true
 $('folio').onclick=readBook
 $('folio').hidden=false
}
$('again').onclick=()=>start()
$('close').onclick=()=>{if(parent!==window)emit('exit',{skipped});ending=false;resume();$('end').hidden=true;hud.hidden=false}
$('skip').onclick=()=>finish(true)
$('reset').onclick=()=>start(sceneId)
$('help').onclick=()=>hint(guide.hidden)
prior.onclick=()=>{
 if(stage===2)start(4)
 else if(sceneId>=3)start(sceneId-1)
 else if(sceneId===2)start(1,1)
 else if(stage)start(1)
 else start()
}
next.onclick=()=>{if(sceneId===1&&stage===2)advance()}
const pointers=new Map()
let action='',dist=0,drag=null
const sep=()=>{const [u,v]=pointers.values();return Math.hypot(u.x-v.x,u.y-v.y)}
function mapsForQA(){return [0,1].map(i=>Array.from({length:15},(_,j)=>project(point(j,i))))}
function choose(x,y){
 if(sceneId>=3)return road().movingPiece()?'':'path'
 if(stage===2)return 'orbit'
 const hit=levers.find(p=>p&&Math.hypot(x-p.left,y-p.top)<=p.r)
 if(hit)return hit.key
 if(sceneId===2){
   const q=ferry.snapshot()
   const candidate=q.sites.map((p,i)=>{
     const [u,v]=project(p)
     return {i,d:Math.hypot(u-x,v-y)}
   }).sort((a,b)=>a.d-b.d)[0]
   if(candidate.d<Math.max(29,1.39*W/span))return 'go'+candidate.i
 }
 return !sceneId&&y>H*.72?'orbit':''
}
canvas.onpointerdown=e=>{
 if(reading||ending||wave.phase==='reveal')return
 interrupted=false;clearPassage(false,true);$('dawn').hidden=true
 if(swing&&stage===2){focus=1;swing=null;az=.34;pitch=.61;zoom=1}
 const {pointerId:id,clientX:x,clientY:y}=e
 canvas.setPointerCapture(id);pointers.set(id,{x,y})
 if(pointers.size>1){
   settle()
   action='pinch';dist=sep()
 }else{
   action=choose(x,y)
   const q=ferry.frame()
   drag={x,y,turn:q.aim,high:q.high,a,h,az,pitch,lock:null}
   // Continue a rapid second stroke relative to the first stroke's intent.
   const aim=motor.axes.get(action)
   if(aim){
    if(action==='mirror')drag.a=aim.x
    if(action==='rise')drag.h=aim.y
    if(action==='lens'){drag.az=aim.x;drag.pitch=aim.y}
   }
   if(action==='mirror'&&joint(drag.a,drag.h).plan<.01||
      action==='rise'&&drag.h===socket[1]||
      action==='lens'&&parallax(stage,drag.az,drag.pitch).miss<1e-6)drag.lock=1
 }
 hint(false)
}
// Raw touch position is independent from the animated mechanism. Do not feed
// a snapped position back into the next delta or it will trap the finger.
function pull(x,y){
 const dx=x-drag.x,dy=y-drag.y,short=Math.min(W,H),key=action
 if(key==='path'){
   const distance=Math.hypot(dx,dy)
   const threshold=Math.max(17,Math.min(31,short*.058))
   const a=direction(dx*(sceneId===3&&drag.x>W*.5?-1:1),dy)
   if(distance<threshold*.68)preview=-1
   if(distance>=threshold){
    const diagonal=Math.min(Math.abs(dx),Math.abs(dy))/Math.max(Math.abs(dx),Math.abs(dy))
    if(preview<0||a===preview||diagonal<.76)preview=a
    drag.moved=true
   }
   return
 }
 const offset=key==='lens'?Math.hypot(dx,dy):key==='rise'||key==='lift'?Math.abs(dy):Math.abs(dx)
 if(!drag.moved&&offset<3)return
 drag.moved=true
 if(key==='turn'||key==='lift'){
   const turn=key==='turn'
   if(!turn&&ferry.frame().water<1)return
   const raw=turn?drag.turn+dx/(short*.182):clamp(drag.high-dy/(short*.138))
   const lock=turn?captureTurn(raw,drag.lock):captureLift(raw,drag.lock)
   const delta=raw-lock
   const aim=lock==null?raw:lock+delta*tension(Math.abs(delta),turn?.46:.53)
   const accepted=turn?ferry.turn(aim,false):ferry.lift(aim,true)
   if(accepted&&lock!==drag.lock){
     latched=lock==null?'':key;pulse=lock==null?0:.27;drag.lock=lock
   }
   return
 }
 if(!['mirror','rise','lens'].includes(key))return
 const lens=key==='lens',held=drag.lock!=null
 const u=lens?swivel(stage,drag.az-dx*2.85/short):key==='mirror'?clamp(drag.a-dx*span/W*.114,-.78,.03):drag.a
 const v=lens?clamp(drag.pitch+dy*1.98/short,.17,stage?.89:.55):key==='rise'?clamp(drag.h-dy*span/(W*Math.cos(pitch)),.1,3.65):drag.h
 const [U,V]=lens?catchLens(stage,u,v,held):seat(u,v,key,held)
 const caught=lens?parallax(stage,U,V).miss<1e-6:key==='rise'?V===socket[1]:joint(U,V).plan<.01
 const from=lens?az:a,high=lens?pitch:h
 if(caught){
   const strain=lens?tension(parallax(stage,u,v).miss,1.115):
     key==='rise'?tension(Math.abs(v-V),1.04):tension(joint(u,v).plan,1.58)
   if(!held||strain||drag.strain){
     motor.aim(key,from,high,U+(u-U)*strain,V+(v-V)*strain,strain?'strain':'seat')
   }
   drag.lock=1;drag.anchorX=U;drag.anchorY=V;drag.strain=strain
 }else{
   drag.lock=null;drag.strain=0;latched='';pulse=0
   motor.aim(key,from,high,u,v,held?'escape':'follow')
 }
}
canvas.onpointermove=e=>{
 const id=e.pointerId,old=pointers.get(id);if(!old)return
 const x=e.clientX,y=e.clientY,dx=(x-old.x)*span/W,dy=(y-old.y)*span/W
 pointers.set(id,{x,y})
 if(action==='pinch'&&pointers.size===2){let d=sep();zoom=clamp(zoom*d/Math.max(1,dist),.82,stage===2?1.32:1.09);dist=d}
 pull(x,y)
 if(action==='orbit'){
   az=clamp(az-dx*.119,sceneId?-.94:-.44,sceneId?.94:.26)
   pitch=clamp(pitch+dy*.113,sceneId?.17:.33,sceneId?.89:.7)
 }
}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
 const lastPoint=pointers.get(e.pointerId)
 if(!lastPoint)return
 if(e.type==='pointerup'&&pointers.size===1&&(e.clientX!==lastPoint.x||e.clientY!==lastPoint.y)){
   pull(e.clientX,e.clientY)
 }
 pointers.delete(e.pointerId)
 if(e.type!=='pointerup'){interrupted=sceneId<3;settle();clearPassage();wake()}
 if(pointers.size)return
 dirty=true
 if(e.type==='pointerup'){
   if(drag.strain&&drag.lock){
     motor.aim(action,action==='lens'?az:a,action==='lens'?pitch:h,drag.anchorX,drag.anchorY,'seat')
   }
   if(action==='path'&&sceneId>=3){
     if(preview>=0)step(preview)
     else if(!drag.moved&&sceneId===3){
       const {cells}=road().state()
       let best=Infinity,dir=-1
       for(let d=0;d<4;d++){
        trace(true,cells,0,d).forEach((n,i)=>{
         if(n===cells[i])return
         const [x,y]=project(point(n,i)),r=Math.hypot(x-e.clientX,y-e.clientY)
         if(r<best){best=r;dir=d}
        })
       }
       if(best<Math.max(25,.86*W/span))step(dir)
     }
     preview=-1
   }
   if(sceneId===2){
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y
     if(action==='turn')ferry.turn(drag.lock??detent(drag.turn,dx/(Math.min(W,H)*.182)))
     if(action==='lift'){
       if(ferry.frame().water<1){if(dy< -15)ferry.lift(true)}
       else ferry.lift(drag.lock??(drag.high-dy/(Math.min(W,H)*.138)>.5))
     }
     if(action.startsWith('go')&&Math.hypot(dx,dy)<16)ferry.go(Number(action.slice(2)))
   }
 }
 action=''
}
function settle(){
 preview=-1
 if(action==='turn')ferry.turn(drag.turn)
 if(action==='lift')ferry.lift(drag.high)
 if(action==='mirror')a=drag.a
 if(action==='rise')h=drag.h
 if(action==='lens'){az=drag.az;pitch=drag.pitch}
 motor.axes.clear();latched='';pulse=0
 action=''
}
window.addEventListener('resize',resize)
function blocked(){return motor.active||paused||interrupted||pointers.size>0||wave.phase==='reveal'}
window.addEventListener('focus',()=>{paused=false;dirty=true})
window.addEventListener('blur',()=>{paused=true;settle();pointers.clear();clearPassage();dirty=true})
window.addEventListener('visibilitychange',()=>{if(document.hidden){settle();pointers.clear();clearPassage()}dirty=true})
window.addEventListener('keydown',e=>{
 if(reading||ending||wave.phase==='reveal')return
 if(e.key==='F2'){panel.toggle();wake();return}
 if(e.key==='Escape'){hint(false);return}
 if(pointers.size)return
 if(e.key.startsWith('Arrow')){interrupted=false;clearPassage()}
 const d=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0,v=e.key==='ArrowUp'?1:e.key==='ArrowDown'?-1:0
 if(sceneId>=3){
   if(d||v){e.preventDefault();step(direction(d,-v))}
 }else if(sceneId===2){
   const s=ferry.snapshot()
   if(d)ferry.turn(s.aim+d)
   if(v)ferry.lift(v>0)
   if(e.key===' '&&document.activeElement.tagName!=='BUTTON'){interrupted=false;ferry.go(s.next)}
 }else if(sceneId){az=stage===2?clamp(az-d*.044,-.94,.94):swivel(stage,az-d*.044);pitch=clamp(pitch-v*.043,.17,stage?.89:.55)}
 else{a=clamp(a-d*.03,-.78,.03);h=clamp(h+v*.13,.1,3.65)}
 if(sceneId===1&&stage<2&&(d||v)&&parallax(stage,az,pitch).fit)[az,pitch]=bearing(stage)
 if(e.key==='Enter'&&sceneId===1&&stage===2&&document.activeElement.tagName!=='BUTTON')advance()
})
let last=0,suspended=false
function resume(){
 if(suspended){
   suspended=false;last=0;dirty=true
   requestAnimationFrame(animate)
 }
}
const samples=[]
function wake(){if(!reading&&!ending&&!document.hidden&&!unavailable)resume();dirty=true;activeUntil=performance.now()+3300}
for(const evt of ['pointerdown','pointermove','pointerup','keydown','click','resize','visibilitychange'])window.addEventListener(evt,e=>{if(evt!=='pointermove'||pointers.size)wake()})
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();failed()})
canvas.addEventListener('webglcontextrestored',()=>location.reload())
reduced.addEventListener?.('change',wake)
window.addEventListener('pageshow',wake)
window.addEventListener('focus',wake)
function animate(now){
 if(reading||document.hidden||ending||unavailable){suspended=true;panel.status('暂停');return}
 wave.tick(performance.now())
 const moving=rest.active||sceneId===1&&stage<2&&ready&&!blocked()||(sceneId>=3&&road().moving())||motor.active||pulse>0||courierLight.state.phase==='approach'&&!sceneId&&!blocked()||sceneId===2&&ferry.moving()
 if(reduced.matches&&!moving&&courierLight.state.phase!=='moving'&&!dirty&&!swing&&!passage.pending&&wave.phase==='idle'&&age>1){suspended=true;panel.status('静止');return}
 requestAnimationFrame(animate)
 // Only a genuinely unattended scene may coast. Automatic puzzle motion,
 // waves, follow-through and all gestures run on the display's rAF cadence.
 const busy=!!(dirty||pointers.size||moving||swing||courierLight.state.phase==='moving'||
   passage.pending||wave.phase!=='idle'||now<activeUntil||age<4)
 if(!busy&&now-last<72)return
 dirty=false
 const dt=last?now-last:0;last=now
 if(qa&&dt>0){samples.push(dt);if(samples.length>1800)samples.shift()}
 if(previousBusy&&busy){
   const nextQuality=density.sample(dt)/baseDensity
   if(quality!==nextQuality){
     quality=nextQuality
     renderer.setPixelRatio(baseDensity*quality)
     viewWidth=undefined
     render.invalidate?.()
   }
 }
 previousBusy=busy
 age+=Math.min(.22,dt/1000)
 if(swing&&stage===2){
   const f=reduced.matches?1:clamp((age-.1)/1.72)
   focus=f*f*(3-2*f)
   az=swing[0]*(1-focus)+.34*focus;pitch=swing[1]*(1-focus)+.61*focus
   zoom=swing[2]*(1-focus)+focus
   if(f===1)swing=null
 }
 if(!reduced.matches)t+=Math.min(.12,dt/1000)
 update(dt/1000,false)
 const key=sceneId>=3?'home'+sceneId:sceneId===0?'bridge':sceneId===2?'harbor':stage<2?'canal'+stage:null
 // Submit the endpoint before starting a dwell, then keep it on screen
 // through independent animation callbacks. A pending spread may switch
 // scenes, so it uses the single draw below rather than submitting twice.
 const spreading=passage.pending
 if(!spreading)draw()
 const eligible=key!==null&&ready&&!blocked()&&(sceneId!==0||courierLight.state.phase==='arrived')
 contact=!eligible?null:sceneId<2?signalsAt.contact(sceneId):
   {aligned:sceneId===2?quay.contact():rooms[sceneId-3].contact()}
 const nowDrawn=performance.now()
 const settled=rest.observe(!!contact?.aligned,nowDrawn)
 const outcome=passage.tick(key,settled,blocked(),nowDrawn)
 const feedback=$('feedback')
 if(feedback.hidden!==(outcome!=='pending'))feedback.hidden=outcome!=='pending'
 if(outcome==='pending'){
   if(wave.phase==='idle'){
     const [x,y]=project(sceneId>=3?(sceneId===3?[0,.045,-3.64]:[0,.085,0]):sceneId===2?ferry.snapshot().pos:sceneId?pools[stage+1]:courierLight.state.pos)
     wave.begin(W,H,x,y)
   }
   const label=sceneId===3?'双影合璧':sceneId===4?'星海归庭':sceneId===0?'镜阶相接':sceneId===2?'提灯渡海':stage===0?'水流归位':'镜海相通'
   if(feedback.textContent!==label)feedback.textContent=label
 }
 if(outcome==='advance')advance(true)
 else{
   if(outcome==='idle'&&wave.phase==='spread')wave.cancel()
   if(spreading)draw()
   if(sceneId===1&&stage<2&&!pointers.size&&!quay)prepareQuay()
 }
 panel.frame(now,busy)
}
resize();start();firstFrame=performance.now()
if(hosted&&location.hash==='#through')$('dawn').hidden=true
else breakDial($('dawn'),reduced.matches)
if(hosted){
 document.body.dataset.ready='true'
 emit('painted')
 addEventListener('pagehide',e=>{
  if(e.persisted)return
  ending=true;unavailable=true
  renderer.dispose();renderer.forceContextLoss()
 },{once:true})
}
requestAnimationFrame(animate)
if(qa)window.mirrorQA=()=>({firstFrame,W,H,span,age,contact,dwellFrames:rest.frames,levers,action,lock:action?drag?.lock:null,snap:motor.key,motion:[...motor.axes.values()],latched,pulse,road:sceneId>=3?{...road().state(),preview,targets:sceneId===3?mapsForQA():[]}:null,travel:sceneId===2?{...ferry.snapshot(),targets:ferry.snapshot().sites.map(project)}:null,pointers:pointers.size,quality,focus,sceneId,stage,a,h,az,pitch,zoom,ready,ending,skipped,light:courierLight.state,blocked:blocked(),autoPending:passage.pending,wavePhase:wave.phase,joint:joint(a,h),gaps:[0,1].map(i=>parallax(i,az,pitch)),loc:[foot(h),socket,...lips,...pools,...tips].map(project),draw:{...renderer.info.render},memory:{...renderer.info.memory},samples:[...samples]})
emit('ready')
}
