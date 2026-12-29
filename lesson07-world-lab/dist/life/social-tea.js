// Qingwa | A teahouse with no fourth wall. The open south apron joins
// the existing bridge landing; the planters flank the north arch, the chess board the south quay.
// Coordinates are surveyed in canal.js's tangent frame, not in screen space.
import * as T from '../phase1/vendor/three.module.js';
import {basis} from '../vertical/model.js';
const {PI,sin}=Math, R=10.18, half=PI/2;
const wood=0x783934, cream=0xffebbf, jade=0x138975, red=0xd53521, gold=0xffb632, ink=0x283952;
const gate=(t,a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)};
const pulse=(t,a,b,c,d)=>gate(t,a,b)-gate(t,c,d);
const mix=(a,b,k)=>a+(b-a)*k;
function plot(x,z,h){
 const origin=basis([72,37,R]),n=new T.Vector3(x,0,z).applyMatrix4(origin).normalize();
 const east=new T.Vector3().setFromMatrixColumn(origin,0),south=new T.Vector3().crossVectors(east,n).normalize();
 return new T.Matrix4().makeBasis(east.crossVectors(n,south),n,south).setPosition(n.multiplyScalar(R+h));
}
function stool(r,x,z,top=.054){
 r.box(wood,x,top*.46,z,.065,top,.065);
 r.box(0xce8149,x,top-.009,z,.10,.018,.10);
}
// At the centre of the table one porcelain cup changes hands twice. The
// hand anchors are local offsets from the shoulders' origin; the porcelain
// is submitted ONCE, never a duplicate in each actor's hand.
const size=.83, depth=.125, reach=(depth-.018)/size;
export function teaBeat(t){
 const s=(t+4)%36;
 const arrival=pulse(s,1,4,27,30), sit=pulse(s,4.35,5.35,25.55,26.65);
 const take=pulse(s,6.55,7.15,8.12,9.5);
 const sip=pulse(s,10,10.75,11.78,12.4)+pulse(s,18,18.71,19.64,20.55);
 const returning=gate(s,22.6,23.9), reset=gate(s,25,25.55);
 const hostess=pulse(s,4.88,5.48,8.12,8.95)+pulse(s,23.28,23.92,25.55,26.43);
 const give=gate(s,5.5,7.1)-reset;
 const held=gate(s,8.12,9.5)-returning;
 const cup=[-.045+.026*held*sip,.124+.042*give+.025*held*sip,-.053*(1-give)+.047*held];
 return {s,arrival,sit,hostess,take,sip,held,cup,give};
}
function tea(r,t,L,N){
 const {s,arrival,sit,hostess,take,sip,held,cup,give}=teaBeat(t);
 const third=N>2, join=third?pulse(s,12.4,15.15,22.35,24.9):0;
 const chat=third?pulse(s,15.1,15.7,21.55,22.1):0;
 const u=1-arrival, walking=4*u*(1-u);
 const table=0xac5130;
 // No solid roof covering the performers. A short scalloped shop curtain
 // runs along the north edge, leaving the teapot and seats visible from above.
 r.frame();
 r.box(0xdfb683,0,-.038,0,.764,.076,.463);
 r.box(0xad6740,.349,-.025,-.062,.14,.068,.190);
 r.box(table,0,.086,0,.292,.029,.132);
 r.box(wood,0,.037,0,.166,.077,.066);
 r.box(jade,-.016,.103,0,.099,.009,.137);
 stool(r,0,depth);
 if(third)stool(r,-.207,.038,.052);
 if(L){
   for(const x of [-.175,.173])r.box(wood,x,.169,-.211,.024,.36,.022);
   r.box(wood,0,.36,-.211,.41,.021,.023);
   for(let i=-2;i<=2;i++)r.box(i===0?cream:jade,i*.071,.307+.008*Math.sin(t+i),-.212,.067,.084,.012,.14*sin(2*t+i));
   r.box(red,.178,.227,-.187,.059,.098,.059);
   r.box(gold,.178,.171,-.187,.022,.033,.022);
   // Terracotta teapot and tray.
   r.box(0x793323,.092,.132,0,.065,.062,.06);
   r.box(0xc87940,.092,.167,0,.048,.014,.048);
   r.box(0xb86235,.05,.145,0,.049,.019,.02,0,0,-.44);
   if(L===2){
     r.box(0xd3332a,0,.307,-.202,.033,.033,.009,0,0,PI/4);
     for(let j=-2;j<=2;j++)r.box(0xc58f65,.01,.001,j*.087,.74,.004,.006);
   }
 }
 const ownerReach=[mix(.024,reach-.053*(1-give)/size,hostess),mix(.087,(.118+.042*give)/size,hostess),.045/size];
 r.socialPerson(0,0,-depth,-half,red,null,{size,right:ownerReach,scarf:gold,lean:.25*hostess,
   turn:.6*(1-arrival)-.46*chat+.06*sin(t*.89),hair:0x2b2638});
 if(L)r.box(0xffbe41,-.039,.314,0,.064,.056,.054);
 const visitorYaw=PI-half*gate(s,3.67,4.56)-half*gate(s,26.48,27.3)+PI*gate(s,31,33);
 const grip=take+held;
 const back=pulse(s,22.6,23.9,24.16,24.86);
 const takeWeight=Math.min(1,grip+back);
 const hand=[mix(.009,(depth-cup[2]-.018)/size,takeWeight),mix(.08,(cup[1]-.006)/size,takeWeight),mix(-.068,cup[0]/size,takeWeight)];
 r.socialPerson(.304*u,0,depth+.061*sin(PI*u),visitorYaw,0x156ab3,0xf6bf53,{
   size,walk:walking*sin(8.1*t),sit,left:hand,scarf:cream,lean:.22*(take+back)+.07*sip,
   wave:chat*(.44+.15*sin(5.1*t)),turn:.76*chat+.24*(1-arrival)});
 if(L){
   r.frame();
   r.box(cream,cup[0],cup[1],cup[2],.044,.04,.044,0,0,sip*.18);
   r.box(0x8c501c,cup[0],cup[1]+.021,cup[2],.033,.004,.033);
 }
 if(third){
   const sit2=pulse(s,15.1,16.2,21.3,22.35);
   const yaw=-half*pulse(s,11.53,12.46,14.32,15.21)+half*pulse(s,21.72,22.82,24.83,25.85);
   r.socialPerson(-.246+.039*join,0,-.125+.163*join,yaw,0xf9904b,null,{
    size:.79,walk:sin(9*t)*4*join*(1-join),sit:sit2,turn:-.53*chat,scarf:red,
    wave:chat*(.52+.19*sin(5.1*t+PI)),lean:.15*chat, hair:0x693244});
 }
 return {visibleResidents:third?3:2,highDetailResidents:L===2?(third?3:2):0,
   phase:!arrival?'waiting':!sit?'arriving':take>.7?'handoff':sip?'sip':chat?'conversation':held?'listening':'serving'};
}

