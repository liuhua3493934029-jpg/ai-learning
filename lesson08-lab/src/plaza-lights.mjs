// One reflection lobe per gas lamp, evaluated only on the paving. Project the
// eye ray through the wet surface onto the lamp plane. Stretch the highlights
// along that ray, breaking them up at two scales with the shared wetness map.
import * as T from '../preflight/package/build/three.module.js';

export function wetStone(material, lamps) {
 const prepare = material.onBeforeCompile;
 material.customProgramCacheKey = () => 'raincourt-reflections-1';
 material.onBeforeCompile = shader => {
  prepare(shader);
  shader.uniforms.gasLamps = {value: lamps.map(([x,z]) => new T.Vector2(x,z))};
  shader.fragmentShader = shader.fragmentShader
   .replace('#include <common>', `#include <common>
    uniform vec2 gasLamps[${lamps.length}];`)
   .replace('#include <opaque_fragment>', `
    if (streetTop > .5) {
     vec2 p = vStreet.xz;
     vec2 ray = p - cameraPosition.xz;
     vec2 dir = ray / max(length(ray), .001);
     vec2 side = vec2(-dir.y,dir.x);
     float tilt = 2.87/max(.35,cameraPosition.y);
     vec2 grain = texture2D(wetField, p * vec2(.92,1.18)).rg - .5;
     float slick = smoothstep(.29,.67,wetSample.r + grain.x*.16);
     vec2 imagePoint = p + ray*tilt + side*(grain.x*.51 + grain.y*.24 + vStreet.y*23.);
     float shine = 0.;
     float ambient = 0.;
     for(int i=0; i<${lamps.length}; ++i) {
      vec2 delta = gasLamps[i] - imagePoint;
      float dx = dot(delta,side);
      float dz = dot(delta,dir) / (1. + tilt);
      float d = dx*dx*10. + dz*dz*.61;
      shine += 1./(1. + d*(1.8 + d));
      vec2 dist = p - gasLamps[i];
      ambient += max(0.,1.-dot(dist,dist)*.22);
     }
     // Shallow scored brass rings set around the fountain.
     float r = length(p-vec2(-4.9,-1.95));
     float inlay = min(abs(r-1.38),abs(r-1.47));
     float mark = 1.-smoothstep(.009,.012+fwidth(r)*.55,inlay);
     float cool = max(0.,1.-abs(r-.87)*1.63);
     outgoingLight = outgoingLight * (.61 + grain.y*.16 + grain.x*.12);
     outgoingLight += vec3(.014,.038,.08)*(.16+slick*.68)*(1.+grain.x*.62);
     outgoingLight += vec3(.024,.18,.27)*cool*cool*(.46+slick*.54);
     outgoingLight += vec3(.24,.125,.035)*mark*(.65+grain.y*.45);
     outgoingLight += vec3(.88,.394,.125)*(shine*(.12+slick*.78)*(.87+grain.x+grain.y*.55)+ambient*ambient*.128);
    }
    #include <opaque_fragment>`);
 };
}

// Depth-tested, camera-facing quads. A single additive pass for light scattered
// in the mist. Small offset towards the eye keeps glass from cutting the glow.
export function addHalos(scene, lamps) {
 const points = lamps.map(([x,z])=>[x,2.88,z,2.85,0xffad59,.32]);
 points.push([-4.9,1.64,-1.95,2.6,0x68d6ff,.22],[26.6,13.6,-.85,11,0xffb863,.22]);
 const geo=new T.PlaneGeometry(1,1);
 const mat=new T.ShaderMaterial({
  blending:T.AdditiveBlending, transparent:true, depthWrite:false,
  vertexShader:`
   varying vec2 st;
   varying vec3 glow;
   void main(){
    st=position.xy*2.;
    vec4 v=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
    float size=instanceMatrix[0][0];
    float strength=instanceMatrix[1][1];
    glow=instanceColor*strength*smoothstep(.2,1.4,-v.z)*exp(-.013*abs(v.z));
    v.xy+=position.xy*size;
    v.z+=size*.085;
    gl_Position=projectionMatrix*v;
   }`,
  fragmentShader:`
   varying vec2 st;
   varying vec3 glow;
   void main(){
    float r2=dot(st,st);
    gl_FragColor=vec4(glow*max(0.,1.-r2)/(1.+r2*17.),1.);
   }`
 });
 const halos=new T.InstancedMesh(geo,mat,points.length);
 points.forEach(([x,y,z,size,color,strength],i)=>{
  halos.setMatrixAt(i,new T.Matrix4().makeScale(size,strength,1).setPosition(x,y,z));
  halos.setColorAt(i,new T.Color(color));
 });
 scene.add(halos);
}
