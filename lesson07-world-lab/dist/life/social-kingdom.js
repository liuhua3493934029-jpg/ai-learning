// Windbell neighbours: one bakery bargain and a courtyard ball game.
// Dimensions follow the castle tangent coordinates. Both cells share the life
// clock, visibility, posed residents and instance buffers with the rest of IX.
import * as T from '../phase1/vendor/three.module.js';
import {basis} from '../vertical/model.js';
const {PI,sin,cos,abs,atan2}=Math,R=10.18,rad=PI/180;
const wood=0x9b533d,cream=0xffedbb,ochre=0xefab50,red=0xe84e37,poppy=0xe68042;
const indigo=0x335b9c;
const g=(t,a,b)=>{const s=Math.max(0,Math.min(1,(t-a)/(b-a)));return s*s*(3-2*s)};
const rise=(t,a,b,c,d)=>g(t,a,b)-g(t,c,d);
const mix=(a,b,f)=>a+(b-a)*f;
function plot(surface,x,z,raise,rotation){
 const centre=basis([-69,26,R]),n=new T.Vector3(x,0,z).applyMatrix4(centre).normalize();
 const east=new T.Vector3().setFromMatrixColumn(centre,0);
 const south=new T.Vector3().crossVectors(east,n).normalize();
 const r=surface?.sampleRadius(atan2(n.x,n.z)/rad,Math.asin(n.y)/rad)??R;
 return new T.Matrix4().makeBasis(east.crossVectors(n,south),n,south).multiply(new T.Matrix4().makeRotationY(rotation))
   .setPosition(n.multiplyScalar(r+raise));
}
function loaf(r,x,y,z,heading=0,scale=1,lod=1){
 r.box(0xc16c30,x,y,z,.078*scale,.039*scale,.051*scale,0,heading);
 r.box(ochre,x,y+.016*scale,z,.080*scale,.03*scale,.047*scale,0,heading);
 if(lod===2)for(let i=-1;i<=1;i++){
  const d=i*.020*scale;
  r.box(cream,x+d*cos(heading),y+.032*scale,z-d*sin(heading),.008*scale,.003*scale,.03*scale,0,heading+.41);
 }
}
// The near side has no awning over the customers. There is a single shared
// handoff loaf: tray -> baker -> customer's hands -> bag. Other buns remain on
// the back shelf, so the handoff never appears to clone the held object.
export function bakeryBeat(t) {
 const s=(t+5)%39, travel=rise(s,2.45,5.75,26.28,30.18);
 const behind=.328*(1-travel);
 const offer=rise(s,6.35,7.76,9.1,10.3),take=rise(s,7.24,8.04,9.1,10.7);
 const out=g(s,6.56,8.63),carried=rise(s,9.10,10.34,31.58,33);
 const tuck=g(s,30.15,31.56),stock=g(s,34,35.4);
 const y=.142+.057*offer-.026*carried;
 const px=-.025+.019*sin(PI*travel);
 // Pose the shared centre, then compute EACH hand target relative to its own feet.
 const bread=[px+.017*carried,y,.034-.081*(1-out)+.068*carried];
 return {s,travel,behind,offer,take,carried,tuck,stock,bread};
}
const bakerSize=.82,patronSize=.84, gap=.130;
function bakery(r,t,L,N){
 const {s,travel,behind,offer,take,carried,tuck,stock,bread}=bakeryBeat(t);
 const wait=rise(s,12.4,15.16,24.5,26.3), third=N===6;
 const starch=rise(s,13.54,14.78,22.82,24.05);
 r.frame();
 r.box(0xc2916b,0,-.035,0,.692,.079,.514);
 r.box(cream,0,-.004,0,.687,.016,.51);
 r.box(wood,.041,.058,-.01,.296,.113,.125);
 r.box(ochre,.041,.12,-.01,.32,.022,.142);
 r.box(red,.055,.073,.055,.209,.043,.014);
 r.box(wood,-.162,.139,-.19,.022,.30,.022);
 r.box(wood,.197,.139,-.19,.022,.30,.022);
 r.box(wood,.018,.285,-.19,.396,.02,.029);
 r.box(0x993f34,.218,.184,-.169,.068,.068,.017,0,0,.30);
 for(let i=0;i<5;i++){
  r.box(i%2===0?0xef874e:cream,-.137+i*.074,.324,-.235,.073,.018,.118,.164);
  r.box(i%2===0?0xef874e:cream,-.137+i*.074,.307,-.177,.073,.033,.018,0,0,.035*sin(1.65*t-i));
 }
 if(L){
  r.box(0xa47240,.132,.142,-.026,.124,.017,.084);
  loaf(r,.084,.165,-.015,.31,.68,L);
  loaf(r,.142,.165,-.019,-.1,.62,L);
  loaf(r,.178,.166,-.021,.18,.59,L);
  r.box(ochre,.218,.183,-.157,.037,.021,.008,0,0,-.25);
  if(L===2)for(let j=0;j<5;j++)r.box(0xc9986e,-.238+j*.109,.007,.198,.066,.006,.067,0,.04*(j-2));
 }
 const prep=rise(s,5.76,6.56,8.85,9.26),prepY=mix(.086,(bread[1]-.004)/bakerSize,prep);
 const offerHand=[mix(.031,(gap+bread[2]-.007)/bakerSize,prep),prepY,mix(.063,-bread[0]/bakerSize,prep)];
 r.socialPerson(0,0,-gap,-PI/2,indigo,null,{
   size:bakerSize,hair:0x644356,scarf:cream,lean:.30*offer,
   right:offerHand,wave:.0,turn:mix(.49,-.31,travel)+.21*starch,
 });
 const x=behind, z=gap+.046*sin(travel*PI);
 const patronYaw=PI-PI/2*g(s,4.75,5.69)-PI/2*g(s,26.1,26.72)+PI*g(s,31.8,32.5);
 const handDistance=Math.min(1,take+carried), carryGate=g(s,9.06,10.46)-g(s,31.56,32.8);
 // During the short palm-to-palm interval x≈0 and yaw is north; after
 // the handoff use a local grip and derive the visible loaf from this grip.
 const palm=[mix(.032,(z-bread[2]+.007)/patronSize,handDistance),
   mix(.12,(bread[1]-.003)/patronSize,handDistance),
   mix(-.068,bread[0]/patronSize,handDistance)];
 const stir=4*travel*(1-travel);
 palm[0]=mix(palm[0],.080+.006*sin(8*t)*stir,carryGate);
 palm[1]=mix(palm[1],.145+.008*sin(8*t)*stir+.014*tuck,carryGate);
 palm[2]=mix(palm[2],-.058+.145*tuck,carryGate);
 r.socialPerson(x,0,z,patronYaw,poppy,0xb44b47,{
  size:patronSize,walk:sin(9*t)*4*travel*(1-travel),left:palm,
  wave:.79*rise(s,10.2,10.75,11.43,12.14),lean:.23*take,scarf:cream,
  turn:-.36*starch,hair:0x563646,
 });
 if(L){
  // A bag swings with its owner. The loaf is scaled down inside it while the
  // sold item leaves view, and a new display bun rises from the bread tray.
  r.box(0x8b6946,-.02,.13,.086,.08,.079,.054,0,0,.07*sin(8*t)*travel*(1-travel));
  if(tuck<.995){
   const u=palm[0]+.009,v=palm[2];
   const px=x+patronSize*(u*cos(patronYaw)+v*sin(patronYaw));
   const py=patronSize*(palm[1]+.009-.022*tuck);
   const pz=z+patronSize*(v*cos(patronYaw)-u*sin(patronYaw));
   r.frame();
   loaf(r,mix(bread[0],px,carryGate),mix(bread[1],py,carryGate),mix(bread[2],pz,carryGate),.22+patronYaw*carryGate,1-tuck*.58,L);
  }else if(s>34) {
   r.frame();loaf(r,.132-.157*stock,.142,.018-.065*stock,.22,.76+stock*.24,L);
  }
 }
 if(third){
  r.socialPerson(-.265+.043*wait,0,.192+.036*wait,PI*.63-.56*starch,
   0x359180,0x704827,{size:.80,walk:sin(8.4*t)*4*wait*(1-wait),scarf:cream,
    wave:.48*starch*(.76+.24*sin(6*t)),turn:.33*starch,pack:wood});
 }
 return {visibleResidents:third?3:2,highDetailResidents:L===2?(third?3:2):0,
  phase:take>.7?'bread-handoff':tuck>0&&tuck<1?'put-in-bag':starch>.65?'neighbours':travel>.99?'patron-at-counter':'market'};
}
const COURT=[-.318,.325];
export function ballBeat(t) {
 const s=(t+9)%26;
 const out=g(s,3.25,6.54),keep=g(s,15.34,18.74);
 const run1=rise(s,13.8,17.5,20.37,22.74),run2=rise(s,2.33,5.97,9.41,11.85);
 const wait2=rise(s,7.09,8.12,11.78,12.9),wait1=rise(s,19.15,20.17,23,24.03);
 const x=mix(-.235,.236,out-keep),z=-.079+.077*sin(PI*(out-keep));
 return {s,out,keep,run1,run2,wait1,wait2,ball:[x,.043+.017*abs(sin(8*t))*(4*out*(1-out)+4*keep*(1-keep)),z]};
}
// Two children alternate gentle rolling kicks down a short lawn. When one
// collects the ball the other takes the old position; the observer at the
// plaid blanket tracks the player in possession rather than looping a wave.
function courtyard(r,t,L,N){
 const {s,out,keep,run1,run2,wait1,wait2,ball}=ballBeat(t), adult=N===6;
 r.frame();

 r.box(0xf0bd65,-.241,.011,.203,.284,.013,.167);
 if(L)for(let i=0;i<4;i++){
  r.box(i%2?0xf7df91:0xe58862,-.332+.066*i,.019,.205,.032,.004,.16);
  if(L===2)r.box(0xffdd90,-.238,.021,.144+.035*i,.284,.004,.008);
 }
 r.box(0x9f6b47,-.353,.051,.246,.071,.075,.073);
 if(L){
  r.box(cream,-.354,.093,.246,.067,.012,.053);
  for(const [x,z] of [[-.346,.10],[.234,.185],[-.251,-.168]]){
   r.box(0x5b8753,x,.014,z,.010,.036,.010);r.box(cream,x,.035,z,.034,.013,.026);
  }
 }
 for(let i=0;i<2;i++){
  const move=i?run2:run1,pose=i?wait2:wait1,side=i?1:-1;
  const kick=i?rise(s,14.76,15.24,15.58,16.12):rise(s,2.55,3.21,3.49,3.99);
  const x=COURT[i]-side*.032*move,y=.017*kick;
  const z=mix(-.082,.102,move)+.034*sin(PI*move);
  const dir=i?PI-.49*sin(move*PI):.49*sin(move*PI);
  r.socialPerson(x,y,z,dir,i?0xfaa448:0x288dc2,i?0xcd6547:0xf9d786,{
   size:i?.65:.68,walk:sin(13*t+1.8*i)*4*move*(1-move),lean:kick*.8+pose*.25,
   wave:(.45+.22*sin(7*t))*pose,turn:-side*(.26+.2*kick),scarf:cream,
   hair:i?0x53334d:0x553333,pants:i?0x692d66:indigo});
 }
 if(adult){
  const cheer=rise(s,5.82,6.46,7.84,9)+rise(s,18.08,18.84,20,21.2);
  r.socialPerson(-.176,.012,.259,PI/2+.47*(out-keep),0xb33658,null,{
   size:.78,sit:1,seat:.018,lean:.25+.18*cheer,
   wave:cheer*(.52+.17*sin(8.9*t)),turn:.52*(out-keep-.5),
   scarf:cream,hair:0x593d53,
  });
 }
 r.frame();
 const [x,y,z]=ball,angle=(out-keep)*13.4;
 r.box(red,x,y,z,.073,.071,.073,angle,.39,.43);
 if(L){
  r.box(cream,x,y,z,.077,.025,.078,angle,.39,.43);
  r.box(ochre,x,y,z,.076,.074,.020,angle,.39,.43);
 }
 return {visibleResidents:adult?3:2, highDetailResidents:L===2?(adult?3:2):0,
  phase:(out>0&&out<1)||(keep>0&&keep<1)?'ball-in-play':'waiting-to-roll'};
}
export function makeKingdomSocialScenes({socialCount=6,surface}={}){
 const n=socialCount===6?6:socialCount===4?4:0;
 if(!n)return [];
 return [
  {id:'kingdom-bakery-square',anchor:plot(surface,1.065,2.835,.025,.31),radius:.65,capacity:122,step:(r,t,L)=>bakery(r,t,L,n)},
  {id:'kingdom-picnic-lawn',anchor:plot(surface,.394,3.91,.006,-.08),radius:.642,capacity:92,step:(r,t,L)=>courtyard(r,t,L,n)},
 ];
}

