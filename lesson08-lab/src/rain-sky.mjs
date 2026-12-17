// Full sky dome for depth and a cool cloud band without screen overlays.
import * as T from '../preflight/package/build/three.module.js';
export function rainSky(scene){
 const dome=new T.Mesh(new T.SphereGeometry(78,26,14),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`
    varying vec3 vDir;
    void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
  `,
  fragmentShader:`
    varying vec3 vDir;
    void main(){
      vec3 d=normalize(vDir);
      float horizon=exp(-abs(d.y+.03)*5.);
      float edge=pow(.5+.5*d.x,4.);
      vec3 base=mix(vec3(.006,.012,.035),vec3(.025,.039,.083),horizon*(.50+.50*edge));
      float cloud=(sin(d.z*12.+d.y*18.)+sin(d.z*26.-d.y*16.+d.x*5.))*.25+.5;
      base+=vec3(.014,.014,.029)*smoothstep(.30,.72,cloud)*exp(-abs(d.y-.34)*11.)*edge;
      gl_FragColor=vec4(base,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `
 }));
 dome.renderOrder=-20;dome.frustumCulled=false;scene.add(dome);
}
