// Second-stage station extension. Inactive unless the arrival preview requests it.
import * as T from '../preflight/package/build/three.module.js';
export const STATION = Object.freeze({
  cabinX: -33.35, floorY: 0, doorX: -31.68, doorHalfWidth: .81,
  platformNear: -31.65, plazaEdge: -12,
  spawn: Object.freeze({ x: -33.24, y: .93, z: 0 }),
});
export function makeStation(scene, R, world) {
  const group = new T.Group();
  group.name='Midnight terminus'; scene.add(group);
  const body = new T.Group(), cabin = new T.Group(); group.add(body,cabin);
  const unit = new T.BoxGeometry(1,1,1);
  const stone = new T.MeshStandardMaterial({color:0x475064,roughness:.82});
  const edge = new T.MeshStandardMaterial({color:0x786b65,roughness:.67});
  const iron = new T.MeshStandardMaterial({color:0x2f364b,roughness:.59,metalness:.27});
  const glass = new T.MeshStandardMaterial({color:0x7285a9,roughness:.22,transparent:true,opacity:.14,depthWrite:false});
  const curtain = new T.MeshStandardMaterial({color:0x693744,roughness:.9});
  const wood = new T.MeshStandardMaterial({color:0x6b4438,roughness:.76});
  const enamel = new T.MeshStandardMaterial({color:0x253f46,roughness:.66,metalness:.18});
  const light = new T.MeshBasicMaterial({color:0xffbe7d});
  function b(g,m,x,y,z,w,h,d,collide=false) {
    const o=new T.Mesh(unit,m); o.position.set(x,y,z); o.scale.set(w,h,d); g.add(o);
    if(collide) world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
    return o;
  }
  // Platform floor and thresholds are real physics geometry, not invisible shortcuts.
  const mid=(STATION.platformNear+STATION.plazaEdge)/2;
  b(body,stone,mid,-.37,0,STATION.plazaEdge-STATION.platformNear,.74,4.6,true);
  b(body,edge,-31.48,.012,0,.14,.024,4.5);
  for(const z of [-2.2,2.2]){
    b(body,iron,mid,.42,z,19.5,.85,.16,true);
    b(body,edge,mid,.877,z,19.5,.062,.24);
    for(const x of [-30,-25,-20,-15]) {
      b(body,stone,x,1.87,z,.245,3.74,.28,true);
      b(body,light,x,2.66,z-.12*Math.sign(z),.18,.42,.19);
    }
    b(body,iron,-26,3.72,z,10.6,.22,.49);
  }
  b(body,iron,-27.2,3.80,0,8.9,.19,4.85);
  // Rail viaduct seen from the carriage before the terminal hides the gorge.
  const c=STATION.cabinX;
  b(body,stone,c,-.87,-22.0,3.75,.67,48);
  for(const side of [-1,1])b(body,iron,c+side*.87,-.49,-22,.088,.09,48);
  for(let i=0;i<20;i++){
    const z=-45+i*2.38;
    b(body,edge,c,-.60,z,2.5,.11,.17);
    if(i%3===0)b(body,stone,c,-5.75,z,2.3,10.0,1.5);
  }
  b(cabin,wood,c,-.14,0,3.42,.28,7.2,true);
  b(cabin,wood,c,2.69,0,3.46,.19,7.2,true);
  b(cabin,enamel,c-1.70,1.32,0,.13,2.64,7.2,true);
  for(const z of [-3.57,3.57]) b(cabin,enamel,c,1.32,z,3.47,2.64,.13,true);
  // Leave a real aperture on the station-facing wall. An invisible safety hull
  // keeps the player inside even though the pane is a thin visual surface.
  const wz=1.78,ww=2.25;
  b(cabin,wood,STATION.doorX,.52,wz,.15,1.04,ww);
  b(cabin,wood,STATION.doorX,2.32,wz,.15,.64,ww);
  b(cabin,glass,STATION.doorX,1.52,wz,.022,.97,ww,true);
  for(const z of [wz-ww/2,wz+ww/2,wz]) b(cabin,wood,STATION.doorX-.075,1.54,z,.095,1.18,.055);
  const drapes=[];
  for(const side of [-1,1])for(let i=0;i<8;i++){
    const q=(i+.5)*ww/16;
    const fold=b(cabin,curtain,STATION.doorX-.139-.015*(i%2),1.54,wz+side*q,.075,1.09,.153);
    drapes.push({fold,side,q});
  }
  function setCurtain(t){for(const {fold,side,q} of drapes){fold.position.z=wz+side*(q*(1-.74*t)+ww*.37*t);fold.scale.z=.153*(1-.62*t);}}
  setCurtain(1);
  for(const side of [-1,1]){
    const from=STATION.doorHalfWidth,to=3.56;
    if(side<0)b(cabin,enamel,STATION.doorX,1.32,-(to+from)/2,.13,2.64,to-from,true);
    else b(cabin,enamel,STATION.doorX,1.32,(to+wz+ww/2)/2,.13,2.64,to-wz-ww/2,true);
    b(cabin,wood,c-.7,.36,side*2.24,1.65,.48,.65,true);
    b(cabin,light,c,2.565,side*2,1.35,.035,.12);
  }
  const doors=[-1,1].map(side=>b(cabin,wood,STATION.doorX,1.24,side*.402,.085,2.47,.804));
  const gate=world.createCollider(R.ColliderDesc.cuboid(.06,1.24,STATION.doorHalfWidth).setTranslation(STATION.doorX,1.24,0));
  let enabled=true;
  const bridge=b(body,edge,-31.665,-.065,0,.24,.13,1.56,true);
  function setDoor(t) {
    t=T.MathUtils.clamp(t,0,1);
    doors.forEach((o,i)=>{o.position.z=(i?1:-1)*(.402+.823*t);});
    if(enabled!== (t<.99)){enabled=t<.99;gate.setEnabled(enabled);}
    bridge.visible=t>.35;
  }
  setDoor(0);
  return {group,cabin,setDoor,setCurtain,setOffset(offset){cabin.position.z=offset;}};
}
