import {clamp} from './space.mjs?v=6'
export const DECK=4, LIFT=2.38, R=3.65
// Ordered by the actual azimuth of the landing, clockwise from the south-west.
export const berths=[[-R,0,R],[R,0,R],[R,LIFT,-R],[-R,LIFT,-R]]
// Accelerate out of the detent, brake on approach and land exactly.
function follow(a,b,dt,drive,limit){
 const offset=b-a
 const goal=Math.sign(offset)*Math.min(limit,.13+Math.abs(offset)*15)
 if(goal*drive.v<0)drive.v=0
 drive.v+=clamp(goal-drive.v,-dt*limit*9,dt*limit*9)
 const delta=Math.min(Math.abs(offset),dt*Math.abs(drive.v))
 if(delta===Math.abs(offset)){drive.v=0;return b}
 return a+Math.sign(offset)*delta
}
export function tide(){
 let s
 const spin={v:0},hoist={v:0}
 function reset(){
  spin.v=hoist.v=0
  s={turn:1,aim:1,high:0,level:0,at:0,walk:null,water:0,open:false,sun:false,gate:0,flash:0,reject:null}
 }
 reset()
 const berth=i=>i===DECK?[0,s.level*LIFT,0]:berths[i]
 function dock(){
  if(s.turn!==Math.round(s.turn)||s.turn!==s.aim)return -1
  const i=(s.turn%4+4)%4
  return berth(i)[1]===s.level*LIFT&&s.high===s.level?i:-1
 }
 function next(){
  const i=dock()
  if(i<0||s.walk||s.at===2||i===2&&s.gate<1)return -1
  return s.at===DECK?i:s.at===i?DECK:-1
 }
 function reject(i){s.reject=i;s.flash=.52;return false}
 function go(i){
  if(i<0||i!==next())return reject(i)
  s.walk={from:s.at,to:i,f:0}
  return true
 }
 function turn(a,settle=true){
  if(s.walk||s.at===2)return false
  s.aim=settle?Math.round(a):a
  return true
 }
 function lift(high,preview=false){
  if(s.walk||s.at===2)return false
  if(high&&s.water<1)return reject(s.open?DECK:1)
  s.high=preview?clamp(high):high?1:0
  return true
 }
 function update(dt){
  dt=clamp(dt,0,.105)
  for(let left=dt;left>0;left-=1/120){
    const tick=Math.min(left,1/120)
    s.turn=follow(s.turn,s.aim,tick,spin,3.75)
    s.level=follow(s.level,s.high,tick,hoist,1.58)
  }
  s.flash=Math.max(0,s.flash-dt)
  if(s.open&&dock()===1)s.water=Math.min(1,s.water+dt*.85)
  if(s.sun)s.gate=Math.min(1,s.gate+dt*1.86)
  if(s.walk){
    const w=s.walk
    w.f=Math.min(1,w.f+dt*.76)
    if(w.f===1){
      s.at=w.to;s.walk=null
      if(s.at===1)s.open=true
      if(s.at===3)s.sun=true
    }
  }
 }
 // Public observations must not retain mutable animation buffers.
 function snapshot(){
   const {pos,walk,sites,...state}=frame()
   return {...state,walk:walk&&{...walk},pos:[...pos],sites:sites.map(p=>[...p])}
 }
 const moving=()=>s.walk||s.flash>0||s.turn!==s.aim||s.level!==s.high||s.open&&s.water<1&&dock()===1||s.sun&&s.gate<1
 const centre=[0,0,0],sites=[...berths,centre],pos=[0,0,0],out={sites,pos}
 function frame(){
   centre[1]=s.level*LIFT
   const w=s.walk,a=sites[s.at],b=w?sites[w.to]:a
   for(let i=0;i<3;i++)pos[i]=a[i]+(b[i]-a[i])*(w?w.f:0)
   Object.assign(out,s)
   const i=(Math.round(s.turn)%4+4)%4
   out.reach=(1-clamp(Math.abs(s.turn-Math.round(s.turn))*2))*(1-Math.abs(s.level-berths[i][1]/LIFT))
   out.dock=dock();out.next=next();out.arrived=s.at===2
   return out
 }
 return {reset,go,turn,lift,update,snapshot,moving,frame}
}
