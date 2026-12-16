// Surface life without a second ocean mesh. Each small habitat is aligned to
// a surveyed water corridor. Parts crossing sea level are clipped by the real
// opaque water; the little wakes are tangent strokes, not transparent planes.
import {Matrix4,MathUtils,Color,Vector3,Euler} from '../phase1/vendor/three.module.js';
import {basis} from '../vertical/model.js';
const {sin,cos,sqrt,abs,PI}=Math,TAU=2*PI,{smoothstep:s,clamp}=MathUtils;
const SEA=9.96,foam=0xb9f9ee,white=0xfff9de,ink=0x10223e;
const yAt=(x,z)=>sqrt(SEA*SEA-x*x-z*z)-SEA;
const anchor=(lon,lat,yaw)=>basis([lon,lat,SEA]).multiply(new Matrix4().makeRotationY(yaw));

// A ring rolls out from a physical water crossing and breaks into whitecaps.
// Vary the cadence of the two rings without adding alpha or a particle system.
function wash(r,x,z,age,size,lod){
 if(age<0||age>=1)return;
 r.frame();
 const n=lod?11:7,rad=size*(.14+.82*sqrt(age)),fade=1-s(age,.29,1);
 for(let j=0;j<n;j++){
  const a=(j+.049*sin(j*9.4))*TAU/n,X=x+rad*cos(a),Z=z+.77*rad*sin(a);
  const v=(.53+.44*sin(j*7))*PI;
  const splash=age<.39?sin(PI*age/.39)*size*(.4+.25*sin(3.2*j)):0;
  r.box(j%3?foam:white,X,yAt(X,Z)+.013+splash*.5,Z,
    (.079+.281*rad)*fade*(.7+.46*sin(v)),.023+splash,.036*fade,0,PI/2-a,.39*splash*sin(j));
 }
}

// The only triangular primitive in the shared atlas is a right prism.
// Split each surface facet once on the altitude of its longest edge, then
// precompute the two local frames. This gives a round, tapering silhouette
// without a new mesh, material, texture or per-frame normal calculation.
const palette=new Map();
function tint(hex){
 if(!palette.has(hex))palette.set(hex,new Color(hex).multiplyScalar(1.55));
 return palette.get(hex);
}
function facets(whale,coarse=false){
 const out=[];
 const v=(x,y,z)=>new Vector3(x,y,z);
 function face(c,a,b,d){
   const p=a.distanceToSquared(b),q=b.distanceToSquared(d),r=d.distanceToSquared(a);
   if(q>p&&q>=r)[a,b,d]=[b,d,a];else if(r>p&&r>q)[a,b,d]=[d,a,b];
   const axis=b.clone().sub(a).normalize();
   const foot=axis.multiplyScalar(axis.dot(d.clone().sub(a))).add(a);
   const Y=d.clone().sub(foot),h=Y.length();if(h<.0002)return;
   Y.normalize();
   for(const end of [a,b]){
     const X=end.clone().sub(foot),w=X.length();if(w<.0002)continue;
     const mid=end.clone().lerp(d,.5);X.normalize();
     const rot=new Euler().setFromRotationMatrix(new Matrix4().makeBasis(X,Y,v().crossVectors(X,Y)));
     out.push([tint(c),mid.x,mid.y,mid.z,w,h,.0016,rot.x,rot.y,rot.z]);
   }
 }
 const rings=coarse?
   [[-.465,.028,0,0],[-.104,.014,.157,.161],[.251,.02,.18,.188],[.456,-.014,0,0]]:whale?
   [[-.484,.029,.048,.055],[-.202,.014,.14,.167],[.063,.004,.199,.228],[.303,.003,.18,.199],[.422,-.019,.114,.13],[.467,-.023,0,0]]:
   [[-.471,.021,.041,.051],[-.11,.011,.126,.138],[.164,.014,.155,.161],[.32,.008,.118,.112],[.414,-.018,.026,.061]];
 const colors=whale?[0x5cbbde,0x398ad1,0x91dcf1,0xfffdd6]:[0x91ddef,0x5c97be,0x93daef,0xfffdd6];
 const n=coarse?4:whale?8:6;
 function point(i,j){
   const [x,y,h,d]=rings[i],a=j*TAU/n;
   return v(x,y+h*cos(a),d*sin(a));
 }
 for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){
    const a=point(i-1,j),b=point(i-1,j+1),u=point(i,j+1),z=point(i,j);
    const band=Math.min(j,n-j-1),color=colors[band===n/2-1?3:band];
    face(color,a,b,u);face(color,a,u,z);
    if(!coarse&&i===1)face(color,a,b,v(rings[0][0],rings[0][1],0));
    if(!whale&&!coarse&&i===rings.length-1)face(color,u,z,v(.414,-.018,0));
 }
 return out;
}
const humpback=facets(true),dolphin=facets(false),distant=facets(true,true);
function swimmer(r,lod,whale,t){
 const {box,wedge}=r;
 const back=tint(whale?0x53b5dd:0x86ddeb),shade=tint(whale?0x266bb2:0x366eaa);
 const tail=.072*sin(t*5),wing=.17*sin(t*3.08);
 for(const args of !lod?distant:whale?humpback:dolphin)wedge(...args);
 if(!whale){
   box(back,.445,-.024,0,.149,.057,.094,0,0,.041);
   box(white,.445,-.055,0,.146,.02,.088);
 }
 // Whale's gently curving back vs a tall porpoise dorsal.
 wedge(shade,-.099,.171,0,.144,whale?.094:.191,.032,0,PI);
 box(shade,-.494,.024+tail*.4,0,.209,.09,.105,0,0,-tail*4.3);
 for(const f of [-1,1]){
   box(shade,-.592,.03+tail,f*.098,.105,.04,.228,.09*f,f*-.625);
   wedge(back,-.653,.034+tail,f*.176,.136,.151,.04,PI/2*f);
   box(shade,-.067,-.08,f*.215,.127,.057,.319,(.37+wing)*f,-.78*f,.21);
   wedge(shade,-.194,-.132-.077*wing,f*.315,.176,.126,.039,PI/2*f);
   if(lod){
     const dz=whale?.205:.128;
     box(ink,whale?.271:.278,-.013,f*dz,.05,.053,.029,0,.24*f);
     box(white,whale?.276:.285,-.001,f*(dz+.014),.016,.022,.009);
     if(whale){
       box(white,-.031,.126,f*.145,.057,.033,.05);
       box(white,-.114,.093,f*.156,.042,.038,.041);
       box(white,-.19,.078,f*.145,.03,.027,.027);
       box(white,.105,.092,f*.198,.034,.023,.019);
     }
   }
 }
 if(whale&&lod)box(shade,.052,.193,0,.079,.018,.037);
}

