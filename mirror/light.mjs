import * as T from './vendor/three.module.js'
export async function materials(){
 const tex=await new T.TextureLoader().loadAsync('./stone.jpg')
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 const U={court:{value:0},rise:{value:0},focus:{value:0},noiseMap:{value:tex},sun:{value:new T.Vector2()},time:{value:0},yaw:{value:0},eye:{value:new T.Vector3()},ratio:{value:1},pan:{value:new T.Vector2()},light:{value:0}}
 const common=`
 uniform sampler2D noiseMap;
 uniform float court,time,yaw,ratio,light;
 uniform vec3 eye;
 uniform vec2 pan,sun;
 vec3 haze(vec3 c,float depth,float height){
   float cloud=clamp((-height-2.)*.083,0.,1.);
   float far=smoothstep(4.,43.,depth);
   return mix(c,mix(vec3(.24,.51,.62),vec3(.72,.82,.8),far),min(.94,far*.91+cloud*.67));
 }
 `
 const sky=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:U,depthWrite:false,depthTest:false,
 vertexShader:`varying vec2 pos;
 void main(){pos=position.xy;gl_Position=vec4(pos,1.,1.);}`,
 fragmentShader:common+`
 varying vec2 pos;
 void main(){
  vec2 p=vec2(pos.x*ratio,pos.y)+pan;
  vec2 uv=p*vec2(.28,.46)+.5;
  float air=texture2D(noiseMap,uv).r;
  float d=texture2D(noiseMap,uv*vec2(1.7,2.9)+air*.13).r;
  float f=air*.62+d*.38;
  float h=p.y;
  float r=length(p-sun);
  vec3 c=mix(vec3(.25,.61,.72),vec3(.018,.071,.16),smoothstep(.05,1.08,h));
  c=mix(c,vec3(.004,.046,.088),smoothstep(.03,.97,-h));
  float cloud=smoothstep(.38,.76,f+.03-.29*abs(h-.16));
  c=mix(c,mix(vec3(.22,.47,.55),vec3(.96,.93,.82),smoothstep(-.4,.4,h)+.07)*(.68+air*.46),cloud);
  c+=vec3(.9,.56,.26)*exp(-r*2.83)+vec3(.8,.65,.36)*exp(-r*8.);
  if(court>.5){
    float shaft=.5+.5*sin(25.*(p.x+.57*h)+f*.6);
    c=mix(c*vec3(.26,.53,.63),vec3(.07,.25,.31),.31);
    c+=vec3(.05,.14,.14)*pow(shaft,4.)*cloud;
    c+=vec3(.98,.64,.24)*exp(-r*6.);
  }
  float edge=abs(r-.147);
  c+=vec3(.62,.55,.33)*exp(-220.*edge);
  c=mix(c,vec3(.085,.212,.263)+vec3(.92,.57,.28)*pow(r/.147,14.),(1.-smoothstep(.144,.147,r))*(.98-.45*cloud));
  c+=vec3(.9,.72,.39)*exp(-abs(r-.208)*560.)*.51;
  float streak=texture2D(noiseMap,vec2((p.x-.38*h)*.45,p.y*.016)).r;
  c+=vec3(.23,.26,.22)*pow(streak,3.)*(1.-smoothstep(.0,1.,abs(h-.05)));
  float sea=1.-smoothstep(-.93,-.2,h);
  c=mix(c,vec3(.011,.074,.127)+vec3(.041,.17,.215)*air,sea*.94);
  c*=1.-.15*dot(pos,pos);
  gl_FragColor=vec4(c,1.);
 }`}))
 sky.frustumCulled=false;sky.renderOrder=-100
 const vs=`
 attribute vec4 tint;
 varying vec3 world,N;
 varying vec4 mat;
 void main(){
 vec4 p=modelMatrix*vec4(position,1.);
 world=p.xyz; N=normalize(mat3(modelMatrix)*normal);
 mat=vec4(tint.rgb,tint.a*255.);
 gl_Position=projectionMatrix*viewMatrix*p;
 }`
 function surface(mirror,far=false,lift=false){
 return new T.ShaderMaterial({uniforms:U,vertexShader:lift?'attribute float weight;uniform float rise;'+vs.replace('vec4(position,1.)','vec4(position+vec3(0.,weight*rise,0.),1.)'):vs,fragmentShader:common+`
 varying vec3 world,N;
 varying vec4 mat;
 void main(){
 `+(mirror?`
 vec3 axis=vec3(sin(yaw),0.,cos(yaw));
 float dep=dot(world,axis);
 vec3 hit=world-eye*(dep/dot(eye,axis));
 if(dep>.005 || hit.y<-.22 || length(vec2(dot(hit,vec3(axis.z,0.,-axis.x)),max(0.,hit.y-3.52)))>4.52) discard;
 `:'')+`
 vec3 n=normalize(N),l=normalize(vec3(-.53,.72,-.46));
 float sunlit=max(0.,dot(n,l));
 float rim=pow(1.-max(0.,dot(eye,n)),3.);
 float d=dot(-world,eye);
 vec2 uv=(world.xz+world.y*vec2(.81,.63))*.148;
 vec3 col=mat.rgb;
 float k=mat.a;
 vec3 flash=vec3(1.,.82,.55);
 if(k<1.5){
 vec3 rock=texture2D(noiseMap,uv).rgb;
 vec3 fine=texture2D(noiseMap,uv*4.31).rgb;
 float spec=max(0.,dot(n,normalize(eye+l)));
   vec3 ambient=mix(vec3(.11,.24,.32),vec3(.46,.59,.67),.5+.5*n.y);
   ambient+=vec3(.11,.145,.14)*max(n.x,0.);
   col*=ambient+vec3(.62,.46,.27)*sunlit;
   col*=.68+.4*rock.g+.19*fine.g+.06*rock.r;
   col+=vec3(.035,.085,.13)*rim;
   col*=.78+.22*smoothstep(-.3,.45,n.y+rock.g*.19);
   col+=flash*(pow(spec,25.)*.21+rim*.16);
   col+=vec3(.01,.085,.13)*(1.-smoothstep(-1.,1.4,world.y));
   if(k>.5){
     vec3 refl=reflect(-eye,n);
     float strip=.5+.5*sin(refl.y*13.+rock.g*.74+refl.x*3.);
     col*=.59+strip*.72;
     col+=flash*(pow(spec,42.)*.9+pow(strip,9.)*.29+rim*.36);
   }
   if(world.y<-.3) col*=.69+.31*smoothstep(-4.,0.,world.y);
 }else if(k<2.5){
    col*=.9+.28*sunlit+.18*rim+.08*sin(world.x*1.5+time*2.);
 }else if(k<3.5){
   float wave=texture2D(noiseMap,uv+vec2(.015,time*.012)).b;
   vec2 base=uv+vec2(.023,-.01)*time;
   float caustic=1.-smoothstep(0.,.095,abs(texture2D(noiseMap,base*.93).r-texture2D(noiseMap,base.yx+vec2(.01*time,0.)).r));
   col=mix(vec3(.016,.145,.23),vec3(.12,.84,.79),wave*.66+rim*.24+caustic*.164);
   col+=vec3(.8,.92,.81)*pow(wave,6.);
 }else{
   float v=texture2D(noiseMap,vec2(world.x*.93+world.z*.58,world.y*.022+time*.093)).g;
   col=mix(vec3(.045,.33,.39),vec3(.74,1.,1.),v*v+.17*rim);
   if(k>4.5){
     float silk=.5+.5*cos(34.*(world.x+world.z*.44)+v*3.);
     float fleck=texture2D(noiseMap,vec2(world.x+world.z*.65,world.y*.15+time*.53)).g;
     col=mix(vec3(.015,.54,.64),vec3(.74,1.,1.),.2+.46*silk+.28*rim);
     col+=vec3(.61,.59,.42)*smoothstep(.57,.71,fleck);
   }
 }
 `+(mirror?`col=col*vec3(.71,1.,1.07)+vec3(.04,.19,.22);`:'')+`
 `+(far?`
   float mist=clamp(.49+.026*(d-18.)+.5*smoothstep(12.,20.,-world.y),.34,.95);
   float bank=texture2D(noiseMap,world.xy*.052).r;
   vec3 clouds=mix(vec3(.1,.31,.42),vec3(.56,.77,.78),clamp(.58+bank*.53+.028*(world.y+8.),0.,1.));
   gl_FragColor=vec4(mix(mix(col*.64,clouds,mist),vec3(.035,.155,.226),smoothstep(13.,21.,-world.y)),1.);
 `:`
   float fog=smoothstep(4.,11.,-world.y);
   if(k<1.5&&n.y>.8){
     vec2 q=world.xz-vec2(2.48,5.6);
     float ao=exp(-9.*dot(q,q))+.32*exp(-3.*dot(world.xz,world.xz));
     vec2 post=vec2(abs(world.x-1.32)-1.1,world.z+5.62);
     ao+=.75*exp(-17.*dot(post,post));
     col*=1.-.61*ao;
   }
   gl_FragColor=vec4(mix(col,vec3(.055,.23,.3),fog*.95),1.);
 `)+`
 }`})
 }
 const glass=new T.ShaderMaterial({transparent:true,side:T.DoubleSide,uniforms:U,depthWrite:false,vertexShader:`
 varying vec2 xy;
 void main(){xy=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:common+`
 varying vec2 xy;
 void main(){
 float radius=length(vec2(xy.x,max(0.,xy.y-3.52)));
 if(radius>4.52||xy.y<-.22)discard;
 float edge=exp(-5.*(4.52-radius));
 float shine=pow(.5+.5*cos(xy.x*2.8-xy.y*1.4+yaw*13.),16.);
 float grain=texture2D(noiseMap,xy*.19).b;
 vec3 c=mix(vec3(.013,.17,.25),vec3(.52,1.,1.),edge+shine*.39+light*.16);
 gl_FragColor=vec4(c,.23+edge*.43+shine*.12+grain*.073);
 }`})
 return {sky,U,far:surface(false,true),real:surface(false),lift:surface(false,false,true),mirror:surface(true,false,true),glass}
}
