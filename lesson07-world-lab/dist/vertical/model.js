// Original procedural reliefs. Positive Y = radial up, local +X = east, +Z = south.
import * as T from '../phase1/vendor/three.module.js';
const V=T.Vector3, M=T.Matrix4, PI=Math.PI, {sin,cos}=Math;
export const sites={reef:[2,-38,9.96],sky:[101,-9,12.7]};
export function basis([lon,lat,r]){
  const a=lon*PI/180, b=lat*PI/180;
  const x=new V(cos(a),0,-sin(a)),y=new V(sin(a)*cos(b),sin(b),cos(a)*cos(b));
  return new M().makeBasis(x,y,new V().crossVectors(x,y)).setPosition(y.clone().multiplyScalar(r));
}
export function anchored(key){
  const group=new T.Group();group.applyMatrix4(basis(sites[key]));return group;
}
export function build(){
  const p=[],c=[],n=[],i=[],v=new V(),rgb=new T.Color(),norm=new T.Matrix3(),tm=new M(),unit=new V(0,1,0);
  const primitives=new Map();
  function add(g,col,x,y,z,w,h,d,rotation){
    tm.compose(new V(x,y,z),rotation?.isQuaternion?rotation:new T.Quaternion().setFromEuler(new T.Euler(...(rotation||[0,0,0]))),new V(w,h,d));
    norm.getNormalMatrix(tm);const k=p.length/3;rgb.set(col);
    const {position,normal}=g.attributes;
    for(let j=0;j<position.count;j++){
      v.fromBufferAttribute(position,j).applyMatrix4(tm);p.push(v.x,v.y,v.z);
      v.fromBufferAttribute(normal,j).applyNormalMatrix(norm);n.push(v.x,v.y,v.z);
      const shade=.92+.08*v.y;c.push(rgb.r*shade,rgb.g*shade,rgb.b*shade);
    }
    for(let j=0;j<(g.index?.count??position.count);j++)i.push(k+(g.index?g.index.getX(j):j));
  }
  function cached(key,fn){if(!primitives.has(key))primitives.set(key,fn());return primitives.get(key);}
  const box=(...a)=>add(cached('b',()=>new T.BoxGeometry()),...a),
        ball=(...a)=>add(cached('s',()=>new T.SphereGeometry(.5,10,7)),...a),
        rock=(...a)=>add(cached('r',()=>new T.IcosahedronGeometry(.5)),...a),
        drum=(color,x,y,z,top,bottom,h,steps=10,r)=>add(cached([top,bottom,steps].join('/'),()=>new T.CylinderGeometry(top,bottom,1,steps)),color,x,y,z,1,h,1,r),
        line=(color,start,end,d)=>{const a=new V(...start),b=new V(...end),m=a.clone().lerp(b,.5),s=b.sub(a);
          drum(color,...m.toArray(),d,d,s.length(),6,new T.Quaternion().setFromUnitVectors(unit,s.normalize()));};
  function flush(){
    for(const g of primitives.values())g.dispose();primitives.clear();
    const g=new T.BufferGeometry();g.setIndex(i);
    for(const [name,values] of [['position',p],['color',c],['normal',n]])g.setAttribute(name,new T.Float32BufferAttribute(values,3));
    g.computeBoundingSphere();return g;
  }
  return {box,ball,rock,drum,line,flush};
}
export function mesh(g){return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true}))}
export function dispose(root){
  root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();if(o.isInstancedMesh)o.dispose()}});
  root.removeFromParent();
}
export function createSky({count=3}={}){
  const root=anchored('sky');
  const {box,ball,rock,drum,line,flush}=build();
  const pine=0x298980,jade=0x86ca8f,grass=0xa2dc86,ivory=0xffefd3,blue=0x275571,gold=0xf9b445,verm=0xe45634,cyan=0x55c6c0,ink=0x293e66;
  function island(x,y,z,r,off){
    drum(blue,x,y-.395*r,z,.95*r,.25*r,.72*r,9);
    drum(0x418e97,x,y-.14*r,z,r,.8*r,.25*r,9);
    drum(grass,x,y-.035*r,z,r,r*.99,r*.086,9);
    for(let j=0;j<9;j++){
      const a=j*2*PI/9+off,xx=x+cos(a)*r*.78,zz=z+sin(a)*r*.78;
      rock(j%2?0x2d7184:0x488c9c,xx,y-r*.21,zz,.53*r,r*(.57+.16*cos(a*3)),.48*r);
      rock(j%2?pine:jade,xx,y-.031*r,zz,.52*r,r*(.22+.12*sin(a*2)),.48*r);
      if(j%3===1){
        drum(gold,xx,y-.46*r,zz,.008*r,.008*r,.63*r,4);
        rock(j===1?gold:cyan,xx,y-.8*r,zz,.091*r,.2*r,.091*r);
      }
    }
  }
  island(0,0,0,.79,0);island(1.37,.16,-.17,.34,3);island(-1.26,-.18,.28,.27,2);
  // A bridge of mail-stamped deck plates between the observatory and its wind vane.
  for(let k=0;k<12;k++)box(k%3===0?gold:ivory,.58+k*.054,.03+.012*k,-.071-.007*k,.047,.032,.16,[0,.13,.21]);
  for(const s of [-1,1])line(blue,[.58,.028,-.07+s*.063],[1.17,.164,-.16+s*.063],.011);
  drum(blue,0,.04,0,.49,.52,.085,16);drum(ivory,0,.083,0,.47,.49,.04,16);
  drum(verm,0,.126,0,.365,.37,.073,16);drum(ink,0,.346,0,.329,.329,.4,18);
  for(let j=0;j<14;j++){
    const a=j*2*PI/14,x=sin(a)*.341,z=cos(a)*.341;
    drum(ivory,x,.341,z,.028,.032,.394,6);
    if(j%2===0)box(0xffba68,x*.934,.33,z*.934,.13,.19,.06,[0,a,0]);
  }
  drum(ivory,0,.554,0,.39,.38,.051,18);
  ball(cyan,0,.55,0,.77,.79,.77);drum(gold,0,.593,0,.401,.399,.044,18);
  for(let j=0;j<8;j++){
    const a=j*PI/4;
    for(let k=0;k<6;k++){
      let l=k*PI/12,u=l+PI/12;
      const point=t=>[sin(a)*.392*cos(t),.55+.405*sin(t),cos(a)*.392*cos(t)];
      line(ivory,point(l),point(u),.012);
    }
  }
  // Brass telescope, rim and objective lens directed to NE.
  for(const [y,z,rad,h,color] of [[.83,.39,.087,.55,blue],[.887,.55,.124,.315,gold],[.946,.71,.15,.064,verm],[.962,.751,.122,.038,ink],[.966,.766,.085,.018,cyan]]){
    drum(color,0,y,z,rad,rad,h,14,[1.22,0,0]);
  }
  for(const [x,y,z] of [[1.37,.155,-.17],[-1.26,-.18,.28],[-.45,0,.26]]){
    drum(ivory,x,y+.164,z,.101,.144,.31,10);
    drum(verm,x,y+.34,z,.021,.169,.156,10);
    drum(gold,x,y+.52,z,.009,.011,.25,6);
    box(verm,x+.082,y+.574,z,.167,.079,.009);
    box(ink,x,y+.185,z+.115,.05,.075,.025);
  }
  for(const [x,z,h] of [[.32,-.4,.29],[-.54,-.24,.33],[-.21,-.51,.52],[.43,.35,.2]]){
    drum(blue,x,h*.31,z,.015,.027,.62*h,6);ball(pine,x,h*.74,z,.53*h,.96*h,.53*h);
  }
  const architecture=mesh(flush());architecture.name='云上天文邮局';root.add(architecture);
  const air=build();
  air.ball(ivory,0,.09,0,.76,.289,.29);
  for(const u of [-1,1]){
    air.drum(verm,u*.16,.09,0,.138,.135,.047,10,[0,0,PI/2]);
    air.box(gold,-.307,.09,u*.071,.14,.036,.196,[u*.2,0,0]);
    air.line(blue,[u*.128,.01,0],[u*.071,-.139,0],.009);
  }
  air.box(verm,-.292,.195,0,.132,.141,.028,[0,0,.28]);air.box(ink,0,-.145,0,.221,.08,.104);
  air.box(gold,0,-.117,0,.23,.026,.116);
  const airships=new T.InstancedMesh(air.flush(),new T.MeshLambertMaterial({vertexColors:true}),count);
  airships.name='环岛邮艇';airships.frustumCulled=false;root.add(airships);
  const m=new M(),s=new V();
  function update(t){
    for(let j=0;j<count;j++){
      const a=t*(.22+.025*(j%4))+j*2.394,r=1.63+.23*(j%3),scale=.79-.071*(j%3);
      m.makeRotationY(a).scale(s.setScalar(scale)).setPosition(sin(a)*r,.58+.16*sin(a*3)+.17*j,cos(a)*r);
      airships.setMatrixAt(j,m);
    }
    airships.instanceMatrix.needsUpdate=true;
  }
  update(0);return {root,update,dispose:()=>dispose(root)};
}