function sound(r,t,lod){
 // The humpback rises from the southwest, breaches and disappears. On the
 // return passage the back only breaks the surface to breathe, in two puffs.
 const q=t%28.6,jump=q<10.7;
 const u=jump?(q-4.75)/1.62:(q-18.7)/4.8;
 const x=(jump?.562:-.59)*clamp(u,-1.3,1.3),z=jump?.031:-.074;
 const height=jump?.844-1.081*u*u:-.031-.262*u*u;
 if(abs(u)<1.32&&height>-.758){
   r.frame(x,yAt(x,z)+height,z,jump?0:PI,
     jump?.365*sin(PI*(.51+.39*u)):.023*sin(q*3),jump?-.991*u:.062*u,1.19);
   swimmer(r,lod,true,t);
 }
 if(jump){
   wash(r,-.468,z,(u+.894)/1.24,.516,lod);
   wash(r,.476,z,(u-.798)/.99,.594,lod);
   return abs(u)<.885?'breach':u>=.885&&u<1.788?'splash':'below';
 }
 if(abs(u)<.64){
   r.frame();
   const d=(u+.64)*4.8;
   for(let n=0;n<2;n++){
     const age=d-.65-2.14*n;
     if(age<0||age>1.55)continue;
     const k=age/1.55;
     for(const f of [-1,1])for(let j=0;j<(lod?6:3);j++){
       const a=k-.073*j;
       if(a<=0||a>=.84)continue;
       const X=x-.06+a*a*.28,Z=z+f*.4*a*a;
       const Y=.123+.73*sin(a*PI*1.18);
       const size=.08*(1-a)*(.55+j*.14);
       r.box(j%2?white:foam,X,Y,Z,size,.139*(1-a),size,.52*f*a,0,-.35*a);
     }
   }
   return 'breath';
 }
 return 'below';
}

