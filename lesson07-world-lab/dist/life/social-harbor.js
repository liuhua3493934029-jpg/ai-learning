// A small lookout and bakery beside the east abutment of Red Bridge.
// Nothing is attached to, or changes the path of, the bridge, train or fleet.
import {Color,Vector3} from '../phase1/vendor/three.module.js';
import {basis} from '../vertical/model.js';
const {sin,cos,PI,atan2}=Math;
const ease=(q,a,b)=>{const n=Math.min(1,Math.max(0,(q-a)/(b-a)));return n*n*(3-2*n)};
const pulse=(q,a,b,c,d)=>ease(q,a,b)-ease(q,c,d);
const tint=(hex,k=1.6)=>new Color(hex).multiplyScalar(k);
const ink=tint(0x264554),pine=tint(0x246660),red=tint(0xd9432c,1.92),
 ivory=tint(0xffe8b6),tile=tint(0xd6b37c),wood=tint(0x935b42),trim=tint(0xbc9762),
 sea=tint(0x38a5ad),ochre=tint(0xfab04e),jade=tint(0x66a781),plum=tint(0x955483),denim=tint(0x417fa6);
const BASE=10.181,LON=18.4,LAT=2.45,FLOOR=.036;
function deck(r,lod){
 r.frame();
 // Shorter planks at the water end keep the lookout from reading like a
 // square cargo platform. The inland counter shares a sheltered apron.
 for(let i=0;i<11;i++){
  const x=-.661+.1322*i,z0= i<2?-.158:i<4?-.253:i<6?-.469:-.68;
  const z1=i<9?.452:i===9?.422:.402,d=z1-z0,z=(z0+z1)*.5;
  r.box(wood,x,-.062,z,.1323,.176,d-.003);
  r.box((i%4===2)?trim:tile,x,.025,z,.131,.022,d);
 }
 r.box(trim,-.728,-.005,.142,.039,.069,.61);
 r.box(wood,-.74,.138,.149,.058,.037,.596);
 for(let j=-2;j<=2;j++)r.box(pine,-.74,.071,.145+.137*j,.046,.164,.043);
 // Narrow two-step approach aligns with the south-facing waterfront shops.
 r.box(trim,.313,-.008,-.706,.4,.062,.089);
 r.box(tile,.315,-.024,-.762,.335,.054,.063);
 if(lod)r.box(pine,-.652,.082,-.097,.105,.087,.088);
 if(lod)for(let j=-2;j<=2;j++)r.box(ink,-.719,.058,.145+.137*j,.007,.014,.012);
}
function terraceVisitors(r,t,ferry,inv,point){
 const q=(t+4.7)%27.9,come=ease(q,.72,5.7),leave=ease(q,15.2,22.4);
 const late=ease(q,1.1,6.7),back=ease(q,16.7,24.3);
 const turn=ease(q,14.77,15.28)+1-ease(q,24.7,25.44);
 const turnB=ease(q,16.37,16.92)+1-ease(q,25,26.22);
 const x=.412-1.024*(come-leave),z=.316-.014*sin(PI*come)+.029*sin(PI*leave);
 const bx=.313-.753*(late-back),bz=.12-.018*sin(PI*late)-.047*sin(PI*back);
 let gaze=.12*sin(q*.45),attention=0;
 if(ferry?.ready){
  point.copy(ferry.boat.position).applyMatrix4(inv);
  // Follow the actual mailboat while it remains west of the railing and
  // within the bay. A distant boat cannot make the pair wave inland.
  if(point.x < -.9 && point.lengthSq() < 25){
   gaze=Math.min(.75,Math.max(-.75,atan2(point.z-z,x-point.x)));
   attention=pulse(q,6.9,7.6,12.4,13.25)*(.88+.12*sin(q*8));
  }
 }
 const bearing=PI+(PI*turn),bearingB=PI+(PI*turnB);
 const look=pulse(q,6.5,7.3,14.1,14.75);
 const chat=pulse(q,10.9,11.62,13.35,14.01);
 const wave=attention*pulse(q,7.6,8.2,11.8,12.31);
 const echo=attention*pulse(q,8.98,9.53,11.39,11.98);
 r.socialPerson(x,FLOOR,z,bearing,red,ivory,{size:.89,walk:sin(8*PI*come)-sin(8*PI*leave),
   turn:gaze*look-.64*chat,wave,lean:.23*look,pack:pine,scarf:sea});
 r.socialPerson(bx,FLOOR,bz,bearingB,jade,null,{size:.87,hair:wood,scarf:ivory,
   walk:sin(6*PI*late)-sin(6*PI*back),turn:(gaze+.12)*look+.54*chat,wave:echo,
   reach:.51*chat*(.8+.18*sin(q*9.1))});
 return chat?'talk':attention>0.45?'boat-watch':look?'sea-watch':come===1&&leave===1?'pause':'stroll';
}
function stand(r,lod){
 r.frame();
 const x=.268,z=-.412;
 // Enamel bread sign, two striped valances, a thin counter with visible
 // handoff at its south edge. Footprint stays clear of the walking lane.
 r.box(pine,x,FLOOR+.07,z,.435,.14,.105);
 r.box(ivory,x,FLOOR+.146,z,.445,.027,.137);
 for(const d of [-1,1]){
  r.box(wood,x+d*.208,FLOOR+.202,z-.212,.028,.404,.031);
  r.box(red,x+d*.13,FLOOR+.405,z-.227,.19,.026,.166,-.14);
 }
 for(let i=-3;i<=3;i++)r.box(i%2?red:ivory,x+.062*i,FLOOR+.375,z-.147,.063,.073,.027);
 r.box(ivory,x,FLOOR+.45,z-.155,.141,.093,.031);
 r.box(ochre,x,FLOOR+.45,z-.134,.089,.049,.015);
 if(lod){
  for(let j=0;j<2;j++){
   r.box(wood,x-.12+.09*j,FLOOR+.173,z+.011,.078,.033,.063);
   r.box(ochre,x-.125+.09*j,FLOOR+.199,z+.01,.061,.035,.054,0,.28*j);
  }
  r.box(ivory,x+.152,FLOOR+.177,z-.028,.098,.04,.056);
 }
}
function snack(r,t,lod,seat){
 const q=(t+3.1)%30,arrive=ease(q,1.2,5.27);
 const greet=pulse(q,5.09,5.62,6.44,6.97),pay=pulse(q,6.95,7.45,7.79,8.31);
 const wrap=pulse(q,8.4,8.93,9.39,9.86),serve=pulse(q,9.67,10.38,10.99,11.69);
 const held=ease(q,10.48,11.14),bite=pulse(q,16.79,17.47,18.16,18.84)+pulse(q,21.1,21.78,22.5,23.25);
 const away=ease(q,13.33,15.23),home=ease(q,25.5,28.82);
 const sit=seat?pulse(q,15.09,15.98,24.43,25.18):0;
 const x=.268+.173*(1-arrive)+.416*away-.243*home,z=-.294+.411*away-.21*home+.201*(1-arrive);
 const face=-PI-.5*PI*ease(q,4.68,5.39)+(1.5*PI-.91)*ease(q,11.89,13.33)
  +(.91-PI)*ease(q,14.71,15.31)-.72*PI*ease(q,24.73,25.61)-.28*PI*ease(q,28.92,29.97);
 const bx=.268,bz=-.53;
 const handA=[.058+.060*serve,.149+.054*serve,-.018*serve+.037*wrap];
 r.socialPerson(bx,FLOOR,bz,-PI/2,ivory,ochre,{size:1,right:handA,scarf:red,
   left:[.096+.024*pay,.127+.071*pay,-.057],turn:greet*.38,lean:.25*wrap});
 if(q>8.82&&held<.52)
   r.box(ochre,handA[0]+.012,handA[1]+.016,handA[2],.055,.048,.057);
 const hold=pulse(q,9.3,10.48,11.25,11.92);
 const handB=[.05+.068*hold+.033*pay,.105+.098*hold+.077*pay+.105*bite,.055-.037*hold-.025*bite];
 r.socialPerson(x,FLOOR,z,face,denim,ochre,{size:1,scarf:red,walk:-sin(6*PI*arrive)+sin(4*PI*away)-sin(6*PI*home),
    wave:greet*.69,lean:.28*pay,sit,seat:.068,right:held>.08||pay>0?handB:undefined});
 if(pay&&lod)r.box(ochre,handB[0]+.013,handB[1]+.016,handB[2],.023,.011,.022);
 const food=held>=.52?1-.28*ease(q,17.67,18.25)-.72*ease(q,22,22.96):0;
 if(food>.005){
   r.box(ochre,handB[0]+.013,handB[1]+.013,handB[2],.056*food,.043*food,.051*food);
   if(lod)r.box(tile,handB[0]+.013,handB[1]+.033*food,handB[2],.044*food,.012*food,.042*food);
 }
 return bite?'eat':hold||serve?'serve':pay?'pay':greet?'greet':sit?'sit':'walk';
}
function seats(r,t){
 r.frame();
 const x=.64,z=.14;
 r.box(wood,x+.045,FLOOR+.03,z+.057,.158,.06,.337);
 r.box(tile,x+.044,FLOOR+.063,z+.057,.145,.016,.35);
 r.box(pine,x+.114,FLOOR+.112,z+.057,.025,.124,.35);
 const q=(t+8.4)%31;
 const g=pulse(q,11.8,12.28,13.19,13.64),v=pulse(q,16.35,16.83,18.41,18.95);
 r.socialPerson(x+.048,FLOOR,z+.192,PI,plum,null,{size:.93,hair:ink,sit:1,seat:.074,
  turn:.76*g-.66*v,reach:.62*v,scarf:ochre});
 // Someone by the bench waves once, then waits facing the bay.
 const come=ease(q,1.46,6.8),leave=ease(q,19.5,24.71);
 const turn=ease(q,9.53,11.71)-ease(q,17.55,19.11);
 r.socialPerson(x-.102-.014*sin(PI*come),FLOOR,.262-.119*(come-leave),1.57+1.57*turn,sea,ivory,
   {size:.72,walk:sin(6*PI*come)-sin(6*PI*leave),wave:pulse(q,12.48,13.1,14.35,14.86),
   turn:-.73*g+.57*v,scarf:plum});
 return g?'chat':v?'watch':'rest';
}
export function makeHarborSocialScenes({surface,ferry,socialCount=6}={}){
 const count=socialCount>=6?6:socialCount>=4?4:socialCount>=2?2:0;
 if(count<2)return [];
 const origin=surface?.sampleRadius(LON,LAT)??BASE;
 const anchor=basis([LON,LAT,origin]),inv=anchor.clone().invert(),point=new Vector3();
 return [{id:'harbor-lookout',anchor,radius:1.22,capacity:200,
   step(r,t,lod){
    deck(r,lod);
    const visitors=terraceVisitors(r,t,ferry,inv,point);
    const rest=count===6?seats(r,t):null;
    if(count>=4)stand(r,lod);
    const bakery=count>=4?snack(r,t,lod,count===6):null;
    return {visibleResidents:count,highDetailResidents:lod===2?count:0,visitors,bakery,rest};
   }
 }];
}
