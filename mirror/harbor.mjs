import {Carve,PI,TAU,flat,ice,gilt,bronze,stone,ink,pearl,blue,flame,dais,pillar,crown} from './craft.mjs'
import {group,light} from './palace.mjs?v=11'
import {berths,LIFT} from './tide.mjs?v=11'
const put=(root,m,b,at=[0,0,0])=>{
 const mesh=b.mesh(m.real)
 root.add(mesh);mesh.position.set(...at)
 return mesh
}
const rust=0xcf582b,jade=0x126374
function sun(b,x,y,z,r){
 b.ring([x,y,z],r,.046,gilt)
 for(let j=0;j<8;j++){
  const a=j*PI/4
  b.gem([x+.85*r*Math.sin(a),y+.85*r*Math.cos(a),z],[.084,.57*r,.076],flame,2,[0,0,-a])
 }
 b.orb([x,y,z],[.49*r,.49*r,.49*r],flame,2)
}
// A little kingfisher, with folded copper-lined wings and a lantern bag.
export function ferrier(root,m){
 const g=group(root),b=new Carve(),feet=[]
 b.orb([0,.59,0],[.35,.444,.326],pearl,0)
 b.orb([0,1.07,0],[.433,.397,.395],jade,0)
 b.orb([0,1.025,.167],[.396,.306,.299],pearl,0)
 b.gem([0,.973,.47],[.137,.097,.25],0xffa632,2)
 for(const k of [-1,1]){
  b.orb([k*.178,1.085,.422],[.061,.081,.052],0x061725,0)
  b.orb([k*.181,1.113,.468],[.016,.02,.016],pearl,2)
  b.orb([k*.34,.596,0],[.137,.239,.237],jade,0)
  b.gem([k*.373,.523,-.145],[.086,.15,.335],ice,2,[0,k*.12,0])
  b.gem([k*.141,1.427,-.13],[.127,.228,.128],k<0?jade:gilt,1,[-.68,0,-k*.32])
  const f=new Carve()
  f.orb([0,.102,.068],[.115,.107,.194],rust,0)
  feet.push(put(g,m,f,[k*.146,0,0]))
 }
 b.ring([0,.823,0],.302,.086,rust,0,flat)
 b.gem([-.29,.696,-.31],[.135,.092,.416],rust,0,[-.24,.42,0])
 b.bar([-.197,.83,.22],[.275,.48,.222],.037,bronze)
 b.orb([.249,.502,.204],[.155,.17,.13],gilt)
 b.gem([.294,.505,.34],[.055,.091,.04],ice)
 const bird=put(g,m,b)
 const onBack=new Carve()
 sun(onBack,0,1.81,0,.24)
 const badge=put(g,m,onBack)
 const shade=new Carve()
 shade.drum([0,0,0],.37,.016,ink)
 const shadow=put(root,m,shade)
 const animate=(s,t)=>{
  g.position.set(...s.pos);g.position.y+=.045
  shadow.position.copy(g.position);shadow.position.y-=.014
  const w=s.walk,stride=w?Math.sin(w.f*10*PI):0
  if(w){
   const [x,,z]=s.sites[w.to],from=s.sites[w.from]
   g.rotation.y=Math.atan2(x-from[0],z-from[2])
  }else g.rotation.y=.25*Math.cos(t*1.7)
  feet[0].position.z=stride*.123;feet[1].position.z=-stride*.123
  bird.position.y=Math.abs(stride)*.072+.025*Math.sin(t*3)
  bird.rotation.z=.048*stride
  badge.visible=s.sun&&!s.arrived
 }
 animate.root=g
 return animate
}

