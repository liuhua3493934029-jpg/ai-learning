// One local mailboat, +X forward, +Y skyward. All art is procedural, in world units.
import {routeProfile} from './traffic.js';
import {build,mesh,dispose} from './vertical/model.js';
const red=0xe44a34, gold=0xffbb48, ivory=0xffefcc, ink=0x183755, glass=0x267a89;
const SEA=9.96, FIRST=.021, LAST=.928, PERIOD=56;
function packet(T){
  const {box,drum,line,flush}=build();
  // The little mail pennant, its matching cheeks and the folded air-mail roof
  // repeat one motif, so the ferry can be identified even straight from above.
  box(ivory,-.032,.168,0,.566,.103,.293);
  box(glass,-.024,.186,0,.57,.063,.3);
  for(const x of [-.277,-.195,-.11,-.025,.06,.145,.23])box(ivory,x,.186,0,.014,.067,.305);
  box(ink,-.034,.229,0,.614,.021,.33);
  box(red,-.034,.247,0,.61,.021,.33);
  box(ivory,.128,.31,0,.201,.108,.246);
  box(glass,.134,.32,0,.201,.065,.256);
  for(const z of [-.123,0,.123])box(ivory,.233,.32,z,.013,.068,.013);
  box(gold,.128,.367,0,.24,.027,.283);
  box(ivory,.128,.385,0,.212,.012,.252);
  // Fold seen from above.
  for(const s of [-1,1]) {
    line(red,[.217,.392,.116*s],[.11,.392,0],.009);
    box(ink,-.265,.154,.165*s,.09,.086,.019);
    drum(ivory,-.265,.154,.179*s,.044,.044,.021,12,[Math.PI/2,0,0]);
    drum(red,-.265,.154,.18*s,.031,.031,.022,12,[Math.PI/2,0,0]);
    drum(ink,-.265,.154,.182*s,.018,.018,.023,10,[Math.PI/2,0,0]);
    // Bollards and handrails along the bow.
    for(const x of [.277,.39])box(ink,x,.144,s*(x<.3?.127:.078),.014,.064,.014);
    line(ivory,[.277,.176,s*.127],[.39,.176,s*.078],.008);
    line(ivory,[.39,.176,s*.078],[.461,.176,0],.008);
  }
  drum(ink,-.162,.334,0,.062,.077,.153,10);
  drum(red,-.162,.362,0,.069,.074,.062,10);
  drum(gold,-.162,.398,0,.071,.071,.018,10);
  drum(ink,.009,.389,0,.009,.012,.303,7);
  box(red,-.061,.495,0,.14,.075,.017);
  box(ivory,-.061,.495,0,.047,.028,.019);
  for(const z of [-.089,.089])box(gold,-.363,.133,z,.064,.037,.085);
  const body=flush();
  // Taper the front and dip the keel. Split faces preserve the faceted silhouette.
  const rim=[[-.436,-.125],[-.37,-.169],[.181,-.169],[.329,-.133],[.476,-.032],[.49,0],[.476,.032],[.329,.133],[.181,.169],[-.37,.169],[-.436,.125]];
  const p=[],c=[],n=[],idx=Array.from(body.index.array);
  for(const [key,arr] of [['position',p],['normal',n],['color',c]])arr.push(...body.attributes[key].array);
  function face(col,...q){
    const k=p.length/3, color=new T.Color(col);
    const a=new T.Vector3().fromArray(q[0]),normal=new T.Vector3().fromArray(q[1]).sub(a).cross(new T.Vector3().fromArray(q[2]).sub(a)).normalize();
    for(const pt of q){p.push(...pt);c.push(...color.toArray());n.push(...normal.toArray());}
    for(let i=1;i<q.length-1;i++)idx.push(k,k+i,k+i+1);
  }
  const ring=(y,f)=>rim.map(([x,z])=>[x*f,y,z*f]);
  let base=ring(-.069,.79);
  for(const [y,f,col] of [[.017,.925,ink],[.074,1,red],[.101,1.01,ivory],[.119,1.01,ink]]){
    const next=ring(y,f);
    for(let i=0;i<rim.length;i++){const j=(i+1)%rim.length;face(col,base[i],next[i],next[j],base[j]);}
    base=next;
  }
  face(0xc0804c,...base.reverse());
  const g=new T.BufferGeometry();g.setIndex(idx);
  for(const [key,arr] of [['position',p],['normal',n],['color',c]])g.setAttribute(key,new T.Float32BufferAttribute(arr,3));
  body.dispose();g.computeBoundingSphere();
  return mesh(g);
}
export function createJourneyFerry(T,group,surface,{load=1,interactive=false}={}){
  // Bend north of the central reef entry rather than crossing the diving camera.
  // At either end, turn in the basin short of the shoreline and bridge.
  const route=routeProfile({from:'port',to:'east',mode:'boat',waypoints:[[0,-18],[8.5,-28.4],[22,-43],[37,-43]]},
    new Map([['port',{lon:0,lat:interactive?18:3}],['east',{lon:44,lat:-35.2}]]),surface);
  if(!route||load<=0)return {ready:false,update(){},dispose(){}};
  const root=new T.Group(),boat=packet(T);
  root.name='Tidepost · express';boat.name='Red letter';root.add(boat);group.add(root);
  const n=new T.Vector3(),fwd=n.clone(),side=n.clone(),tmp=n.clone(),axes=new T.Matrix4();
  function frame(u){
    route.point(u,n).normalize();
    route.point(u+.009,fwd).sub(route.point(u-.009,tmp)).normalize();
    side.crossVectors(fwd,n).normalize();fwd.crossVectors(n,side);
  }
  // One merged set of six small channel lanterns, at the outside of the fairway.
  const markers=build();
  const places=[];
  for(const u of [.102,.237,.375,.625,.737,.846]){
    frame(u);
    const p=n.clone().multiplyScalar(SEA).addScaledVector(side,.5).setLength(SEA);
    places.push(p.clone());
    const v=p.clone().normalize();
    const stem=(a,b,r,color)=>markers.line(color,p.clone().addScaledVector(v,a).toArray(),p.clone().addScaledVector(v,b).toArray(),r);
    stem(-.02,.039,.068,ink);stem(.039,.078,.061,red);stem(.078,.158,.02,ivory);stem(.158,.204,.037,gold);
  }
  const channel=mesh(markers.flush());channel.name='Channel lanterns';root.add(channel);
  // Bright foam tapers as the boat eases to a stop. Offset for sea curvature.
  const foam=build();
  for(const s of [-1,1]){
    for(let k=0;k<13;k++){
      const u=k/12,x=-.311-u*.632,z=.142+.177*u+.009*Math.cos(3*k);
      const y=.013-(x*x+z*z)/20;
      const r=.068-.033*u;
      foam.rock(k%3===1?0x78cfd0:0xc1f1df,x,y,s*z,r*1.52,.021,r);
      if(k>2)foam.rock(k%3===2?0x53b4c0:0x96e1d1,x-.056,y-.006,s*(z-.092),r*1.24,.014,r*.59);
    }
  }
  const wake=mesh(foam.flush());wake.name='Wash';root.add(wake);
  const cam=new T.Vector3();
  // The mast, wash and all cabin measurements share one scale for
  // clearance below both transoms of Red Bridge. No shrink on approach.
  const scale=interactive?.536:1;
  boat.scale.setScalar(scale);wake.scale.setScalar(scale);
  function pose(t) {
      // Cosine at the moorings, steady speed underway. Heading turns over
      // the same interval in which the displacement approaches zero.
      const a=(t+2)*2*Math.PI/PERIOD;
      const phase=.5-.452*Math.cos(a)-.048*Math.cos(3*a);
      frame(FIRST+(LAST-FIRST)*phase);
      const turn=Math.atan2(.11*Math.cos(a),Math.sin(a));
      fwd.applyAxisAngle(n,turn);side.crossVectors(fwd,n);
      boat.position.copy(n).multiplyScalar(SEA+.005*Math.sin(2.12*t));
      boat.quaternion.setFromRotationMatrix(axes.makeBasis(fwd,n,side));
      return Math.abs(Math.sin(a));
  }
  return {root,boat,places,pose,ready:true,period:PERIOD,
    update(t,camera,{inside=false}={}){
      root.visible=!inside;
      if(inside)return;
      const speed=pose(t);
      wake.position.copy(n).multiplyScalar(SEA);wake.quaternion.copy(boat.quaternion);

      wake.visible=speed>.18;
      wake.scale.x=scale*(.76+.24*T.MathUtils.smoothstep(speed,.18,.53));
      cam.copy(camera.position);root.worldToLocal(cam);
      const d=cam.length();
      // Keep the silhouette until well beyond the horizon.
      boat.visible=cam.dot(n)>SEA-.42*d;
      wake.visible=wake.visible&&boat.visible;
      channel.visible=d<30;
    },
    dispose(){dispose(root);}
  };
}
