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

// Camera-centred night. Soft streaks separate the static towers from a band of
// low blue mist. A pale eclipsed disc sits above and to the left of the plaza.
export function midnightSky(scene){
 const dome=new T.Mesh(new T.SphereGeometry(87,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v;
   void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 v;
   float hash(vec2 p){return fract(sin(dot(p,vec2(41.17,73.31)))*15827.71);}
   float noise(vec2 p){
    vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
    return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);
   }
   void main(){
    vec3 d=normalize(v);
    vec2 st=vec2(d.z+d.x*.26,d.y)*vec2(6.,18.);
    float n=.53*noise(st)+.3*noise(2.1*st)+.17*noise(5.*st);
    float mist=exp(-abs(d.y-.053+.14*(n-.5))*3.7);
    vec3 c=mix(vec3(.004,.009,.032),vec3(.088,.187,.319),mist*(.49+.68*n));
    float moon=distance(d,normalize(vec3(1.,.389,-.131)));
    c+=vec3(.16,.27,.36)*exp(-moon*8.)+vec3(.59,.77,.88)*(1.-smoothstep(.064,.065,moon))*(.67+.42*n);
    vec2 star=vec2(atan(d.z,d.x),asin(d.y))*144.;
    c+=vec3(.5,.69,1.)*step(.991,hash(floor(star)))*(1.-smoothstep(.025,.16,length(fract(star)-.5)))*smoothstep(.09,.4,d.y);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
 }));
 // Let opaque roofs and the carriage reject covered sky pixels first.
 dome.renderOrder=20;dome.frustumCulled=false;scene.add(dome);
 return dome;
}