function porpoises(r,t,lod){
 // Two passes with a long rest. Wings, tails and splash entries are offset
 // for three independent swimmers, not a single model duplicated in place.
 const q=t%19.71,dir=q<9.04?1:-1;
 let action='below';
 for(let i=0;i<3;i++){
   const u=(q-(dir===1?3.05:12.7)-.69*i)/1.33;
   const x=dir*.648*clamp(u,-1.18,1.18),z=(i-1)*.237+.019*sin(t*3);
   const size=i===2?.342:.476;
   const h=.373-.52*u*u-i*.031;
   if(abs(u)<1.22&&h>-.329){
     r.frame(x,yAt(x,z)+h,z,dir>0?0:PI,.084*sin(t*2+i),-.876*u,size);
     swimmer(r,lod,false,t+.22*i);
     action='porpoise';
   }
   if(lod)wash(r,-dir*.577,z,(u+.874)/.493,.177,lod);
   wash(r,dir*.526,z,(u-.762)/.83,.232,lod);
 }
 return action;
}

function nursery(r,t,lod){
 const a=t*TAU/18.7;
 // An adult green turtle surfaces to breathe, followed by two hatchlings.
 for(let i=0;i<3;i++){
   const u=a-i*.81,x=.55*sin(u),z=(.327+.052*i)*cos(u);
   const yaw=Math.atan2((.327+.052*i)*sin(u),.55*cos(u));
   const stroke=.48*sin(t*3.9-i*1.7),scale=i?.475:.916;
   const breath=s(cos(u),.53,.931);
   const shell=0x147260,rim=0xe6a852,leaf=0x72ab54;
   r.frame(x,yAt(x,z)-.011,z,yaw,z/10,-x/10,scale);
   const {box}=r;
   box(rim,0,.036,0,.361,.042,.311);
   box(shell,0,.074,0,.327,.081,.272);
   box(leaf,0,.116,0,.219,.051,.225);
   box(leaf,.205,.059+.032*breath,0,.12,.109,.116,0,0,.19*breath);
   for(let j=-1;j<=1;j+=2){
     box(shell,.068,.044,.201*j,.099,.034,.184,.33*stroke*j,(stroke-.43)*j);
     box(leaf,-.146,.031,.157*j,.073,.035,.12,.19*stroke*j,-.55*j);
     if(lod){
       box(ink,.23,.076+.032*breath,.054*j,.026,.026,.017);
       box(0xa3cd63,0,.142,.073*j,.103,.015,.044);
     }
   }
   if(lod){
     box(0xffce68,-.009,.146,0,.084,.019,.079,0,.73);
     box(0x346142,.112,.134,0,.036,.014,.072);
     box(white,.24,.032+.032*breath,0,.063,.035,.088);
   }
 }
 const age=((t+1.27)%18.7)/1.74;
 wash(r,.119,.37,age,.345,lod);
 return cos(a)>.86?'surface':'paddle';
}

// Silhouettes on opaque water. The school sweeps in a loose turn, flashing
// in sequence as it changes tack. The smallest ones only resolve up close.
function school(r,t,lod){
 const cnt=lod===2?16:lod?12:8,phase=TAU*t/12.98;
 let flash=false;
 for(let i=0;i<cnt;i++){
   const lane=(i*17%7)-3,a=phase-(i%6)*.271-.012*lane-Math.floor(i/6)*.881;
   const x=.766*sin(a)+.026*sin(i*4.1),z=.161*cos(a)+lane*.052+.013*cos(t*3+i);
   const yaw=Math.atan2(.161*sin(a),.766*cos(a))+.096*sin(8*t+i);
   const l=(i<8?.141:.093)*(.84+.168*cos(i));
   const v=cos(a-.823)>.94;
   flash||=v;
   const color=v?i%2?0xb4ffed:0xffc34a:i%2?0x319d9c:0x2789a4;
   r.frame(x,yAt(x,z)+.011,z,yaw);
   if(!lod)r.box(color,0,0,0,l,.017,.043);
   else {
     r.box(color,-.034,0,0,l*.72,.017,.041);
     r.box(color,-l*.761,0,0,.027,.013,.065,0,.46*sin(t*9+i));
     for(const f of [-1,1])r.wedge(color,l*.193,0,.011*f,l*.433,.022,.017,f*PI/2);
   }
 }
 return flash?'flash':'school';
}

export const oceanScenes=[
 {id:'ocean-sound',anchor:anchor(-138,-16,.52),radius:2.11,capacity:48,wedges:180,step:sound},
 {id:'ocean-strait',anchor:anchor(59.37,-2,-.094),radius:1.46,capacity:83,wedges:384,step:porpoises},
 {id:'ocean-nursery',anchor:anchor(166,20,1.18),radius:1.18,capacity:58,step:nursery},
 {id:'ocean-inner-bay',anchor:anchor(1,24,.26),radius:1.03,capacity:34,wedges:32,step:school}
];
