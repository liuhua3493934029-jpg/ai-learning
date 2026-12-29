// Angles in radians. A reflection is an involution, not an animation key.
export const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(h,x))
export const sub=(a,b)=>a.map((v,i)=>v-b[i]), dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
export const ray=(a,p)=>[Math.sin(a)*Math.cos(p),Math.sin(p),Math.cos(a)*Math.cos(p)]
export function reflect(v,a){
  const n=ray(a,0),d=2*dot(v,n)
  return v.map((x,i)=>x-d*n[i])
}
export const foot=h=>[-3.9,h,3.3], socket=[1.32,2.52,-4.934]
export function joint(a,h){
  const end=reflect(foot(h),a),d=sub(end,socket)
  const plan=Math.hypot(d[0],d[2]),rise=Math.abs(d[1])
  return {end,plan,rise,fit:plan<.35&&rise<.27}
}
// The last bead of the central strand is the optical contact. Offset
// upstream courts, not the receiver, to keep both solved bearings stable.
export const fallHeight=2.48,overhang=.52
export const pools=[[-5.16,3.08+2*fallHeight,3.34],[-2.89,1.05+fallHeight,-1.16],[2.46,-2.58,-4.26]]
export const tips=[[-.45,2.55+fallHeight,3.4],[.32,.65,-.35]]
export const lips=tips.map(([x,y,z],i)=>{
 const dx=x-pools[i][0],dz=z-pools[i][2],k=overhang/Math.hypot(dx,dz)
 return [x-dx*k,y+fallHeight,z-dz*k]
})
export function parallax(i,a,p){
  const delta=sub(tips[i],pools[i+1]),f=ray(a,p)
  const depth=dot(f,delta),plane=delta.map((v,j)=>v-f[j]*depth)
  const miss=Math.hypot(...plane)
  return {miss,depth,fit:depth>0&&miss<.39}
}
// Derive the normal from the bisector of an incident ray and its reflected ray.
// Wider capture than passage. A latched drag must travel farther to disengage.
export function seat(a,h,axis='both',held=false){
 const {plan,rise}=joint(a,h),d=sub(foot(h),socket)
 return [axis!=='rise'&&plan<(held?1.58:1.13)?Math.atan2(d[0],d[2]):a,
         axis!=='mirror'&&rise<(held?1.04:.75)?socket[1]:h]
}
export function bearing(i){
 const [x,y,z]=sub(tips[i],pools[i+1])
 return [Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z))]
}

export function catchLens(i,a,p,held=false){
 const {depth,miss}=parallax(i,a,p)
 return depth>0&&miss<(held?1.115:.953)?bearing(i):[a,p]
}
export function captureTurn(raw,locked){
 if(locked!=null&&Math.abs(raw-locked)<.46)return locked
 const near=Math.round(raw)
 return Math.abs(raw-near)<.34?near:null
}
export function captureLift(raw,locked){
 if(locked===1&&raw>.47||raw>=.66)return 1
 if(locked===0&&raw<.53||raw<=.34)return 0
 return null
}
export function detent(start,delta){
 // Avoid an accidental step from a tap or a drag stopping halfway.
 return start+Math.sign(delta)*Math.floor(Math.abs(delta)+.45)
}

// The marker, the rendered ray and the passage test share this single polyline.
export function crossing(a,h){
 const end=joint(a,h).end
 const path=[[2.48,.95,5.6],[0,0,0]]
 for(let i=0;i<15;i++){
   const point=end.map(v=>v*i/15)
   point[1]=h*(i+1)/15
   path.push(point,end.map(v=>v*(i+1)/15))
 }
 return path.concat([socket]).map(([x,y,z])=>[x,y+.34,z])
}
export function courier(){
 let s,path,keyA,keyH,fraction,seam
 function reset(){
   path=null;fraction=0;seam=0
   s={phase:'approach',departed:false,leg:0,pos:[2.48,1.29,5.6],distance:0}
   return s
 }
 reset()
 return {reset,get state(){return s},
  move(a,h,dt,enabled,fit=joint(a,h).fit){
   if(s.phase==='arrived')return s
   const p=s.pos
   // A point riding the mirror has a stair index and local fraction.
   // A change of support transforms that point, never rewinds the journey.
   if(!path||keyA!==a||keyH!==h){
     path=crossing(a,h);keyA=a;keyH=h
     for(let j=0;j<3;j++)p[j]=path[s.leg][j]*(1-fraction)+path[s.leg+1][j]*fraction
     seam=0
   }
   if(!enabled)return s
   const edge=path.length-2
   let left=clamp(dt,0,.105)*5.25
   // The first departure requires a route. Once on the stairs the entire
   // flight remains supported. Only the seam to the receiver can open.
   while(left>0&&s.leg<edge){
     if(s.leg===1&&!s.departed&&!fit)break
     if(s.leg>=1)s.departed=true
     const from=path[s.leg],to=path[s.leg+1]
     const length=Math.hypot(to[0]-from[0],to[1]-from[1],to[2]-from[2])
     const remaining=length*(1-fraction)
     if(remaining<=left){
       s.leg++;fraction=0;s.distance+=remaining;left-=remaining
       for(let j=0;j<3;j++)p[j]=to[j]
     }else{
       fraction+=left/length;s.distance+=left;left=0
       for(let j=0;j<3;j++)p[j]=from[j]*(1-fraction)+to[j]*fraction
     }
   }
   if(s.leg===edge&&fit){
     // The joint is shorter than the landing. Cross in one supported step,
     // after enough travel has accrued, so opening it cannot maroon the orb.
     const to=path[edge+1],gap=Math.hypot(to[0]-p[0],to[1]-p[1],to[2]-p[2])
     seam+=left
     if(seam>=gap){
       for(let j=0;j<3;j++)p[j]=to[j]
       s.leg++;s.distance+=gap
     }
   }else seam=0
   s.phase=s.leg>edge?'arrived':!fit&&(s.leg===edge||s.leg===1&&!s.departed)?'waiting':!fit&&!s.leg?'approach':'moving'
   return s
  }}
}
// Mechanical stops keep the lens on the open side of the active cantilever.
// These limits only frame the view. Neither stop coincides with a solution.
export const lensStops=stage=>[stage===0?-.24:-.76,.94]
export const swivel=(stage,angle)=>clamp(angle,...lensStops(stage))
