// Stage 5: the drawing in the hands and the sphere in space share this shader.
// Call preparePlanet at leisure, but don't allocate a GL context until the dissolve.
let relief;
let pending;
export function preparePlanet() {
  if (relief) return Promise.resolve(true);
  if (!pending) pending = (async () => {
    const img = new Image();
    img.src = new URL('planet-map.webp', import.meta.url).href;
    await img.decode();
    if (img.naturalWidth !== 2048 || img.naturalHeight !== 1024) throw Error('planet atlas size');
    relief = img;
    return true;
  })().catch(() => { pending = undefined; return false; });
  return pending;
}

const vs = `attribute vec2 position;
varying vec2 p;
void main() {
  gl_Position=vec4(position,0.,1.);
  p=position/.9;
}`;
const fs = `precision highp float;
varying vec2 p;
uniform sampler2D relief;
uniform float turn, radius;
void main(){
  // Orthographic ray/sphere intersection. Camera at +z; north at screen top.
  float r=length(p), a=clamp((1.-r)*radius+.5,0.,1.);
  if(a<=0.)discard;
  float z=sqrt(max(0.,1.-dot(p,p)));
  vec3 N=vec3(p,z);
  float u=0.5+atan(p.x,max(z,0.000001))*.159154943-turn;
  float v=0.5-asin(clamp(p.y,-1.,1.))*.318309886;
  vec3 map=texture2D(relief,vec2(u,v)).rgb;
  vec3 E=normalize(vec3(max(z,0.000001),0.,-p.x)), B=cross(N,E);
  vec3 normal=normalize(N+(map.g-.5)*1.74*E+(map.b-.5)*1.74*B);
  vec3 key=vec3(-.735,.495,.463);
  float direct=max(0.,dot(key,normal));
  float facing=dot(N,key);
  float day=smoothstep(-.25,.13,facing);
  float light=day*(.77*sqrt(direct)+.23*max(0.,facing));
  float haze=(1.-z)*(1.-z);
  float rock=.30+1.02*map.r;
  vec3 c=vec3(.047,.050,.077)+vec3(.089,.122,.166)*rock;
  c+=rock*light*vec3(.986,.874,.738);
  c+=vec3(.125,.155,.204)*haze + vec3(.37,.292,.187)*haze*day;
  c+=vec3(.050,.048,.048)*day;
  vec3 white=max(c-.735,vec3(0.));
  c=min(c,vec3(.735))+white/(1.+white*3.82);
  gl_FragColor=vec4(min(c,vec3(1.))*a,a);
}`;

export function createPlanet(canvas) {
  if (!relief) return null;
  const gl=canvas.getContext('webgl', {alpha:true, antialias:false, depth:false,
    stencil:false, premultipliedAlpha:true, preserveDrawingBuffer:true, powerPreference:'low-power'});
  if (!gl) return null;
  let alive=true;
  const cleanup=[];
  function destroy() {
    if(!alive)return;
    alive=false;
    for(const dispose of cleanup.reverse())dispose();
  }
  try {
    const program=gl.createProgram();
    cleanup.push(()=>gl.deleteProgram(program));
    for (const [type,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]) {
      const sh=gl.createShader(type);
      gl.shaderSource(sh,src); gl.compileShader(sh);
      gl.attachShader(program,sh); gl.deleteShader(sh);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const buf=gl.createBuffer();
    cleanup.push(()=>gl.deleteBuffer(buf));
    gl.bindBuffer(gl.ARRAY_BUFFER,buf);
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const pos=gl.getAttribLocation(program,'position');
    gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0); gl.enableVertexAttribArray(pos);
    const tex=gl.createTexture();
    cleanup.push(()=>gl.deleteTexture(tex));
    gl.bindTexture(gl.TEXTURE_2D,tex);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,relief);
    gl.generateMipmap(gl.TEXTURE_2D);
    if (gl.getError() !== gl.NO_ERROR)throw Error('texture upload failed');
    const t=gl.getUniformLocation(program,'turn'), r=gl.getUniformLocation(program,'radius');
    gl.disable(gl.DITHER);
    return { destroy, draw(angleRadians=0) {
      if (!alive || gl.isContextLost() || !gl.isProgram(program))return false;
      gl.viewport(0,0,canvas.width,canvas.height);
      gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(r,.45*canvas.width);
      gl.uniform1f(t,(angleRadians/(2*Math.PI))%1);
      gl.drawArrays(gl.TRIANGLES,0,3);
      return true;
    }};
  } catch (_) { destroy(); return null; }
}

