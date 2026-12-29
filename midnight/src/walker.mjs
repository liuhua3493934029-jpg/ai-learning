// Rapier owns contact state. Game owns the fixed timestep and updates environment before stepping.
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const toward=(a,b,d)=>a+clamp(b-a,-d,d);
const identity={x:0,y:0,z:0,w:1}, origin={x:0,y:0,z:0};
export const FIXED_DT=1/60;
export const FEET_OFFSET=.88;
export function makeWalker(R,world,{spawn={x:0,y:.93,z:0},failY=-12,spawnFacing=0}={}) {
 const body=world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(spawn.x,spawn.y,spawn.z));
 const collider=world.createCollider(R.ColliderDesc.capsule(.56,.32),body);
 const controller=world.createCharacterController(.025);
 controller.enableAutostep(.27,.19,false);
 controller.enableSnapToGround(.22);
 controller.setMaxSlopeClimbAngle(Math.PI*.225);
 controller.setMinSlopeSlideAngle(Math.PI*.27);
 const sphere=new R.Ball(.24);
 const checkpoints={current:{...spawn,up:1}};
 let up=1;
 // The capsule is symmetric about its centre. Reorient Rapier's contact,
 // snap and autostep tests and integrate velocity along the same local up.
 function setUp(sign,gravity=17.5){
  if(sign!==1&&sign!==-1)throw Error('invalid vertical frame');
  world.gravity={x:0,y:-sign*gravity,z:0};
  if(up===sign)return;
  up=sign;controller.setUp({x:0,y:up,z:0});
  ground=false;velX=velZ=velY=grace=buffer=0;
 }
 let velX=0, velY=0, velZ=0, ground=false, grace=0, buffer=0, facing=spawnFacing;
 let before={...spawn}, after={...spawn}, speed=0, resets=0, launched=false;
 const wanted={x:0,y:0,z:0};
 const excludeSensors=R.QueryFilterFlags.EXCLUDE_SENSORS;
 function move(input,yaw,dt=FIXED_DT,carry=null) {
  before={...body.translation()};
  launched=false;
  // A late tap at the wing edge may arrive after a full 83 ms catch-up
  // frame. Keep one short grace interval, consumed on launch in either up.
  grace=ground?.13:Math.max(0,grace-dt);
  buffer=input.jump?.15:Math.max(0,buffer-dt);
  let dx=(input.x||0)*up,dz=input.z||0;
  const magnitude=Math.hypot(dx,dz);
  const gain=magnitude>.10?Math.min(1,(magnitude-.10)/.90):0;
  const length=Math.max(magnitude,1e-6);
  const c=Math.cos(yaw),s=Math.sin(yaw);
  const limit=(input.run?4.9:2.75)*gain;
  const tx=(dx*c-dz*s)/length*limit,tz=(-dx*s-dz*c)/length*limit;
  const accel=ground?(gain?21:29):12;
  velX=toward(velX,tx,accel*dt);velZ=toward(velZ,tz,accel*dt);
  if(gain>.02) {
   const desired=Math.atan2(-tx,-tz); // Hero forward is -Z.
   const delta=Math.atan2(Math.sin(desired-facing),Math.cos(desired-facing));
   facing+=clamp(delta,-11*dt,11*dt);
  }
  if(buffer>0&&grace>0){velY=5.15;ground=false;buffer=grace=0;launched=true;}
  else velY=ground?-.55:Math.max(-20,velY+up*world.gravity.y*dt);
  wanted.x=velX*dt;wanted.y=up*velY*dt;wanted.z=velZ*dt;
  controller.computeColliderMovement(collider,wanted,excludeSensors);
  const actual=controller.computedMovement();
  const wasRising=velY>0;
  ground=!launched&&controller.computedGrounded();
  if((ground&&velY<0)||(wasRising&&up*(actual.y-wanted.y)<-.003))velY=0;
  speed=Math.hypot(actual.x,actual.z)/dt;
  if(ground&&carry){
   for(let i=0;i<controller.numComputedCollisions();i++){
    const hit=controller.computedCollision(i);
    if(hit.collider&&hit.normal1.y*up>.6){
     actual.y+=carry(hit.collider);
     break;
    }
   }
  }
  body.setNextKinematicTranslation({x:before.x+actual.x,y:before.y+actual.y,z:before.z+actual.z});
 }
 function finish(){
  after={...body.translation()};
  if(up===1?after.y<failY:after.y>20){reset();return true;}
  return false;
 }
 function reset(){
  const v=checkpoints.current;setUp(v.up);facing=v.facing??spawnFacing;
  body.setTranslation(v,true);body.setNextKinematicTranslation(v);
  before={...v};after={...v};velX=velY=velZ=grace=buffer=speed=0;ground=launched=false;resets++;
 }
 function pose(alpha=1){
  const p=clamp(alpha,0,1);
  return {x:before.x+(after.x-before.x)*p,y:before.y+(after.y-before.y)*p,z:before.z+(after.z-before.z)*p,
    up,facing,speed,grounded:ground,verticalSpeed:velY,launched,resets};
 }
 function sweep(pivot,dir,distance,radius=.24){
  const shape=radius===.24?sphere:new R.Ball(radius);
  const hit=world.castShape(pivot,identity,dir,shape,0,distance,true,excludeSensors,undefined,collider,body);
  return hit?.time_of_impact??null;
 }
 return {body,collider,move,finish,pose,sweep,reset,setUp,checkpoint(v){checkpoints.current={...v,up,facing};},
  dispose(){world.removeCharacterController(controller);world.removeRigidBody(body);}};
}