export function* harbor(scene,m){
 const g=group(scene),b=new Carve(),deck=group(g),arm=group(deck)
 g.visible=false
 const d=new Carve(),r=new Carve(),sash=new Carve(),spark=new Carve()
 const [,spring,door,solar]=berths
 for(const [i,[x,y,z]] of berths.entries()){
   dais(b,x,y,z,1.36,i<2?9:12)
   b.drum([x,y+.003,z],1.02,.018,i===1?jade:blue,0,36)
   b.ring([x,y+.02,z],.894,.029,gilt,1,flat)
   for(let j=0;j<12;j++){
    const a=j*TAU/12
    b.gem([x+.732*Math.sin(a),y+.023,z+.732*Math.cos(a)],[.057,.023,.144],pearl,0,[0,a,0])
   }
   for(const k of [-1,1]){
    const u=x+k*(i<2?1.32:1.17),v=z+(i<2?.31:-.73)
    const h=i===2?2.49:i===3?1.32:.47
    pillar(b,u,y-1.07,v,.152,h+1.07)
    crown(b,u,y+h,v,.226,i===2?1.1:.69)
    b.drum([u,y-2.52,v],.176,2.93,blue,0,8,.061)
    b.gem([u,y-4.143,v],[.06,.23,.06],flame)
    for(let j=0;j<4;j++){
     const a=j*PI/6
     b.bar([u,y-.25,v],[x+k*1.23*Math.cos(a),y-.72,z+1.12*Math.sin(a)],.033,gilt)
    }
   }
   yield
 }
 const [x,y,z]=door
 b.arch(x,y+2.36,z-.73,1.028,.294,.421,pearl)
 for(const a of [1.04,1.32,1.46])b.ring([x,y+2.36,z-.486],a,.043,gilt,1,undefined,PI,44)
 for(let j=-4;j<=4;j++){
   const h=2.45+Math.sqrt(1-(.215*j)**2)
   sash.bar([j*.215,0,0],[j*.215,h,0],.038,bronze)
 }
 for(const k of [-1,1])sash.bar([k*.98,.03,0],[-k*.98,2.45,0],.044,gilt)
 sun(sash,0,1.38,.15,.393)
 const gate=put(g,m,sash.facing(0,.66,0),[x,y,z-.6])
 const [u,v,w]=solar
 for(let j=0;j<3;j++)b.ring([u,v+1.31,w-.76],1.025+.18*j,.048-j*.016,j===1?flame:gilt,j===1?2:1)
 sun(spark,0,0,0,.58)
 const star=put(g,m,spark,solar)
 yield

 // The pressure plate has the same blue stone as the lift control.
 const pumpRoot=group(g,spring),pump=new Carve()
 pumpRoot.rotation.y=-PI/4
 pump.arch(0,1.22,0-.82,.782,.18,.302,stone,0,16)
 pump.ring([0,1.22,0-.62],.814,.036,gilt,1,undefined,PI)
 for(const k of [-1,1])pillar(pump,0+k*.876,-.04,0-.82,.104,1.36)
 pump.ring([0,1.28,0-.63],.406,.045,gilt)
 pump.gem([0,1.377,0-.58],[.212,.4,.212],ice,2)
 const spout=new Carve()
 for(let k=-2;k<=2;k++)spout.drum([k*.113,.57,-.61],.071,1.05,ice,5,8,.76)
 spout.drum([0,.022,0],.686,.011,ice,3)
 const valve=put(pumpRoot,m,spout)
 put(pumpRoot,m,pump.facing(PI/4,.66,0))
 yield
 // Recessed cistern and exposed piston below the moving ferry.
 dais(b,0,-1.65,0,1.5,10)
 for(let j=0;j<6;j++){
  b.ring([0,-1.53+.177*j,0],1.11,.049,bronze,1,flat)
 }
 for(const [h,width,dy,c] of [[.17,1.221,-.087,pearl],[.059,1.232,-.2,gilt],[.19,1.098,-.32,blue],[.047,1.113,-.44,gilt]]){
   d.drum([0,dy,0],width,h,c,c===gilt?1:0,32)
 }
 d.drum([0,-1.84,0],.553,2.92,ink,1)
 for(let j=0;j<8;j++)d.ring([0,-.465-j*.37,0],.573,.04,gilt,1,flat)
 d.drum([0,.008,0],.935,.021,ink)
 d.ring([0,.022,0],.904,.034,gilt,1,flat)
 put(deck,m,d.facing(0,.66,0))
 yield
 // Sliding gangway runs from the deck rim at z=1.04 to the quay at z=3.94.
 r.block([0,-.111,1.45],[1.074,.195,2.9],ink,0)
 for(let j=0;j<12;j++)r.block([0,-.021,(j+.5)*2.9/12],[.882,.052,.221],pearl,0)
 for(const k of [-1,1]){
  r.bar([k*.526,0,0],[k*.526,0,2.9],.051,gilt)
  r.bar([k*.526,-.276,0],[k*.526,-.276,2.9],.046,gilt)
  for(let j=0;j<6;j++)r.gem([k*.517,-.139,(j+.5)*2.9/6],[.073,.168,.17],blue,0)
 }
 const span=put(arm,m,r,[0,0,1.04])
 const stream=new Carve()
 for(const k of [-1,1])stream.block([k*.402,.012,-1.45],[.11,.036,2.9],ice,5)
 const channel=put(arm,m,stream,[0,0,3.94])
 const tank=new Carve()
 tank.drum([0,.5,0],1.081,1,ice,5,36)
 const water=put(g,m,tank,[0,-1.628,0])
 const trim=new Carve()
 trim.ring([0,.035,0],.97,.042,ice,2,flat)
 const charged=put(deck,m,trim)
 const circle=new Carve()
 circle.ring([0,.047,0],.775,.067,flame,2,flat)
 const target=put(g,m,circle),response=light(g,[0,0,0],2.85,0xff6633)
 const enabled=light(g,[0,0,0],2.5,ice)
 put(g,m,b.facing(0,.66,0))
 yield
 const actor=ferrier(g,m)
 return {g,contact:()=>actor.root.position.distanceToSquared({x:berths[2][0],y:LIFT+.045,z:berths[2][2]})<1e-9,update(s,t){
   actor(s,t)
   deck.position.y=s.level*LIFT
   arm.rotation.y=(s.turn-.5)*PI/2
   span.scale.z=.39+.61*s.reach
   charged.visible=s.water===1
   water.visible=s.water>0
   water.scale.y=.95*s.water+s.level*LIFT
   valve.visible=s.open
   channel.visible=s.open&&s.dock===1
   channel.scale.z=Math.min(1,s.water*2.3)
   gate.position.y=y+s.gate*3.72;gate.visible=s.gate<1
   star.visible=!s.sun
   star.position.y=v+1.32+.1*Math.sin(2.9*t)
   response.visible=s.flash>0
   response.position.set(...(s.sites[s.reject]||spring));response.position.y+=.76
   response.material.uniforms.power.value=s.flash*3
   target.visible=enabled.visible=s.next>=0
   if(target.visible){
     target.position.set(...s.sites[s.next])
     target.scale.setScalar(.95+.082*Math.cos(t*4))
     enabled.position.copy(target.position);enabled.position.y+=.23
   }
 }}
}
