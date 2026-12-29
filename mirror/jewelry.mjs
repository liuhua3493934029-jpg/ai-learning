import {V,Carve,PI,TAU,ice,gilt,flame,flat} from './craft.mjs'
import {group,light} from './palace.mjs?v=11'
import {clamp,joint,pools,lips,tips,socket} from './space.mjs?v=6'
import * as T from './vendor/three.module.js'

// Open enamel grips. Notches slide along their mechanical axes.
export function signals(root,m,camera){
 function mark(color){
  const b=new Carve()
  for(let j=0;j<4;j++){
    const a=j*PI/2
    b.ring([0,0,0],.59,.017,color,2,[0,0,a+.26],1.05,13)
    b.gem([Math.cos(a)*.59,Math.sin(a)*.59,0],[.085,.04,.04],color,2,[0,0,a])
  }
  const node=b.mesh(m.real)
  root.add(node)
  return node
 }
 const halo=mark(ice),target=mark(flame)
 // Open sight rings projected from the two true world anchors. The
 // near-side optical engravings can't be swallowed by a column behind them.
 const sight=new Carve()
 for(let j=0;j<4;j++){
   const a=j*PI/2
   sight.ring([0,0,0],.745,.063,0x123446,0,[0,0,a+.21],PI/2-.42,22)
   sight.ring([0,0,.062],.745,.038,0xffce64,2,[0,0,a+.21],PI/2-.42,22)
   sight.gem([.70*Math.cos(a),.70*Math.sin(a),.084],[.127,.065,.049],0xffeba0,2,[0,0,a])
 }
 const bead=new Carve()
 bead.gem([0,0,0],[.175,.259,.068],0x073040,0)
 bead.gem([0,0,.081],[.116,.195,.056],ice,2)
 for(const side of [-1,1])bead.ring([0,0,0],.392,.033,ice,2,[0,0,side*PI/2-.57],1.14,15)
 const receiver=sight.mesh(m.real),drop=bead.mesh(m.real)
 root.add(receiver,drop)
 const mote=new Carve()
 mote.orb([0,0,0],[.103,.103,.103],0xfffbd6,2)
 mote.ring([0,0,0],.136,.018,0xff9e32,2,undefined,TAU,28)
 const glint=mote.mesh(m.real)
 root.add(glint)
 const fl=light(root,[0,0,0],1.6,flame)
 const progress=light(root,[0,0,0],2.5,ice)
 let stream=0,lastPool=-1
 const from=V(),to=V()
 // Compare the actual drawn matrices. The stair glint is a near-plane
 // proxy, while the water puzzle deliberately joins distant depths.
 function contact(id){
   const socketMesh=id?receiver:target
   if(!glint.visible||!socketMesh.visible||id&&(!drop.visible||stream<2))return null
   const at=from.setFromMatrixPosition(glint.matrixWorld).project(camera)
   const end=to.setFromMatrixPosition(socketMesh.matrixWorld).project(camera)
   return {at:[at.x,at.y],end:[end.x,end.y],aligned:Math.hypot(at.x-end.x,at.y-end.y)<1e-5&&Math.abs(at.x)<1&&Math.abs(at.y)<1}
 }
 function paint(id,stage,a,h,t,ready,miss,beam,age,dt){
  halo.visible=target.visible=progress.visible=fl.visible=glint.visible=stage!==2
  receiver.visible=drop.visible=id===1&&stage<2
  if(id!==1||stage!==lastPool||age===0){stream=0;lastPool=id===1?stage:-1}
  if(stage===2)return
  const current=id?lips[Math.min(1,stage)]:joint(a,h).end
  const goal=id?pools[Math.min(2,stage+1)]:socket
  const b=1+Math.sin(t*2.45)*.125
  const strength=1-clamp(miss/3.6)
  for(const [node,p] of [[halo,current],[target,goal]]){
    node.position.set(...p);node.position.y+=node===target?.34:.064
    node.rotation.set(-PI/2,0,t*(node===halo?.35:-.26))
    node.scale.setScalar(node===halo?.76:b*1.22)
  }
  if(id){
    halo.visible=target.visible=false
    for(const [node,at] of [[receiver,goal],[drop,tips[stage]]]){
      node.position.set(...at).project(camera)
      node.position.z=-.26
      node.position.unproject(camera)
      node.quaternion.copy(camera.quaternion)
    }
    receiver.scale.setScalar(1+.08*Math.sin(t*3)*(1-strength))
    drop.visible=!stage||age>=1/1.51
    glint.visible=fl.visible=drop.visible
  }
  progress.position.set(...goal)
  const landed=id?ready&&stream===2:beam.phase==='arrived'
  progress.position.y+=id?0:.34
  progress.material.uniforms.power.value=landed?1.22:.19+.26*strength**3
  if(!id){
    glint.quaternion.copy(camera.quaternion)
    // In orthographic projection keep the glint on the exact support pixel
    // in front of the arch and quartz finial, behind the grips (-.435).
    glint.position.set(...beam.pos).project(camera)
    glint.position.z=-.39
    glint.position.unproject(camera)
    glint.scale.setScalar(landed?2.75:2.22+.17*Math.cos(t*3.8))
    target.scale.setScalar(landed?1.58:b*1.22)
  }else{
    // One parcel: along the aqueduct, over the lip and down the actual
    // fall. Only the projected centre of the final bead can start the wave.
    const delta=clamp(dt,0,.09)
    if(ready&&drop.visible)stream=Math.min(2,stream+delta*(stream<1?1.7:2.6))
    else stream=stream>=1?0:(stream+delta*.46)%1
    glint.scale.setScalar(stream===2?1.63:1.14)
    glint.quaternion.copy(camera.quaternion)
    if(stream<1){
      glint.position.set(...pools[stage]).lerp(to.set(...current),stream)
      glint.position.y+=.18
    }else{
      glint.position.set(...current);glint.position.y+=.18
      glint.position.lerp(to.set(...tips[stage]),stream-1)
    }
    glint.position.project(camera);glint.position.z=-.28;glint.position.unproject(camera)
  }
  fl.position.copy(glint.position)
  fl.material.uniforms.power.value=id?.7+.5*strength:.71+.17*Math.sin(t*3.8)
  fl.scale.setScalar(id?1:1.7)
 }
 paint.contact=contact
 return paint
}
// Original broken astronomical dial. Each slice follows its own outward arc.
export function breakDial(layer,reduced){
 const r=172
 const divs=Array.from({length:60},(_,i)=>`<path transform="rotate(${i*6})" d="M0 -171v${i%5?6:20}" stroke-width="${i%5?1:3}"/>`).join('')
 let art='<svg viewBox="-220 -220 440 440" aria-hidden="true"><defs><g id="dial" stroke="#e3bc76" fill="none"><circle r="181" fill="#0a2334"/><circle r="176"/><circle r="147"/><circle r="134"/><circle r="63"/>'+divs+'<path d="M-4 6L0 -143L4 6L0 34Z M0 3L-16 -110L-6 0Z" fill="#f9d799"/><circle r="10" fill="#a08351"/></g></defs>'
 const point=(a,s)=>[Math.cos(a)*s,Math.sin(a)*s].join(',')
 for(let i=0;i<13;i++){
   const a=i*TAU/13,b=(i+1)*TAU/13
   const edge=j=>point(j,.47*r)+' '+point(j+.112,.56*r)+' '+point(j-.035,.83*r)+' '+point(j,232)
   art+=`<clipPath id="w${i}"><polygon points="0,0 ${edge(a)} ${edge(b).split(' ').reverse().join(' ')}"/></clipPath><g class="piece" clip-path="url(#w${i})"><use href="#dial"/></g>`
 }
 layer.insertAdjacentHTML('afterbegin',art+'</svg>')
 if(reduced){layer.style.opacity=0;return}
 layer.querySelectorAll('.piece').forEach((elem,i)=>{
   const a=TAU*(i+.5)/13
   elem.animate([{transform:'none'},{transform:`translate(${Math.cos(a)*340}px,${Math.sin(a)*340}px) rotate(${i%2?-35:42}deg)`}],
     {duration:1150,delay:350+(i%4)*52,easing:'cubic-bezier(.48,.01,.32,1)',fill:'forwards'})
 })
 layer.animate([{opacity:1},{opacity:1,offset:.32},{opacity:0}],{duration:1620,fill:'forwards'}).finished.then(()=>{layer.hidden=true})
}
