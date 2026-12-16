import {buildRoad,carriagePose} from './post-road.js';
// Tidepost • a small spherical harbour. Local units: radius 10; north = +Y,
// front = +Z. Everything is built from a fixed seed; no images or network I/O.
import * as THREE from './phase1/vendor/three.module.js';

export function createWorld(group, {railReserve=[],reservations=[],retireFerryLoops=false,story=false}={}) {
  const V=THREE.Vector3, M=THREE.Matrix4, pi=Math.PI, rad=pi/180;
  const {sin,cos,sqrt,abs,max,min,pow}=Math, UP=new V(0,1,0), X=new V(1,0,0);
  let seed=3919335;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(a.length*rnd())], clamp=(n,a=0,b=1)=>min(max(a,n),b);
  const smooth=x=>clamp(x)**2*(3-2*clamp(x));
  const colCache=new Map(), col=c=>{
    if(c.isColor)return c;
    if(!colCache.has(c)) colCache.set(c,new THREE.Color(c));
    return colCache.get(c);
  };
  const polar=(l,a)=>new V(sin(l*rad)*cos(a*rad),sin(a*rad),cos(l*rad)*cos(a*rad));
  const east=n=>new V(n.z,0,-n.x).normalize();
  const coords=n=>[Math.atan2(n.x,n.z)/rad,Math.asin(clamp(n.y,-1,1))/rad];
  const shift=(n,v,d)=>n.clone().addScaledVector(v,d/10).normalize();
  const origin=(n,r)=>n.clone().multiplyScalar(r);
  const ring=l=>8+7*sin(2*l*rad)-3*sin(4*l*rad)+4*sin(l*rad);
  const roadR=(l)=>10.21+.14*smooth(1-abs(l)/22);
  const hills=[[118,49,26],[175,63,25],[-129,46,26],[-74,61,20],[-35,76,14],[75,73,20]];
  // Separate basins break up the circumference; the inlet leaves room for
  // one long viaduct and a second road behind the harbour.
  const islands=[[-34,-27,14],[26,-24,10],[73,-31,20],[130,-49,27],[-168,-32,20],[-106,-36,24],[-57,-65,20], [3,-74,21]];
  const caps=islands.map(([l,a,r])=>[polar(l,a),r]);
  const wrap=l=>l-360*Math.floor((l+180)/360);
  function land(l,a){
    const x=l*rad,z=a*rad;
    const f=(1.4*sin(9*x+z*11)+1.7*sin(13*x-5*z)+.8*sin(29*x+13*z)+.46*sin(52*x-14*z))*cos(z);
    let s=a-ring(l)+14+6*sin(5*x)-3*sin(3*x+1.7);
    s=min(s,max(abs(wrap(l+2+3*sin(4*z)))-16.5,a-30));
    s=min(s,max(abs(wrap(l-156))-19, 10-a, a-38));
    if(a<16){
      const X=sin(x)*cos(z),Y=sin(z),Z=cos(x)*cos(z);
      for(let i=0;i<caps.length;i++){
        const v=caps[i][0];
        s=max(s,caps[i][1]-sqrt((v.x-X)**2+(v.y-Y)**2+(v.z-Z)**2)/rad);
      }
    }
    return s+f;
  }
  function base(l,a,d=land(l,a)){
    return 9.96+.086*smooth((d+2)/2)+.135*smooth(d/2.2);
  }
  const ground=n=>base(...coords(n));
  const mat=new THREE.MeshLambertMaterial({vertexColors:true});
  const objects=[], ticks=[];
  const add=o=>{objects.push(o);group.add(o);return o};
  // Attribute batches: merge coloured, low-poly primitives once. Dynamic
  // fleets share the same geometry. Normals are baked in the local frame.
  let pos=[],nor=[],rgb=[],idx=[],frame=new M();
  const tmp=new V(),t2=new V(),m=new M(),nm=new THREE.Matrix3(),tr=new M(),sc=new V();
  function flush(){
    const g=new THREE.BufferGeometry();
    for(const [k,data] of [['position',pos],['normal',nor],['color',rgb]])g.setAttribute(k,new THREE.Float32BufferAttribute(data,3));
    g.setIndex(idx);g.computeBoundingSphere();
    pos=[];nor=[];rgb=[];idx=[];frame.identity();
    return g;
  }
  function place(n,r=ground(n),e=east(n)){
    const s=new V().crossVectors(e,n).normalize();
    frame.makeBasis(new V().crossVectors(n,s),n,s).setPosition(origin(n,r));
  }
  function vert(v,n,c,shade=1){
    pos.push(v.x,v.y,v.z);nor.push(n.x,n.y,n.z);
    const co=col(c);rgb.push(co.r*shade,co.g*shade,co.b*shade);
  }
  const cache=new Map();
  function geom(key,f){
    if(cache.has(key))return cache.get(key);
    const g=f();cache.set(key,g);return g;
  }
  const cube=new THREE.BoxGeometry(1,1,1), stone=new THREE.IcosahedronGeometry(.5,0);
  const oval=new THREE.SphereGeometry(.5,8,5);
  const panel=new THREE.PlaneGeometry(1,1);
  const quat=new THREE.Quaternion();
  function stamp(g,c,x,y,z,w,h,d,q,occlusion=0){
    if(q)tr.compose(tmp.set(x,y,z),q,sc.set(w,h,d));
    else tr.makeScale(w,h,d).setPosition(x,y,z);
    m.multiplyMatrices(frame,tr);nm.getNormalMatrix(m);
    const o=pos.length/3,p=g.attributes.position,n=g.attributes.normal;
    for(let i=0;i<p.count;i++){
      const v=tmp.fromBufferAttribute(p,i).applyMatrix4(m);
      const a=t2.fromBufferAttribute(n,i).applyMatrix3(nm).normalize();
      vert(v,a,c,1-occlusion*clamp(.5-p.getY(i)));
    }
    if(g.index)for(let j=0;j<g.index.count;j++)idx.push(o+g.index.array[j]);
    else for(let j=0;j<p.count;j++)idx.push(o+j);
  }
  const box=(c,x,y,z,w,h,d,q)=>stamp(cube,c,x,y,z,w,h,d,q,.16);
  const peb=(c,x,y,z,w,h,d)=>stamp(stone,c,x,y,z,w,h,d,null,.29);
  const ball=(c,x,y,z,w,h,d)=>stamp(oval,c,x,y,z,w,h,d,null,.18);
  function drum(c,x,y,z,r,b,h,k=8,q){
    stamp(geom('d'+k+'_'+r/b,()=>new THREE.CylinderGeometry(r/b,1,1,k)),c,x,y,z,b,h,b,q,.21);
  }
  function segment(a,b,w,c){
    const v=b.clone().sub(a),h=v.length();if(h<.00001)return;
    const o=a.clone().lerp(b,.5);
    box(c,o.x,o.y,o.z,w,h,w,quat.setFromUnitVectors(UP,v.normalize()));
  }
  function quad(a,b,c,d,color,normal){
    const i=pos.length/3;
    for(const v of [a,b,c,d])vert(v,normal||v.clone().normalize(),color);
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  // Ambient grounding without screen-space effects or per-object draw calls.
  const flat=quat.clone().setFromAxisAngle(X,-pi/2);
  function shade(w,d,c=0x75a966){
    stamp(geom('shadow',()=>new THREE.CircleGeometry(.5,9)),c,.035,.018,.025,w,d,1,flat);
  }
  const ivory=0xfff2d4, tile=0xdf5842, red=0xec4736, ink=0x264058, glass=0x397389,
    brass=0xffc74a, mint=0x74c7bd, slate=0x33667a, pine=0x21725f;
  const Nx=224,Ny=112;
  const ramp=[[-26,0x176e9e],[-12,0x238db3],[-6,0x30b7c3],[-2.1,0x79e1d1],[-1.5,0xfaf2bf],[.6,0xfbd28c],[1.1,0xc0ce6c],[3,0x96cf70],[14,0x7cbe6a],[72,0x69b78a]];
  for(let j=0;j<=Ny;j++)for(let i=0;i<=Nx;i++){
    const l=i*360/Nx-180,a=j*180/Ny-90,n=polar(l,a),d=land(l,a);
    let k=1;while(k<ramp.length-1&&d>ramp[k][0])k++;
    const [lo,c1]=ramp[k-1],[hi,c2]=ramp[k];
    const hue=col(c1).clone().lerp(col(c2),clamp((d-lo)/(hi-lo)));
    const v=origin(n,base(l,a,d));
    const norm=n;
    vert(v,norm,hue,.94+.05*sin(l*.29+a*.24)*cos(a*.41)+rnd()*.06);
    if(j<Ny&&i<Nx){
      const k=j*(Nx+1)+i;idx.push(k,k+1,k+Nx+1,k+1,k+Nx+2,k+Nx+1);
    }
  }
  const terrain=flush(),original=terrain.attributes.normal.array.slice();
  terrain.computeVertexNormals();
  const normals=terrain.attributes.normal;
  for(let i=0;i<normals.count;i++){
    tmp.fromArray(original,i*3);
    if(i%(Nx+1)!==0&&i%(Nx+1)!==Nx&&i>Nx&&i<(Nx+1)*Ny)tmp.lerp(t2.fromBufferAttribute(normals,i),.65);
    tmp.normalize().toArray(normals.array,i*3);
  }
  add(new THREE.Mesh(terrain,mat)).name='Lagoon & tidal shelves';
  const reserve=[],roads=[];
  const busy=(n,r)=>reserve.some(p=>p[0].distanceToSquared(n)<((r+p[1])*.1)**2);
  const offroad=(n,r)=>!roads.some(p=>p[0].distanceToSquared(n)<((r+p[1])*.1)**2);
  function route(l,fn=ring,r=roadR){
    const n=polar(l,fn(l)),t=polar(l+.01,fn(l+.01)).sub(n).normalize();
    const side=new V().crossVectors(t,n).normalize();
    return {n,t,side,r:r(l)};
  }
  function ribbon(A,B,off,w,h,c){
    const p=(a,x)=>origin(a.n,a.r+h).addScaledVector(a.side,x+off);
    quad(p(A,w/2),p(B,w/2),p(B,-w/2),p(A,-w/2),c);
  }
  const uptown=l=>ring(l)+37*pow(max(0,sin((l+65)/136*pi)),1.55);
  const back=l=>ring(l)+43*pow(max(0,sin((l-88)/146*pi)),1.55);
  const street=(a,b,fn,w,main)=>{
    const level=main?roadR:(l)=>10.205+max(0,10-land(l,fn(l)))*.001;
    let A=route(a,fn,level);
    for(let l=a+1;l<=b;l++){
      const B=route(l,fn,level);
      roads.push([A.n,w*.54]);
      ribbon(A,B,0,w+.064,0,main&&abs(l)<21?red:ivory);
      ribbon(A,B,0,w,.006,main?0x5b6874:0x8f8578);
      if(l%3===0)ribbon(A,B,0,.031,.012,0xffebad);
      A=B;
    }
  };
  street(-180,180,ring,.43,true);street(-65,71,uptown,.31,false);street(88,234,back,.31,false);
  if(story){
    buildRoad({place,ribbon,box,drum,peb});
    // The ridge leaves its local placement active. Bridge segments below
    // already use world-space endpoints; never transform them a second time.
    frame.identity();
  }
  // Two ochre-red suspension towers, cables and hangers follow deck camber.
  const bp=(l,side,h)=>{const a=route(l);return origin(a.n,a.r+h).addScaledVector(a.side,side*.268)};
  const drop=l=>abs(l)<10?.26+1.07*(l/10)**2:1.33-.119*(abs(l)-10);
  for(const side of [-1,1]){
    for(let l=-20;l<20;l++){
      segment(bp(l,side,-.017),bp(l+1,side,-.017),.095,red);
      segment(bp(l,side,.07),bp(l+1,side,.07),.034,tile);
      segment(bp(l,side,drop(l)),bp(l+1,side,drop(l+1)),.034,red);
      if(l%2===0)segment(bp(l,side,.04),bp(l,side,drop(l)),.018,tile);
    }
  }
  for(const l of [-10,10]){
    const a=route(l);place(a.n,a.r,a.t);
    for(const s of [-1,1]){
      box(red,0,.49,s*.268,.134,1.84,.138);
      box(ivory,0,1.41,s*.268,.146,.06,.15);
      box(slate,0,-.35,s*.268,.25,.33,.25);
    }
    for(const y of [.64,1.05,1.28])box(red,0,y,0,.116,.094,.57);
  }
  const roofPalette=[tile,0xe47738,slate,0x318688,0xb4403a],wallPalette=[ivory,0xffce83,0xfff4e7,0xf3ac88,0xfde8ac];
  let towerNo=0;
  function building(n,e,tower=false){
    const w=.42+rnd()*.24,d=.39+rnd()*.17;
    let h=tower?.94+rnd()*.85:.33+rnd()*.22;
    const roof=pick(roofPalette),body=tower?pick([ivory,mint,0xa6c4d5,0xf6ce88,0xffe7bd]):pick(wallPalette);
    place(n,10.17,e);shade(w*1.46,d*1.54);
    if(tower){
      const no=towerNo++;
      // Old postal clock, two slender beacon spires and lower terraces
      // break the ridge into landmarks rather than identical towers.
      if(no===8||no===3||no===10){
        const post=no===8, cap=post?tile:0x258587;
        box(ivory,0,.23,0,.67,.48,.59);
        box(cap,0,.50,0,.7,.11,.64);
        box(post?0xef9b60:glass,0,.834,0,.422,.954,.44);
        for(const side of [-1,1])for(const f of [-1,1])
          box(ivory,.195*side,.87,f*.204,.072,.89,.07);
        box(ivory,0,1.27,0,.508,.09,.507);
        box(cap,0,1.438,0,.453,.288,.45);
        if(post)for(const sd of [-1,1]){
          drum(ivory,0,1.435,.233*sd,.12,.12,.028,12,flat);
          box(ink,.03,1.435,.252*sd,.076,.018,.012);
          box(ink,0,1.472,.252*sd,.018,.09,.012);
        }
        drum(cap,0,1.715,0,.043,.41,.31,4,quat.setFromAxisAngle(UP,pi/4));
        ball(brass,0,1.895,0,.117,.117,.117);return;
      }
      if(no%4===0||no===9||no===2||no===7){
        const r=min(w,d)*.52;
        h*=.75;
        drum(glass,0,h*.5,0,r,r,h,10);
        for(let k=0;k<=4;k++)drum(ivory,0,h*k*.25,0,r*1.14,r*1.14,.066,10);
        drum(mint,0,h+.052,0,r*.77,r*.77,.11,10);return;
      }
      if(no%5===1){
        box(body,0,.27,0,w,.575,d);
        box(slate,0,.55,0,w+.049,.095,d+.055);
        box(ivory,-.04,.708,-.05,w*.71,.31,d*.62);
        box(tile,-.04,.866,-.05,w*.78,.084,d*.67);
        for(const f of [-1,0,1])box(glass,f*w*.302,.3,0,.088,.303,d+.024);
        return;
      }
      if(no%3===1)h*=.82;
    }
    box(body,0,h/2,0,w,h,d);
    if(tower){
      // Setbacks, contrasting crown lines, alternating ribbon glazing.
      for(let y=.16;y<h-.07;y+=.19)box(y<h*.61?slate:glass,0,y,0,w+.009,.096,d+.009);
      box(ivory,0,h,0,w+.047,.068,d+.047);
      box(slate,0,h+.067,0,w*.73,.086,d*.73);
      box(body,-w*.1,h+.135,0,w*.43,.12,d*.4);
      for(const sx of [-1,1])for(const sz of [-1,1])
        box(body,sx*(w*.5-.023),h/2,sz*(d*.5-.023),.073,h,.073);
    }else{
      const pitch=.52,a=(d*.5+.045),dz=a/2;
      box(roof,0,h,0,w+.056,.052,d+.064);
      for(const s of [-1,1]){
        box(roof,0,h+.061,s*dz,w+.098,.077,a/cos(pitch)+.016,quat.setFromAxisAngle(X,s*pitch));
        box(ink,0,.114,s*d*.504,.117,.24,.018);
        for(const f of [-1,1])stamp(panel,glass,w*f*.303,h*.58,s*(d/2+.006),.091,.128,1,s<0?quat.setFromAxisAngle(UP,pi):null);
      }
      box(ivory,w*.25,h+.171,-.07,.091,.185,.096);
      if(rnd()<.6)box(roof,0,.267,d*.5+.043,w*.76,.033,.112);
    }
  }
  const reserved = (n,margin) => railReserve.some(p=>p.distanceToSquared(n)<(margin*.098)**2)||reservations.some(([lon,lat,a])=>n.dot(polar(lon,lat))>cos(a*rad));
  function plot(l,fn,offset,tower=false){
    const a=route(l,fn),n=shift(a.n,a.side,offset);
    const r=tower?.434:.397;
    if(land(...coords(n))<4.9||busy(n,r)||!offroad(n,r))return;
    const p0=pos.length,i0=idx.length;building(n,a.t,tower);reserve.push([n,r]);
    if(reserved(n,.68)){pos.length=nor.length=rgb.length=p0;idx.length=i0;}
  }
  // A low waterfront, then stepped roofs and the north-ridge skyline.
  for(const [fn,start,end] of [[uptown,-61,67],[ring,-164,175],[back,95,229]]){
    for(const s of [-1,1])for(let l=start;l<end;l+=4.5){
      if(fn===ring&&abs(l)<19||fn===back&&rnd()<.46||fn===ring&&abs(l)>70&&rnd()<.55)continue;
      plot(l,fn,s*(.72+rnd()*.13),fn===uptown&&s<0&&l>-40&&l<37);
    }
  }
  for(let j=1;j<=3;j++)for(let l=-47;l<54;l+=5.9){
    if(rnd()<.29)continue;plot(l,uptown,-(.72+j*.93),abs(l)<36);
  }
  for(let l=-47;l<52;l+=5.4)if(abs(l)>18&&rnd()>.19)plot(l,ring,-1.72);
  // Promenade around the head of the bay with a vermilion mail kiosk.
  const promenade=l=>35+.56*sin(.24*l);
  for(let i=-13;i<19;i++){
    const A=route(i,promenade,()=>10.192),B=route(i+1,promenade,()=>10.192);
    ribbon(A,B,0,.17,0,0xeac983);
    reserve.push([A.n,.08]);
  }
  for(const l of [-10,-4,5,12]){
    const n=polar(l,33.6);place(n,10.181);reserve.push([n,.27]);
    box(0xa45639,0,.097,0,.372,.052,.158);
    box(0xbe6a3a,0,.18,-.067,.372,.107,.042);
    for(const s of [-1,1])box(ink,.12*s,.04,0,.043,.114,.12);
    box(ink,.26,.206,0,.031,.42,.031);ball(ivory,.26,.424,0,.116,.14,.116);
  }
  {
    const n=polar(1,36.9);place(n,10.17);reserve.push([n,.43]);
    drum(red,0,.3,0,.196,.213,.61);drum(red,0,.635,0,.05,.272,.17);
    box(ink,0,.432,.184,.18,.058,.029);box(ivory,0,.297,.195,.131,.116,.023);
    ball(brass,0,.737,0,.101,.101,.101);
  }
  // Sentinel red/cream lighthouses and the archipelago's radio observatory.
  for(const [l,a] of [[26,-24],[155,-40],[-108,-39]]){
    const n=polar(l,a);place(n,10.16);reserve.push([n,.72]);shade(1.24,1.1);
    drum(ivory,0,.05,0,.48,.6,.18);
    for(let j=0;j<4;j++)drum(j%2?red:ivory,0,.285+.29*j,0,.288-.031*j,.319-.031*j,.294,12);
    drum(ink,0,1.306,0,.292,.28,.084,12);
    drum(brass,0,1.474,0,.162,.162,.28,12);
    for(const f of [-1,1])for(const g of [-1,1])box(ink,f*.125,1.47,g*.125,.03,.28,.03);
    drum(red,0,1.703,0,.03,.281,.214,12);ball(ivory,0,1.808,0,.11,.11,.11);
    box(ink,0,.302,.293,.14,.314,.042);
    box(ivory,-.392,.22,.08,.27,.255,.33);box(tile,-.392,.37,.08,.33,.084,.4);
  }
  for(const [l,a] of [[-34,-27],[8,-74]]){
    const n=polar(l,a);place(n,10.16);reserve.push([n,1.02]);shade(2,1.88);
    drum(ivory,0,.27,0,.71,.79,.62,16);drum(ink,0,.55,0,.744,.744,.112,16);
    ball(mint,0,.583,0,1.39,1.43,1.39);
    for(const s of [-1,1])box(ink,0,.3,s*.75,.21,.4,.08);
    const tilt=quat.setFromAxisAngle(X,.9);
    drum(brass,0,1.198,.643,.213,.22,.956,12,tilt);
    drum(ink,0,1.503,1.025,.247,.247,.092,12,tilt);
    drum(glass,0,1.536,1.065,.197,.197,.04,12,tilt);
  }
  // Alps are contiguous irregular ridges. Snow and rock share the same
  // uneven snow line, so no seams appear from a grazing angle.
  function summit(n,H,r){
    place(n,10.09);
    const tip=new V(.14*r,H,0),feet=[],caps=[];
    for(let j=0;j<8;j++){
      const x=.25*pi*j,R=r*(.86+.23*rnd());
      const v=new V(R*sin(x),-.09,R*cos(x));
      feet.push(v);caps.push(v.clone().lerp(tip,.49+rnd()*.25));
    }
    const f=(a,b,c,color)=>{
      const norm=new V().crossVectors(b.clone().sub(a),c.clone().sub(a)).normalize().transformDirection(frame);
      for(const v of [a,b,c]){idx.push(pos.length/3);vert(tmp.copy(v).applyMatrix4(frame),norm,color)}
    };
    for(let i=0;i<8;i++){
      const j=(i+1)%8,c=pick([0x728494,0x73818c,0x879a9c,0x829295]);
      f(feet[i],feet[j],caps[i],c);f(feet[j],caps[j],caps[i],c);
      f(caps[i],caps[j],tip,0xf3faff);
    }
  }
  for(const [l,a,r] of hills){
    for(let j=0;j<12;j++){
      const n=polar(l+(rnd()-.5)*r*1.85,a+(rnd()-.5)*r);
      const k=rnd(),w=.49+k*.71;
      if(!offroad(n,w)||busy(n,w*.47)||land(...coords(n))<3)continue;
      const p0=pos.length,i0=idx.length;summit(n,.67+1.36*k,w);reserve.push([n,.59*w]);
      if(reserved(n,.92*w+.19)){pos.length=nor.length=rgb.length=p0;idx.length=i0;}
    }
  }
  const leafy=[0x76b64c,0x50ab72,0x4e9755,0x9cc347,0x319875,0xe99f40];
  for(let i=0;i<3200;i++){
    const l=360*rnd()-180,a=Math.asin(2*rnd()-1)/rad,n=polar(l,a);
    if(land(l,a)<3.5||!offroad(n,.2)||busy(n,.205))continue;
    const forest=a>35||abs(l)>87;
    const h=(.33+rnd()*.54)*(forest?1:.77);
    const p0=pos.length,i0=idx.length;
    place(n,10.167);shade(h*.74,h*.68);reserve.push([n,.18]);
    box(0x94543c,0,h*.2,0,.067,h*.47,.067);
    if(forest&&rnd()<.72){
      drum(pine,0,h*.45,0,0,h*.294,h*.55,6);
      drum(pick([0x32835f,0x379b6c,0x418362]),0,h*.715,0,0,h*.229,h*.62,6);
    }else peb(pick(leafy),0,h*.61,0,h*.79,h*.895,h*.79);
    if(reserved(n,.405)){pos.length=nor.length=rgb.length=p0;idx.length=i0;}
  }
  for(let i=0;i<2000;i++){
    const l=360*rnd()-180,a=Math.asin(2*rnd()-1)/rad,d=land(l,a);
    if(d>0||d< -5)continue;
    const n=polar(l,a);if(!offroad(n,.3)||d< -3)continue;
    place(n,ground(n));
    const w=.1+rnd()*.41;peb(pick([0x85979b,0x586e75,0xe1c797]),0,0,0,w,w*.87,w*.8);
  }
  // Teal glints are small, directionally coherent and lie on the sea, not
  // billboarded against the camera. Keep a broad ship channel below the span.
  const diveCentre=polar(2,-38);
  for(let i=0;i<1670;i++){
    const n=polar(360*rnd()-180,Math.asin(2*rnd()-1)/rad);
    if(land(...coords(n))>-3)continue;
    const sparkle=pick([0x67d5d3,0x63c8d4,0x4cc0d0,0xa8e8dd]),w=.09+rnd()*.31,h=.018+rnd()*.037;
    if(retireFerryLoops&&n.dot(diveCentre)>cos(.201))continue;
    place(n,9.968);stamp(panel,sparkle,0,0,0,w,h,1,flat);
  }
  // Quays and mooring bollards.
  for(const [l,a] of [[-27,-3],[29,3],[-156,-14],[-98,-42],[74,-40]]){
    let v=a;while(v<86&&land(l,v)<3)v++;
    while(v> -62&&land(l,v)>0)v--;
    const n=polar(l,v);place(n,10.171);
    box(0x956041,0,0,.73,.4,.111,1.74);
    for(let i=0;i<15;i++)box(0xe0a36a,0,.06,.101*i,.445,.024,.09);
    for(const i of [0,.65,1.39])for(const side of [-1,1])drum(ink,.207*side,-.098,i,.04,.04,.479,6);
  }
  add(new THREE.Mesh(flush(),mat)).name='Town, harbour bridges, forests and mountains';
  function fleet(name,count,formula){
    const mesh=add(new THREE.InstancedMesh(flush(),mat,count));
    mesh.name=name;mesh.frustumCulled=false;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    ticks.push((t,view,distance)=>{
      for(let i=0;i<count;i++){
        formula(t,i,view,distance);mesh.setMatrixAt(i,frame);
      }
      mesh.instanceMatrix.needsUpdate=true;
    });
    frame.identity();return mesh;
  }
  if(story){
    box(ink,0,.066,0,.248,.061,.133);
    box(tile,0,.145,0,.192,.118,.129);
    box(brass,0,.223,0,.213,.039,.146);
    for(const s of [-1,1]){
      box(glass,0,.163,.066*s,.115,.044,.009);
      for(const a of [-1,1])box(ink,a*.077,.045,s*.065,.06,.069,.016);
    }
    fleet('Mountain mail coach',1,t=>carriagePose(t,place));
  }
  // Vehicles evaluate the same deck function as the road mesh. Approximate
  // arc-length compensation prevents racing through high-curvature sections.
  const track=[0];
  for(let i=1;i<=720;i++)track.push(track[i-1]+route(i*.5-180).n.distanceTo(route(i*.5-180.5).n)*10);
  function angleOf(s){
    s=(s%track[720]+track[720])%track[720];
    let a=0,b=720;
    while(b-a>1){const k=(a+b)>>1;if(s>=track[k])a=k;else b=k}
    return (a+(s-track[a])/(track[b]-track[a]))*.5-180;
  }
  box(ivory,0,.084,0,.328,.105,.137);
  box(ink,-.021,.157,0,.193,.081,.12);box(brass,-.024,.203,0,.213,.024,.138);
  box(red,-.161,.093,0,.02,.044,.116);
  for(const i of [-1,1])for(const j of [-1,1])box(ink,i*.098,.053,j*.066,.065,.07,.027);
  const cars=fleet('Post vans',22,(t,i)=>{
    const dir=i%2?1:-1;
    const l=angleOf(t*.69*dir+(i+.28*sin(i*5.2))*track[720]/22+track[360]);
    const a=route(l);
    place(a.n,a.r+.011,a.t.multiplyScalar(dir));
    frame.setPosition(origin(a.n,a.r+.011).addScaledVector(a.side,dir*.105));
  });
  for(let i=0;i<22;i++)cars.setColorAt(i,col([0xff7562,0xffef9e,0xffffff,0x72dcde][i%4]));
  box(ink,0,.03,0,.661,.122,.25);box(ivory,0,.111,0,.724,.081,.288);
  box(red,0,.153,0,.65,.032,.224);box(slate,-.068,.21,0,.28,.095,.18);
  box(ivory,-.074,.274,0,.313,.042,.211);drum(tile,-.159,.358,0,.035,.039,.15);
  box(ivory,.14,.325,0,.024,.39,.024);
  for(const side of [-1,1]){
    segment(new V(-.331,.008,.116*side),new V(-.798,.009,.226*side),.026,0xbef9eb);
    segment(new V(-.39,.008,.061*side),new V(-1.011,.011,.113*side),.022,0xbef9eb);
  }
  const harbours=[[0,-9,13,7],[-3,-34,12,8],[125,-11,5,3],[-152,-66,12,8],[-60,-35,5,3],[150,25,6,6],[45,-9,5,3]];
  const loops=retireFerryLoops?harbours.slice(2):harbours;
  fleet('Packet boats',loops.length,(t,i)=>{
    const j=retireFerryLoops?i+2:i;
    const [l,a,w,h]=loops[i],p=.098*t+1.8*j;
    const n=polar(l+w*sin(p),a+h*cos(p)),k=polar(l+w*sin(p+.006),a+h*cos(p+.006));
    place(n,9.969+.012*sin(t*2.4+i),k.sub(n).normalize());
  });
  // Cotton clouds shrink out of the line of sight when zooming in.
  for(const [x,y,z,w,h] of [[0,.11,.02,1.23,.66],[-.47,.01,-.07,.89,.46],[.55,-.01,.03,1.024,.456],[.23,.035,-.28,.71,.44]]){
    ball(0xf9ffff,x,y,z,w,h,h*1.14);
  }
  const skies=Array.from({length:19},(_,i)=>[wrap(71+137.508*i),Math.asin(1-2*(i+.5)/19)/rad,11.48+rnd()*.48,.65+rnd()*.66]);
  fleet('Trade winds',skies.length,(t,i,view,distance)=>{
    const [l,a,r,size]=skies[i],n=polar(l+t*(.38+.085*(i%3)),a);
    const scale=size*(1-smooth((view.dot(n)-.56)/.38)*(.53+.47*smooth((32-distance)/7)));
    place(n,r);frame.scale(sc.setScalar(max(.0001,scale)));
  });
  for(const g of [cube,stone,oval,panel,...cache.values()])g.dispose();
  cache.clear();colCache.clear();
  const view=new V(),inv=new THREE.Quaternion();
  return {radius:10,sampleRadius:base,land,
    update(dt,t,camera){
      view.copy(camera.position).applyQuaternion(inv.copy(group.quaternion).invert());
      const d=view.length();view.normalize();
      for(const f of ticks)f(t,view,d);
    },
    dispose(){
      for(const o of objects){group.remove(o);o.geometry.dispose();if(o.isInstancedMesh)o.dispose()}
      mat.dispose();objects.length=ticks.length=0;
    }};
}
