// Tidepost's existing vermilion kiosk, not a floating map pin. The sign is
// a matte postcard screwed to a compact redwood lectern on its east side.
// Read the same lesson metadata as the paper reader; never infer completion
// from pointing at the card or opening an external site.
import * as T from './phase1/vendor/three.module.js';
import {build,mesh,basis,dispose} from './vertical/model.js';

const postalFrame=[1,36.9,10.17];
const W=1.375,H=.628, pitch=-.72;
const front=[.886,.661,.204];
const red=0xa3402e, brass=0xeab461, trim=0x763626;
const V=T.Vector3;

function postcard(meta){
 const plate=document.createElement('canvas');
 plate.width=704;plate.height=320;
 const ctx=plate.getContext('2d'),p=meta.shortLabel||String(meta.title||'').split(/[:：]/,1)[0];
 const m=String(p||'').trim()||String(meta.slot||'07'); // Reading title still comes from the metadata module.
 const serif='"Noto Serif SC","Songti SC",serif';
 const ink='#2b2625',vermilion='#8e342a',rust='#c08158';
 ctx.fillStyle='#efcf92';ctx.fillRect(0,0,704,320);
 ctx.fillStyle='#fff0c9';ctx.fillRect(9,9,686,302);
 ctx.strokeStyle=rust;ctx.lineWidth=4;ctx.strokeRect(22,22,660,276);
 ctx.strokeStyle='#b87545';ctx.lineWidth=2;ctx.strokeRect(29,29,646,262);
 // Airmail corners, but no arrows, cursor, spinner or screen-space marker.
 ctx.fillStyle=vermilion;ctx.fillRect(37,38,143,244);
 ctx.fillStyle='#fff4d7';ctx.font='bold 115px Georgia,serif';ctx.textAlign='center';ctx.textBaseline='middle';
 ctx.fillText(String(meta.slot||'07'),109,149,125);
 ctx.font='600 26px system-ui,sans-serif';ctx.fillText('LESSON',109,228,124);
 ctx.textAlign='left';ctx.fillStyle=vermilion;
 ctx.font='900 93px '+serif;ctx.fillText('第七课',202,100,441);
 ctx.beginPath();ctx.moveTo(211,143);ctx.lineTo(655,143);ctx.lineWidth=3;ctx.stroke();
 ctx.font='900 145px Georgia,serif';ctx.fillStyle=ink;ctx.fillText(m,199,211,463);
 for(let x=211,i=0;x<650;x+=23,i++){
  ctx.fillStyle=i%2?'#ac785b':'#cc9d68';ctx.fillRect(x,270,13,3);
 }
 const art=new T.CanvasTexture(plate);
 art.colorSpace=T.SRGBColorSpace;art.anisotropy=2;art.generateMipmaps=true;
 return art;
}
function closerToSegment(x,y,a,b){
 const dx=b.x-a.x,dy=b.y-a.y,n=dx*dx+dy*dy;
 const u=n?T.MathUtils.clamp(((x-a.x)*dx+(y-a.y)*dy)/n,0,1):0;
 return {x:a.x+u*dx,y:a.y+u*dy};
}
export function createCoursePost({scene,camera,canvas,meta,openCourse}){
 const group=new T.Group();
 group.name='潮汐邮局 · 第七课明信片';
 group.matrixAutoUpdate=false;group.matrix.copy(basis(postalFrame));
 const g=build(),{box}=g;
 const tilt=new T.Quaternion().setFromAxisAngle(new V(1,0,0),pitch);
 // Build support and moulding as one static batch; no new animated draws.
 for(const x of [front[0]-.372,front[0]+.372]){
  box(trim,x,.215,.112,.067,.438,.079);
  box(red,x,.035,.116,.142,.070,.201);
  box(brass,x,.302,.123,.074,.041,.089);
 }
 box(red,front[0],.416,.105,.926,.073,.107);
 box(trim,...front,W+.094,H+.089,.075,tilt);
 const pale=new V(0,0,.039).applyQuaternion(tilt).add(new V(...front));
 box(brass,...pale.toArray(),W+.037,H+.033,.015,tilt);
 const frame=mesh(g.flush());group.add(frame);
 const art=postcard(meta);
 const face=new T.Mesh(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({
  map:art,toneMapped:false,side:T.FrontSide
 }));
 face.name='邮局布纹相框 · 课程 07';
 const offset=new V(0,0,.051).applyQuaternion(tilt);
 face.position.copy(new V(...front).add(offset));face.quaternion.copy(tilt);group.add(face);
 scene.add(group);group.updateMatrixWorld(true);
 const worldFace=face.getWorldPosition(new V()),point=worldFace.clone(), normal=face.getWorldDirection(new V());
 const corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>face.localToWorld(new V(x*W*.5,y*H*.5,0)));
 const bounds=new T.Sphere(point,.93);
 const ray=new T.Raycaster(),ndc=new T.Vector2(),tmp=new V(),dir=new V(),frustum=new T.Frustum(),vp=new T.Matrix4();
 let available=true, disposed=false;
 function update({available:active=true}={}){
  available=!!active&&!disposed;
  const inFront=normal.dot(dir.copy(camera.position).sub(point))>.04;
  const d=dir.length();dir.normalize();
  const end=Math.max(0,Math.min(d,camera.position.dot(dir)));
  const onNearSide=tmp.copy(camera.position).addScaledVector(dir,-end).lengthSq()>9.88**2;
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  frustum.setFromProjectionMatrix(vp);
  group.visible=available&&inFront&&onNearSide&&frustum.intersectsSphere(bounds);
 }
 function projectBounds(rect=canvas.getBoundingClientRect()){
  if(!group.visible)return null;
  const p=corners.map(v=>{
   tmp.copy(v).project(camera);
   return {x:rect.left+(tmp.x+1)*rect.width*.5,y:rect.top+(1-tmp.y)*rect.height*.5,z:tmp.z};
  });
  if(p.every(v=>v.z<-1||v.z>1))return null;
  const left=Math.min(...p.map(v=>v.x)),right=Math.max(...p.map(v=>v.x)),top=Math.min(...p.map(v=>v.y)),bottom=Math.max(...p.map(v=>v.y));
  if(right<=rect.left||left>=rect.right||bottom<=rect.top||top>=rect.bottom)return null;
  return {left,top,right,bottom,polygon:p};
 }
 function cast(x,y,r){
  ndc.set(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height);
  ray.setFromCamera(ndc,camera);ray.near=camera.near;ray.far=camera.far;
  const hit=ray.intersectObject(face,false)[0];
  if(!hit)return false;
  const blocks=[];
  // Respect the physical sign, including a roof that intervenes. Art
  // effects and the sign's own frame never make a larger opaque hit zone.
  scene.traverseVisible(obj=>{
   if(obj.isMesh&&obj!==face&&obj!==frame&&!obj.isInstancedMesh&&!obj.material?.transparent)blocks.push(obj);
  });
  ray.far=hit.distance-.004;
  return ray.far>ray.near&&!ray.intersectObjects(blocks,false).length;
 }
 function hits(x,y,r=canvas.getBoundingClientRect(),{padding=0}={}){
  const a=projectBounds(r);if(!a||!available)return false;
  const pad=Math.min(8,Math.max(0,padding));
  if(x<a.left-pad||x>a.right+pad||y<a.top-pad||y>a.bottom+pad)return false;
  if(cast(x,y,r))return true;
  if(!pad)return false;
  let best=null,d=Infinity;
  for(let i=0;i<4;i++){
   const q=closerToSegment(x,y,a.polygon[i],a.polygon[(i+1)%4]),distance=Math.hypot(x-q.x,y-q.y);
   if(distance<d){d=distance;best=q;}
  }
  // Do not tunnel through occluding architecture or pad into a hidden side.
  if(!best||d>pad||d<.001)return false;
  const cx=a.polygon.reduce((n,p)=>n+p.x,0)/4,cy=a.polygon.reduce((n,p)=>n+p.y,0)/4;
  return cast(best.x+.055*(cx-best.x),best.y+.055*(cy-best.y),r);
 }
 const slot={id:'lesson07-course',point,label:'潮汐邮局 · 第七课',radius:W*.54,object:group,
  activate:()=>group.visible&&available&&!disposed&&openCourse(meta)!==false,projectBounds,hits};
 return {
  target:slot,targets:()=>group.visible&&available?[slot]:[],update,
  dispose(){if(disposed)return;disposed=true;group.visible=false;dispose(group);art.dispose();}
 };
}

