import * as T from './vendor/three.module.js'
import {Carve,V,PI,TAU,stone,pearl,ink,blue,gilt,bronze,ice,flame,dais,flat,pillar,crown} from './craft.mjs'
import {ray,foot,socket,pools,lips,overhang,fallHeight} from './space.mjs?v=6'
export const group=(root,at=[0,0,0])=>{const g=new T.Group();root.add(g);g.position.set(...at);return g}
const node=(obj,to,at)=>{to.add(obj);if(at)obj.position.set(...at);return obj}
export function light(parent,at,size,color=ice,opacity=.8){
 const mat=new T.ShaderMaterial({transparent:true,blending:T.AdditiveBlending,depthWrite:false,uniforms:{color:{value:new T.Color(color)},power:{value:opacity}},vertexShader:`
 varying vec2 coord;void main(){coord=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec2 coord;uniform vec3 color;uniform float power;void main(){float f=max(0.,1.-length(coord));gl_FragColor=vec4(color,power*f*f);}`})
 const m=new T.Mesh(new T.PlaneGeometry(size,size),mat),parentQ=new T.Quaternion()
 m.onBeforeRender=(_,s,c)=>{m.quaternion.copy(m.parent.getWorldQuaternion(parentQ).invert().multiply(c.quaternion));m.updateMatrixWorld()}
 return node(m,parent,at)
}
function place(b,mat,g,at){return node(b.mesh(mat),g,at)}
function spire(b,x,y,z,w,h){
 b.drum([x,y-.5*h,z],w,h,blue,0,8,.73)
 b.drum([x,y-h-3,z],w*.73,6,ink,0,8,.024)
 for(let i=0;i<7;i++){
  const a=i*PI*2/7,r=w*.79
  b.drum([x+r*Math.cos(a),y-h*.54,z+r*Math.sin(a)],w*.18,h*.88,stone,0,6,.36)
 }
 b.drum([x,y,z],w*1.17,.32,pearl,0,12,.84)
 b.drum([x,y+.18,z],w*1.16,.1,gilt,1,12)
 b.drum([x,y+w,z],w*.64,w*1.72,ink,0,10)
 for(let i=0;i<9;i++){
   const a=i*PI*2/9
   b.drum([x+w*.79*Math.cos(a),y+w,z+w*.79*Math.sin(a)],w*.092,w*1.8,pearl,0,6)
 }
 b.drum([x,y+w*1.89,z],w,.19,gilt,1,12,1.08)
 b.orb([x,y+w*1.85,z],[w*.89,w*1.32,w*.89],blue,0)
 b.drum([x,y+w*3.3,z],.02,w*2.2,gilt,1,8,w*27)
}
export function horizon(scene,m){
 const b=new Carve()
 // A distant processional viaduct wraps the outside of the inner sea.
 for(const [x,y,z,r,h] of [[-10,1.1,-20,1.19,7],[-8.05,-2.2,-19,.6,6],[9.4,-1.8,-19,1.21,9],[12,0,-17,1,9],[-16,2,-22,1.1,12],[15,1.5,-21,2,13],[-13,-1,-16,.6,7],[5.8,-1,-24,.74,7],[17,0,-15,1,10]])spire(b,x,y,z,r,h)
 for(const side of [-1,1]){
   for(let j=0;j<4;j++){
     const x=side*(7.7+j*3.82),z=-21+j*1.4,y=-2-j*.65
     b.arch(x,y,z,1.76,.24,.5,stone,0,13,.001)
     b.block([x,y+2,z],[4,.33,.63],stone)
     b.drum([x+side*1.88,y-4,z],.24,8,stone,0,8,1.2)
     b.bar([x+side*1.88,y-8,z],[x+side*1.88,y-12,z],.09,blue)
   }
 }
 let seed=29
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 // Tiny lantern towers on two broken hanging terraces.
 for(let j=0;j<93;j++){
   const x=rand()*45-22,z=-27-rand()*5,h=rand()**2*3.9
   if(x<2.7&&x>-6)continue
   const y=-3.1+Math.sin(x*.47)*1.4
   b.drum([x,y-2,z],.16+rand()*.34,h+5.6,blue,0,6,.66)
   b.drum([x,y+1.07+h*.5,z],.01,1.88,gilt,1,6,21)
   b.drum([x,y-6-h*.5,z],.23,3.3,blue,0,6,.01)
 }
 for(const side of [-1,1]){
   const x=side*17
   b.arch(x,-2,-24,10,.79,.75,stone,0,45,.0006)
   b.ring([x,-2,-23.7],10,.065,gilt,1,undefined,PI,90)
   b.ring([x,-2,-23.7],11,.02,gilt,1,undefined,PI,90)
 }
 for(let j=0;j<118;j++){
   const x=rand()*41-20,z=rand()*-16-6,y=rand()*26-22
   if(Math.abs(x)<5&&y>-12)continue
   const w=.023+Math.pow(rand(),4)*.42
   b.gem([x,y,z],[w,w*1.73,w],j%4?blue:gilt,1,[rand(),rand(),rand()])
 }
 for(const [x,y,z] of [[-8.6,1,-20],[9,-1,-18],[-12.1,-1,-19],[6,-1,-24],[17,1,-19],[-18,1,-25]]){
   b.drum([x,y-8,z],.116,16,ice,4,7,.22)
 }
 const terrace=group(scene);terrace.name="terrace"
 place(b.facing(0,.55,.22),m.far,terrace,[0,-9.6,0])
 const points=[]
 for(let j=0;j<570;j++)points.push(rand()*32-16,rand()*26-12,rand()*22-14)
 const cloud=new T.BufferGeometry()
 cloud.setAttribute('position',new T.Float32BufferAttribute(points,3))
 const stars=new T.Points(cloud,new T.PointsMaterial({color:0xffedbb,size:1.42,sizeAttenuation:false,transparent:true,opacity:.71,depthWrite:false}))
 scene.add(stars)
 return (t,az,pitch)=>{stars.position.y=.31*Math.sin(t*.44);stars.rotation.y=.043*Math.sin(t*.16)
  terrace.position.y=m.U.focus.value*-6;terrace.position.x=m.U.focus.value*3.1;terrace.rotation.set((.55-pitch)*.88,az*.86,0,'YXZ')
 }
}
// A fluted observatory with graduated bronze rings and individual voussoirs.
function portal(){
 const b=new Carve(),y=3.52
 b.arch(0,y,0,4.54,.45,.42,stone,0,32,.005)
 for(const [r,t,c,k] of [[4.51,.078,gilt,1],[4.56,.027,ice,2],[4.89,.044,blue,1],[5,.075,gilt,1],[5.27,.027,gilt,1],[5.4,.013,pearl,2]]){
  b.ring([0,y,.22],r,t,c,k,undefined,PI,88)
 }
 for(let i=0;i<=80;i++){
  const a=i*PI/80,s=Math.sin(a),c=Math.cos(a),large=i%5===0
  b.bar([5*c,y+5*s,.2],[(large?5.36:5.14)*c,y+(large?5.36:5.14)*s,.2],large?.042:.014,gilt,1,5)
  if(large)b.gem([4.72*c,y+4.72*s,.24],[.067,.17,.06],i%10?blue:ice,2,[0,0,a-PI/2])
 }
 for(const k of [-1,1]){
   pillar(b,k*4.83,-.44,0,.32,y+.44,true)
   pillar(b,k*5.18,-.6,-.37,.19,y+.97)
   crown(b,k*5.18,y+.37,-.37,.32,1.47)
   b.bar([k*4.49,-.22,.1],[k*4.49,y,.1],.054,gilt)
   b.drum([k*4.83,-1.48,0],.61,2.13,blue,0,12,.05)
   b.gem([k*4.83,-2.72,0],[.12,.29,.12],flame)
   b.ring([k*4.83,1.99,.38],.38,.048,gilt)
   b.gem([k*4.83,1.99,.425],[.15,.36,.15],ice)
   b.bar([k*4.83,.33,.36],[k*4.83,3.25,.36],.031,gilt)
 }
 b.gem([0,8.29,.37],[.33,.69,.24],gilt,1)
 b.gem([0,8.29,.56],[.16,.4,.08],ice)
 b.bar([-4.76,-.25,0],[4.76,-.25,0],.082,gilt)
 return b
}
function landing(b,end){
 const [x,y,z]=end
 dais(b,x,y-.065,z,1.24,11)
 for(const k of [-1,1]){
   pillar(b,x+k*1.1,y-.12,z-.69,.135,2.19)
   crown(b,x+k*1.1,y+2.05,z-.69,.21)
 }
 b.arch(x,y+2,z-.69,.95,.28,.23,pearl,0,17)
 b.ring([x,y+2,z-.53],.98,.044,gilt,1,undefined,PI)
 b.ring([x,y+.025,z],.67,.055,ice,2,flat)
 b.ring([x,y+.025,z],.49,.049,gilt,1,flat)
 b.gem([x,y+.34,z],[.12,.29,.12],flame)
 b.drum([x+.73,y-5.12,z+.62],.115,10.19,ice,4,12,.05)
}
function path(b,a,c,w){
 const dir=V(...c).sub(V(...a)),len=dir.length(),angle=Math.atan2(dir.x,dir.z),side=V(Math.cos(angle),0,-Math.sin(angle))
 const part=(u,d=0,h=0)=>V(...a).lerp(V(...c),u).addScaledVector(side,d).add(V(0,h,0)).toArray()
 const rot=new T.Quaternion().setFromUnitVectors(V(0,0,1),dir.normalize())
 for(const [width,h,dy,color,kind] of [[w,.26,-.25,pearl,0],[w*.83,.27,-.48,blue,0],[w*.8,.044,-.62,gilt,1],[w*.91,.036,-.104,ink,1]]){
   b.block(part(.5,0,dy),[width,h,len],color,kind,rot)
 }
 for(const k of [-1,1]){
   b.bar(part(0,k*w*.49,-.04),part(1,k*w*.49,-.04),.06,gilt)
   b.bar(part(0,k*w*.36,-.083),part(1,k*w*.36,-.083),.016,flame,2)
   for(let j=1;j<8;j++)b.gem(part(j/8,k*w*.49,-.23),[.094,.19,.096],gilt,1)
 }
 return {part,len,rot}
}
export function staircase(scene,m){
 const g=group(scene),axis=group(g),negative=group(g),stairs=group(g)
 const b=new Carve()
 landing(b,socket)
 dais(b,0,-.045,0,.95,10)
 b.drum([0,-.01,0],.49,.08,ice,3)
 path(b,[0,0,0],[2.48,-.43,5.6],1.36)
 dais(b,2.48,-.43,5.6,1.85,12)
 b.drum([2.48,-.415,5.6],1.24,.025,ice,3,48)
 for(let j=0;j<3;j++) b.ring([2.48,-.38,5.6],.58+j*.25,.021,pearl,1,flat)
 b.ring([2.48,.44,5.6],.56,.049,gilt,1)
 b.gem([2.48,.44,5.6],[.19,.49,.19],flame)
 for(const k of [-1,1])crown(b,2.48+1.39*k,-.44,5.97,.2,.83)
 place(b.facing(-.09,.515,.41),m.real,g)
 place(portal().facing(.285,.515,.79),m.real,axis)
 const panel=new T.PlaneGeometry(9.04,8.36)
 panel.translate(0,3.93,0)
 node(new T.Mesh(panel,m.glass),axis)
 const steps=new Carve(),rise=[]
 function pair(obj,t){
    const offset=steps.p.length/3
    for(const key of ['p','c','n'])steps[key].push(...obj[key])
    for(const i of obj.i)steps.i.push(offset+i)
    for(let j=0;j<obj.p.length/3;j++)rise.push(t)
 }
 const p=foot(0),angle=Math.atan2(p[0],p[2]),L=Math.hypot(...p)
 const spot=(r,o,h)=>[p[0]*r+o*Math.cos(angle),h,p[2]*r-o*Math.sin(angle)]
 for(let j=0;j<15;j++){
  const band=new Carve(),t=(j+1)/15,u=(j+.5)/15
  band.block(spot(u,0,-.22),[1.1,.43,L/15+.006],j%3===0?stone:pearl,0,[0,angle,0])
  band.block(spot(u,0,-.023),[1.13,.047,L/15-.018],stone,0,[0,angle,0])
  band.block(spot(u,0,.003),[.58,.015,L/15-.007],blue,1,[0,angle,0])
  for(const k of [-1,1]){
    band.block(spot(u,k*.323,.011),[.034,.024,L/15],gilt,1,[0,angle,0])
    band.block(spot(u,k*.55,-.055),[.068,.11,L/15],gilt,1,[0,angle,0])
    if(j%4===1)crown(band,...spot(u,k*.54,0),.09,.35)
  }
  band.gem(spot(u,0,.026),[.053,.018,.12],ice,2,[0,angle,0])
  pair(band,t)
 }
 const land=new Carve()
 dais(land,p[0],.02,p[2],.76,2.65)
 land.ring([p[0],.08,p[2]],.56,.05,flame,2,flat)
 land.gem([p[0],.35,p[2]],[.17,.37,.17],ice)
 pair(land,1)
 const source=place(steps,m.lift,stairs)
 source.geometry.setAttribute('weight',new T.Float32BufferAttribute(rise,1))
 source.frustumCulled=false
 const echo=new T.Mesh(source.geometry,m.mirror)
 echo.frustumCulled=false;negative.add(echo)
 const glow=light(g,[...socket],2.21,flame)
 const lamp=light(g,[2.48,.44,5.6],1.9,flame)
 const lightStep=light(g,p,1.5,ice,.55)
 const mirrorMatrix=new T.Matrix4()
 negative.matrixAutoUpdate=false
 return {g,axis,stairs,update(a,h,t,fit){
   axis.rotation.y=a

   negative.matrix.makeScale(1,1,-1)
   negative.matrix.premultiply(mirrorMatrix.makeRotationY(a*2))
   negative.matrixWorldNeedsUpdate=true
   m.U.rise.value=h
   lightStep.position.y=h+.34
   glow.material.uniforms.power.value=fit?.62:.58+.23*Math.sin(t*3)
   lamp.material.uniforms.power.value=.68+.21*Math.sin(t*2)
   m.U.yaw.value=a;m.U.light.value=fit?1:0
 }}
}
// A ribbed flying buttress carries each flume out past the island.
function arcade(b,s){
 for(const dir of [-1,1]){
  const arch=(a,d=0)=>s.part(.495+.355*Math.cos(a),dir*.397,-2.57+(1.89+d)*Math.sin(a))
  for(let j=0;j<14;j++){
   const a=j*PI/14,c=a+PI/14
   b.bar(arch(a),arch(c),.122,pearl,0)
   b.bar(arch(a,-.14),arch(c,-.14),.032,gilt)
   if(j%2===0&&j<6)b.bar(arch(a,.06),s.part(.495+.355*Math.cos(a),dir*.397,-.57),.048,stone,0)
  }
  for(const u of [.38,.64,.85]){
   b.bar(s.part(u,dir*.45,-.35),s.part(u,dir*.45,.12),.072,bronze)
   b.gem(s.part(u,dir*.45,.15),[.074,.12,.074],flame)
  }
  b.gem(s.part(.85,dir*.395,-2.76),[.08,.36,.08],gilt,1)
 }
}
// Semicircular shell above the spring. Its open face looks down the watercourse.
function shell(b,x,y,z,r){
 for(let i=-4;i<=4;i++){
  const a=i*.335,u=x-Math.cos(a)*r,v=z+Math.sin(a)*r,h=1.17+1.65*Math.cos(a)
  pillar(b,u,y-.45,v,.099,h+.45)
  crown(b,u,y+h,v,.13,.6)
  const next=a+.335
  if(i<4){
    for(const [base,w,c] of [[-.45,.12,stone],[.26,.034,gilt],[1.1,.054,gilt]]){
     const slope=base===1.1?1.65:0
     b.bar([u,y+base+slope*Math.cos(a),v],[x-Math.cos(next)*r,y+base+slope*Math.cos(next),z+Math.sin(next)*r],w,c,c===stone?0:1)
    }
  }
 }
 b.ring([x,y+2.5,z],1.05,.041,gilt,1,[0,.48,0])
 b.ring([x,y+2.5,z],1.22,.017,flame,2,[0,.48,0])
}
export function canal(scene,m){
 let outlet
 const spring=new Carve(),g=group(scene),basins=[],drops=[],spouts=[],islands=[]
 for(let i=0;i<3;i++){
   const b=new Carve(),island=group(g);islands.push(island)
   const [x,y,z]=pools[i],r=i===2?1.68:1.15
   dais(b,x,y-.04,z,r,10)
   for(const k of [-1,1]){
     const rad=r*1.18
     for(let j=0;j<7;j++){
       const a=(j-3)*.38,cx=x+rad*k*Math.cos(a),cz=z+rad*Math.sin(a)
       const low=y-1.84-.55*Math.cos(a*3)
       b.bar([cx,y-.73,cz],[cx,low,cz],.048,gilt)
       b.bar([cx,low,cz],[x+(cx-x)*.55,y-3.5,z+(cz-z)*.55],.083,stone,0)
       b.gem([cx,low,cz],[.108,.23,.108],ice)
     }
   }
   for(const [lift,w,c] of [[-.69,.107,pearl],[-.84,.045,gilt],[-1,.028,ice]]){
     b.ring([x,y+lift,z],r*1.18,w,c,c===ice?2:c===gilt?1:0,flat)
   }
   const pool=new Carve()
   pool.drum([0,0,0],r*.84,.045,ice,3,48)
   pool.ring([0,.023,0],r*.72,.025,ice,2,flat)
   basins.push(place(pool,m.real,island,[x,y,z]))
   b.drum([x,y-.026,z],r*.81,.018,ink,0,48)
   b.ring([x,y+.024,z],r*.65,.021,gilt,1,flat)
   for(const k of [-1,1])crown(b,x+r*k*.8,y-.02,z-.48*r,.18,i===2?1.56:.91)
   if(i===0){
     shell(b,x,y,z,1.43)
     spring.drum([x,y+1.06,z],.12,2.16,ice,4,14,1.58)
     for(let j=0;j<4;j++)spring.ring([x,y+2.13+.088*j,z],.37+j*.092,.047,j===2?ice:gilt,1,flat)
     spring.orb([x,y+2.72,z],[.68,.68,.68],ice,3)
     spring.ring([x,y+2.72,z],1,.042,gilt,1,[.4,0,.3])
   }
   if(i===2){
     // The lower arc supports suspended columns. Leave the receiving side open.
     const archAt=(a,h,r=2.18)=>[x+Math.sin(a)*r,y+h,z-Math.cos(a)*r]
     const lo=-1.13,step=.371
     for(let j=0;j<=8;j++){
       const a=lo+j*step,[cx,,cz]=archAt(a,0)
       const top=.74+Math.cos(a)*1.44
       pillar(b,cx,y-1.24,cz,.143,top+1.24,true)
       crown(b,cx,y+top,cz,.188,.74)
       b.drum([cx,y-2.31,cz],.22,2.14,blue,0,8,.045)
       b.gem([cx,y-3.46,cz],[.062,.14,.062],flame)
       b.bar(archAt(a,-1.25),archAt(a,-3,.84),.092,gilt,1)
       if(j===8)continue
       const mid=a+step*.5
       for(const [level,r,c,k] of [[-1.23,.177,stone,0],[-1.05,.055,gilt,1],[-1.43,.078,bronze,1],[-.88,.024,ice,2]]){
         b.bar(archAt(a,level),archAt(a+step,level),r,c,k)
       }
       for(let l=0;l<6;l++){
         const u=a+l*step/6,v=u+step/6
         b.bar(archAt(u,top-.18-.32*Math.sin(PI*l/6)),archAt(v,top-.18-.32*Math.sin(PI*(l+1)/6)),.014,gilt,1,5)
       }
       b.gem(archAt(mid,top-.64),[.07,.18,.07],ice)
       b.bar(archAt(mid,-1.38),archAt(mid,-2.23),.014,gilt,1,5)
       b.gem(archAt(mid,-2.38),[.059,.165,.059],gilt,1)
     }
     place(b.facing(0,.53,1.02,true),m.real,island)
     break
   }
   // Keep the dry second flume folded away until the first pool catches
   // water. Otherwise the first fall appears to feed that dead end.
   const flume=i===1?new Carve():b
   const to=lips[i],s=path(flume,[x,y,z],to,.94)
   arcade(flume,s)
   if(i===1)outlet=place(flume.facing(0,.53,1.02,true),m.real,island)
   const flow=new Carve()
   flow.block([0,0,0],[.76,.052,s.len],ice,3)
   const stream=place(flow,m.real,island,s.part(.5,0,-.036))
   stream.quaternion.copy(s.rot)
   spouts.push(stream)
   const tap=new Carve()
   // A capped cataract starts above the lip and projects beyond the channel end.
   const [dx,,dz]=to.map((v,k)=>v-pools[i][k]),span=Math.hypot(dx,dz)
   for(let n=-3;n<=3;n++){
     const x=(dx*overhang-dz*n*.103)/span,z=(dz*overhang+dx*n*.103)/span
     tap.bar([-dz*n*.103/span,-.022,dx*n*.103/span],[x,-.07,z],.068,ice,4,8)
     // A tapered curtain with a fixed centre droplet. No strand extends
     // through the receiving pool in the solved projection.
     const len=fallHeight-.21-.144*Math.abs(n)-.056*(1-Math.cos(n*2.31))
     tap.drum([x,-len/2-.036,z],.081,len,ice,5,9,.59)
     for(let j=0;j<2;j++)tap.gem([x,-len-.089-j*.121,z],[.047,.068,.047],ice,4)
   }
   tap.gem([dx*overhang/span,-fallHeight,dz*overhang/span],[.105,.151,.105],ice,2)
   drops.push(place(tap,m.real,g,to))
   place(b.facing(0,.53,1.02,true),m.real,island)
 }
 const fountain=place(spring,m.real,islands[0])
 const filigree=new Carve()
 for(let j=0;j<3;j++)filigree.ring([0,0,0],1.12+j*.117,j===0?.022:.009,j===2?ice:gilt,1)
 for(let j=0;j<24;j++){
   const ang=TAU*j/24
   filigree.gem([Math.sin(ang)*1.244,Math.cos(ang)*1.244,0],[.025,j%3?.056:.186,.023],j%3?gilt:flame,j%3?1:2,[0,0,-ang])
 }
 const aureole=place(filigree,m.real,g,pools[2])
 const page=new Carve()
 for(const k of [-1,1]){
  for(let l=0;l<5;l++){
   const a=(.23+l*.061)*k
   page.block([k*.42*Math.cos(a),.42*Math.sin(Math.abs(a))+.024*l,0],[l?.835:.9,.022,l?1.09:1.14],l===0?bronze:l===1?gilt:l===4?0xffebba:pearl,l>3?2:l<2?1:0,[0,0,a])
  }
  const xy=(d,z)=>[k*d*Math.cos(.474),d*Math.sin(.474)+.116,z]
  for(const d of [.075,.76])page.bar(xy(d,-.477),xy(d,.477),.008,gilt)
  for(const s of [-1,1])page.bar(xy(.075,s*.477),xy(.76,s*.477),.008,gilt)
  if(k===1)for(let j=0;j<9;j++)page.bar(xy(.15,-.35+j*.083),xy(j%3===2?.5:.68,-.35+j*.083),.008,0x8b5931,0,5)
  else{
    page.ring(xy(.42,0),.238,.011,bronze,0,[PI/2,-.474,0])
    for(let i=0;i<8;i++){
      const angle=i*PI/4
      page.bar(xy(.42,0),xy(.42+.276*Math.sin(angle),.276*Math.cos(angle)),.013,bronze,0,5)
    }
  }
 }
 page.bar([0,.052,-.58],[0,.052,.58],.042,gilt)
 page.bar([0,.06,.54],[-.067,-.35,.68],.027,0x9d3631)
 page.gem([-.067,-.41,.68],[.047,.11,.047],gilt,1)
 const book=place(page,m.real,g,pools[2])
 const glow=light(g,pools[2],2.82,flame,.59)
 const poolsLight=pools.map(p=>light(g,p,1.99,ice))
 return {g,update(stage,t,age){
  const collapse=stage===0?1:stage===1?1-Math.min(1,age*1.63):0
  // Lower the spent forebay below the next sight line under the veil.
  islands[0].position.y=-13*(1-collapse)
  islands[0].visible=collapse>0
  outlet.visible=stage>0
  fountain.visible=collapse>0
  fountain.scale.y=collapse;fountain.position.y=pools[0][1]*(1-collapse)
  for(let j=0;j<3;j++){
   basins[j].visible=j<=stage
   poolsLight[j].visible=j<=stage&&(j!==0||stage===0)
   if(j===2)continue
   drops[j].visible=j===stage
   // The shader supplies the moving highlights. Keep the projected tip fixed.
   spouts[j].visible=j<=stage
   if(j>0&&j<=stage){
     const u=j<stage?1:Math.min(1,age*1.51)
     drops[j].visible=j===stage&&u===1
     spouts[j].scale.z=Math.max(.001,u)
     spouts[j].position.set(...pools[j]).lerp(V(...lips[j]),u*.5).y-=.036
   }
  }
  book.visible=glow.visible=aureole.visible=stage===2
  aureole.position.set(pools[2][0]-.19,pools[2][1]+1.03,pools[2][2]-.6)
  aureole.rotation.set(-.33,.34,t*.075,'YXZ')
  book.position.y=glow.position.y=pools[2][1]+.82*Math.min(1,age*1.6)+.041*Math.sin(t*2)
  book.rotation.y=Math.sin(.5*t)*.12+.19;book.rotation.x=.27
 }}
}
