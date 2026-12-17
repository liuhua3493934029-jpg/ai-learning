// Three compact social cells share the harbour's authored tangent frame.
// West: paper PINWHEELS that stay in hand. The red postbox is still the
// only island prop from which a letter can fly. No registered hit targets.
import {Color,Vector3} from '../phase1/vendor/three.module.js';
import {basis} from '../vertical/model.js';
import {SKY_HARBOR} from '../sky-harbor.js';
const {PI,sin,cos,atan2}=Math, tau=2*PI;
const S=(q,a,b)=>{const n=Math.min(1,Math.max(0,(q-a)/(b-a)));return n*n*(3-2*n)};
const pulse=(q,a,b,c,d)=>S(q,a,b)-S(q,c,d);
const c=(hex,k=1.65)=>new Color(hex).multiplyScalar(k);
const ink=c(0x183d53),teal=c(0x168785),mint=c(0x4ad4c2),red=c(0xe46238),
 cream=c(0xffeccb),gold=c(0xffc653),slate=c(0x435a73),
 board=c(0xe2b479),wood=c(0xa76344),leaf=c(0x40856b),
 grass=c(0x76ad5d),sky=c(0x67d5da),lilac=c(0xa277c1),pink=c(0xd65b7b);
// Low sanded timber, seam edges and short cantilever brackets. No unrooted
// grass slab or new crossing on any bridge. Edge numbers are local to deck.
function deck(r,lod,x,y,z,w,d,edge='south'){
 r.frame(x,y,z);
 r.box(wood,0,-.019,0,w,.038,d);
 for(let i=0;i<5;i++)r.box(i%3?board:cream,w*(i-2)/5,.002,0,w/5-.006,.009,d);
 for(const s of [-1,1])r.box(slate,s*w*.31,-.055,0,.027,.065,d*.83);
 if(edge==='south'){
  r.box(ink,0,.091,d*.47,w,.021,.022);
  for(const a of [-.46,0,.46]){
   r.box(ink,w*a,.044,d*.47,.02,.097,.023);
   if(lod)r.box(gold,w*a,.102,d*.47,.038,.023,.032);
  }
 }
}
function lookout(r,t,lod,ctx){
 const floor=.031;
 deck(r,lod,-.59,floor-.004,.704,.42,.35);
 // An inland brass step and sight notch keep this distinct from a dock.
 r.frame();
 r.box(wood,-.589,.013,.51,.305,.027,.092);
 r.box(teal,-.593,floor+.096,.852,.126,.046,.033);
 r.box(cream,-.593,floor+.114,.843,.072,.014,.041);
 const q=(t+3.6)%29;
 const out=S(q,1.05,4.72),back=S(q,20.05,24.3),p=out-back;
 const late=S(q,2.35,6.15),leave=S(q,17.7,22.55),k=late-leave;
 const wave=ctx.sky?.airship?pulse(q,6.5,7.45,10.8,12.02)*S(ctx.sky.airship.position.z,1.19,1.64):0;
 const wink=pulse(q,13.21,13.88,15.92,16.86),point=pulse(q,11.12,11.69,12.6,13.22);
 const turn=S(q,19.45,20.23)-S(q,26.4,27.24),bturn=S(q,17.2,17.84)-S(q,25.87,26.62);
 const yaw=-PI*.5;
 const vessel=ctx.sky?.airship?.position;
 const gaze=vessel?Math.max(-.58,Math.min(.58,atan2(vessel.x+.55,Math.max(.4,vessel.z-.70)))):0;
 r.socialPerson(-.671+.01*sin(PI*p),floor,.576+.15*p,yaw+PI*turn,denim,cream,{size:.79,
   walk:sin(4*PI*out)-sin(4*PI*back),wave:.92*wave,turn:gaze*(.75-.75*turn)+.72*wink,scarf:gold,
   left:point>0?[.078*point,.061+.166*point,-.055]:undefined});
 r.socialPerson(-.508,floor,.61+.097*k,yaw+PI*bturn,lilac,null,{size:.64,
   walk:sin(4*PI*late)-sin(4*PI*leave),lean:.23*wink,reach:.46*wink*(.86+.14*sin(q*8)),
   turn:gaze*(1-bturn)-.72*wink,wave:.68*wave,scarf:mint,hair:ink});
 return wave>.2?'airship-wave':point>.1?'lookout':wink>.1?'compare-view':p!==0&&p!==1||k!==0&&k!==1?'walk':'quiet';
}
const denim=c(0x426c9a);
// Terrace beside the EAST kiosk, on the outside edge, no new bridge lane.
function planters(r,t,lod){
 const floor=-.033, x=1.809,z=.352;
 deck(r,lod,x,floor-.004,z,.335,.412,'east');
 r.frame();
 r.box(wood,x-.158,-.052,z,.097,.055,.278);
 r.box(teal,x+.143,floor+.052,z-.012,.092,.103,.336);
 r.box(wood,x+.144,floor+.105,z-.012,.085,.014,.31);
 r.box(ink,x+.191,floor+.096,z-.011,.014,.033,.342);
 const q=(t+8.7)%33.2;
 const water=pulse(q,5.47,7.36,12.7,14.51),admire=pulse(q,14.94,16.06,18.97,20.55);
 const sniff=pulse(q,16.42,17.25,18.67,19.52);
 const f=water*(.87+.13*sin(q*2.2));
 const walk=S(q,.78,4.79)-S(q,22.14,25.36);
 const tilt=easeFlower(q);
 // Repeated handful of blue and coral bulbs; their nod passes along the
 // trough only after the water reaches it. Nothing drips off the island.
 for(let i=0;i<5;i++){
   const a=z-.134+i*.06,d=.028*sin(q*2.1+i)*(.26+.74*tilt);
   r.box(leaf,x+.14,floor+.134,a,.014,.07,.014,0,0,d*8);
   r.box(i%2===0?pink:sky,x+.132+d,floor+.169+.01*(i%3),a,.043,.04,.033,0,.24*i,d*4);
   if(lod)r.box(gold,x+.132+d,floor+.191+.01*(i%3),a,.019,.012,.021);
 }
 const hand=[.061+.044*water,.087+.067*water,.048];
 r.socialPerson(x-.027,floor,z+.013-.162*(1-walk),-.43*(1-walk),teal,cream,
  {size:.65,walk:sin(6*PI*walk),reach:.18*water,lean:.28*water,right:hand,scarf:gold});
 r.box(sky,hand[0]+.029,hand[1]-.013,hand[2],.061,.068,.067,0,0,-.19-.68*water);
 r.box(cream,hand[0]+.065,hand[1]-.024-.031*water,hand[2],.054,.018,.025,0,0,-.15-.48*water);
 if(lod&&f>.3){
  r.frame();
  for(let j=0;j<3;j++){
   const s=(j/3+q*4)%1;
   r.box(sky,x+.078+.047*s,zroof(floor,s),z+.057+.012*sin(q+j),.009,.024,.009,0,0,-.3);
  }
 }
 r.socialPerson(x-.018,floor,z+.147,1.01,red,null,{size:.61,turn:1.15*admire-.48*sniff,
  lean:.56*sniff,reach:.71*admire,scarf:leaf,hair:ink});
 return water>.1?'water':sniff>.1?'smell-blooms':admire>.1?'show-growth':'garden';
}
function zroof(floor,s){return floor+.159-.068*s;}
function easeFlower(t){return pulse(t,8.7,10.2,19.4,24.6);}

