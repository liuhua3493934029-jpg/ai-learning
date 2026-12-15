// Blue Hour / independent island district. All assets are authored for this globe.
// x east, z south, y radial; build the viaduct and carriages in one tangent frame.
const {sin,cos,PI}=Math,TAU=2*PI;
const pearl=0xfff5dd,cream=0xffdfac,chrome=0xb0eeed,navy=0x254965,ink=0x1d3659,shade=0x477a81;
const sea=0x137296,tile=0x20bbb8,ice=0x68ffec,coral=0xff6443,orange=0xffac42,lemon=0xffef74;
const green=0x64c684,grass=0xb3df6a,deepLeaf=0x268481;
const φ=.287;
function kit({at,box,drum,detail,peb,footprint}){
  // Desert rail enters the island on a 16.4° diagonal. Preserve its clearance.
  function plot(x,z,yaw=0,lift=0){at(x*cos(φ)-z*sin(φ),x*sin(φ)+z*cos(φ),yaw-φ,lift)}
  function tree(x,z,r=.075){
    drum(deepLeaf,x,.018,z,r*1.24,.018,1,6);
    box(ink,x,r*.79,z,r*.4,r*1.5,r*.4);
    peb(green,x,r*1.95,z,r*2.32,r*2.72,r*2.32);
    detail(()=>peb(grass,x-r*.38,r*2.65,z-r*.24,r*1.55,r*1.42,r*1.55));
  }
  function deck(w,d,h=.045){
    footprint(shade,w*1.47,d*1.27,.022);
    box(0x749598,0,h/2+.005,0,w,h,d);
    box(cream,0,h+.007,0,w+.014,.016,d+.014);
  }
  return {plot,tree,deck};
}
export function buildFutureCity(cfg){
 const {T,at,draw,box,peb,beam,drum,detail,patch,shape,footprint,density,carriage,axis,material,root}=cfg;
 const {plot,tree,deck}=kit(cfg);
 patch(0x77a59b,2.021,.014,.057);
 // Short curved slabs: all plazas and roads follow the surface, no tangential raft.
 function street(x,z,len,yaw,w){
   const n=Math.ceil(len/.27);
   for(let i=0;i<n;i++){
     const a=(i-(n-1)/2)*len/n;
     plot(x+a*cos(yaw),z-a*sin(yaw),yaw);
     box(0xc0c7ad,0,.015,0,len/n+.018,.013,w+.073);
     box(0x476479,0,.023,0,len/n+.009,.01,w);
     detail(()=>box(pearl,0,.031,0,.106,.006,.019));
   }
 }
 street(-.95,0,2,0,.225);
 street(-.79,0,2.82,PI/2,.18);
 street(.575,0,2.84,PI/2,.152);
 // A clear corridor on the east half carries the pre-existing intercity line.
 for(let i=0;i<9;i++){
   plot(.09+.232*i,0);
   box(0x7e9b9f,0,.022,0,.239,.022,.24);
   detail(()=>{for(const s of [-1,1])box(pearl,0,.034,.098*s,.216,.009,.021)});
 }
 // Twin sails. The two stepped glass faces share a high pedestrian skybridge;
 // each floor tapers slightly towards the inlet rather than repeating a tower.
 function sail(x,z,w,d,h,sgn){
   plot(x,z);deck(w+.128,d+.08);
   const n=6;
   box(navy,0,.134,0,w+.038,.164,d+.004);
   for(let j=0;j<n;j++){
     const t=j/n,H=(h-.16)/n,W=w*(1-.51*t*t),X=(w-W)*.484*sgn,Y=.165+(j+.5)*H;
     box([sea,sea,0x137da1,0x208fa9,0x309fc4,0x3cb4ce][j],X,Y,0,W,H+.007,d);
     box(j===n-1?pearl:chrome,X,Y+H*.5,0,W+.024,.034,d+.026);
     detail(()=>{
       box(ink,X,Y+H*.5-.033,0,W+.007,.018,d+.008);
       for(const k of [-1,1])box(j%3===0?lemon:ice,X+W*k*.201,Y,0,.024,H*.45,d+.004);
     });
   }
   box(pearl,sgn*w*.485,h/2+.072,0,.061,h+.028,d+.011);
   box(coral,sgn*w*.485,h+.122,0,.056,.093,d+.024);
   beam(pearl,[-sgn*w*.495,.174,d*.507],[sgn*w*.01,h+.034,d*.507],.038);
   detail(()=>{
     box(ink,0,.126,d*.543,w*.45,.153,.023);
     box(orange,0,.212,d*.6,w*.76,.023,.079);
   });
 }
 sail(-.377,-.611,.452,.418,1.85,-1);
 sail(.219,-.683,.377,.386,1.394,1);
 plot(-.076,-.632,.109);box(pearl,0,1.13,0,.747,.086,.218);
 box(tile,0,1.193,0,.728,.061,.189);
 detail(()=>{for(const x of [-.12,0,.12])box(green,x,1.244,0,.101,.055,.135)});
 // The watchtower's broad orange observation disk and needle read in silhouette.
 plot(.891,-.641);
 footprint(shade,.711,.684,.024);drum(chrome,0,.123,0,.246,.21,.872,10);
 drum(sea,0,.525,0,.176,.815,.576,10);
 for(const s of [-1,1])beam(pearl,[s*.182,.155,0],[s*.094,.94,0],.051);
 drum(coral,0,.931,0,.179,.183,1.82,12);drum(pearl,0,1.033,0,.331,.055,1,12);
 drum(navy,0,1.112,0,.294,.124,.931,12);
 drum(orange,0,1.198,0,.315,.078,.671,12);
 drum(pearl,0,1.303,0,.145,.14,.45,10);drum(pearl,0,1.538,0,.036,.409,.28,6);
 peb(coral,0,1.745,0,.064,.078,.064);
 detail(()=>{for(let i=0;i<10;i++){const θ=i*TAU/10;box(ice,sin(θ)*.287,1.112,cos(θ)*.287,.034,.09,.025,0,θ)}});
 // Terraced residential blocks include planted roofs and irregular sunshades.
 function villa(x,z,w,d,floors,yaw,accent){
   plot(x,z,yaw);deck(w+.054,d+.052,.043);
   for(let j=0;j<floors;j++){
     const Y=.144+j*.156,D=d*(1-.122*j),Z=(D-d)*.46;
     box(j%2?sea:navy,0,Y,Z,w,.15,D);
     box(j===floors-1?accent:pearl,0,Y+.081,Z,w+.036,.044,D+.046);
     box(j===floors-1?accent:chrome,-w*.435,Y,Z,.055,.155,D+.008);
     detail(()=>{
       for(let n=0;n<3;n++)box((j+n)%3?ice:lemon,w*(n*.272-.19),Y,Z+D*.502,.069,.073,.009);
       box(chrome,0,Y,Z+D*.384,w+.012,.095,.032);
     });
   }
   const H=.11+floors*.156;
   box(green,0,H-.009,-d*.04*floors,w*.85,.058,d*.398);
   detail(()=>{box(pearl,w*.177,H+.036,-d*.04*floors,w*.24,.076,d*.24);peb(grass,-w*.202,H+.071,-d*.04*floors,.123,.123,.12)});
 }
 villa(-1.057,-.272,.279,.303,4,.028,pearl);
 villa(-.375,.457,.41,.393,3,.04,orange);
 villa(.158,.438,.346,.443,2,.04,chrome);
 villa(-.292,.962,.558,.34,2,-.101,coral);
 villa(.913,.428,.363,.38,3,.073,chrome);
 villa(-1.092,.451,.327,.31,2,-.161,coral);
 // Sunken pool and orange pavilion in the shelter of the sail buildings.
 plot(-.097,-1.09);deck(.764,.31);
 box(tile,0,.071,0,.676,.02,.228);
 for(const s of [-1,1])tree(s*.292,0,.058);
 plot(.274,.994);deck(.393,.364);
 drum(ink,0,.157,0,.137,.201,1,8);drum(orange,0,.292,0,.201,.107,.482,8);
 for(const [x,z] of [[-.603,.89],[-.573,-.205],[.365,-.279],[.972,.759],[.73,-.84],[-1.228,.142]]){
   plot(x,z,0,.016);tree(0,0,.074);
 }
 // Closed sections around the local Y axis. One deck each, not 34 overlapping boxes.
 at();
 const R=1.505;
 function band(name,col,inner,outer,y,h,n=60){
   const pts=[[inner,y],[outer,y],[outer,y+h],[inner,y+h],[inner,y]].map(([x,y])=>new T.Vector2(x,y));
   draw(shape('harbour:'+name,()=>new T.LatheGeometry(pts,n)),col,0,0,0,1,1,1);
 }
 band('viaduct',pearl,R-.091,R+.091,.321,.068);
 band('lip',sea,R-.093,R+.093,.329,.021);
 band('rail',navy,R-.043,R+.043,.389,.018);
 detail(()=>band('signal',ice,R+.091,R+.094,.359,.015));
 for(let j=0;j<16;j++){
   const t=TAU*(j+.10)/16+φ,x=R*sin(t),z=R*cos(t);
   box(shade,x,.083,z,.074,.481,.083,0,t);
   box(chrome,x,.281,z,.131,.083,.125,0,t);
   box(0x42767c,x,-.093,z,.14,.07,.132,0,t);
 }
 // South-side station: cantilever roof covers the platform beside the train.
 plot(.038,1.799);
 deck(.793,.32);
 for(const i of [-1,1])box(pearl,.317*i,.314,0,.054,.54,.083);
 box(navy,0,.247,0,.554,.382,.211);
 box(cream,0,.486,-.033,.849,.067,.39);
 for(const i of [-1,1]){
   box(pearl,.381*i,.655,.076,.034,.36,.033);
   box(coral,.186*i,.841,-.057,.435,.065,.535,.142,0,.202*i);
 }
 detail(()=>{
   for(let i=-2;i<=2;i++)box(ice,.099*i,.267,.11,.063,.14,.018);
   box(orange,0,.38,.132,.643,.028,.09);
   for(let i=0;i<5;i++)box(cream,-.43-.059*i,.442-.087*i,0,.076,.074,.219);
 });
 // A single InstancedMesh carries four linked coaches. Only matrices move.
 const car=carriage(()=>{
   box(coral,0,.489,R,.318,.148,.151);box(cream,0,.569,R,.286,.032,.143);
   box(ink,0,.513,R,.321,.073,.154);
   for(const x of [-.121,0,.121])box(orange,x,.503,R,.022,.098,.158);
   box(lemon,0,.459,R,.309,.014,.157);
   box(navy,0,.415,R,.213,.027,.074);
 });
 const train=new T.InstancedMesh(car,material,4);
 train.instanceMatrix.setUsage(T.DynamicDrawUsage);train.name='future: orbital tram';
 const mat=new T.Matrix4();
 root.userData.update=t=>{
   const phase=(t%18)*TAU/18;
   for(let i=0;i<4;i++)train.setMatrixAt(i,mat.makeRotationAxis(axis,phase-i*.225));
   train.instanceMatrix.needsUpdate=true;
 };
 root.userData.update(0);
 train.boundingSphere=new T.Sphere(axis.clone().multiplyScalar(10.66),1.68);
 root.userData.vehicles=4;
 root.userData.disposeTransit=()=>{train.dispose();car.dispose()};
 root.add(train);
 // Low coral villas follow the outer ridge; the waterfront and rail entrance stay open.
 const plots=[[-1.402,-1.051],[-.941,-1.542],[-.382,-1.751],[.29,-1.798],[.875,-1.558],[1.37,-1.196],[1.73,-.665],[1.771,.468],[1.464,1.133],[1.03,1.481],[-1.053,1.476],[-1.494,1.067],[-1.746,.536]];
 for(let i=0;i<plots.length;i++){
   const [x,z]=plots[i],a=Math.atan2(x,z);
   if((i+1)%3===0&&density===1){plot(x,z,a,.026);tree(-.086,.029,.091);tree(.108,-.041,.071)}
   else villa(x,z,.368,.28,1+(i%4===1?2:0)+(density-1),a,[chrome,orange,pearl][i%3]);
 }
}

