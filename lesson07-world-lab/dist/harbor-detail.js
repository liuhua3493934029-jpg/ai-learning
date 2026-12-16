// Tidepost, near-field relief. Authored against the seeded street grid in
// prototype-base.js. One baked mesh + one small, unlit cloth/foam strip batch.
import * as T from './phase1/vendor/three.module.js';
import {build, mesh, basis, dispose} from './vertical/model.js';
import {sphereNormal,createVisibility} from './zones.js';

const V=T.Vector3, rad=Math.PI/180, {sin,cos}=Math;
const ivory=0xfff3d8, brass=0xffc041, ink=0x264258, vermilion=0xd94133,
  spruce=0x238681, wood=0xaa5335, glass=0x356b82;
const sides=[-1,1];

// Lon, lat, street tangent, frontage, depth, eaves, canvas colour.
// These are the five actual shops bordering the two approach roads and
// the north promenade, not a second procedurally generated layer of houses.
const shops=[
 [19.411434,15.686139,[.899134,.215321,-.381045],.43226,.51473,.36358,spruce],
 [26.090289,7.981123,[.854055,.248323,-.457083],.65137,.54588,.41972,vermilion],
 [-8.152905,36.86166,[.86188,.455948,-.221978],.50439,.54149,.399,vermilion],
 [-.510294,40.287028,[.943978,.255789,-.208514],.59812,.41248,.47164,spruce],
 [6.597696,41.350746,[.991993,.012274,-.125693],.50281,.48708,.38398,vermilion]
];
function aligned(n,t,r){
 const south=t.cross(n).normalize();
 return new T.Matrix4().makeBasis(new V().crossVectors(n,south),n,south).setPosition(n.multiplyScalar(r));
}
function bridge(l){
 const lat=a=>8+7*sin(2*a*rad)-3*sin(4*a*rad)+4*sin(a*rad);
 const n=sphereNormal(l,lat(l));
 return aligned(n,sphereNormal(l+.01,lat(l+.01)).sub(n),
   10.21+.14*T.MathUtils.smoothstep(1-Math.abs(l)/22,0,1));
}

function fittings(){
 const b=build();
 function at(frame){
   const q=new T.Quaternion().setFromRotationMatrix(frame);
   const point=(x,y,z)=>new V(x,y,z).applyMatrix4(frame).toArray();
   return {
    block(c,x,y,z,w,h,d,pitch=0,yaw=0,roll=0){
      const r=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,roll)).premultiply(q);
      b.box(c,...point(x,y,z),w,h,d,r);
    },
    disk(c,x,y,z,r,h){b.drum(c,...point(x,y,z),r,r,h,10,q)}
   };
 }
 // Bridge bosses double as tiny airmail seals at passenger eye level.
 // The crossbeam stays well above the roadway; nothing crosses the channel.
 for(const l of [-10,10]){
   const {block}=at(bridge(l));
   for(const s of sides){
     const z=.268*s;
     block(brass,0,.64,z,.153,.046,.151);
     block(brass,0,1.356,z,.148,.048,.148);
     block(ink,0,1.455,z,.109,.038,.11);
     if(s===1){
       block(ink,0,1.642,z,.022,.35,.022);
       block(brass,0,1.819,z,.052,.05,.052);
     }else{
       block(0xffcf52,0,1.511,z,.081,.09,.081);
       block(ink,0,1.568,z,.11,.024,.11);
     }
     block(ink,s*.062,1.05,0,.027,.21,.314);
     block(ivory,s*.079,1.05,0,.017,.16,.27);
     for(const edge of sides)
       block(vermilion,.092*s,1.082,edge*.063,.014,.022,.153,-edge*.54);
   }
 }
 for(const l of [-16,-5,5,16]){
   const {block}=at(bridge(l));
   for(const s of sides){
     block(ink,0,.139,s*.302,.033,.307,.04);
     block(0xffdc7f,0,.323,s*.302,.063,.09,.066);
     block(ink,0,.376,s*.302,.093,.023,.093);
   }
 }
 // Scalloped canvas, contrasting reveals, double sash on the seaward gable.
 for(const [l,a,e,w,d,h,tint] of shops){
   const {block}=at(aligned(sphereNormal(l,a),new V(...e),10.17));
   const dx=w*.89/7;
   for(let k=-3;k<=3;k++){
     const c=k%2?tint:ivory;
     block(c,dx*k,.305,d/2+.073,dx,.026,.176,.235);
     block(c,dx*k,.266,d/2+.154,dx,.052,.019);
   }
   block(wood,0,.048,d/2+.04,.196,.054,.105);
   block(brass,.035,.146,d/2+.019,.017,.035,.018);
   for(const sign of sides){
     const wall=w*.5*sign;
     block(wood,wall,h*.55,0,.03,.188,.239);
     block(glass,wall+.017*sign,h*.55,0,.021,.152,.206);
     block(ivory,wall+.03*sign,h*.55,0,.015,.162,.017);
     block(ivory,wall+.03*sign,h*.55-.081,0,.071,.027,.272);
   }
   block(ivory,w*.25,h+.252,-.07,.132,.046,.141);
 }
 // Keep the original kiosk and sharpen the silhouette of its stamp/letter slot.
 {
   const {block,disk}=at(basis([1,36.9,10.17]));
   disk(ink,0,.056,0,.243,.084);
   disk(brass,0,.513,0,.219,.029);
   block(ink,0,.432,.201,.186,.06,.025);
   block(brass,0,.471,.216,.222,.025,.05);
   for(const s of sides)block(vermilion,s*.031,.312,.21,.078,.015,.01,0,0,s*.53);
 }
 return mesh(b.flush());
}