// The unoccupied nook east of the north bridge: a resident walks a row
// of planters, tipping a short spout over each plant, then checks the blooms.
function flowers(r,t,L){
 const s=(t+3)%25,step=pulse(s,7,11,19.5,23);
 const pour=pulse(s,1.1,2.3,4.35,5.3)+pulse(s,12.8,13.9,16.1,17.2);
 const walk=sin(7.2*t)*4*step*(1-step);
 const yaw=-half+half*pulse(s,6.35,7.2,10.8,11.82)-half*pulse(s,18.7,19.65,22.7,23.8);
 r.frame();
 r.box(0xcab890,0,-.03,0,.602,.058,.33);
 for(const sign of [-1,1]){
   const x=sign*.146-.046;
   r.box(0x9b493a,x,.042,.092,.119,.09,.097);
   r.box(0x459862,x,.114,.092,.112,.054,.068,0,0,.09*sin(t));
   r.box(sign>0?gold:red,x,.149,.092,.061,.055,.058);
 }
 const x=mix(-.146,.146,step);
 r.socialPerson(x,0,-.086,yaw,0xb12b57,0xe7c779,{size:.79,walk,lean:.42*pour,turn:-.25*pour,right:[.095,.158+.056*pour,.059]});
 const y=.132+.056*pour;
 r.box(jade,.105,y,.059,.08,.076,.088,0,0,-.43*pour);
 r.box(ink,.166,y+.018-.025*pour,.059,.075,.022,.022,0,0,.48-.43*pour);
 if(L&&pour>.55)for(let i=0;i<3;i++){
   const u=(t*2.2+i/3)%1;
   r.box(0x8adeff,.202+.029*u,.181-.047*u,.059,.016,.022,.018);
 }
 return {visibleResidents:1,highDetailResidents:L===2?1:0,phase:pour>.5?'watering':step>0&&step<1?'walking':'watching'};
}
// On the southern promenade, two friends alternate placing stones.
// A long thinking pause and the simultaneous reset pass separate the rounds.
function chess(r,t,L){
 const s=(t+8)%42;
 r.frame();
 r.box(0xd3b38c,0,-.031,0,.494,.065,.294);
 r.box(wood,0,.052,0,.091,.102,.094);
 r.box(0xf6c575,0,.106,0,.16,.027,.167);
 const turns=[2,5,11,15,20,26,30,34];
 if(L){
   for(let i=0;i<turns.length;i++){
    if(s<turns[i]||s>=38)continue;
    const x=(i%2?1:-1)*.045;
    r.box(i%2?cream:ink,x,.128,(Math.floor(i/2)-1.5)*.033,.023,.015,.023);
   }
 }
 for(let i=0;i<2;i++){
   const sign=i?1:-1;
   let shift=0,z=0;
   for(let j=i;j<turns.length;j+=2){
     const p=pulse(s,turns[j]-.69,turns[j]-.01,turns[j]+.19,turns[j]+.96);
     shift+=p;z+=(Math.floor(j/2)-1.5)*.033*p;
   }
   const sweep=pulse(s,37,37.86,38.09,39.2);
   const x=sign*.152;
   r.frame();stool(r,x,0,.053);
   r.socialPerson(x,0,0,i?PI:0,i?0x993942:0x1c6880,null,{
    size:.80,sit:1,hair:i?0xd5c6ad:0x484259,lean:.12+.45*(shift+sweep),
    right:[.065+.069*shift+.051*sweep,.132+.052*(shift+sweep),.064*(1-shift)-sign*z/.8],
    turn:.12*sin(.64*t+i),wave:0});
 }
 return {visibleResidents:2,highDetailResidents:L===2?2:0,phase:s>=37?'reset':'board'};
}
export function makeTeaScenes({socialCount=6}={}){
 const n=Math.min(6,socialCount), cells=[];
 if(n>=2)cells.push({id:'canal-teahouse',anchor:plot(-.804,.881,.107).multiply(new T.Matrix4().makeRotationY(.856)),radius:.56,capacity:112,step:(r,t,L)=>tea(r,t,L,n)});
 if(n>=4)cells.push({id:'canal-garden',anchor:plot(.682,-.808,.119).multiply(new T.Matrix4().makeRotationY(1.25)),radius:.47,capacity:40,step:flowers});
 if(n>=6)cells.push({id:'canal-board',anchor:plot(-.012,2.339,.086),radius:.4,capacity:66,step:chess});
 return cells;
}