// Slower backup for disabled WebGL: cache the ray hit and tangent-light
// frame, not animation frames. A turn re-samples the sphere in longitude.
function projection(side,w,h) {
  const R=.45*side, table=new Float32Array(Math.ceil(.69*side*side+side*5+20)*9);
  let n=0;
  for (let j=0; j<side; j++) {
    const y=(side*.5-j-.5)/R;
    for (let i=0; i<side; i++) {
      const x=(i+.5-side*.5)/R, d=x*x+y*y;
      const alpha=Math.min(1,(1-Math.sqrt(d))*R+.5);
      if(alpha<=0)continue;
      const z=Math.sqrt(Math.max(0,1-d));
      const hor=Math.sqrt(z*z+x*x)||.000001;
      const facing=-.735*x+.495*y+.463*z;
      const day=Math.min(1,Math.max(0,(facing+.25)/.38));
      table[n++]=(j*side+i)*4;
      table[n++]=255*alpha;
      table[n++]=(.5+Math.atan2(x,Math.max(.000001,z))/(2*Math.PI))*w-.5;
      table[n++]=Math.min(h-1.001,Math.max(0,(.5-Math.asin(Math.min(1,Math.max(-1,y)))/Math.PI)*h-.5));
      table[n++]=facing;
      table[n++]=(-.735*z-.463*x)/hor;
      table[n++]=(.735*y*x-.463*y*z)/hor+.495*hor;
      table[n++]=day*day*(3-2*day);
      table[n++]=(1-z)*(1-z);
    }
  }
  return table.subarray(0,n);
}
function shoulder(c) {
  const q=c-.735;
  return 255*(q<=0?c:.735+q/(1+q*3.82));
}
function shade(L,atlas,dst,w,angle) {
  const shift=w*(1-angle/(Math.PI*2)%1), line=w*4;
  for (let n=0;n<L.length;n+=9) {
    const p=L[n],u=L[n+2]+shift,v=L[n+3];
    const row=(v|0)*line,x=u|0;
    const a=row+4*(x&(w-1)),b=row+4*((x+1)&(w-1));
    const fu=u-x,fv=v-(v|0);
    const A=(1-fu)*(1-fv),B=fu*(1-fv),C=(1-fu)*fv,D=fu*fv;
    const tone=A*atlas[a]+B*atlas[b]+C*atlas[a+line]+D*atlas[b+line];
    const du=A*atlas[a+1]+B*atlas[b+1]+C*atlas[a+1+line]+D*atlas[b+1+line];
    const dv=A*atlas[a+2]+B*atlas[b+2]+C*atlas[a+2+line]+D*atlas[b+2+line];
    const g=(du/255-.5)*1.74,h=(dv/255-.5)*1.74;
    const facing=L[n+4],day=L[n+7],haze=L[n+8];
    const direct=Math.max(0,(facing+L[n+5]*g+L[n+6]*h)/Math.sqrt(1+g*g+h*h));
    const rock=.30+1.02*tone/255;
    const diffuse=rock*day*(.77*Math.sqrt(direct)+.23*Math.max(0,facing));
    dst[p]=shoulder(.047+.089*rock+.986*diffuse+haze*(.125+.37*day)+.050*day);
    dst[p+1]=shoulder(.05+.122*rock+.874*diffuse+haze*(.155+.292*day)+.048*day);
    dst[p+2]=shoulder(.077+.166*rock+.738*diffuse+haze*(.204+.187*day)+.048*day);
    dst[p+3]=L[n+1];
  }
}
export function createSoftwarePlanet(canvas) {
  if (!relief) return null;
  try {
    let ctx=canvas.getContext('2d');
    if(!ctx)return null;
    const t=document.createElement('canvas');
    const w=1024,h=512;
    t.width=w; t.height=h;
    const tmp=t.getContext('2d',{willReadFrequently:true});
    tmp.drawImage(relief,0,0,w,h);
    let atlas=tmp.getImageData(0,0,w,h).data;
    let out,table,side=0;
    t.width=t.height=1;
    return {
      draw(angleRadians=0) {
        if(!ctx || !canvas.width)return false;
        if(side!==canvas.width) {
          side=canvas.width;
          table=projection(side,w,h);
          out=ctx.createImageData(side,side);
        }
        shade(table,atlas,out.data,w,angleRadians);
        ctx.putImageData(out,0,0);
        return true;
      },
      destroy() {ctx=table=out=atlas=null;}
    };
  } catch (_) {return null;}
}