// Each pennant and each foam arc has one moving centreline, not a particle system.
// Positions and colours share a single buffer per attribute, updated in place.
function breeze(){
 const g=new T.BufferGeometry(), colors=[],indices=[],segments=[],p=new V();
 const colour=new T.Color();
 function strip(count,color,move){
   const start=colors.length/3;
   segments.push({count,move,start});
   for(let i=0;i<=count;i++){
     colour.set(color(i));
     colors.push(colour.r,colour.g,colour.b,colour.r,colour.g,colour.b);
     if(i<count){
       const k=start+i*2;indices.push(k,k+1,k+2,k+2,k+1,k+3);
     }
   }
 }
 for(const l of [-10,10]){
   const frame=bridge(l);
   strip(10,i=>i===3||i===4?ivory:l<0?brass:spruce,(time,u,s)=>{
     const phase=3.9*time-6*u+l*.03;
     return p.set(.49*u,1.686-.047*u+u*.024*sin(phase)+s*(.104-.05*u),
       .268+.085*u*sin(phase+.5)).applyMatrix4(frame);
   });
 }
 // Thin tidal crescents at the west pier. Project to sea radius to avoid
 // floating lines when viewed sideways from a passing ferry.
 const west=bridge(-10);
 for(let i=0;i<4;i++){
   strip(10,()=>i%2?0x8de1d9:0xc3f2e3,(time,u,s)=>{
     const f=(time*.245+i*.25)%1;
     const angle=(i%2?1:-1)*(.23+u*2.61)+.16*sin(time*.92);
     const r=.28+.48*f+s*.024*sin(Math.PI*f)*sin(Math.PI*u);
     return p.set(.65*r*cos(angle),0,.32*(i%2?1:-1)+r*sin(angle))
       .applyMatrix4(west).setLength(9.976);
   });
 }
 const pos=new T.BufferAttribute(new Float32Array(colors.length),3).setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',pos);g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(indices);
 const node=new T.Mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}));
 function step(t){
   for(const {count,move,start} of segments){
     for(let i=0;i<=count;i++)for(const s of sides){
       move(t,i/count,s).toArray(pos.array,(start+2*i+(s+1)/2)*3);
     }
   }
   pos.needsUpdate=true;
 }
 step(0);g.computeBoundingSphere();g.boundingSphere.radius+=1.1;
 return {node,step};
}

export function createHarborDetail(group){
 const root=new T.Group(),trim=fittings(),wind=breeze();
 root.name='Tidepost • promenade and channel';root.add(trim,wind.node);group.add(root);
 // A single world-space bounding sphere over the curved bay overestimates
 // its horizon. Test tower, pier and shop cells separately before submitting.
 // [longitude, latitude, radius of centre, sphere size, angular cap, top]
 const cells=[
   [-10,7,11,1.88,.14,12.21], [10,9,11,1.26,.067,12.21],
   [-16,6,10.4,.52,.05,10.75], [16,10,10.4,.52,.05,10.75],
   [-5,7.46,10.5,.5,.045,10.76], [5,8.54,10.5,.5,.045,10.76],
   [1,39,10.5,1.93,.19,11.02], [23,12,10.5,1.67,.17,11.02]
 ].map(([l,a,r,size,cap,top])=>{
   const dir=sphereNormal(l,a);
   return {dir,bounds:new T.Sphere(dir.clone().multiplyScalar(r),size),cap,top};
 });
 const visibility=createVisibility();
 const triangles=(trim.geometry.index.count+wind.node.geometry.index.count)/3;
 let last=-1,near=false;
 root.visible=false;
 return {
   update(time,camera,height=600){
     visibility.start(camera,height);
     let d2=Infinity;
     for(const cell of cells){
       if(!visibility.intersects(cell.bounds)||visibility.beyond(cell.dir,cell.cap,cell.top))continue;
       d2=Math.min(d2,camera.position.distanceToSquared(cell.bounds.center));
     }
     const scale=height*.5*camera.projectionMatrix.elements[5]/Math.sqrt(d2);
     near=scale>(near?23:29);
     root.visible=near;
     if(near&&time!==last){wind.step(time);last=time}
   },
   data:()=>({visible:root.visible,triangles,draws:root.visible?2:0}),
   dispose:()=>dispose(root)
 };
}

