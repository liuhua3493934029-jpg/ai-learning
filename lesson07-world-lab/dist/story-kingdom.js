// Bluebell Heights. Distances in local tangent-plane units. The gate faces south,
// the old rail stop sits to the north, and the valley post road arrives from the SE.
// Only the mill sails have their own transform; the streets and skyline are baked.
export function buildKingdom({T,root,box,at,drum,peb,footprint,beam,detail,rotor,pick,rnd,patch}) {
  const cream=0xffe6b6, ivory=0xfff8da, gold=0xffb32c, cherry=0xe63d31,
   blue=0x345dc0, navy=0x1c376e, cocoa=0x773927, glass=0x283859,
   shadow=0x618c63,stone=0xc4a790;
  const π=Math.PI, {sin,cos}=Math;
  function tower(x,z,r,h,roof,flag=false) {
    const n=r>.23?12:9;
    drum(cream,x,h*.5,z,r,h,.94,n);
    drum(stone,x,.19,z,r*1.055,.39,.97,n);
    drum(ivory,x,h-r*.34,z,r*.98,r*.44,1.12,n);
    drum(navy,x,h,z,r*1.28,r*.27,.98,n);
    drum(roof,x,h+.39*r,z,1.29*r,r*.72,.60,n);
    drum(roof,x,h+1.48*r,z,.83*r,r*1.66,.04,n);
    peb(gold,x,h+2.30*r,z,r*.33,r*.46,r*.33);
    if(flag){
      const y=h+2.30*r;
      box(gold,x,y+.092,z,.017,.24,.017);
      box(cherry,x+.102,y+.145,z,.213,.11,.024,0,0,-.09);
      for(const a of [-1,1])box(cherry,x+.224,y+.126+a*.035,z,.075,.042,.022,0,0,.23*a);
    }
    detail(()=>{
      drum(gold,x,h+r*.74,z,r*.846,.028,.98,n);
      for(let i=0;i<6;i++){
        const t=i*π/3, dx=sin(t),dz=cos(t);
        box(glass,x+dx*r*.955,h-r*.99,z+dz*r*.955,r*.38,r*.72,.021,0,t);
        box(gold,x+dx*r*.955,h-r*1.35,z+dz*r*.955,r*.51,.024,.038,0,t);
      }
    });
  }
  function gates(x,y,z,w,h){
    box(cocoa,x,y+h*.404,z,w,h*.806,.055);
    for(const s of [-1,1]){
      box(gold,x+s*w*.53,y+h*.391,z,.036,h*.79,.064);
      beam(gold,[x+s*w*.52,y+h*.78,z],[x,y+h,z],.033,.066);
      box(0xbd6534,x+s*w*.25,y+h*.44,z+.032,w*.405,h*.66,.024);
      peb(gold,x+s*w*.103,y+h*.404,z+.056,.04,.046,.045);
    }
    box(cocoa,x,y+h*.80,z,w*.45,w*.45,.055,0,0,π/4);
  }
  function wall(x,z,w,h=0.63) {
    box(stone,x,h*.42,z,w,h*.89,.177);
    box(cream,x,h*.79,z,w,h*.38,.195);
    box(ivory,x,h,z,w,.066,.238);
    const n=Math.ceil(w/.15);
    for(let i=0;i<n;i++)box(ivory,x+w*((i+.5)/n-.5),h+.057,z,w*.54/n,.092,.183);
  }
  // A tiered hill and courtyard; the lower wall wraps around the front doors.
  patch(0x99bf5e,2.6,.009,.09);
  at(0,-.41);
  drum(0x789476,0,.018,0,1.356,.33,.816,15);
  drum(0x89b755,0,.195,0,1.13,.07,.973,15);
  drum(stone,0,.226,0,.969,.18,.945,12);
  drum(cream,0,.315,0,.931,.055,.98,12);
  box(cream,0,.749,-.038,1.18,.879,.764);
  box(stone,0,.56,-.038,1.21,.062,.802);
  box(navy,0,1.161,-.038,1.19,.084,.823);
  drum(blue,0,1.339,-.05,.723,.332,.644,4,π/4);
  tower(-.141,-.148,.293,1.699,blue,true);
  tower(.493,-.381,.204,1.378,0x537fc6);
  tower(-.607,-.363,.166,1.121,blue);
  wall(0,.582,1.416);
  for(const s of [-1,1]){
    tower(s*.616,.363,.212,s===1?1.036:1.159,blue);
    tower(s*.688,.625,.122,.684,0x4082ab);
    box(cream,s*.814,.417,-.006,.132,.513,.879);
    box(ivory,s*.814,.687,-.006,.157,.058,.915);
  }
  box(ivory,0,.466,.698,.546,.634,.388);
  box(navy,0,.795,.698,.626,.068,.414);
  drum(blue,0,.908,.692,.397,.185,.443,4,π/4);
  gates(0,.185,.902,.312,.485);
  // Clock face in relief with brass hands and a small star of hour marks.
  detail(()=>{
    const z=.455;
    for(const [c,d,offset] of [[navy,.48,.0],[gold,.408,.022],[ivory,.326,.04]]) {
      box(c,0,1.141,z+offset,d*.713,d*.713,.065,0,0,π/4);
    }
    for(let i=0;i<4;i++)box(cocoa,.125*sin(i*π/2),1.141+.125*cos(i*π/2),z+.077,.021,.021,.016);
    beam(cocoa,[0,1.141,z+.085],[.052,1.235,z+.085],.021);
    beam(cocoa,[0,1.141,z+.085],[-.068,1.167,z+.085],.021);
    for(const i of [-1,1]){
      box(cherry,i*.328,1.04,.362,.137,.299,.033);
      box(gold,i*.328,1.031,.389,.072,.072,.022,0,0,π*.25);
    }
    for(let j=-2;j<=2;j++)box(glass,.196*j,.828,-.422,.068,.208,.035);
  });
  // The terrace falls away under a two-sided stepped stone causeway.
  for(let i=0;i<9;i++) {
    // Clear the flat turf ledge before descending to the spherical village.
    const y=i<6?.279-i*.007:.244-(i-5)*.063,z=.58+.101*i;
    box(i%2?0xe6ca99:cream,0,(y-.17)/2,z,.437,y+.17,.1015);
    for(const s of [-1,1]){
      box(stone,s*.24,(y-.063)/2,z,.062,y+.173,.103);
      if(i%4===0){box(ivory,s*.24,y+.081,z,.107,.15,.103);peb(gold,s*.24,y+.18,z,.078,.101,.078)}
    }
  }
  box(cream,0,.26,.552,.42,.045,.179);
  at(0,1.45);
  drum(0xc7a070,0,.012,0,.572,.072,.986,14);
  drum(cream,0,.046,0,.499,.018,.994,14);
  drum(0xcfab7d,0,.057,0,.379,.018,.994,14);
  // Bluebell fountain: scalloped gold-rim basin and the tiny bell under its spout.
  drum(0xa99074,0,.101,0,.214,.076,1.09,12);
  drum(cream,0,.143,0,.251,.042,.982,12);
  drum(0x3ac3d6,0,.161,0,.206,.025,1,12);
  drum(ivory,0,.225,0,.047,.116,.612);
  drum(gold,0,.296,0,.048,.06,2.36);
  peb(0x73e3e6,0,.36,0,.104,.129,.107);
  for(let i=0;i<8;i++){
    const θ=π*i/4;
    box(0xeace8e,.404*sin(θ),.069,.404*cos(θ),.062,.014,.061,0,.78+θ);
  }
  for(let i=0;i<8;i++){
    at(.011*sin(i*.67),1.86+i*.101);
    box(0xd0a276,0,.024,0,.415,.061,.11);
    for(const s of [-1,1])box(i%2?0xffeec1:0xf5d09a,s*.101,.056,0,.189,.011,.089);
  }
  function cottage(x,z,θ,w,roof) {
    const h=w*(.68+rnd()*.21),d=w*.832;
    at(x,z,θ);footprint(shadow,w*1.52,d*1.51,.015);
    box(cream,0,h*.5,0,w,h,d);
    box(stone,0,.041,0,w*1.036,.081,d*1.032);
    box(cream,0,h,0,.67*w,.67*w,d,0,0,π/4);
    for(const s of [-1,1])box(roof,s*w*.265,h+w*.224,0,w*.799,.064,d*1.225,0,0,-s*.776);
    box(cocoa,-.27*w,h+.298*w,-.21*d,.067,.21,.074);
    box(cream,-.27*w,h+.298*w+.108,-.21*d,.093,.036,.099);
    box(0x6b3926,0,.286*h,d*.509,w*.202,.59*h,.019);
    detail(()=>{
      for(const side of [-1,1]){
        box(cocoa,0,h*.883,side*d*.503,w,.031,.026);
        box(glass,0,h+w*.128,side*d*.512,w*.159,.129*w,.018);
        for(const s of [-1,1]){
          box(cocoa,s*w*.435,h*.5,side*d*.511,.028,h,.023);
          box(glass,s*w*.28,h*.529,side*d*.517,w*.14,h*.32,.021);
          box(gold,s*w*.28,h*.529,side*d*.534,.009,h*.26,.015);
          if(side===1)box(cocoa,s*w*.503,h*.872,0,.022,.027,d);
          box(glass,s*w*.513,h*.526,side*d*.225,.018,h*.313,d*.19);
        }
      }
      box(0xd8ac7e,0,.022,d*.678,.136,.032,.162);
    });
  }
  for(const [x,z,θ,w,r] of [
    [-.649,.802,.60,.406,0xd95533],[.688,.784,-.42,.447,0xd26c28],
    [-.817,1.424,1.27,.478,0xb53734],[.902,1.39,-1.24,.534,0xe45031],
    [-.656,2.085,1.684,.499,0xea9630],[.649,1.971,-1.71,.401,0x428690],
    [-1.368,-.39,2.1,.44,0x4278a1],[1.446,-.826,-.211,.473,0xd24337],
    [-.568,-1.812,2.57,.427,0xd24337],[.166,-1.768,3.092,.43,0x3e7499],
    [-1.419,1.934,.437,.427,0x3f739f],[1.454,1.651,-.662,.349,0xe58a37]
  ])cottage(x,z,θ,w,r);
  // Ridge mill with separately baked sail assembly. One extra draw when visible.
  at(-1.73,.825,.45);footprint(shadow,.963,.921,.015);
  drum(stone,0,.089,0,.36,.224,.94,12);
  drum(ivory,0,.548,0,.317,.904,.623,12);
  drum(cocoa,0,.835,0,.257,.078,1);
  drum(cherry,0,1.071,0,.319,.365,.137,12);
  peb(gold,0,1.269,0,.11,.121,.11);
  box(cocoa,0,.278,.292,.142,.26,.039);
  for(const x of [-.11,.11])box(glass,x,.669,.198,.067,.137,.052);
  box(cocoa,0,.889,.257,.087,.087,.256);
  const sails=rotor(0,.889,.38,()=>{
    for(let i=0;i<4;i++){
      const θ=π*.5*i;
      const point=(r,d)=>[cos(θ)*r+sin(θ)*d,sin(θ)*r-cos(θ)*d,0];
      beam(cocoa,point(0,0),point(.675,0),.041);
      beam(ivory,point(.243,.092),point(.65,.092),.164,.024);
      for(const k of [.26,.46,.643])beam(0xce8347,point(k,0),point(k,.176),.031);
    }
    peb(gold,0,0,.023,.15,.15,.131);
  });
  const hub=sails.quaternion.clone(),axis=new T.Vector3(0,0,1);
  const newRotation=new T.Quaternion();
  root.userData.vehicles=1;
  root.userData.update=t=>sails.quaternion.copy(hub).multiply(newRotation.setFromAxisAngle(axis,-t*.61-.25));
  root.userData.disposeTransit=()=>{root.remove(sails);sails.geometry.dispose()};
  // Golden fields contour the slopes. Split plots so the crops don't float off the sphere.
  for(const [x,z,θ] of [[1.588,.118,.21],[1.82,.937,-.328],[-1.846,-.036,-.28],[-1.006,-1.348,.58]]){
    at(x,z,θ);box(0xbf8442,0,-.009,0,.677,.056,.607);
    for(let i=-3;i<=3;i++)box(i%2?0xf9b724:0xffd968,.089*i,.041,0,.071,.054,.589);
  }
  // Berry hedges break up the lawn and mark the lanes behind the windmill.
  detail(()=>{
    for(const [x,z,a,n] of [[1.232,.47,.41,4],[1.51,1.418,.08,5],[-1.555,1.437,.1,4],[-.955,-.941,-.624,4],[.876,-1.464,.49,6]]){
      at(x,z,a);
      for(let i=0;i<n;i++){
        const d=.114*(i-(n-1)*.5);
        peb(0x4b924c,d,.079,0,.221,.197,.218);
        peb(i%2?0xff7064:0xffcc2f,d,.161,.021,.087,.077,.081);
      }
    }
  });
  for(let i=0;i<32;i++){
    const θ=π*2*i/32,r=2.382+rnd()*.301;
    if(θ<.438||θ>π*2-.138||θ>3.64&&θ<4.13)continue;
    const h=.164+rnd()*.332,w=h*.81;
    // The first fir after the village entrance sits OUTSIDE the hairpin,
    // opposite the apricot cottage, to leave both coach lanes clear.
    if(i===3)at(1.196,2.963);else at(r*sin(θ),r*cos(θ));
    footprint(shadow,w*1.33,w*1.15,.016);
    box(cocoa,0,h*.301,0,.046,h*.626,.048);
    if(i%5===0)peb(0xe46c50,0,h*.829,0,w,w*1.22,w);
    else {
      drum(pick([0x126358,0x269364,0x467b43]),0,h*.72,0,.53*w,h*.878,.061,7);
      drum(0x79b540,0,h*1.133,0,.383*w,h*.786,0,7);
    }
  }
}
