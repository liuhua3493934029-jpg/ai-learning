// Qingwa water lane • tangent coordinates: east +x, south +z. All angles in radians.
// One curve drives the masonry, water, vessel and travelling close-up.
import {sphereNormal} from './zones.js';
import * as T from './phase1/vendor/three.module.js';
const {sin,cos,atan,PI}=Math;
const axis=sphereNormal(72,37), east=sphereNormal(162,0), south=east.clone().cross(axis);
const stream=z=>.345*sin(1.47*z+.23);
const slope=z=>.345*1.47*cos(1.47*z+.23);
const surf=(x,z,out)=>out.copy(axis).multiplyScalar(10.18).addScaledVector(east,x).addScaledVector(south,z).normalize();
export function canalLook(p,out){
 const z=1.47-3.09*p;
 return surf(stream(z)*.84-.18*p,z,out);
}
// Optical close focus only, with a soft shoulder outside this district. Keep the
// original eye clearance above every skyline, including the floating islands.
export function canalLens(normal,progress,aspect){
 const fall=T.MathUtils.smoothstep(normal.dot(axis),.872,.978);
 return 1+(.998-.998*T.MathUtils.smoothstep(aspect,.92,1.42))*fall*T.MathUtils.smoothstep(progress,.816,1);
}
export function boatPath(t){
 const a=t*.144;
 // Flattened closed course: slows towards two turning pools without reversing.
 const z=-.26+1.98*cos(a),x=stream(z)+.15*sin(a);
 const dz=-1.98*sin(a),dx=slope(z)*dz+.15*cos(a);
 return {x,z,angle:Math.atan2(dx,dz)};
}
export function buildCanal({root,box,at,drum,peb,footprint,beam,detail,rotor,pick,rnd,pagoda,draw,shape}){
 const roof=0x34546b, glint=0x63829a, white=0xfff1d7, timber=0x9e4c33,
   gold=0xffba45, red=0xe53222,ink=0x25343c, shadow=0x668467;
 const quay=0xad9987, silver=0xd6c3a6;
 // An S-shaped path steps down from the eastern quay to the ring road.
 // Leave the existing meadow exposed so no biome disk cuts the street off.
 for(let i=0;i<=15;i++){
   const t=i/15,x=.767-.864*(t*t*(3-2*t)),z=1.719+t*1.359;
   at(x,z,-atan(3.815*t*(1-t)));
   box(i%3?0xcfb698:0xc1ab8e,0,.034-.019*t,0,.236,.096-.062*t,.129);
   if(i===4||i===12){
     box(timber,.152,.17,0,.028,.33,.03);
     box(timber,.126,.337,0,.114,.022,.03);
     lantern(.093,.276,0,.654);
   }
 }

 // A band with continuous banks, not a row of overlapping blue cuboids.
 const p=new T.Vector3();
 function band(a,b,r,color){
   at(0,0,0,0,10.18);
   const mesh=shape('canal-strip-'+a,()=>{
     const v=[],ix=[];
     for(let i=0;i<=60;i++){
       const z=-2.55+4.62*i/60, end=Math.min(i,60-i);
       const narrow=end<5?Math.sqrt(1-((5-end)/5)**2):1;
       for(const d of [a,b]){
         surf(stream(z)+d*narrow,z,p).multiplyScalar(r);
         v.push(p.dot(east),p.dot(axis)-10.18,p.dot(south));
       }
       if(i){const j=2*i;ix.push(j-2,j,j+1,j-2,j+1,j-1)}
     }
     const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setIndex(ix);g.computeVertexNormals();return g;
   });
   draw(mesh,color,0,0,0,1,1,1);
 }
 band(-.59,-.475,10.211,0x1d8d90);band(-.475,-.35,10.211,0x34ada9);band(-.35,.35,10.211,0x43bdb9);band(.35,.49,10.211,0x2a9c9d);band(.49,.59,10.211,0x247b83);
 for(let i=0;i<41;i++){
   const z=-2.12+.093*i;
   for(const s of [-1,1]){
     const angle=atan(slope(z));
     at(stream(z)+s*.68,z,angle);
     if(i%2===0)box(quay,0,.046,0,.298,.121,.244);
     detail(()=>{
       box(i%5===0?0xc2b598:silver,0,.094,0,.31,.022,.14);
       if(i%5===3)box(0x826548,-s*.131,.105,0,.041,.117,.043);
     });
     // Dappled cross-stream ripples with negative space, not two parallel dotted lines.
     const u=.05+rnd()*.33,j=.04*rnd(),w=.042+rnd()*.089;
     if(i%7===2||i%7===5||u>.315) detail(()=>{
       at(stream(z)+s*u,z+j,-angle*.19);
       box(i%5?0x90d8cb:0xffeabc,0,.035,0,w,.004,.016);
       if(u>.238)box(0x8ddacc,-.029,.036,.034,w*.56,.004,.011);
     });
   }
 }
 for(const z of [-2.32,1.86])for(let i=0;i<13;i++){
   const a=i*PI/12;
   at(stream(z)+.602*cos(a),z+.39*sin(a)*Math.sign(z));
   peb(pick([0x788b7e,0xa7b99e,0xb6ac99]),0,.048,0,.25,.161,.205);
 }
 function lantern(x,y,z,sz=1){
   drum(red,x,y,z,.065*sz,.125*sz,1,8);
   detail(()=>{for(const s of [-1,1])drum(gold,x,y+s*.064*sz,z,.043*sz,.018*sz,1,7);
    box(red,x,y-.092*sz,z,.015*sz,.044*sz,.015*sz)});
 }
 // Voussoirs follow two concentric arches, with a real opening for the boat.
 for(const z of [.92,-1.13]){
   at(stream(z),z,atan(slope(z)));
   const curve=(j,r)=>[.602*sin(j*PI/14)*r,.034+.448*cos(j*PI/14)*r];
   for(const s of [-1,1]){
     box(quay,s*.665,.083,0,.219,.322,.346);
     for(let i=0;i<3;i++)box(silver,s*(.78+i*.096),.076-i*.024,0,.111,.177-i*.025,.321);
   }
   for(let i=-7;i<7;i++){
     const pts=h=>[...curve(i,1.12),h],end=h=>[...curve(i+1,1.12),h];
     beam(i%2?0xb79e87:0xc8b39c,pts(0),end(0),.13,.343);
     detail(()=>{
       for(const side of [-1,1]){
         const A=pts(side*.17),B=end(side*.17);
         beam(silver,A,B,.104,.038);
         A[1]+=.138;B[1]+=.138;
         beam(0x97705b,A,B,.029,.031);
         if(i%2===0)box(white,A[0],A[1]-.058,A[2],.039,.156,.049);
       }
     });
   }
   for(const side of [-1,1]){
     box(timber,.74*side,.343,.18,.032,.357,.032);
     box(timber,.685*side,.50,.18,.16,.021,.023);
     lantern(.637*side,.438,.18,.75);
   }
 }
 function shop(x,z,theta,w,h,d,sign,style){
   at(x,z,theta);footprint(shadow,w*1.27,d*1.25,.023);
   box(quay,0,.033,0,w+.029,.133,d+.038);
   box(white,0,.09+h*.5,0,w,h,d);
   const y=.09+h;
   for(const s of [-1,1]){
     detail(()=>{
       box(timber,s*w*.468,.088+h*.5,0,.031,h+.018,d+.025);
       // Lime plaster flank, stepped fire-wall and a high lattice tea-house window.
       for(const j of [-1,1])box(timber,s*w*.486,.088+h*.5,j*d*.452,.043,h+.018,.039);
       box(ink,s*w*.503,.124+h*.47,0,.025,h*.354,d*.383);
       for(let j=-1;j<=1;j++) box(0xffc778,s*w*.523,.124+h*.47,j*d*.113,.013,h*.29,d*.076);
       box(timber,s*w*.508,.102+h*.261,0,.032,.027,d*.492);
       box(ink,0,y+.072,s*d*.304,w*1.115,.054,d*.677,s*.48);
     });
     box(roof,0,y+.103,s*d*.304,w*1.13,.036,d*.681,s*.48);
     detail(()=>{
       box(glint,0,y+.028,s*d*.621,w*1.145,.035,.043);
       for(const u of [-1,1]){
         beam(roof,[u*w*.41,y+.028,s*d*.621],[u*w*.654,y+.093,s*d*.62],.044);
         beam(timber,[u*w*.4,y-.053,s*d*.503],[u*w*.556,y+.013,s*d*.568],.021);
       }
       box(white,s*w*.472,y+.064,0,.029,.161,d*.70);
       box(white,s*w*.473,y+.145,0,.037,.09,d*.409);
       box(timber,0,y-.042,s*d*.512,w,.049,.034);
       box(ink,0,.187,s*d*.503,w*.352,.205,.025);
     });
   }
   box(glint,0,y+.19,0,w*1.211,.047,.06);
   detail(()=>{
     for(const s of [-1,1])beam(roof,[s*w*.538,y+.197,0],[s*w*.66,y+.264,0],.043);
     if(h>.413){
       box(timber,0,.342,0,w*1.076,.043,d*1.14);
       box(roof,0,.367,0,w*1.134,.044,d*1.31);
     }
     for(const s of [-1,1]){
       for(let i=-1;i<=1;i++){
         box(timber,i*w*.346,.198,s*d*.538,.024,.23,.031);
         if(h>.413)box(i===0?0xf3ba63:0x786757,i*w*.263,y-.136,s*d*.526,w*.218,.13,.029);
       }
       box(0x845742,0,.172,s*d*.545,w*.74,.086,.03);
       for(const a of [-1,1])box(0x56342a,a*w*.30,.235,s*d*.523,w*.145,.09,.033);
     }
     if(sign){
       const canopy=style?0xe84b36:0x308586;
       box(canopy,0,.31,d*.756,w*.817,.029,.257,.217);
       for(const a of [-1,0,1]) box(0xffdf96,a*w*.271,.325,d*.756,.026,.012,.251,.217);
       box(canopy,0,.263,d*.998,w*.829,.052,.026);
       box(0xffe39f,0,.244,d*1.017,w*.821,.009,.02);
       for(const a of [-1,1])box(timber,w*.33*a,.171,d*.818,.024,.212,.023);
       box(0xd29b62,0,.133,d*.849,w*.69,.068,.132);
       for(let i=-1;i<=1;i++)peb(i>0?0x91c548:i===0?0xffcf31:0xff6920,w*.19*i,.186,d*.903,.086,.073,.083);
     }
   });
   if(sign)detail(()=>lantern(-w*.418,.268,d*.667,.887));
 }
 // Narrow commercial plots aligned to the changing shoreline, with bridge landings left open.
 for(const s of [-1,1]){
   for(const [i,z] of [-1.931,-.497,.175,1.58].entries()){
     // Pagoda occupies the northwest plot, not a second overlapping shop.
     if(s<0&&i===0)continue;
     const angle=atan(slope(z));
     const w=i===1?.533:.443;
     shop(stream(z)+s*(1.222+.04*rnd()),z,angle-s*PI/2,w,i%2===0?.562:.356,.445,true,i%2===0);
   }
 }
 for(const [x,z,th,w,h] of [[-2.034,-.514,.10,.477,.586],[-1.907,.112,.15,.542,.45],[1.78,-1.25,-.24,.513,.48],[1.96,-.58,-.38,.49,.623],[2.082,.11,-.24,.492,.362],[-1.744,1.33,.18,.428,.494]]){
   shop(x,z,th,w,h,.463,false,false);
 }
 at(-1.449,-1.691,.14);footprint(shadow,1.18,1.17,.022);pagoda(5,.451,.93);
 at(-1.449,-1.691,.14);box(0x824737,0,.108,.423,.246,.227,.027);
 for(const [x,z,theta] of [[-1.75,.759,.27],[1.697,.885,-.38],[.417,-2.318,-.45]]){
   at(x,z,theta);
   footprint(shadow,.613,.617,.022);box(silver,0,.078,0,.51,.133,.482);
   for(const s of [-1,1])for(const u of [-1,1])box(timber,.186*s,.247,.17*u,.034,.33,.035);
   drum(0x26605a,0,.451,0,.463,.233,.35,4,PI/4);drum(gold,0,.606,0,.057,.114,.08);
   detail(()=>{for(const s of [-1,1]){
     box(0xbe3931,0,.37,s*.201,.451,.055,.044);
     lantern(.173*s,.287,.202,.708);
   }});
 }
 for(const [x,z] of [[-2.143,-1.21],[-2.515,-.43],[-2.289,.665],[-1.428,1.945],[-.613,2.269],[.842,-1.381],[1.504,-1.927],[1.945,1.53],[2.472,-.467],[2.326,.714],[-.999,-2.312],[-.576,-2.628],[-1.237,.588],[1.175,.588],[.884,1.964]]){
   at(x,z);footprint(shadow,.653,.662,.018);
   beam(0x784333,[0,0,0],[.066,.447,-.031],.068);
   for(let i=0;i<6;i++){
     const a=2.4*i,u=.171*sin(a),v=.19*cos(a),h=.43+.046*i;
     if(i%2===0)detail(()=>beam(0x784333,[.017,.185,0],[u,h,v],.037));
     peb(pick([0xf57296,0xffa69f,0xfaa1c2,0xffc1d0]),u,h,v,.352,.348,.39);
   }
 }
 // Black bamboo canopy, bent prow, red mailbag and a light wake in a single moving batch.
 at();
 const boat=rotor(0,0,0,()=>{
   box(0x8b4228,0,.035,0,.181,.067,.536);
   box(gold,0,.073,0,.163,.02,.516);
   for(const s of [-1,1]){
     box(ink,s*.095,.075,0,.022,.052,.525);
     box(timber,0,.079,s*.276,.159,.055,.102,-s*.431);
     beam(0xd7f7d5,[s*.083,0,-.144],[s*.156,-.01,-.464],.021);
   }
   for(let j=-2;j<=2;j++){
     const a=j*PI/5;
     box(roof,.105*sin(a),.138+.104*cos(a),-.018,.079,.025,.276,0,0,-a);
     for(const s of [-1,1])box(0xba8657,.11*sin(a),.138+.115*cos(a),-.018+s*.113,.078,.014,.012,0,0,-a);
   }
   peb(red,0,.124,.201,.083,.091,.088);
   beam(timber,[.034,.154,-.166],[-.127,.002,-.33],.021);
 });
 const next=new T.Vector3(),forward=new T.Vector3(),side=new T.Vector3(),basis=new T.Matrix4();
 boat.name='east: awning boat';root.userData.vehicles=1;
 root.userData.update=t=>{
   const {x,z,angle}=boatPath(t);
   const up=surf(x,z,p),f=surf(x+.01*sin(angle),z+.01*cos(angle),next);
   side.crossVectors(up,f).normalize();forward.crossVectors(side,up);
   boat.position.copy(up).multiplyScalar(10.218+.005*sin(2*t));
   boat.quaternion.setFromRotationMatrix(basis.makeBasis(side,up,forward));
 };
 root.userData.update(0);
 root.userData.disposeTransit=()=>boat.geometry.dispose();
}