function pinwheel(r,lod,x,y,z,angle,c1,c2){
 r.box(cream,x,y-.016,z,.011,.072,.011);
 r.box(gold,x+.01,y+.027,z,.025,.027,.026);
 // Clearly attached to a stick, not a flying letter; four petals spin in
 // the local YZ plane. At long range preserve only the silhouette.
 const n=lod?4:2;
 for(let j=0;j<n;j++){
  const a=angle+tau*j/n;
  r.box(j%2?c1:c2,x+.014,y+.026+.047*cos(a),z+.047*sin(a),.013,.058,.034,a+.26);
 }
}
function windToys(r,t,lod){
 const floor=.206,a=-1.685,b=.102;
 deck(r,lod,a,floor-.004,b,.437,.29);
 r.frame();
 r.box(teal,a,floor-.015,b-.167,.351,.037,.061);
 const q=(t+4.1)%23.8,gust=pulse(q,3.9,5.8,13.2,15.9);
 const raise=pulse(q,2.5,4.9,14.7,18.23),echo=pulse(q,4.72,6.61,16.53,19.39);
 const look=pulse(q,8.13,8.81,11.85,13.47);
 const pat=pulse(q,17.14,18.52,19.77,20.59);
 const phase=tau*q/23.8-.58*sin(tau*q/23.8);
 const handsA=[.059+.032*raise,.094+.127*raise,.049];
 r.socialPerson(a-.106,floor,b+.045,-PI*.62,teal,null,{size:.63,right:handsA,hair:wood,scarf:cream,
   turn:.68*look,lean:.15*raise});
 pinwheel(r,lod,...handsA,15*phase,sky,gold);
 const handsB=[.067+.023*echo,.089+.129*echo,.054];
 r.socialPerson(a+.108,floor,b+.052,-PI*.37,red,cream,{size:.65,right:handsB,scarf:lilac,
   turn:-.75*look,reach:.15*pat,lean:.24*gust});
 pinwheel(r,lod,...handsB,12*phase+.64,lilac,mint);
 return gust>.3?'gust':raise>.2||echo>.2?'show-toy':'rest';
}
export function makeSkySocialScenes({socialCount=6}={}){
 const tiers=socialCount>=6?3:socialCount>=4?2:socialCount>=2?1:0;
 if(!tiers)return [];
 const {lon,lat,radius}=SKY_HARBOR,frame=basis([lon,lat,radius]);
 // Region-specific bounds with the original centre as the authoring anchor.
 // Shift translated rigs in factory wrappers only, never re-anchor camera.
 const cells=[
  {id:'sky-lookout',point:[-.59,.18,.70],radius:.54,capacity:85,step:lookout},
  {id:'sky-garden',point:[1.81,.08,.35],radius:.42,capacity:89,step:planters},
  {id:'sky-pinwheels',point:[-1.68,.3,.10],radius:.47,capacity:86,step:windToys}
 ];
 return cells.slice(0,tiers).map(({id,point,radius,capacity,step})=>{
  const [x,y,z]=point,anchor=frame.clone().setPosition(new Vector3(x,y,z).applyMatrix4(frame));
  let rig,local;
  return {id,anchor,radius,capacity,step(r,t,lod,ctx){
   if(ctx.sky?.root.visible===false)return {visibleResidents:0,highDetailResidents:0,action:'away'};
   if(rig!==r){
    rig=r;local={box:r.box,frame:(X=0,Y=0,Z=0)=>r.frame(X-x,Y-y,Z-z),
     socialPerson:(X,Y,Z,yaw,coat,hat,opts)=>r.socialPerson(X-x,Y-y,Z-z,yaw,coat,hat,opts)};
   }
   const action=step(local,t,lod,ctx);
   return {visibleResidents:2,highDetailResidents:lod===2?2:0,action};
  }};
 });
}
