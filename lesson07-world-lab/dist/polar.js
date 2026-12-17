// Snowline • local east +x, south +z. The two existing intercity rail lines
// meet at the clock; no new timers, shadow passes or train simulation.
import * as T from './phase1/vendor/three.module.js';
import {sphereNormal} from './zones.js';
const {sin,cos,PI,abs}=Math;
const axis=sphereNormal(169,68),east=sphereNormal(259,0),south=east.clone().cross(axis);
const normal=(x,z,v)=>v.copy(axis).multiplyScalar(10.18).addScaledVector(east,x).addScaledVector(south,z).normalize();
export function polarLook(u,out){
 return normal(-.57+2.19*u,.29-.48*u+.17*sin(PI*u),out);
}
export function polarLens(n,p,a){
 const s=T.MathUtils.smoothstep;
 return 1+.998*(1-s(a,.92,1.42))*s(n.dot(axis),.755,.978)*s(p,.816,1);
}
export function buildPolar({living=false,at,draw,box,peb,drum,beam,detail,footprint,shape,pick,rnd,rails}){
 const snow=0xf5fbff,powder=0xc7e5f4,shadow=0x80abc3,nut=0x863a24,
  red=0xe33929,ink=0x24394a,glass=0xffbf39,ivory=0xffefd0;
 // A tessellated snow apron hugs the sphere. Taper towards bare grass
 // while keeping platform and track beds clear of it.
 const v=new T.Vector3(),xyz=[],indices=[];
 for(let i=0;i<=60;i++){
  const a=2*PI*i/60,L=3.19+.21*sin(5*a)+.154*cos(8*a)+.089*sin(13*a);
  for(let j=0;j<=10;j++){
   const d=L*j/10;
   normal(d*sin(a),-.29+d*cos(a)*.916,v).multiplyScalar(j===10?10.158:10.205);
   xyz.push(v.dot(east),v.dot(axis)-10.18,v.dot(south));
   const k=xyz.length/3-1;
   if(i&&j){indices.push(k-12,k-11,k);if(j>1)indices.push(k-12,k,k-1)}
  }
 }
 at(0,0,0,0,10.18);
 draw(shape('snow',()=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
 }),0xb7daff,0,0,0,1,1,1);
 // Paint facets separately: a leaning wall of blue ice, a broken cornice and
 // alternating slivers of shadow. The ice is opaque, not a glass overlay.
 const tri=shape('ice-tri',()=>{
   const g=new T.BufferGeometry();
   g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(9),3));return g;
 });
 function face(c,A,B,C){
   tri.attributes.position.array.set([...A,...B,...C]);tri.computeVertexNormals();
   draw(tri,c,0,0,0,1,1,1);
 }
 function glacier(x,z,w,h,lean){
   at(x,z);
   const foot=[],seam=[],rim=[],tip=[lean,h,-.04];
   for(let i=0;i<7;i++){
     const a=2*PI*i/7,dx=w*sin(a),dz=.85*w*cos(a),t=.59+rnd()*.27;
     foot.push([dx,-.09,dz]);
     seam.push([.68*dx+.74*lean,h*t,.63*dz]);
     rim.push([.41*dx+lean,h*(.88+.08*rnd()),.38*dz]);
   }
   for(let i=0;i<7;i++){
    const j=(i+1)%7;
    face(pick([0x2580b0,0x3daccd,0x467cba]),foot[i],foot[j],seam[j]);
    face(pick([0x60c9ea,0x82e3ee,0x46b7e5]),foot[i],seam[j],seam[i]);
    face(0xb7ecff,seam[i],seam[j],rim[i]);
    face(0xe3fcff,rim[i],seam[j],rim[j]);face(snow,rim[i],rim[j],tip);
   }
 }
 for(const m of [[-1.97,-1.51,.78,1.12,.22],[-1.12,-1.95,.91,1.63,-.19],[-.48,-2.18,.84,1.35,.23],
   [.41,-2.15,.86,2.03,.16],[1.04,-1.92,.75,1.57,-.12],[1.73,-1.57,.79,1.29,.24],[2.29,-1.41,.53,.87,.15],
   [1.61,.31,.42,.17,.084],[2.12,.29,.51,.244,.19],[2.43,.06,.36,.21,.08]]){
   glacier(...m);
 }
 // Take the actual northern rail splines, not a separate approximation.
 // Both the sleepers and the ice arch use their tangent and local normal.
 const point=new T.Vector3(),ahead=new T.Vector3();
 function track(s){
  const route=rails[s<0?0:1],along=(s<0?1:0)+s/route.len;
  route.point(along,point);route.point(along+.001,ahead);
  const x=10.18*point.dot(east)/point.dot(axis),z=10.18*point.dot(south)/point.dot(axis);
  ahead.sub(point);at(x,z,-Math.atan2(ahead.dot(south),ahead.dot(east)));
 }
 detail(()=>{
  for(let i=-26;i<26;i++){
   track(i*.121+.06);
   box(0x74513c,0,.031,0,.047,.013,.224);
   for(const sign of [-1,1])box(ink,0,.041,.065*sign,.132,.016,.019);
  }
 });
 for(const s of [1.71,1.97,2.23]){
   track(s);
   for(const k of [-1,1])box(0x64cde7,0,.168,.352*k,.282,.372,.17);
   for(let i=-4;i<4;i++){
     const p=i=>[0,.306+.33*cos(PI*i/8),.35*sin(PI*i/8)];
     beam(i%2?0x93ddf6:0x7bcbe9,p(i),p(i+1),.272,.151);
   }
   peb(snow,0,.70,0,.46,.17,.58);
 }
 function lodge(x,z,w,h,d,yaw,tint,station=false){
   at(x,z,yaw);
   footprint(shadow,w*1.38,d*1.53,.034);
   box(ink,0,.084,0,w+.035,.15,d+.047);
   box(tint,0,.1+h/2,0,w,h,d);
   const y=.1+h,span=d*.5+.078,rise=.81*span,angle=Math.atan(.81);
   const gable=shape('alpine-gable',()=>{
     const g=new T.BufferGeometry();
     g.setAttribute('position',new T.Float32BufferAttribute([.5,0,-.5,.5,1,0,.5,0,.5,-.5,0,.5,-.5,1,0,-.5,0,-.5],3));
     g.computeVertexNormals();return g;
   });
   draw(gable,tint,0,y,0,w,rise,d);
   for(const k of [-1,1]){
     box(ink,0,y+rise*.5,k*span*.5,w+.13,.075,span*1.36,angle*k);
     box(snow,0,y+rise*.5+.052,k*span*.5,w+.158,.069,span*1.29,angle*k);
     for(const q of [-1,1]){
      box(glass,q*w*.322,y-.47*h,k*(.5*d+.012),.145*w,h*.436,.029);
      detail(()=>{
       box(nut,q*w*.322,y-.47*h,k*(.5*d+.034),.017,h*.45,.018);
       box(ivory,q*w*.322,y-.716*h,k*(.5*d+.034),.186*w,.023,.045);
       box(nut,q*w*.474,y-.5*h,k*.5*d,.038,h,.05);
      });
     }
     box(ink,0,.109+.355*h,k*(d*.5+.009),.2*w,.71*h,.038);
     box(glass,0,.109+.516*h,k*(d*.5+.03),.128*w,.232*h,.014);
     box(glass,k*w*.503,y-.444*h,0,.021,h*.382,d*.41);
     detail(()=>{
       box(ivory,k*(w*.5+.013),y-.444*h,0,.025,.019,d*.44);
       box(nut,k*(w*.5+.018),y-.444*h,0,.03,h*.4,.022);
       box(ivory,0,y-.03,k*span,w+.08,.025,.042);
     });
   }
   box(nut,-w*.31,y+rise*.95,-.074,.093,.36,.092);
   box(powder,-w*.31,y+rise*.95+.176,-.074,.135,.056,.139);
   if(!station)return;
   // Post-office clock tower with a pennant, striped canopy and mail slot.
   const X=.37;
   box(red,X,.63,.035,.391,1.14,.374);
   box(ink,X,1.124,.035,.453,.081,.461);
   box(ivory,X,.755,.035,.435,.066,.436);
   drum(ink,X,1.363,.035,.363,.412,.095,4,PI/4);
   drum(snow,X,1.414,.035,.325,.38,.095,4,PI/4);
   box(nut,X,1.691,.035,.023,.247,.023);
   box(red,X+.126,1.748,.035,.249,.108,.022);
   const clock=shape('snowline-clock',()=>new T.CylinderGeometry(1,1,1,16).rotateX(PI/2));
   for(const k of [-1,1]){
    draw(clock,ink,X,.943,.035+k*.194,.132,.132,.034);
    draw(clock,ivory,X,.943,.035+k*.217,.112,.112,.028);
    detail(()=>{
     const b=.035+k*.239;
     beam(ink,[X,.943,b],[X-.041,.986,b],.018);
     beam(ink,[X,.943,b],[X+.066,.976,b],.016);
    });
   }
   detail(()=>{
    for(let i=-4;i<=4;i++)box(i%2?ivory:red,i*.080-.126,.433,.338,.081,.044,.219,.31);
    for(const k of [-1,1])box(nut,-.126+k*.314,.253,.413,.034,.327,.034);
    box(red,.52,.231,.347,.118,.229,.13);
    box(ink,.52,.281,.417,.082,.026,.016);
    box(ivory,.52,.356,.347,.139,.038,.14);
   });
 }
 at(-.18,-.564,.329);
 box(0x80614d,0,.057,0,2.374,.125,.593);
 box(0xc29870,0,.122,.273,2.40,.038,.086);
 detail(()=>{for(let i=-12;i<=12;i++)box(0xb88e61,i*.092,.115,.128,.087,.018,.262)});
 lodge(-.20,-.716,1.225,.497,.535,.329,0xc34529,true);
 for(const args of [[-1.43,-.324,.648,.368,.424,.427,0x985332],[-1.973,.019,.545,.295,.406,.475,0xe37927],
   [1.02,-.92,.634,.318,.38,.18,0x8a4730],[-.953,1.448,.685,.416,.436,.387,0xc45129],[-.232,1.835,.492,.324,.376,-.204,0x378289],
   [.749,1.294,.733,.394,.426,-.471,0xdb6435]])lodge(...args);
 // Pack spruce into windbreaks, preserving the view across the tracks.
 for(const [x,z,h] of [[-2.49,.35,.82],[-2.32,-.47,1.22],[-2.51,-.18,.66],[-1.74,-.922,.91],[-1.336,-1.084,.635],
  [-.853,-1.006,.721],[-.10,-1.438,.97],[.19,-1.43,.78],[.811,-1.47,.875],[1.46,-1.06,.65],
  [-1.73,1.41,.844],[-1.41,1.808,.72],[-1.024,2.04,.87],[-.58,2.179,.68],[.035,1.24,.476],
  [.395,1.839,.683],[.54,2.164,.48],[1.318,1.34,.76],[1.589,1.17,.916],[1.644,.912,.473],
  [1.993,.948,.553],[-.591,.745,.454],[.715,.412,.637],[1.139,.334,.464],[-1.582,.314,.626]]){
  at(x,z,rnd()*3);footprint(shadow,h*.76,h*.68,.036);
  box(nut,0,h*.182,0,.071,.36*h,.068);
  const green=pick([0x195152,0x237168,0x2b625b]);
  for(let j=0;j<3;j++){
    const r=h*(.26-.049*j);
    drum(green,0,h*(.39+j*.206),0,r,h*.432,0,6);
    drum(j===2?snow:powder,0,h*(.455+j*.206),0,r*.89,h*.406,0,6);
  }
 }
 // A low fence, signal lamps and mail sacks along the station platform.
 detail(()=>{
  for(const s of [-1.19,-.84,.619,1.025]){
    track(s);box(ink,0,.237,-.206,.025,.501,.025);
    box(glass,0,.502,-.206,.079,.104,.073);
    box(ink,0,.568,-.206,.115,.037,.101);
    box(snow,0,.59,-.206,.084,.023,.086);
  }
  for(let i=-9;i<=9;i++){
    track(.13*i);
    box(nut,0,.106,.337,.034,.172,.034);
    box(0xb77249,0,.132,.337,.15,.026,.029);
    box(powder,0,.192,.337,.045,.021,.047);
  }
  // A tiny scarf, mitten twigs and staggered footprints in the lee of the fence.
  at(-.19,.846,.13);
  footprint(shadow,.43,.34,.036);
  peb(snow,0,.158,0,.327,.355,.316);peb(snow,0,.385,0,.264,.262,.254);
  drum(red,0,.292,0,.128,.061,.88);box(red,.074,.229,.123,.055,.179,.035,-.26,0,.15);
  for(const side of [-1,1]){
    peb(ink,side*.046,.42,.095,.033,.032,.038);
    beam(nut,[side*.094,.203,0],[side*.239,.283,.017],.017);
  }
  peb(0xff6214,0,.392,.124,.044,.047,.119);
  // In the living version winterVisit owns this very hat.
  if(!living){drum(ink,0,.492,0,.141,.024);drum(ink,0,.547,0,.092,.106);drum(red,0,.522,0,.094,.032);}
  for(let i=0;i<7;i++){
   at(.048+i*.073,.703+.037*(i%2)+.222*sin(.19*i),-.38);
   footprint(0x78a0bb,.051,.085,.029);
  }
  at(-.857,-.135,.27);
  for(let i=0;i<3;i++)peb(i===0?red:0xe1b875,.103*i,.173,0,.142,.144,.126);
 });
}
