// Pointer arbitration lives on the canvas. Only a short, stationary,
// single-pointer release can pick; orbit/pinch retain their original handlers.
import * as T from './phase1/vendor/three.module.js';
const V=T.Vector3,ray=new T.Raycaster(),dir=new V(),v=new V();
const _point=new V(),normal=new V();
export function boarding({camera,scene,canvas,rides,journey,interactions,board,look,change,leave,resume,pocketHit=()=>false,readPocket=()=>false}){
 let pin=null;
 const touches=new Map(),listeners=[],touch=matchMedia('(pointer:coarse)').matches;
 const on=(obj,k,fn)=>{obj.addEventListener(k,fn,{capture:true,passive:false});listeners.push(()=>obj.removeEventListener(k,fn,{capture:true}))};
 const targets=()=>[...(!journey.data().diving?rides.lines.flatMap(l=>l.targets):[]),...interactions.targets()];
 function project(o,rect,occlusion=false){
   const {point,radius}=o;
   v.copy(point).project(camera);const d=point.distanceTo(camera.position);
   const x=rect.left+(v.x+1)*rect.width/2,y=rect.top+(1-v.y)*rect.height/2;
   const r=radius*rect.height*camera.projectionMatrix.elements[5]/(2*Math.max(.01,d));
   const margin=o.id==='reef'?r:0;
   let visible=v.z<1&&v.z>-1&&x>=rect.left-margin&&y>=rect.top-margin&&x<rect.left+rect.width+margin&&y<rect.top+rect.height+margin;
   if(o.shoal)visible=visible&&o.exposed();
   if(visible&&!o.underwater&&!o.shoal){
     // Analytic sphere rejection prevents clicks through the far side.
     dir.copy(point).sub(camera.position).normalize();
     _point.copy(camera.position).addScaledVector(dir,T.MathUtils.clamp(-camera.position.dot(dir),0,d));
     visible=_point.lengthSq()>9.88**2;
   }
   if(visible&&occlusion){
     // Nearer opaque architecture takes precedence. Only raycast on tap.
     const blockers=[];
     scene.traverseVisible(obj=>{
       if(!obj.isMesh||obj.isInstancedMesh||obj.material?.transparent||obj===o.object||obj.parent===o.object)return;
       blockers.push(obj);
     });
     ray.set(camera.position,dir.copy(point).sub(camera.position).normalize());
     ray.near=camera.near;ray.far=Math.max(0,d-(o.airmail ? .035 : 1.3*radius));
     if(ray.far>ray.near)visible=!ray.intersectObjects(blockers,false).length;
   }
   return {id:o.id,mode:o.mode||'local',x,y,visible,r};
 }
 // Only the bell shares this deep-water pass. Test the actual tapped ray,
 // not the off-screen centre, against the nearest opaque surface. The
 // salvage mesh also contains distant shells; exclude those in local space.
 function nearestOpaque(x,y,rect){
   ray.setFromCamera({x:2*(x-rect.left)/rect.width-1,y:1-2*(y-rect.top)/rect.height},camera);
   ray.near=camera.near;ray.far=camera.far;
   const opaque=[];
   scene.traverseVisible(obj=>{
     if(obj.isMesh&&!obj.isInstancedMesh&&!obj.material?.transparent)opaque.push(obj);
   });
   return ray.intersectObjects(opaque,false)[0];
 }
 function hitsBell(x,y,rect,shoal){
   const hit=nearestOpaque(x,y,rect);
   if(shoal)return hit?.object===shoal;
   if(hit?.object.name!=='潮下 · 采珠潜水钟与扇贝')return false;
   const p=hit.object.worldToLocal(hit.point);
   return Math.hypot(p.x-.59,p.z-.31)<.176&&p.y> -1.674;
 }
 function pick(x,y){
   const rect=canvas.getBoundingClientRect(),near=[];
   for(const o of targets()){
     if(o.id==='reef'){
       if(o.shoal){
         const p=project(o,rect);
         if(!p.visible||p.r<3||Math.hypot(p.x-x,p.y-y)>p.r*1.35+2||!hitsBell(x,y,rect,o.shoal))continue;
       }else if(!hitsBell(x,y,rect))return;
       if(o.activate()!==false)resume(o.id);
       return;
     }
     const t=project(o,rect);
     if(!t.visible)continue;
     const d=Math.hypot(x-t.x,y-t.y),limit=Math.max(touch?17:10,Math.min(58,t.r*1.15+4));
     // Match a moving envelope, not a large circular hit zone over the clock.
     if(o.airmail&&Math.abs(y-t.y)>Math.max(touch?14:8,t.r*.8+3))continue;
     if(d<=limit&&(o.mode||t.r>=1.5))near.push({o,score:d/limit});
   }
   // A passing airship can share the postbox's screen-space radius.
   // Only prefer the mailbox when the actual foremost solid surface is
   // its lacquered box, not when the tap lands on an airship in front.
   const mail=near.find(({o})=>o.id==='skymail')?.o;
   if(mail&&near.some(({o})=>o.mode==='air')){
     const hit=nearestOpaque(x,y,rect);
     if(hit?.object.parent?.name==='云上授时港'){
       const local=hit.object.parent.worldToLocal(hit.point);
       if(local.x>=.344&&local.x<=.482&&local.y>=.009&&local.y<=.222&&local.z>=.394&&local.z<=.509){
         if(mail.activate()!==false)resume(mail.id);
         return;
       }
     }
   }
   for(const {o} of near.sort((a,b)=>a.score-b.score)){
     if(!project(o,rect,true).visible)continue;
     if(o.mode)board(o.id);
     else{if(o.activate()!==false)resume(o.id);}
     return;
   }
 }
 const eat=e=>{e.preventDefault();e.stopImmediatePropagation()};
 function catchMail(x,y){
   if(journey.data().diving||journey.data().sky)return null;
   const line=rides.lines.find(l=>l.course);if(!line)return null;
   const rect=canvas.getBoundingClientRect();
   let hit=null,closest=Infinity;
   for(const target of line.targets){
     const p=project(target,rect);
     if(!p.visible)continue;
     const dx=x-p.x,dy=y-p.y,rr=Math.max(touch?12:7,p.r*1.35);
     if(Math.abs(dy)>Math.max(touch?10:6,p.r*.88)||Math.abs(dx)>rr)continue;
     const d=dx*dx+dy*dy;
     if(d<closest&&project(target,rect,true).visible){hit=target;closest=d;}
   }
   return hit;
 }
 const down=e=>{
   if(e.button!==0)return;
   for(const p of touches.values())p.cancelled=true;
   touches.set(e.pointerId,{pocket:!touches.size&&!!rides.current&&pocketHit(e.clientX,e.clientY),ride:pin?.pointerId===e.pointerId?pin.target:(!touches.size&&!rides.current?catchMail(e.clientX,e.clientY):null),x:e.clientX,y:e.clientY,ox:e.clientX,oy:e.clientY,stamp:e.timeStamp,cancelled:touches.size>0});
   pin=null;
   if(rides.current){eat(e);canvas.setPointerCapture(e.pointerId)}
 };
 const move=e=>{
   if(rides.current)eat(e);
   const p=touches.get(e.pointerId);if(!p)return;
   if(Math.hypot(e.clientX-p.ox,e.clientY-p.oy)>(touch?8:5))p.cancelled=true;
   if(rides.current&&touches.size===1)look(e.clientX-p.x,e.clientY-p.y);
   p.x=e.clientX;p.y=e.clientY;
 };
 function end(e){
   const p=touches.get(e.pointerId);touches.delete(e.pointerId);
   if(rides.current){
    eat(e);
    if(p?.pocket&&!p.cancelled&&e.type==='pointerup'&&e.timeStamp-p.stamp<=480&&
      Math.hypot(e.clientX-p.ox,e.clientY-p.oy)<=(touch?8:5)&&pocketHit(e.clientX,e.clientY))readPocket();
    return;
   }
   if(!p||e.type!=='pointerup'||p.cancelled||e.timeStamp-p.stamp>480)return;
   if(Math.hypot(e.clientX-p.ox,e.clientY-p.oy)>(touch?8:5))return;
   // Let the original camera release capture before taking over.
   queueMicrotask(()=>{if(!rides.current){if(p.ride)board(p.ride.id);else pick(p.ox,p.oy);}});
 }
 // Journey's own dive / sky handlers stop events at the canvas. Observe
 // releases first, at the viewport, without suppressing the orbit controls.
 const route=(name,fn)=>on(canvas.parentElement||canvas,name,e=>{if(e.target===canvas)fn(e)});
 route('pointerdown',down);route('pointermove',move);
 for(const name of ['pointerup','pointercancel','lostpointercapture'])route(name,end);
 route('wheel',e=>{if(rides.current)eat(e)});
 on(window,'keydown',e=>{
   if(!rides.current||document.querySelector('dialog[data-lesson07-reader][open]')||document.body.hasAttribute('data-onward'))return;
   if(e.key==='Escape'){leave();eat(e);}
   else if(e.key==='Enter'&&e.target===canvas&&readPocket())eat(e);
   else if(/^[123]$/.test(e.key)){change(Number(e.key)-1);eat(e);}
   else if(e.key.startsWith('Arrow')){look(e.key==='ArrowLeft'?-34:e.key==='ArrowRight'?34:0,e.key==='ArrowUp'?-26:e.key==='ArrowDown'?26:0);eat(e);}
 });
 return {pin:(pointerId,target)=>{pin={pointerId,target}},locate:(o,check)=>project(o,canvas.getBoundingClientRect(),check),cancel:()=>{pin=null;touches.clear();},dispose:()=>listeners.forEach(f=>f()),collect(check=false){
  const rect=canvas.getBoundingClientRect();return targets().map(t=>project(t,rect,check));
 }};
}
