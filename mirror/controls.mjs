import {Carve,V,PI,TAU,ice,ink,gilt,bronze,flame} from './craft.mjs'
import {group,light} from './palace.mjs?v=11'

// Cast enamel pulls. The same projected pivots drive rendering and hit testing.
export function pulls(root,m,camera){
 function cast(axes){
  const g=group(root),b=new Carve(),rotor=new Carve()
  const r=axes===2?.78:.59
  b.drum([0,0,0],r,.26,ink,0,32,.86,[PI/2,0,0])
  for(const [scale,z,w,c,k] of [[1,.06,.063,bronze,1],[.98,.15,.036,flame,2],[.74,.16,.041,gilt,1],[.6,.18,.02,ice,2]]){
   b.ring([0,0,z],r*scale,w,c,k)
  }
  for(let i=0;i<24;i++){
    const a=TAU*i/24
    rotor.block([Math.cos(a)*r*.87,Math.sin(a)*r*.87,.167],[.088,.046,.052],i%3?gilt:flame,i%3?1:2,[0,0,a])
  }
  rotor.orb([0,0,.21],[r*.6,r*.6,r*.48],ice,3)
  rotor.ring([0,0,.21],r*.56,.041,gilt,1,[0,1,.23])
  rotor.gem([0,0,r*.48+.21],[.11,.245,.065],ice,2)
  for(let i=0;i<axes*2;i++){
    const a=i*PI/2/axes*2
    const p=(u,v)=>[u*Math.cos(a)-v*Math.sin(a),v*Math.cos(a)+u*Math.sin(a),.13]
    b.bar(p(r,0),p(r+.29,0),.082,gilt)
    for(const k of [-1,1]){
      b.bar(p(r+.18,k*.21),p(r+.39,0),.075,ink,0)
      b.bar(p(r+.18,k*.21).map((v,j)=>j===2?v+.065:v),p(r+.39,0).map((v,j)=>j===2?v+.065:v),.052,flame,2)
    }
  }
  const dial=rotor.facing(0,0,0).mesh(m.real)
  g.add(b.facing(0,0,0).mesh(m.real),dial)
  const shine=light(g,[0,0,.74],3.7,ice)
  return {g,dial,shine}
 }
 const at=V()
 const knobs=[cast(1),cast(1),cast(2)]
 return (anchors,held,angles,unit,time,dry,latched,pulse)=>{
   knobs.forEach(({g,dial,shine},i)=>{
    const anchor=anchors[i]
    g.visible=!!anchor
    if(!anchor)return
    const {key,x,y,vertical}=anchor,active=key===held
    // Orthographic projection onto the near side of the apparatus.
    g.position.copy(at.set(x,y,-.435).unproject(camera))
    g.quaternion.copy(camera.quaternion)
    if(vertical)g.rotateZ(PI/2)
    g.scale.setScalar(unit*(active?1.14:1)*(key===latched?1+pulse*.48:1))
    dial.rotation.z=angles[i]
    dial.scale.setScalar(dry&&key==='lift'?.57:1)
    shine.material.uniforms.power.value=(active?.72:.21+.12*Math.sin(time*3))+(key===latched?pulse*3.7:0)
   })
 }
}
