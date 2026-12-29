import * as T from '../preflight/package/build/three.module.js';

// One transparent draw. Coordinates stay in world space. Local clocks are
// independent, so the side lane won't start to move with the far terrace.
export function districtRain(parent,field){
 const verts=[],tints=[],cells=[];
 let seed=107;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(const [x,z,width,depth,h] of [[9,0,5,7,0],[14,0,5,7,0],[16,-5,4,3,0],[19,0,4,5,0],
   [23,0,4,5,1.12],[24.6,5.3,3.8,7,1.12],[29,6,5,6,1.12],[34,6,5,6,1.12],[39,6,5,9,1.12]]){
  const drops=[];
  for(let i=0;i<112;i++){
   const X=x+(random()-.5)*width,Z=z+(random()-.5)*depth;
   if(Math.abs(X-19.2)<.55)continue;
   const y=random()*6,dy=.04+.126*random()**3;
   drops.push({i:verts.length,y,dy,rate:2.8+random()*2.3});
   verts.push(X,h+y,Z,X+.03*dy,h+y+dy,Z+.16*dy);
   const f=.16+random()*.74;
   tints.push(.5*f,.79*f,f,.023,.034,.061);
  }
  cells.push({x,z,h,drops});
 }
 const geometry=new T.BufferGeometry(),p=new T.Float32BufferAttribute(verts,3);
 geometry.setAttribute('position',p);
 geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 parent.add(new T.LineSegments(geometry,new T.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.59,depthWrite:false})));
 for(const {x,z,h,drops} of cells){
  field.register({id:'streetRain'+x,position:{x,y:h+1,z},sample(t){
   for(const d of drops){
    // Beyond the parapet the shower rises towards the inverted roofs.
    const y=h+((d.y+(x===39?1:-1)*t*d.rate)%6+6)%6;
    p.array[d.i+1]=y;p.array[d.i+4]=y+d.dy;
   }
   p.needsUpdate=true;
  }});
 }
}

export function wetPaving(material,lights){
 material.customProgramCacheKey=()=>'wet-paving-'+lights.length;
 material.onBeforeCompile=shader=>{
  shader.uniforms.reflections={value:lights.map(([x,y,z])=>new T.Vector3(x,y,z))};
  shader.vertexShader='varying vec3 street;\n'+shader.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\nstreet=(modelMatrix*vec4(position,1.)).xyz;');
  shader.fragmentShader='varying vec3 street;\nuniform vec3 reflections['+lights.length+'];\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec2 q=street.xz;
   vec2 ray=q-cameraPosition.xz;
   float n=fract(sin(dot(floor(q*vec2(35.,61.)),vec2(43.77,21.634)))*489.17);
   float ripple=sin(21.*q.x+sin(q.y*33.))*.11+.27*(n-.5);
   float wet=smoothstep(-1.15,.83,sin(3.2*q.x+sin(q.y*3.8))+.8*sin(q.y*5.1+.6*sin(q.x*11.5))+ripple);
   vec2 dir=ray/max(.02,length(ray));
   vec2 side=vec2(-dir.y,dir.x);
   float shine=0.;
   float pool=0.;
   float slope=2.8/max(.38,abs(cameraPosition.y-street.y));
   for(int i=0;i<${lights.length};i++){
    vec2 delta=q-reflections[i].xz;
    float crosswise=dot(delta,side)+ripple;
    float along=dot(delta+ray*slope,dir)/(1.+slope);
    float weight=1.+crosswise*crosswise*17.+along*along*1.18;
    shine+=1./(weight*weight);
    pool+=max(0.,1.-dot(delta,delta)*.28);
   }
   outgoingLight*=.66+.17*n;
   outgoingLight+=vec3(.019,.032,.059)*wet;
   outgoingLight+=vec3(.93,.49,.19)*(shine*(.23+wet*.75)*(.61+n*.56)+pool*pool*.19);
   #include <opaque_fragment>`);
 };
}