// Anchor at [44, -35.2] in the future district's tangent frame; the promenade
// meets the short avenue and stops on land, not in the ferry's turn radius.
export function buildLanding(cfg){
  const {at,box,drum,peb,detail}=cfg;
  const edgeX=-4.43423,edgeZ=1.41039,yaw=.729;
  at(edgeX,edgeZ,yaw,0,10.182);
  box(navy,.351,-.036,0,.659,.077,.423);
  box(cream,.35,.017,0,.662,.046,.41);
  for(const s of [-1,1]){
    for(const x of [.071,.287,.579])drum(s<0?coral:tile,x,-.109,s*.193,.036,.41,1,6);
    box(pearl,.367,.131,s*.167,.037,.231,.039);
    box(pearl,.572,.131,s*.167,.037,.231,.039);
    box(coral,.47,.264,s*.104,.368,.052,.247,s*.208);
  }
  detail(()=>{
    for(let i=0;i<6;i++)box(orange,.032+i*.043,.045,0,.02,.011,.263);
    box(chrome,.117,.082,-.142,.083,.071,.092);
    box(ink,.572,.207,.166,.019,.551,.02);
    box(coral,.64,.429,.166,.139,.083,.018);
  });
  // Seamless curve between two independently oriented tangent frames.
  const p=[[edgeX+.44,edgeZ-.342],[-3.36,.741],[-2.955,.426],[-2.585,-.204],[-2.26,-.498],[-1.81,-.532]];
  for(let i=1;i<p.length;i++){
    const [x0,z0]=p[i-1],[x,z]=p[i],len=Math.hypot(x-x0,z-z0),n=Math.ceil(len/.215);
    for(let j=0;j<n;j++){
      const f=(j+.5)/n;
      at(x0+(x-x0)*f,z0+(z-z0)*f,Math.atan2(z0-z,x-x0),0,10.181);
      box(0xa4b3a6,0,-.105,0,len/n+.049,.254,.299);
      box(0x5a7687,0,.026,0,len/n+.038,.018,.229);
      detail(()=>box(pearl,0,.038,0,.09,.011,.018));
    }
  }
  at(-3.288,.344,.587,0,10.181);
  drum(shade,0,.084,0,.199,.228,1,8);
  drum(pearl,0,.399,0,.133,.524,.617,8);
  drum(coral,0,.476,0,.112,.118,.922,8);
  drum(navy,0,.679,0,.147,.058,1,8);
  drum(lemon,0,.753,0,.089,.098,1,8);
  drum(coral,0,.847,0,.136,.104,.134,8);
  detail(()=>{peb(pearl,0,.934,0,.051,.091,.051);box(ink,0,.247,.126,.064,.111,.023)});
}
