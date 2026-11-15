/* Shared choreography; continuous GPU satin with the preserved Canvas material as fallback. */
(() => {
  'use strict';
  const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
  const mix=(a,b,t)=>a+(b-a)*t;
  const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
  const rgb=c=>`rgb(${c.map(Math.round).join(' ')})`;
  const rgba=(c,a)=>`rgba(${c.map(Math.round).join(',')},${a})`;
  const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
  function framing(w,h){
    const landscape=h<=500&&w/h>=4/3,mobile=w<=700&&!landscape,gutter=w<=700?20:w<=1050?32:Math.max(56,(w-1320)/2);
    let cy=h*(mobile?(h<700?.31:.275):h<=500?(w<=700?.42:.44):.49),maxSpan=h*(mobile?(h<700?.23:.25):h<=500?(w<=700?.34:.38):.57);
    if(landscape){const bottom=h-(h<=360||w<=700?145:159)-12,top=h<=360?78:96;maxSpan=Math.max(24,Math.min(maxSpan,bottom-top));cy=Math.min(cy,bottom-maxSpan/2);}
    return {mobile,cx:mobile?w*.53:(w*.49+w-gutter)/2,cy,maxSpan};
  }
  function sculptureViewport(w,h,dpr=1){
    const {mobile,cx,cy}=framing(w,h),radius=mobile?w:Math.min(w*.36,700);
    let step=1;while(step<20&&Math.abs(step*dpr-Math.round(step*dpr))>1e-6)step++;
    if(Math.abs(step*dpr-Math.round(step*dpr))>1e-6)step=1;
    const down=n=>Math.floor(n/step)*step,up=n=>Math.ceil(n/step)*step;
    const x=Math.max(0,down(cx-radius)),right=Math.min(w,up(cx+radius));
    const y=Math.max(0,down(cy-h*(mobile?.22:.44)));
    return {x,y,width:right-x,height:Math.min(h-y,up(h*(mobile?.55:.88)))};
  }
  // Smooth vertex normals and a continuous studio reflection replace flat face colors.
  // The same CPU geometry/framing drives both renderers; no external textures or libraries.
  function createSatinSurface(canvas){
    let gl;try{gl=canvas.getContext('webgl2',{alpha:true,antialias:true,premultipliedAlpha:true,preserveDrawingBuffer:true,powerPreference:'low-power'});}catch{return null;}
    if(!gl)return null;
    const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Object.assign(Error('Surface shader compilation failed'),{code:'gpu-shader-compile'});return s;};
    const program=(vertex,fragment)=>{const p=gl.createProgram(),v=shader(gl.VERTEX_SHADER,vertex),f=shader(gl.FRAGMENT_SHADER,fragment);gl.attachShader(p,v);gl.attachShader(p,f);gl.linkProgram(p);gl.deleteShader(v);gl.deleteShader(f);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Object.assign(Error('Surface shader linking failed'),{code:'gpu-shader-link'});return p;};
    const material=program(`#version 300 es
      precision highp float;
      layout(location=0) in vec2 screen;
      layout(location=1) in vec3 position;
      layout(location=2) in vec3 normal;
      layout(location=3) in vec2 uv;
      out vec3 vPosition;out vec3 vNormal;out vec2 vUv;
      void main(){float w=7.-position.z;gl_Position=vec4(screen*w,17./15.*w-32./15.,w);vPosition=position;vNormal=normal;vUv=uv;}
    `,`#version 300 es
      precision highp float;
      in vec3 vPosition;in vec3 vNormal;in vec2 vUv;
      uniform float progress;uniform float pulse;uniform vec3 pointer;
      out vec4 color;
      void main(){
        vec3 v=normalize(vec3(0.,0.,7.)-vPosition),n=normalize(vNormal);
        if(dot(n,v)<0.)n=-n;
        vec3 key=normalize(vec3(-.7+pointer.x*.3,-.8+pointer.y*.3,1.2));
        vec3 fill=normalize(vec3(.8,.35,.6)),halfway=normalize(key+v);
        float facing=max(dot(n,v),0.);
        vec3 champagne=vec3(.76,.65,.56),sage=vec3(.62,.68,.52),plum=vec3(.24,.13,.20);
        vec3 base=mix(champagne,sage,smoothstep(1.05,1.96,progress));
        base=mix(plum,base,smoothstep(.04,.65,facing));
        float diffuse=.48+.52*max(dot(n,key),0.)+.22*max(dot(n,fill),0.);
        vec3 reflection=reflect(-v,n);
        // A large softbox sweeps across the folded ribbon as its normal turns.
        float softbox=exp(-pow((reflection.y+.22+reflection.x*.28)/.24,2.));
        float edgebox=exp(-pow((reflection.x-.62)/.12,2.))*.18;
        float specular=pow(max(dot(n,halfway),0.),55.)*.42;
        float rim=pow(1.-facing,3.);
        float brushing=sin(vUv.y*1150.)*.006*(1.-smoothstep(.7,3.,fwidth(vUv.y*1150.)));
        float field=exp(-dot(vPosition.xy-pointer.xy*vec2(2.6,2.8),vPosition.xy-pointer.xy*vec2(2.6,2.8))*.8)*pointer.z;
        float secondBox=exp(-pow((reflection.x+reflection.y*.4+.2)/.22,2.))*.22;
        vec3 lit=base*diffuse+vec3(1.,.93,.79)*(softbox*.34+specular+secondBox)+vec3(.72,.81,.82)*edgebox;
        lit+=rim*vec3(.20,.12,.16)+brushing+field*.05;
        lit+=pulse*.12*pow(1.-facing,1.4)*vec3(.85,.95,.68);
        color=vec4(clamp(lit,0.,1.),1.);
      }
    `);
    const ground=program(`#version 300 es
      precision highp float;out vec2 screen;
      void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);screen=p;gl_Position=vec4(p*2.-1.,0.,1.);}
    `,`#version 300 es
      precision highp float;in vec2 screen;uniform vec2 size;uniform vec2 origin;uniform vec4 framing;uniform float spanY;uniform vec3 accent;
      out vec4 color;
      void main(){
        vec2 p=vec2(screen.x,1.-screen.y)*size+origin,c=framing.xy;
        float radius=framing.z,scale=framing.w;
        
        vec2 shadow=(p-c-vec2(0.,spanY*.53))/vec2(scale*1.7,max(scale*.10,1.));
        float shade=exp(-dot(shadow,shadow)*2.)*.14;
        color=vec4(vec3(.22,.14,.18)*shade,shade);
      }
    `);
    const uniforms=(p,names)=>Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)]));
    const m=uniforms(material,['progress','pulse','pointer']),g=uniforms(ground,['size','origin','framing','spanY','accent']);
    const vao=gl.createVertexArray(),buffer=gl.createBuffer(),index=gl.createBuffer();
    gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    for(const [location,count,offset] of [[0,2,0],[1,3,2],[2,3,5],[3,2,8]]){gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,count,gl.FLOAT,false,40,offset*4);}
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bindVertexArray(null);
    let vertices=null,normals=null,indices=null;
    function render(points,projected,faces,state,frame){
      if(gl.isContextLost())throw Object.assign(Error('Surface context lost'),{code:'gpu-context-lost'});
      if(!vertices){
        vertices=new Float32Array(points.length*10);normals=new Float32Array(points.length*3);
        indices=new Uint16Array(faces.length*6);faces.forEach((f,i)=>indices.set([f[0],f[1],f[2],f[0],f[2],f[3]],i*6));
        gl.bindVertexArray(vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,index);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
      }
      normals.fill(0);
      for(const f of faces){
        const a=points[f[0]],b=points[f[1]],c=points[f[3]],x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
        const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
        for(const i of f){normals[i*3]+=nx;normals[i*3+1]+=ny;normals[i*3+2]+=nz;}
      }
      const connection=(1-Math.sin(clamp(state.progress/2)*Math.PI)**2)*(1-state.pulseEnergy);
      for(let band=0;band<176;band++)for(let j=0;j<=10;j++){
        const a=(band*22+11+j)*3,b=((band+1)%176*22+(band===175?10-j:j))*3;
        const sign=band===175?-1:1,join=connection*(band===175?1-smooth(.6,1.8,state.progress):1);
        for(let k=0;k<3;k++){const mean=(normals[a+k]+normals[b+k]*sign)*.5;normals[a+k]=mix(normals[a+k],mean,join);normals[b+k]=mix(normals[b+k],mean*sign,join);}
      }
      for(let i=0;i<points.length;i++){
        const n=i*3,o=i*10,p=points[i],q=projected[i],length=Math.hypot(normals[n],normals[n+1],normals[n+2])||1;
        vertices[o]=(q[0]-frame.crop.x)/frame.crop.width*2-1;vertices[o+1]=1-(q[1]-frame.crop.y)/frame.crop.height*2;
        vertices[o+2]=p[0];vertices[o+3]=p[1];vertices[o+4]=p[2];
        vertices[o+5]=normals[n]/length;vertices[o+6]=normals[n+1]/length;vertices[o+7]=normals[n+2]/length;
        vertices[o+8]=Math.floor(i/22)/176;vertices[o+9]=(i%11)/10;
      }
      gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.bindVertexArray(null);gl.useProgram(ground);
      gl.uniform2f(g.size,frame.crop.width,frame.crop.height);gl.uniform2f(g.origin,frame.crop.x,frame.crop.y);gl.uniform4f(g.framing,frame.cx,frame.cy,Math.min(state.w*(state.w<=700?.5:.34),state.h*.45),frame.scale);
      gl.uniform1f(g.spanY,frame.spanY);gl.uniform3f(g.accent,...state.accent.map(v=>v/255));
      // Only shade the small contact-shadow footprint, not every screen pixel.
      const shadowY=frame.cy+frame.spanY*.53,dpr=state.dpr;
      gl.enable(gl.SCISSOR_TEST);gl.scissor(Math.floor((frame.cx-frame.crop.x-frame.scale*2.5)*dpr),Math.floor((frame.crop.height+frame.crop.y-shadowY-frame.scale*.3)*dpr),Math.ceil(frame.scale*5*dpr),Math.ceil(frame.scale*.6*dpr));
      gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.useProgram(material);gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.DYNAMIC_DRAW);
      gl.uniform1f(m.progress,state.progress);gl.uniform1f(m.pulse,state.pulseEnergy);gl.uniform3f(m.pointer,state.pointer.x,state.pointer.y,state.pointer.strength);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);gl.flush();
    }
    return {render};
  }
  function create(canvas,options={}){
    const gpu=options.gpu?createSatinSurface(canvas):null;
    const context=gpu?null:canvas.getContext('2d');
    if(!gpu&&!context)throw new Error('Canvas unavailable');
    let width=0,height=0,restingScale=0,revision=-1,viewport=null;
    let progress=0,angle=0,pulseEnergy=0,pulseTime=-1,pointer={x:0,y:0,strength:0};
    function lightSpace(ctx,w,h,cx,cy,p,ink,accent){
      // A photographic light field supports the object; it does not compete with it.
      const mobile=w<=700,r=Math.min(w*(mobile?.50:.34),h*.45);
      ctx.save();ctx.translate(cx,cy);ctx.scale(1,.88);
      const ambient=ctx.createRadialGradient(-r*.2,-r*.2,0,0,0,r*1.2);
      ambient.addColorStop(0,rgba(p>.4&&p<1.3?[232,218,200]:[255,255,249],.19));
      ambient.addColorStop(.65,rgba(accent,.025));ambient.addColorStop(1,rgba(accent,0));
      ctx.fillStyle=ambient;ctx.fillRect(-r*1.3,-r*1.3,r*2.6,r*2.6);ctx.restore();
    }
    const bands=176,across=10,uv=[],faces=[];
    for(let i=0;i<bands;i++){
      const start=uv.length;
      for(let side=0;side<2;side++)for(let j=0;j<=across;j++)uv.push([i,side,j/across*1.44-.72]);
      for(let j=0;j<across;j++)faces.push([start+j,start+across+1+j,start+across+2+j,start+j+1]);
    }
    const slices=Array.from({length:bands*2},()=>({}));
    // Reuse geometry and face records; keep full mesh density and painter order.
    const points=uv.map(()=>[0,0,0]),perspective=uv.map(()=>[0,0]),projected=uv.map(()=>[0,0]);
    const faceRecords=faces.map(indices=>({indices,z:0,color:'',field:0})),ordered=faceRecords.slice();
    const transform={};
    function prepareSurface(p){
      const explosion=Math.sin(clamp(p/2)*Math.PI)**2,assembly=smooth(1.08,1.98,p);
      const gap=clamp(explosion*.32+pulseEnergy*.42,0,.7);
      const ry=angle/180*Math.PI-.55+p*.65+pointer.x*.10,rx=.72-assembly*.40-pointer.y*.08,rz=-.62+assembly*.8+explosion*.22;
      Object.assign(transform,{assembly,cy:Math.cos(ry),sy:Math.sin(ry),cx:Math.cos(rx),sx:Math.sin(rx),cz:Math.cos(rz),sz:Math.sin(rz)});
      // All vertices along a slice share its trigonometry. Reuse the slice objects.
      for(let i=0;i<bands;i++)for(let side=0;side<2;side++){
        const u=(i+side*(1-gap)+gap/2)/bands*Math.PI*2,t=slices[i*2+side];
        t.cos=Math.cos(u);t.sin=Math.sin(u);t.cosHalf=Math.cos(u/2);t.sinHalf=Math.sin(u/2);t.sinFive=Math.sin(u*5);
        t.fold=(gpu?0:.004)*Math.cos((i+side)*Math.PI);t.separation=explosion*(.6+.35*t.sinFive);
        t.warp=explosion*(Math.sin(u*3)*.75+Math.cos(i*.65)*.18);
        t.coilCos=Math.cos(u*2.15);t.coilSin=Math.sin(u*2.15);t.helixY=(u/Math.PI-1)*2.25;
        t.wave=pulseEnergy*(.55+.45*Math.sin(u*3-(pulseTime<0?1.4:pulseTime*4.5)));
      }
    }
    function surface(i,side,v,out){
      const t=slices[i*2+side],r=transform,radius=1.6+v*t.cosHalf+t.fold;
      let x=(radius+t.separation)*t.cos,y=(radius+t.separation)*t.sin,z=v*t.sinHalf+t.warp;
      const hr=.80+v*.65+t.fold;
      x=mix(x,hr*t.coilCos,r.assembly);y=mix(y,t.helixY,r.assembly);z=mix(z,hr*t.coilSin,r.assembly);
      x+=t.cos*t.wave*.72;y+=t.sin*t.wave*.72;z+=t.wave*t.sinFive*.8;
      let temp=x*r.cy+z*r.sy;z=-x*r.sy+z*r.cy;x=temp;
      temp=y*r.cx-z*r.sx;z=y*r.sx+z*r.cx;y=temp;
      temp=x*r.cz-y*r.sz;y=x*r.sz+y*r.cz;x=temp;
      if(pointer.strength){const distance=(x-pointer.x*2.6)**2+(y-pointer.y*2.8)**2;z+=Math.exp(-distance*.8)*pointer.strength*.5;}
      out[0]=x;out[1]=y;out[2]=z;
    }
    function render(state){
      const {w,h,ink,accent}=state;
      ({progress,angle,pulseEnergy,pulseTime,pointer}=state);
      if(revision!==state.geometryRevision){revision=state.geometryRevision;restingScale=0;}
      // Preserve pixel density through transient stalls; never leave the gallery blurred.
      const dpr=state.dpr;viewport=gpu?sculptureViewport(w,h,dpr):null;
      const pixelWidth=Math.round((viewport?.width??w)*dpr),pixelHeight=Math.round((viewport?.height??h)*dpr);
      if(width!==pixelWidth||height!==pixelHeight){width=pixelWidth;height=pixelHeight;canvas.width=width;canvas.height=height;}
      if(context){context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,w,h);}
      const {mobile,cx,cy,maxSpan}=framing(w,h);
      prepareSurface(progress);
      let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
      for(let i=0;i<uv.length;i++){
        const vertex=uv[i],point=points[i],screen=perspective[i];
        surface(vertex[0],vertex[1],vertex[2],point);
        screen[0]=point[0]*7/(7-point[2]);screen[1]=point[1]*7/(7-point[2]);
        minX=Math.min(minX,screen[0]);maxX=Math.max(maxX,screen[0]);
        minY=Math.min(minY,screen[1]);maxY=Math.max(maxY,screen[1]);
      }
      let scale=Math.min(mobile?w*.75/(maxX-minX):Math.min(w*.44,620)/(maxX-minX),maxSpan/(maxY-minY));
      if(!pulseEnergy||!restingScale)restingScale=scale;
      else scale=mix(scale,restingScale,.25*pulseEnergy);
      // A pulse may expand, but the mesh stays inside the available stage on phones.
      scale=Math.min(scale,Math.min(cx,w-cx)*1.9/(maxX-minX),Math.min(cy,h-cy)*1.9/(maxY-minY));
      for(let i=0;i<perspective.length;i++){
        projected[i][0]=cx+(perspective[i][0]-(minX+maxX)/2)*scale;
        projected[i][1]=cy+(perspective[i][1]-(minY+maxY)/2)*scale;
      }
      if(gpu){gpu.render(points,projected,faces,state,{cx,cy,scale,spanY:(maxY-minY)*scale,crop:viewport});return;}
      lightSpace(context,w,h,cx,cy,progress,ink,accent);
      context.save();context.translate(cx,cy+(maxY-minY)*scale*.53);context.scale(1,.08);
      const shadow=context.createRadialGradient(0,0,0,0,0,scale*2.1);shadow.addColorStop(0,'#39243028');shadow.addColorStop(1,'#39243000');context.fillStyle=shadow;context.fillRect(-scale*3,-scale*3,scale*6,scale*6);context.restore();
      // Material changes pass through warm porcelain instead of a muddy RGB mix.
      const materialT=smooth(.15,.85,progress<1?progress:progress-1);
      const materialEnds=progress<1?[[171,158,146],[185,169,142]]:[[185,169,142],[150,159,137]];
      const porcelain=[202,194,179];
      const base=materialT<.5?blend(materialEnds[0],porcelain,materialT*2):blend(porcelain,materialEnds[1],(materialT-.5)*2);
      const lightX=-.44+pointer.x*.2,lightY=-.55+pointer.y*.2;
      const edgeTint=[107,78,86],reflectionGain=18+28*smooth(1.1,1.95,progress);
      for(let i=0;i<faceRecords.length;i++){
        const face=faceRecords[i],indices=face.indices;
        // Reset the stable tie order before sorting, just as the original map did.
        ordered[i]=face;
        const a=points[indices[0]],b=points[indices[1]],d=points[indices[2]],c=points[indices[3]];
        const abx=b[0]-a[0],aby=b[1]-a[1],abz=b[2]-a[2],acx=c[0]-a[0],acy=c[1]-a[1],acz=c[2]-a[2];
        let nx=aby*acz-abz*acy,ny=abz*acx-abx*acz,nz=abx*acy-aby*acx;
        const len=Math.hypot(nx,ny,nz)||1,sign=nz<0?-1:1;
        nx=nx/len*sign;ny=ny/len*sign;nz=nz/len*sign;
        const diffuse=Math.max(0,nx*lightX+ny*lightY+nz*.71);
        const specular=Math.pow(Math.max(0,nx*-.25+ny*-.3+nz*.92),22);
        const fillLight=Math.max(0,-nx*.6+ny*.25+nz*.5);
        const light=.48+diffuse*.63+fillLight*.25;
        let field=0;
        if(pointer.strength){
          const centerX=a[0]/4+b[0]/4+d[0]/4+c[0]/4,centerY=a[1]/4+b[1]/4+d[1]/4+c[1]/4;
          field=Math.exp(-((centerX-pointer.x*2.6)**2+(centerY-pointer.y*2.8)**2)*.8)*pointer.strength;
        }
        const sweep=pulseEnergy*(.5+.5*Math.sin(indices[0]*.015-pulseTime*4));
        const facing=Math.abs(nz);
        const facingMix=smooth(.04,.5,facing);
        const reflection=Math.pow(.5+.5*Math.sin((nx*.8+ny*.7)*Math.PI*2),10);
        const rim=Math.pow(1-facing,3)*24;
        const red=Math.round(Math.min(255,mix(edgeTint[0],base[0],facingMix)*light+specular*85+reflection*reflectionGain+rim+field*15+sweep*25));
        const green=Math.round(Math.min(255,mix(edgeTint[1],base[1],facingMix)*light+specular*85+reflection*reflectionGain+rim+field*13+sweep*22));
        const blue=Math.round(Math.min(255,mix(edgeTint[2],base[2],facingMix)*light+specular*85+reflection*reflectionGain+rim+field*10+sweep*16));
        face.z=a[2]+b[2]+d[2]+c[2];face.color=`rgb(${red} ${green} ${blue})`;face.field=field;
      }
      ordered.sort((a,b)=>a.z-b.z);
      const accentColor=rgb(accent);
      for(const face of ordered){
        const a=projected[face.indices[0]],b=projected[face.indices[1]],c=projected[face.indices[2]],d=projected[face.indices[3]];
        context.beginPath();context.moveTo(a[0],a[1]);context.lineTo(b[0],b[1]);context.lineTo(c[0],c[1]);context.lineTo(d[0],d[1]);context.closePath();context.fillStyle=face.color;context.strokeStyle=face.color;context.lineWidth=.7;context.fill();context.stroke();
        if(face.field>.15){context.globalAlpha=face.field*.32;context.strokeStyle=accentColor;context.lineWidth=.8;context.stroke();context.globalAlpha=1;}
      }
      // Released fragments follow deterministic trajectories and fade back into the object.
      if(pulseEnergy>.005){
        context.fillStyle=rgb(accent);context.strokeStyle=rgb(accent);
        for(let i=0;i<18;i++){
          const a=i*2.399963,reach=(.9+(i%7)*.12)*pulseEnergy;
          const x=cx+Math.cos(a)*scale*(1.5+reach),y=cy+Math.sin(a)*scale*(1.1+reach*.7);
          const length=(2+i%4)*pulseEnergy;
          context.globalAlpha=pulseEnergy*(.16+(i%5)*.04);
          context.beginPath();context.moveTo(x,y);context.lineTo(x+Math.cos(a+.6)*length*2,y+Math.sin(a+.6)*length*2);context.lineTo(x+Math.cos(a+2)*length,y+Math.sin(a+2)*length);context.closePath();context.fill();
        }
        context.globalAlpha=.09*pulseEnergy;context.lineWidth=.8;
        for(let i=0;i<2;i++){context.beginPath();context.ellipse(cx,cy,scale*(1.7+pulseEnergy*(.6+i*.35)),scale*(.7+pulseEnergy*(.3+i*.2)),-.3,0,Math.PI*2);context.stroke();}
        context.globalAlpha=1;
      }
    }
    return {render,kind:gpu?'satin-webgl2':'canvas2d',get viewport(){return viewport;}};
  }
  globalThis.FormSurface={create,framing,viewport:sculptureViewport};
})();
