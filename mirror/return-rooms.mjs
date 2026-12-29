import {Carve,PI,TAU,flat,ice,gilt,bronze,stone,ink,pearl,blue,flame,pillar,crown} from './craft.mjs'
import {group,light} from './palace.mjs?v=11'
import {ferrier} from './harbor.mjs?v=11'
import {maps,reefs,point,trace,steps,seals} from './return-path.mjs'

const lagoon=0x16758a
export function room(scene,m,twin){
 const root=group(scene),g=group(root),base=new Carve()
 const put=(b,p=[0,0,0])=>{
  const mesh=b.mesh(m.real)
  mesh.position.set(...p);g.add(mesh)
  return mesh
 }
 function medallion(x,z,color,large=false){
  const b=new Carve(),r=large?.68:.45
  b.ring([0,0,0],r,.04,color,2,flat)
  for(let i=0;i<8;i++){
   const a=i*PI/4
   b.gem([r*Math.sin(a),0,r*Math.cos(a)],[.088,.067,.15],color,2,[0,a,0])
  }
  return put(b,[x,.085,z])
 }
 // The twin journeys share a spine of backlit glass. The two lamps are
 // independently seated, so blocked steps never slide a figure over a void.
 let landing
 const walkers=[],halos=[],marks=[],gates=[],shine=[]
 if(twin){
  for(let side=0;side<2;side++){
   const color=side?flame:ice,map=maps[side],sites=[]
   for(let i=0;i<15;i++){
    const [x,,z]=point(i,side);sites.push([x,0,z])
    if(map[Math.floor(i/3)][i%3]==='#')continue
    base.drum([x,-.24,z],.736,.42,blue,0,8,.7)
    base.drum([x,-.09,z],.77,.075,gilt,1,8)
    base.drum([x,-.042,z],.749,.084,side?pearl:stone,0,8)
    base.drum([x,.007,z],.566,.024,side?0x6b4642:ink,0,16)
    base.ring([x,.019,z],.5,.018,gilt,1,flat)
    base.gem([x,.03,z],[.14,.036,.22],color)
    base.drum([x,-1.56,z],.47,2.29,blue,0,8,.05)
    base.gem([x,-2.77,z],[.07,.2,.07],color)
    for(const [dx,dz] of [[1,0],[0,1]]){
     if(map[Math.floor(i/3)+dz]?.[i%3+dx]!=='.')continue
     const [u,,w]=point(i+dx+dz*3,side)
     base.block([(x+u)/2,-.094,(z+w)/2],[dx?.69:.61,.17,.66],stone)
     for(const k of [-1,1])base.block([(x+u)/2+dz*k*.27,.006,(z+w)/2+dx*k*.27],[dx?.68:.04,.046,dz?.66:.04],gilt,1)
    }
   }
   const [x,,z]=sites[1]
   for(const k of [-1,1]){
    pillar(base,x+k*.81,-.75,z-.36,.125,2.19)
    crown(base,x+k*.81,1.44,z-.36,.19,.68)
   }
   base.arch(x,1.36,z-.38,.68,.22,.29,pearl)
   base.ring([x,1.36,z-.2],.77,.041,gilt,1,undefined,PI)
   base.gem([x,2.15,z-.18],[.175,.38,.17],color)
   shine.push(light(g,[x,.6,z],2.6,color))
   gates.push(medallion(x,z,color,true))
   walkers.push({sites,render:ferrier(g,m)})
   halos.push(medallion(x,z,color))
   marks.push(steps.map(()=>medallion(0,0,color)))
  }
  for(let i=0;i<19;i++)base.gem([0,.11,i*.52-4.68],[.047,.078,.185],i%2?ice:flame)
  for(const k of [-1,1])base.bar([k*.102,.04,-4.8],[k*.102,.04,4.8],.027,gilt)
 }else{
  // The holes in the collision grid are raised breakwaters on the plate.
  base.block([0,-.47,0],[9.38,.35,9.38],bronze,1)
  base.block([0,-.28,0],[9.24,.27,9.24],ink)
  for(let i=0;i<25;i++){
   const [x,,z]=point(i)
   const rock=reefs[Math.floor(i/5)][i%5]==='#'
   base.block([x,-.092,z],[1.79,.17,1.79],rock?bronze:blue)
   if(rock){
    base.block([x,.34,z],[1.74,.68,1.74],ink)
    base.block([x,.69,z],[1.78,.063,1.78],gilt,1)
    base.block([x,.77,z],[1.61,.105,1.61],lagoon)
    base.gem([x,.84,z],[.57,.14,.57],gilt,1)
   }else{
    base.drum([x,.004,z],.742,.029,ink,0,8)
    base.ring([x,.027,z],.623,.018,gilt,1,flat)
    base.gem([x,.046,z],[.085,.036,.085],stone,0)
   }
  }
  for(const k of [-1,1]){
   for(const h of [.04,.32]){
    base.bar([4.54*k,h,-4.54],[4.54*k,h,4.54],.067,gilt)
    base.bar([-4.54,h,4.54*k],[4.54,h,4.54*k],.067,gilt)
   }
   for(let j=0;j<11;j++){
    base.gem([4.54*k,.18,(j-5)*.9],[.088,.25,.088],pearl,0)
    base.gem([(j-5)*.9,.18,4.54*k],[.088,.25,.088],pearl,0)
   }
  }
  for(const [i,p] of seals.entries()){
   const [x,,z]=point(p),color=i?flame:ice
   gates.push(medallion(x,z,color,true))
   const b=new Carve()
   b.drum([x,.071,z],.57,.054,color,2,16)
   b.gem([x,.129,z],[.34,.05,.34],blue,0)
   marks.push(put(b))
   const lock=new Carve()
   for(let j=0;j<5;j++){
    const a=(j-2)*PI/5
    lock.bar([0,.16,0],[.75*Math.sin(a),.16,.75*Math.cos(a)],.088,color,2)
   }
   lock.ring([0,.22,0],.76,.067,color,2,flat,PI,24)
   const mesh=put(lock);mesh.rotation.y=(.5-i)*PI
   halos.push(mesh)
   shine.push(light(g,[x,.19,z],2.1,color))
  }
  base.drum([0,.04,0],.78,.055,0x051021)
  base.ring([0,.052,0],.81,.049,gilt,1,flat)
  const sphere=new Carve()
  sphere.orb([0,0,0],[.48,.48,.48],pearl,1)
  sphere.ring([0,0,0],.478,.046,flame,2)
  sphere.ring([0,0,0],.476,.032,ice,2,flat)
  walkers.push(put(sphere))
  const rim=new Carve()
  rim.ring([0,0,0],.764,.036,pearl,2,flat)
  landing=put(rim)
  shine.push(light(g,[0,0,0],2.45,flame),light(g,[0,.17,0],3.5,ice))
  gates.push(medallion(0,0,ice,true))
 }
 // Suspended finials outside the playable footprint.
 for(const k of [-1,1])for(let j=0;j<3;j++){
  const x=k*(5.95+j*.56),z=-4.6+j*3.6,y=1.32-j*1.1
  pillar(base,x,y-9,z,.36,9)
  crown(base,x,y,z,.63,1.76)
  base.ring([x,y-.45,z],.71,.053,gilt,1,flat)
 }
 put(base)
 return {root,contact(){
  if(twin)return walkers.every(({render},i)=>Math.hypot(render.root.position.x-gates[i].position.x,render.root.position.z-gates[i].position.z)<1e-6)
  return gates[2].visible&&walkers[0].position.distanceToSquared(gates[2].position)<1e-9
 },paint(s,t,preview,reduce){
  const f=s.trip?.f||0,beat=Math.sin(t*3)
  if(twin){
   for(let i=0;i<2;i++){
    const p=s.cells[i],to=s.trip?.goal[i],walking=to!=null&&to!==p
    walkers[i].render({pos:s.pos[i],sites:walkers[i].sites,walk:walking?{from:p,to,f}:null},t)
    halos[i].position.set(s.pos[i][0],.091,s.pos[i][2])
    halos[i].scale.setScalar(1+s.flash)
    shine[i].material.uniforms.power.value=p===1?1.9:.38
    gates[i].rotation.y=t*.36
    marks[i].forEach((mark,d)=>{
     const n=trace(true,s.cells,0,d)[i]
     mark.visible=!s.trip&&p!==n&&n!==1
     if(mark.visible){
      const [x,,z]=point(n,i)
      mark.position.set(x,.068,z)
      mark.scale.setScalar((preview===d?1.12:.59)+beat*.08)
     }
    })
   }
  }else{
   const d=s.trip?s.heading:preview
   const angle=reduce||d<0||s.trip?.undo!=null?0:(s.trip ? .103*Math.sin(PI*f) : .05)
   // +z faces the viewer. Rotating about +x lowers that edge.
   landing.visible=false
   if(!s.trip&&preview>=0){
    const [goal]=trace(false,s.cells,s.bits,preview)
    if(goal!==s.cells[0]){
     const [x,,z]=point(goal)
     landing.visible=true
     landing.position.set(x,.17,z)
    }
   }
   g.rotation.x=angle*(steps[d]?.[1]||0)
   g.rotation.z=-angle*(steps[d]?.[0]||0)
   gates.forEach((ring,i)=>{
    const on=i===2?s.bits===3:!!(s.bits&(1<<i))
    ring.rotation.y=t*(on?.84:-.3)
    ring.visible=i<2||on
    if(i===2)return
    marks[i].visible=on;halos[i].visible=!on
    shine[i].material.uniforms.power.value=on?1.25:.24
   })
   const [x,,z]=s.pos[0]
   // Seat the pearl inside the open well over the last part of the roll.
   const y=.55+s.flash-(s.bits===3?.465*Math.max(0,1-Math.hypot(x,z)/1.18):0)
   walkers[0].position.set(x,y,z);walkers[0].rotation.set(z*2,0,-x*2)
   shine[2].position.set(x,y+.26,z);shine[2].material.uniforms.power.value=.86+.16*beat
   shine[3].material.uniforms.power.value=s.bits===3?1.15:0
  }
 }}
}
