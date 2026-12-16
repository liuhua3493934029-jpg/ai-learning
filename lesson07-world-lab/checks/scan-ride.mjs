import fs from 'node:fs';import {resolve} from 'node:path';
const from=s=>import(resolve(process.argv[2]??new URL("../../",import.meta.url).pathname,"lesson07-world-lab/dist",s+".js"));
const T=await from("phase1/vendor/three.module"),{createWorld}=await from("world-lab"),{routeProfile}=await from("traffic"),{REGIONS,LINKS}=await from("regions"),{coords}=await from("zones");
const root=new T.Group(),world=createWorld(root,{interactive:true}), p=new T.Vector3(),up=p.clone(),side=p.clone(),rc=new T.Raycaster(),bins=[];
root.updateMatrixWorld(true);root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh)bins.push(o)});
const options=REGIONS.map(r=>r.id==='kingdom'?{...r,lon:-77.2,lat:34.4}:r.id==='east'?{...r,lon:91.4,lat:36.8}:r.id==='volcano'?{...r,lon:179.18,lat:-38.15}:r);
const tracks=LINKS.filter(r=>r.mode==='rail');
for(const line of tracks){
  const route=routeProfile(line,new Map(options.map(r=>[r.id,r])),world);let marks=[];
  for(let i=0;i<=320;i++){
   const u=i/320;route.point(u,p);up.copy(p).normalize();side.copy(route.point(Math.max(0,u-.004),side)).cross(route.point(Math.min(1,u+.004),new T.Vector3())).normalize();
   for(const offset of [0,-.06,.06]){
      const pos=p.clone().addScaledVector(side,offset);
      rc.set(pos.addScaledVector(up,.63),up.clone().negate());rc.far=.6;let hits=rc.intersectObjects(bins,false);
      const obs=hits.filter(h=>h.distance>.33);
      if(obs.length){let h=obs[0],o=h.object;marks.push({u,offset,lonlat:coords(up),height:.63-h.distance,name:o.name||o.parent?.name||o.parent?.parent?.name||'mesh#'+bins.indexOf(o)})}
   }
  }
  const groups=[];
  for(let m of marks){let g=groups.at(-1);if(!g||m.u-g.to>.005)groups.push(g={from:m.u,to:m.u,max:0,n:0,names:new Set(),lonlat:m.lonlat.map(x=>+x.toFixed(2))});g.to=m.u;g.max=+Math.max(g.max,m.height).toFixed(3);g.n++;g.names.add(m.name)}
  console.log(line.from+'-'+line.to,route.len,JSON.stringify(groups.map(g=>({...g,names:[...g.names]}))));
}
world.dispose();
