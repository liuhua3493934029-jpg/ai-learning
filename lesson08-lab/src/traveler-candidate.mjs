// Arrival costume study. All profiles and pigments are original to this scene.
// Dimensions follow the shared skeleton (metres, -Z forward). Bake once into
// its vertex colours so that wall fades and lighting need no second pass.
import * as T from '../preflight/package/build/three.module.js';
const {sin,cos,PI}=Math;
const ink=0x22243b, navy=0x304566, lapis=0x466587;
const gold=0xf5c279, brass=0xbd793b, light=0xffeab0, pearl=0xffedce, shade=0xb0b3c5;
const silk=0xde3647, wine=0x9a263b, leather=0x563339, glove=0x3b2a36;
const skin=0xffc29c, blush=0xd98976, dark=0x281e34, hair=0x95a3c0, frost=0xd6e5ed;
const zero=[0,0,0], one=[1,1,1];

export function dressCandidate({hip,spine,head,neck,scarf,limbs,attach,bar}){
 // Rows go from hem to collar: y, half width, half depth, pigment, z and x.
 // Optional warp sculpts a curved edge or folds in the local pattern.
 function loft(b,rows,n=12,warp=null,blend=null){
  const p=[],colors=[],indices=[],tint=new T.Color();
  rows.forEach(([y,w,d,col,z=0,x=0],j)=>{
   for(let i=0;i<n;i++){
    const a=2*PI*i/n, v=new T.Vector3(x+sin(a)*w,y,z+cos(a)*d);
    tint.setHex(col);
    warp?.(v,tint,a,j);
    p.push(v.x,v.y,v.z);colors.push(tint.r,tint.g,tint.b);
    if(j===0)continue;
    const k=(j-1)*n+i, next=(j-1)*n+(i+1)%n;
    indices.push(k,next,k+n,next,next+n,k+n);
   }
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.setIndex(indices);g.computeVertexNormals();
  attach(g,b,0,zero,one,zero,blend);
 }
 function gem(b,col,x,y,z,w,h,d,rot=zero){
  attach(new T.SphereGeometry(1,8,5),b,col,[x,y,z],[w,h,d],rot);
 }
 function band(b,col,y,w,d,h,z=0,x=0){
  attach(new T.CylinderGeometry(1,1,1,14),b,col,[x,y,z],[w,h,d]);
 }
 function jewel(b,col,x,y,z,size){
  attach(new T.OctahedronGeometry(1),b,col,[x,y,z],[size,size*1.56,size*.52]);
 }
 // Fitted indigo frock and double-breasted waistcoat.
 loft(hip,[[-.109,.12,.084,ink],[-.049,.189,.119,ink],[.09,.193,.128,navy],[.149,.14,.109,ink]]);
 loft(spine,[[-.146,.216,.15,ink],[-.123,.215,.148,lapis],[-.115,.213,.146,brass],
  [-.11,.212,.145,navy],[.076,.162,.112,navy],[.18,.158,.116,navy],
  [.303,.198,.132,lapis],[.359,.207,.12,navy],[.41,.139,.087,ink],[.43,.07,.065,ink]],20,null,
  {bone:hip,weight:v=>T.MathUtils.smoothstep(1.105-v.y,0,.146)});
 band(spine,leather,.055,.186,.14,.066);
 band(spine,brass,.031,.189,.142,.005);
 for(const s of [-1,1]){
  bar(spine,ink,[s*.105,.351,-.122],[s*.042,.082,-.124],.052,.014);
  bar(spine,gold,[s*.085,.351,-.134],[s*.025,.082,-.135],.006,.007);
  for(let i=0;i<3;i++)gem(spine,gold,s*.041,.122+i*.05,-.134,.009,.01,.006);
 }
 jewel(spine,gold,0,.056,-.148,.031);
 jewel(spine,0x3cb5bc,0,.056,-.157,.018);
 // The front corners of the mantle lift with the arms when reaching out.
 // The gold dial stays anchored to the middle of the back.
 loft(spine,[
  [.21,.305,.194,ink],[.222,.304,.195,navy],[.228,.303,.196,brass],
  [.237,.302,.196,gold],[.241,.301,.195,navy],[.253,.298,.194,navy],
  [.254,.298,.194,shade],[.293,.283,.184,pearl],[.358,.256,.16,pearl],
  [.402,.213,.132,pearl],[.435,.134,.117,shade],[.443,.085,.076,ink]
 ],48,(v,t,a,j)=>{
  const f=1-j/11,front=Math.max(0,-cos(a));
  v.x+=.05*sin(a)**3*(1-Math.max(0,j-8)/3);
  v.y+=f*(.044*Math.abs(sin(a))+.063*front-.07*Math.max(0,cos(a))**5);
  const fold=cos(8*a)*f;
  v.x+=.012*sin(a)*fold;
  v.z+=.014*cos(a)*fold;
  t.multiplyScalar(.94+.17*fold);
 },{sideBones:limbs.map(l=>l.shoulder),weight:v=>
  T.MathUtils.smoothstep(Math.abs(v.x),.12,.27)*T.MathUtils.smoothstep(1.495-v.y,0,.12)
   *(1-.88*T.MathUtils.smoothstep(v.z,0,.12))});
 // Brass dial stitched to the long point.
 gem(spine,ink,0,.286,.187,.084,.084,.029);
 for(const [radius,width] of [[.075,.005],[.048,.0025]]){
  attach(new T.TorusGeometry(radius,width,5,24),spine,gold,[0,.286,.217],one);
 }
 for(let i=0;i<12;i++){
  const a=i*PI/6, x=sin(a),y=cos(a);
  bar(spine,light,[x*.068,.286+y*.068,.219],[x*(i%3?.06:.05),.286+y*(i%3?.06:.05),.219],i%3?.004:.008,.004);
 }
 bar(spine,gold,[-.006,.27,.224],[.024,.349,.224],.006,.005);
 bar(spine,gold,[.011,.278,.224],[-.037,.316,.224],.008,.005);
 jewel(spine,0x80f5eb,0,.286,.229,.014);
 jewel(spine,gold,0,.186,.212,.012);
 // Silk lies high on the neck and trails over the right shoulder only.
 loft(neck,[[-.082,.088,.081,wine],[-.06,.147,.12,wine],[-.038,.142,.119,silk],
  [-.02,.145,.122,wine],[.006,.142,.124,0xff5d52],[.031,.134,.111,silk],[.028,.087,.086,wine]],24,
  (v,t,a,j)=>{v.y+=.013*sin(a+j*.43)-.015*Math.max(0,-cos(a));});
 jewel(neck,gold,0,-.049,-.127,.025);
 // A knot ties the trailing lengths into the collar.
 gem(spine,wine,.111,.413,.118,.042,.039,.038);
 jewel(spine,gold,.119,.413,.155,.017);
 for(const side of [-1,1]){
  const end=side===1?-.48:-.31;
  loft(scarf,[[end,.002,.002,wine,.178,.11*side+.104],
   [end+.048,.041,.007,silk,.172,.078*side+.105],
   [end+.06,.042,.008,gold,.168,.075*side+.102],
   [end+.071,.041,.008,wine,.164,.074*side+.1],
   [end+.1,.042,.009,silk,.155,.07*side+.089],
   [-.13,.044,.013,silk,.081,.022*side+.064],
   [-.031,.042,.016,wine,.048,.033],[.023,.035,.015,silk,-.006,.013],[.034,.02,.012,wine,-.05,0]],10,
   (v,t,a,j)=>{v.y+=.022*sin(a); v.z+=.008*cos(2*a+j*.8);});
 }
 // Tapered jaw and warm shadow at the temples.
 band(neck,blush,.054,.061,.06,.138);
 loft(head,[[-.115,.006,.008,blush,-.081],[-.1,.05,.049,skin,-.061],
  [-.066,.082,.083,skin,-.032],[-.017,.105,.103,skin,-.016],
  [.036,.112,.106,skin,-.014],[.089,.103,.097,blush,-.012],[.128,.068,.065,blush]],24);
 gem(head,skin,0,-.027,-.114,.008,.014,.008,[.35,0,0]);
 gem(head,0x91464b,0,-.065,-.115,.021,.0028,.003);
 for(const s of [-1,1]){
  gem(head,blush,.102*s,-.015,-.004,.018,.034,.025);
  const rot=[0,-s*.4,s*.08];
  gem(head,0xffeee3,s*.045,-.002,-.111,.029,.014,.007,rot);
  gem(head,dark,s*.043,-.001,-.116,.013,.015,.005,rot);
  gem(head,0x3cafbd,s*.043,-.005,-.119,.01,.009,.003,rot);
  gem(head,0xffffff,s*.043-.004,.002,-.122,.003,.003,.002);
  gem(head,dark,s*.046,.01,-.116,.032,.0035,.004,[0,-s*.42,s*.058]);
  gem(head,dark,s*.049,.029,-.109,.025,.003,.005,[0,-s*.4,-s*.071]);
 }
 jewel(head,gold,-.117,-.047,-.012,.009);
 jewel(head,0x59d7df,-.117,-.071,-.012,.01);
 // Short wind-combed silver hair. Each lock sweeps from a pointed end to the
 // crown. The lower row on the sides falls behind the ears.
 loft(head,[[-.098,.05,.061,navy,.047],[-.045,.117,.082,navy,.046],
  [.039,.127,.118,hair,.017],[.094,.121,.117,hair,.002],[.148,.088,.087,frost],
  [.17,.042,.044,frost],[.175,.001,.001,frost]],20);
 function lock(a,y,depth,width,sweep,bang){
  const row=(h,r,w,d,col,turn)=>[h,w,d,col,r*cos(a+turn),r*sin(a+turn)];
  const rows=[
   row(y,depth,.001,.001,bang?hair:navy,sweep),
   row(y+.035,depth-.006,width*.52,.014,hair,sweep*.48),
   row((y+.18)*.5,.132,width,.024,hair,0),
   row(.119+.013*sin(a*5),.101,width*1.23,.027,frost,-sweep*.25),
   row(.15+.009*sin(a*4),.07,width,.024,frost,-sweep*.52),
   row(.175,.012,.021,.011,hair,-sweep)
  ];
  loft(head,rows,7,(v,t,u,j)=>{
   const angle=(j<2?a+sweep:a);
   const dx=sin(u)*rows[j][1];
   const dz=cos(u)*rows[j][2];
   v.x+=dx*(cos(angle)-1)+dz*sin(angle);
   v.z+=dz*(cos(angle)-1)-dx*sin(angle);
   t.multiplyScalar(.94+.16*sin(u));
  });
 }
 for(let i=-6;i<=6;i++)lock(i*.3,-.098+.015*cos(i*2),.141+.011*sin(i*5),.033,.17+.13*sin(i*4),false);
 for(let i=-6;i<=6;i++)lock(i*.317+.115,-.009+.039*sin(i*2),.165+.011*sin(i*5),.037,-.32+.11*sin(i*5),false);
 for(let i=-4;i<=4;i++)lock(PI+i*.267,.019+.018*sin(i*5)-.08*(i/4)**6,.145,.032,.29*sin(i*.54+.65),true);
 for(const {s,thigh,shin,foot,shoulder,elbow,wrist,tail} of limbs){
  const knee={bone:shin,weight:v=>T.MathUtils.clamp((.58-v.y)*7,0,.68)};
  loft(thigh,[[-.47,.052,.063,ink],[-.42,.072,.071,navy],[-.34,.07,.069,ink],[-.29,.072,.077,navy],
   [-.242,.082,.083,ink],[-.11,.092,.103,ink],[.015,.086,.096,ink]],12,null,knee);
  loft(shin,[[-.425,.054,.06,glove],[-.35,.056,.064,leather],[-.195,.073,.081,glove,.014],
   [-.099,.078,.084,leather,.012],[-.062,.082,.083,glove],[-.05,.084,.083,gold],
   [-.044,.084,.083,glove],[-.029,.083,.082,ink],[.021,.07,.068,ink]]);
  band(shin,brass,-.35,.061,.07,.012);
  loft(foot,[[-.085,.002,.002,ink,-.047],[-.084,.073,.136,ink,-.052],
   [-.06,.073,.136,ink,-.052],[-.052,.074,.136,brass,-.052],
   [-.027,.072,.129,leather,-.052],[-.006,.066,.115,leather,-.048],
   [.03,.061,.074,glove],[.083,.055,.059,glove]],16);
  // Sleeves narrow into leather cuffs, gloves have individual fingers.
  loft(shoulder,[[-.307,.044,.046,ink,0,s*.028],[-.26,.061,.067,navy,0,s*.027],
   [-.2,.057,.061,ink,0,s*.02],[-.143,.063,.067,navy,0,s*.012],
   [-.062,.068,.068,navy],[.008,.038,.044,navy],[.034,.009,.009,ink]],12,null,
   {bone:elbow,weight:v=>T.MathUtils.clamp((1.2-v.y)*10,0,.75)});
  loft(elbow,[[-.234,.012,.014,glove,-.008,s*.013],[-.233,.047,.05,glove,-.008,s*.013],[-.217,.049,.054,gold,-.006,s*.013],
   [-.21,.048,.054,leather,-.005,s*.013],[-.156,.055,.061,leather,0,s*.012],
   [-.146,.054,.06,brass,0,s*.01],[-.136,.055,.061,navy],[-.09,.06,.067,navy],[.01,.053,.056,navy]]);
  gem(wrist,glove,0,-.043,0,.03,.059,.044);
  gem(wrist,leather,-.021*s,-.06,-.037,.019,.037,.012,[.36,0,-.3*s]);
  for(let i=0;i<4;i++)gem(wrist,glove,-s*.007,-.096,.019*i-.03,.014,.043-.005*Math.abs(i-1),.011,[0,0,-s*.21]);
  gem(wrist,gold,.027*s,-.043,0,.005,.013,.012);
  // Coat skirts rooted at the hips, with contrasting lapels at the split.
  loft(tail,[[-.572,.078,.014,ink,.218,.071*s],[-.549,.123,.023,navy,.215,.068*s],
   [-.53,.124,.025,gold,.207,.064*s],[-.521,.123,.026,navy,.203,.062*s],
   [-.416,.124,.041,lapis,.158,.042*s],[-.242,.131,.082,navy,.102,.016*s],
   [-.106,.111,.093,navy,.045,0],[.044,.087,.069,ink,.015,-.022*s]],20,
   (v,t,a,j)=>{v.y+=.06*s*sin(a)*(1-j/7);v.z+=.013*cos(4*a);t.multiplyScalar(.92+.19*cos(4*a));},
   {bone:hip,weight:v=>T.MathUtils.clamp((v.y-.83)*5,0,1)});
 }
}
