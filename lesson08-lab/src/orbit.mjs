// Renderer-independent third-person orbit. sweep(pivot, direction, distance, radius)
// returns the world distance to first contact (or null); body filtering lives in the adapter.
const TAU = Math.PI * 2;
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const damp = (a, b, rate, seconds) => b + (a-b)*Math.exp(-rate*seconds);
export function makeOrbit({yaw=0,pitch=.24,distance=4.25,min=1.8,max=7.5,radius=.24}={}) {
 let targetYaw=yaw, targetPitch=pitch, targetDistance=distance, safeDistance=distance;
 let pivot=null;
 const position = {x:0,y:0,z:0}, direction = {x:0,y:0,z:1};
 function aim({lookX=0,lookY=0,zoom=0}={}) {
  targetYaw=(targetYaw-lookX*.006)%TAU;
  // Drag upwards to look upwards, consistent with the Lesson 7 convention.
  targetPitch=clamp(targetPitch+lookY*.0043,-.58,1.12);
  targetDistance=clamp(targetDistance*Math.exp(zoom*.12),min,max);
 }
 function frame(anchor,seconds,sweep) {
  const dt=clamp(seconds,0,.05);
  yaw=damp(yaw, yaw+Math.atan2(Math.sin(targetYaw-yaw),Math.cos(targetYaw-yaw)),26,dt)%TAU;
  pitch=damp(pitch,targetPitch,24,dt);
  distance=damp(distance,targetDistance,16,dt);
  if (!pivot) pivot={...anchor};
  pivot.x=anchor.x; pivot.z=anchor.z;
  // Only amortize short vertical steps; respawns must call snap to avoid a cross-map flight.
  pivot.y=damp(pivot.y,anchor.y,19,dt);
  const c=Math.cos(pitch);
  direction.x=Math.sin(yaw)*c; direction.y=Math.sin(pitch); direction.z=Math.cos(yaw)*c;
  const hit=sweep?.(pivot,direction,distance,radius);
  const limit=hit==null?distance:clamp(hit-.07,0,distance);
  safeDistance=limit<safeDistance?limit:damp(safeDistance,limit,7,dt);
  position.x=pivot.x+direction.x*safeDistance;
  position.y=pivot.y+direction.y*safeDistance;
  position.z=pivot.z+direction.z*safeDistance;
  // If the initial camera is inside a tight corner, keep the aim vector nonzero.
  return {position,pivot,direction,distance:safeDistance,yaw,pitch};
 }
 return {aim,frame,snap(anchor){pivot={...anchor};safeDistance=distance;},get yaw(){return yaw;}};
}
