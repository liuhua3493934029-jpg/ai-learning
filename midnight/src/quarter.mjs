import * as T from '../preflight/package/build/three.module.js';
import {batch,halos,tau} from './station-art.mjs';
import {wetPaving} from './district-weather.mjs';
import {LOW,HIGH,CX,CZ,RADIUS} from './gravity.mjs';

const ink=0x15203b,stone=0x425478,slate=0x273754,trim=0x8294bb,bronze=0xb57a49,
 gold=0xffcd79,white=0xffefbb,ice=0x86eaff,blue=0x3da2cf;
const sides=[-1,1];
function torus(art,x,h,z,r,c,n=48,w=.045){
 for(let i=0;i<n;i++){
  const point=a=>[x+r*Math.cos(a),h,z+r*Math.sin(a)];
  art.beam(c,point(i*tau/n),point((i+1)*tau/n),w);
 }
}
// The suspended street is modelled in its own right-handed frame. Support
// volumes use the very same dimensions, transformed into world coordinates.
export function buildQuarter(scene,R,world,field,birds=false){
 const root=new T.Group();scene.add(root);
 const lamps=[];
 const solid=(x,y,z,w,h,d)=>world.createCollider(R.ColliderDesc.cuboid(w/2,h/2,d/2).setTranslation(x,y,z));
 const rotors=[],crowns=[];
 function street(up){
  const inverted=up<0,y=inverted?HIGH:LOW;
  const group=new T.Group();root.add(group);
  group.position.set(0,y,CZ);group.rotation.x=inverted?Math.PI:0;
  const pavingArt=inverted?batch(group):null;
  const art=batch(group),{box,beam,round,disc}=art;
  const hull=(x,h,z,w,b,d)=>solid(x,y+up*h,CZ+up*z,w,b,d);
  function paving(a,b,width){
   const n=Math.ceil(b-a),m=Math.ceil(width/.78);
   hull((a+b)/2,-.34,0,b-a,.68,width);
   box(ink,(a+b)/2,-.55,0,b-a,1.04,width);
   for(let i=0;i<n;i++)for(let j=0;j<m;j++){
    const x=a+(i+.5)*(b-a)/n,z=((j+.5)/m-.5)*width;
    (pavingArt??art).box(new T.Color(inverted?0x536893:0x435877).multiplyScalar(.7+.25*Math.sin(i*5+j*14)),
     x,-.054,z,(b-a)/n-.012,.104,width/m-.012);
   }
   for(const s of sides){
    box(bronze,(a+b)/2,-.21,s*width/2,b-a,.13,.06);
    box(gold,(a+b)/2,.008,s*.17,b-a,.014,.029);
    box(ice,(a+b)/2,.008,s*(width/2-.14),b-a,.014,.052);
   }
  }
  function fence(x,z,w,d){
   hull(x,.59,z,w,1.18,d);
   box(slate,x,.18,z,w,.36,d);
   box(gold,x,1.12,z,w,.07,d);
   const n=Math.ceil(Math.max(w,d)/.45);
   for(let i=0;i<=n;i++)box(bronze,x+(w>d?w*(i/n-.5):0),.72,z+(d>w?d*(i/n-.5):0),.06,.78,.06);
  }
  if(!inverted){
   paving(38.5,42,3.8);paving(42,48,6.4);
   fence(47.92,0,.16,6.4);
   for(const s of sides){
    fence(40.25,s*1.86,3.5,.11);fence(45,s*3.12,6,.15);
    fence(42,s*2.5,.16,1.34);fence(38.42,s*2.43,.16,1.16);
   }
  }else{
   paving(41.6,49,7.4);paving(49,54,4.2);paving(54,61.6,9.6);
   fence(41.7,0,.16,7.4);if(!birds)fence(61.5,0,.16,9.6);
   for(const s of sides){
    fence(45.3,s*3.62,7.4,.16);fence(49,s*2.9,.16,1.6);
    fence(54,s*3.38,.16,2.64);fence(57.8,s*4.72,7.6,.16);
    // Moonlit houses, steep copper roofs and slit windows below the old skyline.
    const z=s*5.98;
    for(const [i,x] of [43.5,47.4,51.3,55.2,59.1].entries()){
     const height=5.8+Math.sin(i*7+s)*1.65;
     box(i%2?slate:stone,x,height/2,z,3.83,height,2.21);
     hull(x,height/2,z,3.83,height,2.21);
     for(const h of [.3,3.13,height])box(bronze,x,h,z,3.96,.13,2.47);
     for(const a of [-1,1]){
      box(ink,x+a*.88,height+.92,z,2.65,.18,2.67,0,0,-a*.82);
      box(trim,x+a*.88,height+.95,s*4.64,2.71,.11,.11,0,0,-a*.82);
     }
     for(const a of [-1.19,0,1.19]){
      box(ink,x+a,1.75,s*4.851,.84,1.93,.09);
      box(i%3?gold:blue,x+a,1.75,s*4.79,.61,1.71,.059);
      box(bronze,x+a,1.75,s*4.73,.052,1.74,.05);
      box(bronze,x+a,2.22,s*4.73,.68,.065,.05);
     }
    }
    for(const x of [49,54,60.5]){
     const z=s*(x===60.5?4.24:1.96);
     hull(x,1.51,z,.22,3.02,.22);
     round(ink,x,1.25,z,.084,2.5);round(bronze,x,.3,z,.19,.6);
     round(white,x,2.72,z,.22,.57);round(bronze,x,3.21,z,.36,.51,true);
     lamps.push([x,HIGH-2.74,CZ-z,1.38]);
    }
    // A pair of wind-bent, silver-leaved trees. Forks follow the branch axis.
    const z0=s*3.46,x=57.2;
    hull(x,1.5,z0,.48,3,.48);round(bronze,x,.2,z0,.61,.39);
    beam(0x58384b,[x,0,z0],[x+.3,2.93,z0],.26);
    for(let i=0;i<13;i++){
     const a=tau*i/13,r=.62+.69*Math.abs(Math.sin(i*31)),h=3.3+.92*Math.sin(i*11);
     const X=x+.33+r*Math.cos(a),Z=z0+r*Math.sin(a);
     beam(0x765064,[x+.18,1.92,z0],[X,h,Z],.089);
     for(let k=0;k<3;k++)round([0x445589,0x6c82b3,0xb7d9ed][k],X,h+k*.24,Z,.72-k*.12,.49,true);
    }
   }
   // A celestial instrument at the cul-de-sac: time opens the outer orbits.
   const x=60.12;
   const lock=hull(x,1.5,0,.86,3,1.12);
   const pedestal=new T.Group();group.add(pedestal);
   const parts=batch(pedestal);
   parts.round(ink,x,.24,0,1.1,.48);parts.round(bronze,x,.52,0,.92,.1);
   parts.round(white,x,2.48,0,.41,1,true);parts.round(gold,x,1.91,0,.24,.19);parts.finish();
   const bars=new T.Group();group.add(bars);
   const door=birds?hull(61.5,1.05,0,.15,2.1,5.84):null;
   if(birds){
    const lattice=batch(bars);
    for(let i=-7;i<=7;i++)lattice.box(bronze,61.5,1.04,i*.388,.105,2.08,.061);
    for(const h of [.25,1.75,2.06])lattice.box(gold,61.5,h,0,.13,.068,5.84);
    lattice.finish();
   }
   const orbits=new T.Group();group.add(orbits);orbits.position.set(x,2.38,0);
   const stars=batch(orbits);
   for(const r of [1.27,1.58,1.76])stars.disc(r===1.58?ice:gold,0,0,0,r,true);
   for(let i=0;i<16;i++){
    const a=i*tau/16;
    stars.box(white,0,1.54*Math.cos(a),1.54*Math.sin(a),.1,i%4?.19:.72,.082,a);
   }
   const rim=stars.finish();
   // A permanent bloom at the end of the stroke distinguishes completion
   // from pausing halfway. The two clockwork trees frame the opened iris.
   const iris=new T.Group();group.add(iris);iris.position.set(x-.14,2.38,0);
   const petals=batch(iris);
   for(let i=0;i<12;i++){
    const a=i*tau/12;
    for(const s of sides){
     const point=(r,b)=>[0,r*Math.cos(b),r*Math.sin(b)];
     const shoulder=point(1.66,a+s*.195);
     petals.beam(ice,point(.52,a),shoulder,.068);
     petals.beam(white,shoulder,point(i%2?1.95:2.32,a),.066);
    }
   }
   petals.finish();
   const anchor={x,y:HIGH-1,z:CZ};
   orbits.name='starOrbits';
   field.register({id:'astrolabe',length:1.8,position:anchor,sample(t){
    const q=t/1.8,opened=T.MathUtils.smoothstep(q,.38,1);
    if(birds){
     const lift=T.MathUtils.smoothstep(q,.45,1);
     iris.position.y=orbits.position.y=2.38+3.57*lift;
     pedestal.position.y=-3.25*lift;
     lock.setTranslation({x,y:HIGH-1.5+3.25*lift,z:CZ});
     bars.position.y=-2.3*lift;
     door.setTranslation({x:61.5,y:HIGH-1.05+2.3*lift,z:CZ});
    }
    orbits.rotation.set(q*Math.PI,.94*Math.sin(Math.PI*q),0);
    rim.material.color.setRGB(1,1+opened*.43,1+opened);
    iris.visible=q>.38;iris.scale.setScalar(.12+.88*opened);
    iris.rotation.x=(1-opened)*Math.PI/3;
   }});
   // Counter-rotation continues above the open passage, independent
   // of the locked pedestal, door and colliders.
   field.register({id:'astrolabeEcho',position:anchor,
    canSample:()=>field.get('astrolabe').time>=1.8,
    sample(t){
     if(!t)return;
     orbits.rotation.x=Math.PI+t*tau/10;
     iris.rotation.x=-t*tau/18;
    }});
  }
  // Paired landing dials. The open centre is clear of all pendulums.
  round(ink,CX,.004,0,RADIUS,.012);
  for(const r of [1.3,2.14,2.53])torus(art,CX,.022,0,r,r===2.14?ice:gold);
  for(let k=0;k<24;k++){
   const a=k*tau/24;
   box(k%3?gold:white,CX+2.33*Math.cos(a),.028,2.33*Math.sin(a),.27,.022,.064,0,-a);
  }
  for(const s of sides){
   const z=2.94*s;
   hull(CX,1.78,z,.46,3.56,.42);
   round(stone,CX,1.65,z,.22,3.3);
   for(const h of [.17,2.17,3.34])round(bronze,CX,h,z,.37,.23);
   round(ice,CX,3.88,z,.26,.91,true);
   lamps.push([CX,y+up*3.67,CZ+up*z,1.19]);
  }
  // Upper and lower bells face the player on both approaches, leaving headroom.
  // Keep the beam outside the swept capsule even at the edge of the dial.
  const b=inverted?41.32:48.68;
  // Keep the bell behind the upper landing above the jumping camera.
  const rise=inverted?1.72:0;
  for(const s of sides){
   box(stone,b-.47*up,-.18,s*2.48,1.62,.36,.78);
   beam(bronze,[b,-.33,s*2.48],[b-1.14*up,-1.02,s*2.48],.16);
   round(slate,b,2.17+rise/2,s*2.48,.205,4.34+rise);
   hull(b,2.17+rise/2,s*2.48,.41,4.34+rise,.41);
   for(const h of [.3,3.17+rise,4.22+rise])round(gold,b,h,s*2.48,.28,.19);
  }
  box(bronze,b,4.38+rise,0,.4,.28,5.41);hull(b,4.38+rise,0,.4,.28,5.41);
  for(const [h,r,d,c] of [[4.03,.13,.52,bronze],[3.67,.45,.27,gold],[3.22,.56,.66,blue],[2.85,.74,.16,gold],[2.61,.14,.34,white]])
   round(c,b,h+rise,0,r,d);
  hull(b,3.31+rise,0,1.4,1.7,1.4);
  const crown=new T.Group();group.add(crown);crown.position.set(b,3.41+rise,0);crowns.push(crown);
  const ring=batch(crown);
  for(const r of [1.13,1.37])ring.disc(ice,-.06,0,0,r,true);
  for(let i=0;i<12;i++){
   const a=i*tau/12;
   ring.box(white,0,1.23*Math.cos(a),1.23*Math.sin(a),.19,.41,.114,a);
  }
  const mesh=ring.finish();mesh.material.side=T.DoubleSide;
  const rotor=new T.Group();group.add(rotor);rotor.position.set(CX,.06,0);
  const ticks=batch(rotor);
  for(let i=0;i<12;i++){
   const a=i*tau/12;
   ticks.box(ice,1.7*Math.cos(a),0,1.7*Math.sin(a),.47,.05,.097,0,-a);
  }
  ticks.finish();rotors.push(rotor);
  art.finish();
  if(pavingArt)wetPaving(pavingArt.finish().material,lamps.filter(l=>l[1]>6));
 }
 street(1);street(-1);halos(root,lamps);
 // Three strikes lower a real barrier. Its silhouette reveals the second dial.
 const lock=new T.Group();root.add(lock);
 const lattice=batch(lock);
 for(const s of sides)lattice.box(bronze,0,.83,1.84*s,.12,1.66,.18);
 for(const h of [.22,.98,1.52])lattice.box(gold,0,h,0,.15,.088,3.8);
 for(let k=-4;k<=4;k++)lattice.box(slate,0,.85,k*.4,.084,1.31,.084);
 lattice.finish();
 const barrier=solid(38.53,LOW+.85,CZ,.16,1.7,3.8);
 function sync(){
  const t=field.get('bell').time;
  const y=LOW-.64*t/2.4-1.2*Math.max(0,(t-1.6)/.8);
  barrier.setTranslation({x:38.53,y:y+.85,z:CZ});
  lock.position.set(38.53,y,CZ);
  return t>=2.4;
 }
 sync();
 function update(camera,g,roll){
  root.visible=camera.position.x>13;
  const phase=g.charge*tau+roll;
  for(const rotor of rotors){rotor.rotation.y=phase;rotor.position.y=.06+g.charge*.88;}
  for(const crown of crowns){crown.rotation.x=phase;crown.scale.setScalar(1+g.charge*.29);}
 }
 return {sync,update};
}
