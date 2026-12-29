// Two opposed streets, one Rapier world. Only a grounded traveller on the
// paired dial can change polarity. Holding through landing cannot retrigger it.
export const LOW=1.12,HIGH=13.12,CX=45,CZ=6,RADIUS=2.65;
const clamp=x=>Math.min(1,Math.max(0,x));
export function makeGravity(walker){
 let charge=0,flips=0,flight=false,armed=true,near=false,elapsed=0;
 function step(dt,keys,open,audio){
  const p=walker.pose();
  near=open&&p.grounded&&Math.hypot(p.x-CX,p.z-CZ)<RADIUS;
  if(!keys.flow)armed=true;
  if(flight){
   elapsed+=dt;
   if(p.grounded){
    walker.setUp(p.up);
    walker.checkpoint({x:CX,y:p.up>0?LOW+.93:HIGH-.93,z:CZ});
    audio?.chime(p.up>0?294:587);
    flight=false;
   }
  }else if(near&&armed&&keys.flow){
   charge=clamp(charge+dt/1.05);
   if(charge>=1){
    charge=0;armed=false;flight=true;elapsed=0;flips++;
    walker.setUp(-p.up,8);
    audio?.chime(196);
   }
  }else charge=0;
  // The shaft is unobstructed across the whole dial. Suppress momentum
  // only during free fall so walking into the dial cannot miss its twin.
  return flight?{}:keys;
 }
 function fraction(p){
  const q=clamp((p.y-LOW-.905)/(HIGH-LOW-1.81));
  if(!flight)return p.up<0?1:0;
  // Clock the roll against simulated seconds rather than the quadratic fall.
  const t=clamp(elapsed/1.57);
  const eased=t*t*(3-2*t);
  return p.up<0?Math.max(eased,q):Math.min(1-eased,q);
 }
 return {step,fraction,state:()=>({flight,charge,near,flips,armed})};
}
