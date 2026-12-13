/* The first lesson uses one streamed, baked scene in the Space renderer. */
export const spaceKingdom = (() => {
  const directory='space-world-assets/kingdom/';
  const version='first-lesson-bake-2';
  const artMode=new URLSearchParams(globalThis.location?.search).get('kingdomArt');
  const vertexBytes=16;
  const url=name=>globalThis.spaceEmbeddedAssets?.[directory+name] ?? `${directory}${name}?v=${version}`;
  const read=async name=>{
    const response=await fetch(url(name));
    if (!response.ok) throw Error(`童话王国素材 ${name} 读取失败`);
    return response;
  };
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const smooth=(a,b,n)=>{const t=clamp((n-a)/(b-a),0,1);return t*t*(3-2*t);};
  const material={solid:0,leaves:1,water:2,cloud:3,shadow:4,light:5};
  const vertex=`
    attribute vec3 position;
    attribute vec4 pigment;
    attribute vec2 painting;
    uniform mat3 kingdomAxes;
    uniform vec3 kingdomOrigin, cameraPosition;
    uniform float kingdomScale;
    uniform vec4 brush;
    varying vec4 ink;
    varying vec2 art;
    varying vec3 mist;
    varying vec2 water;
    varying float cloudRim;
  `;
  const worldVertex=`
    void main() {
      vec3 location=position/128.;
      if (PAINT_MODE==3.) location.x+=.031*sin(brush.z*.23+location.z*.084);
      vec3 ray=kingdomOrigin+kingdomAxes*location-cameraPosition;
      vec3 view=viewPoint(ray);
      float distance=max(abs(view.z),max(abs(view.x),abs(view.y)))*kingdomScale;
      float fade=smoothstep(16.,102.,distance);
      float heightTint=clamp(location.y*.027+.025,0.,1.);
      mist=vec3(fade,heightTint,smoothstep(.29,2.2,distance));
      cloudRim=1.;
      if (PAINT_MODE==3.) {
        vec2 uv=painting*2.-1.;
        vec3 axis=vec3(uv,1.-abs(uv.x)-abs(uv.y));
        if(axis.z<0.) axis.xy=(1.-abs(axis.yx))*sign(axis.xy);
        float facing=abs(dot(normalize(kingdomAxes*axis),normalize(ray)));
        cloudRim=smoothstep(.035,.36,facing);
      }
      ink=pigment;
      art=painting;
      water=location.xz;
      gl_Position=project(view);
    }`;
  const fragment=`
    precision highp float;
    uniform sampler2D kingdomAtlas;
    uniform vec4 brush;
    varying vec4 ink;
    varying vec2 art;
    varying vec3 mist;
    varying vec2 water;
    varying float cloudRim;
    void main() {
      if (PAINT_MODE==3.) {
        vec3 edge=mix(vec3(.86,.90,.98),vec3(.94,.97,1.),mist.y);
        gl_FragColor=vec4(mix(ink.rgb,edge,mist.x*.43),ink.a*brush.y*mist.z*cloudRim);
      } else if (PAINT_MODE>=4.) {
        gl_FragColor=vec4(ink.rgb,ink.a*brush.y);
      } else {
        vec4 painted=texture2D(kingdomAtlas,art);
        if (PAINT_MODE==1. && painted.a<.47) discard;
        vec3 color=ink.rgb*painted.rgb;
        if (PAINT_MODE==2.) {
          float ripple=sin(water.y*11.8+sin(water.x*1.24)*1.3+brush.z*1.19);
          float stretch=sin(water.x*3.21-water.y*.86+brush.z*.49);
          float gleam=smoothstep(.71,1.,ripple)*(.27+.27*stretch);
          color+=vec3(.19,.27,.25)*gleam*(1.-mist.x);
        }
        vec3 distanceColor=mix(vec3(.60,.76,.88),vec3(.66,.78,.91),mist.y);
        gl_FragColor=vec4(mix(color,distanceColor,mist.x*.68*brush.w),brush.y);
      }
    }`;
  const cloudFragment=`
    precision highp float;
    varying vec3 direction;
    uniform vec3 cloudEye;
    uniform vec2 cloudSea;
    uniform sampler2D noiseMap;
    void main() {
      vec3 d=normalize(direction);
      vec2 wind=vec2(cloudSea.y*.014,-cloudSea.y*.008);
      vec2 p=cloudEye.xz*.037+vec2(d.x+d.y*.35,d.z)*.33+wind;
      float veil=texture2D(noiseMap,p*.61).b;
      float fade=cloudSea.x*(.44+.39*veil+.16*(1.-abs(d.y)));
      vec3 light=mix(vec3(.87,.92,1.),vec3(1.,.994,.967),.56+.27*d.y);
      gl_FragColor=vec4(light,fade);
    }`;

  function decode(binary) {
    const header=new DataView(binary);
    if (header.byteLength<16 || header.getUint32(0,true)!==0x31574b) throw Error('童话王国场景格式无效');
    const length=header.getUint32(4,true), payload=(8+length+3)&~3;
    const info=JSON.parse(new TextDecoder().decode(new Uint8Array(binary,8,length)));
    const {vertexSize,indexSize,batches}=info;
    if (payload+vertexSize+indexSize!==binary.byteLength) throw Error('童话王国场景文件不完整');
    return {
      vertices:new Uint8Array(binary,payload,vertexSize),
      indices:new Uint16Array(binary,payload+vertexSize,indexSize/2),
      batches
    };
  }

  const castVertex=`
    attribute vec3 position, skinNormal, skinColor;
    attribute vec4 joints, weights;
    uniform vec4 jointPose[118];
    uniform mat3 walkerBasis;
    uniform vec3 walkerOrigin, cameraPosition;
    varying vec3 shade;
    vec3 turn(vec3 p,vec4 q) {return p+2.*cross(q.xyz,cross(q.xyz,p)+q.w*p);}
    PROJECT
    void main() {
      vec3 rest=position/4096.;
      int root=int(joints.x)*2;
      vec4 primary=jointPose[root];
      vec3 point=weights.x*(turn(rest,primary)+jointPose[root+1].xyz);
      vec3 normal=weights.x*turn(skinNormal,primary);
      for(int i=1;i<4;i++) {
        float w=weights[i];
        if (w==0.) break;
        int j=int(joints[i])*2;
        vec4 q=jointPose[j];
        point+=w*(turn(rest,q)+jointPose[j+1].xyz);
        normal+=w*turn(skinNormal,q);
      }
      vec3 tangent=normalize(walkerBasis*normal);
      float lit=max(0.,dot(tangent,vec3(-.39,.79,-.47)));
      shade=skinColor*(.70+.33*lit)+vec3(.063,.052,.060);
      gl_Position=project(viewPoint(walkerOrigin+walkerBasis*point-cameraPosition));
    }`;
  const castFragment=`
    precision mediump float;
    varying vec3 shade;
    void main(){gl_FragColor=vec4(shade,1.);}
  `;

  function decodeCast(binary) {
    const view=new DataView(binary);
    if (view.getUint32(0,false)!==0x4b434131) throw Error('加冕角色文件格式无效');
    const length=view.getUint32(4,true), payload=(8+length+3)&~3;
    const info=JSON.parse(new TextDecoder().decode(new Uint8Array(binary,8,length)));
    for (const actor of Object.values(info.ranges)) {
      actor.vb=new Uint8Array(binary,payload+actor.body,actor.vertices*20);
      actor.ib=new Uint16Array(binary,payload+actor.indices,actor.count);
      actor.samples=new Float32Array(binary,payload+actor.poses,actor.joints*8*actor.frames);
      actor.palette=new Float32Array(actor.joints*8);
    }
    return info;
  }

  async function inflate(compressed) {
    if (typeof DecompressionStream!=='function') throw Error('此浏览器无法解压童话王国场景');
    return new Response(compressed.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  }
  let archive;
  async function worldBlob() {
    if (artMode==='original') return (await read('world.bin.gz')).blob();
    if (globalThis.spaceEmbeddedAssets && !globalThis.spaceEmbeddedAssets[directory+'world-baked.bin.gz']) {
      return (await read('world.bin.gz')).blob();
    }
    try {return (await read('world-baked.bin.gz')).blob();}
    catch (error) {
      console.warn(error.message,'继续使用原始光照。');
      return (await read('world.bin.gz')).blob();
    }
  }
  async function atlasBlob() {
    const detail='atlas-detail.webp';
    if (!['original','phase2'].includes(artMode) &&
        !(globalThis.spaceEmbeddedAssets && !globalThis.spaceEmbeddedAssets[directory+detail])) {
      try { return (await read(detail)).blob(); }
      catch { /* Keep the original atlas usable in an older/offline deployment. */ }
    }
    return (await read('atlas.webp')).blob();
  }
  async function load() {
    archive ??= Promise.all([
      worldBlob(),
      atlasBlob(),
      read('cast.bin.gz').then(response=>response.blob()).catch(error=>{console.warn(error.message);return null;})
    ]).catch(error=>{archive=null;throw error;});
    const [compressed,image,actorPack]=await archive;
    const cast=actorPack ? inflate(actorPack).then(decodeCast).catch(error=>{console.warn(error.message);return null;}) : null;
    const [binary,actors]=await Promise.all([inflate(compressed),cast]);
    return {...decode(binary),image,cast:actors};
  }

  function create(gl,{pipeline,applyView,projection,entryVertex,bindQuad,sitePoint,inView,frustum}) {
    const common=['viewBasis','lens','aspect','cameraPosition'];
    const mergeDraws=!!gl.getExtension('OES_element_index_uint');
    const legacy=new URLSearchParams(globalThis.location?.search).get('kingdomIndices')!=='stream';
    let scene, realm, opaqueSurface, vapour, castProgram, staging, suspended=false, failed=false;
    let generation=0;
    function surface(mode) {
      const define='#define PAINT_MODE '+mode+'\n';
      const pass=pipeline(define+vertex+projection+worldVertex,define+fragment,
        [...common,'kingdomAxes','kingdomOrigin','kingdomAtlas','kingdomScale','brush']);
      pass.pigment=gl.getAttribLocation(pass.program,'pigment');
      pass.painting=gl.getAttribLocation(pass.program,'painting');
      return pass;
    }
    function warm(onReady) {
      if (scene || staging || suspended || failed) return;
      const token=generation;
      staging=load().then(async ({vertices,indices,batches,cast,image})=>{
        let close;
        const textureImage=typeof createImageBitmap==='function' ? await createImageBitmap(image) :
          await new Promise((resolve,reject)=>{
            const url=URL.createObjectURL(image), img=new Image();
            img.onload=()=>{URL.revokeObjectURL(url);resolve(img);};
            img.onerror=error=>{URL.revokeObjectURL(url);reject(error);};img.src=url;
          });
        close=()=>textureImage.close?.();
        try {
          if (token!==generation || suspended || gl.isContextLost()) return;
          realm ??= surface('brush.x');
          // The common solid pass needs no cloud or water varyings and no per-pixel material branch.
          opaqueSurface ??= surface('0.');
          vapour ??= pipeline(entryVertex,cloudFragment,[...common,'cloudBasis','cloudEye','cloudSea','noiseMap']);
          if (cast && !castProgram) {
            castProgram=pipeline(castVertex.replace('PROJECT',projection),castFragment,
              [...common,'walkerOrigin','walkerBasis','jointPose[0]']);
            castProgram.attributes=['skinNormal','skinColor','joints','weights'].map(name=>gl.getAttribLocation(castProgram.program,name));
          }
          const vb=gl.createBuffer(), ib=gl.createBuffer(), atlas=gl.createTexture();
          gl.bindBuffer(gl.ARRAY_BUFFER,vb);
          gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
          let global=null, submitted=null;
          if (mergeDraws) {
            global=new Uint32Array(indices.length);
            for (const {v,i,count,lod=0} of batches) {
              const first=i/2, base=v/vertexBytes, end=first+count+lod;
              for (let j=first;j<end;j++) global[j]=indices[j]+base;
            }
            const capacity=batches.reduce((sum,batch)=>sum+batch.count,0);
            submitted=new Uint32Array(capacity);
          } else gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
          gl.activeTexture(gl.TEXTURE6);
          gl.bindTexture(gl.TEXTURE_2D,atlas);
          gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,textureImage);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
          gl.activeTexture(gl.TEXTURE0);
          scene={vb,ib,atlas,batches,cast,global,submitted,signature:'',
            solid:[],translucent:[],lanes:[],groups:[],pool:[],frame:0,allocated:0};
          if (global && !legacy) {
            for (const batch of batches) {
              const start=batch.i/2, end=start+batch.count;
              batch.item={batch,distance:0,opacity:0,at:0,count:0,stamp:-1,first:-1,source:null,
                fine:global.subarray(start,end),coarse:global.subarray(end,end+(batch.lod||0))};
            }
          }
          onReady();
        } finally {close();}
      }).catch(error=>{
        if (token!==generation) return;
        failed=true;
        console.warn(error.message, '继续使用童话王国原型场景。');
      }).finally(()=>{if (token===generation) staging=null;});
    }

    function draw(world,approach,daylight,ground,eye,clock,limited,backdrop) {
      if (!scene) return false;
      const site=world.site;
      const fits=frustum(site,eye);
      const cloudAmount=smooth(.18,.92,daylight);
      const grounded=eye[1]<11.5;
      const haze=cloudAmount*smooth(12.25,15.60,eye[1])*(1-smooth(17.50,20.12,eye[1]))*
        smooth(.601,.636,approach)*(1-smooth(.656,.684,approach));
      const {solid,translucent}=scene;
      solid.length=translucent.length=0;
      const studyOnly=approach>=.980;
      const fromHall=eye[2]>31.73 && eye[2]<36.9 && approach>.842 && approach<.901;
      const workshopInside=approach>.785 && approach<.803;
      const aboveClouds=approach<.636;
      for (const batch of scene.batches) {
        const {region,mode,c,r,range,lod=0}=batch;
        if ((studyOnly && region!=='home' && region!=='sun') || (!studyOnly && region==='sun' && approach<.966)) continue;
        if (region==='hall' && (approach<.808 || approach>.919)) continue;
        if (aboveClouds && region!=='cloud' && region!=='land') continue;
        if (fromHall && (region==='flora' || region==='castle' || mode===material.shadow)) continue;
        const distance=Math.hypot(c[0]-eye[0],c[1]-eye[1],c[2]-eye[2]);
        if (range && distance-r>range) continue;
        if (batch.extents ? !fits(c,batch.extents) : !inView(...sitePoint(site,...c),r*site.scale)) continue;
        let opacity=mode===material.cloud ? cloudAmount : ground;
        if (region==='home' && studyOnly) opacity=1;
        if (range) opacity*=1-smooth(range*.78,range,distance-r);
        if (mode===material.cloud) {
          const belowDeck=1-smooth(12.20,17.25,eye[1]);
          const overhead=1-smooth(r*.42,r*.96,Math.hypot(c[0]-eye[0],c[2]-eye[2]));
          const lowBank=1-smooth(17.0,22.2,c[1]);
          opacity*=1-.98*belowDeck*overhead*lowBank;
          opacity*=1-haze*.64*(1-smooth(r*.55,r*1.16,distance));
        }
        if (opacity<.006) continue;
        const nearDistance=Math.max(0,distance-r*.13);
        const sheltered=fromHall ? (region!=='hall'&&region!=='castle') :
          workshopInside && nearDistance>4.3;
        const lodStart=region==='cloud'?(grounded?0:16):region==='forest'?7:region==='town'?7.4:
          region==='flora'?5:region==='workshop'?10:region==='home'?6:19;
        const coarse=lod>0 && !(region==='home' && approach>.952) && (sheltered || nearDistance>lodStart*(limited?.79:1));
        const item=batch.item||{batch};
        item.distance=distance;
        item.opacity=opacity;
        item.at=batch.i+(coarse?batch.count*2:0);
        item.count=coarse?lod:batch.count;
        if (mode>=material.cloud || opacity<.998) translucent.push(item);
        else solid.push(item);
      }
      // Draw large opaque objects front to back, and keep the light and contact shadows last.
      solid.sort((a,b)=>(a.distance-a.batch.r*.46)-(b.distance-b.batch.r*.46));
      translucent.sort((a,b)=>(a.batch.mode>=material.shadow)-(b.batch.mode>=material.shadow) || b.distance-a.distance);
      if (solid.length || translucent.length || backdrop) {
        const axes=site.basis.map(axis=>axis*site.scale);
        let active=null;
        const pointers=v=>{
          gl.vertexAttribPointer(active.position,3,gl.SHORT,false,vertexBytes,v);
          gl.vertexAttribPointer(active.pigment,4,gl.UNSIGNED_BYTE,true,vertexBytes,v+6);
          gl.vertexAttribPointer(active.painting,2,gl.UNSIGNED_SHORT,true,vertexBytes,v+10);
        };
        function clearPass() {
          if (!active) return;
          gl.disableVertexAttribArray(active.pigment);
          gl.disableVertexAttribArray(active.painting);
          active=null;
        }
        function setPass(pass) {
          if (active===pass) return;
          clearPass();
          active=pass;
          const u=applyView(pass);
          gl.bindBuffer(gl.ARRAY_BUFFER,scene.vb);
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,scene.ib);
          for (const slot of [pass.position,pass.pigment,pass.painting]) gl.enableVertexAttribArray(slot);
          pointers(0);
          gl.uniformMatrix3fv(u.kingdomAxes,false,axes);
          gl.uniform3fv(u.kingdomOrigin,site.origin);
          gl.uniform1f(u.kingdomScale,1/site.scale);
          gl.uniform1i(u.kingdomAtlas,6);
        }
        const paintSky=()=>{
          if (!backdrop) return;
          gl.disable(gl.BLEND);
          gl.depthMask(false);
          clearPass();
          backdrop();
          backdrop=null;
        };
        const brush=(mode,opacity)=>{
          setPass(mode===material.solid?opaqueSurface:realm);
          gl.uniform4f(active.uniforms.brush,mode,opacity,clock,1);
        };
        const cloudCulling=mode=>{
          // Outside the deck the near shell already covers the rear shell.
          // Keep both faces on the descent, when the camera can be inside a lobe.
          if (mode===material.cloud && (approach<.611 || approach>.675)) {
            gl.enable(gl.CULL_FACE);gl.frontFace(gl.CW);gl.cullFace(gl.BACK);
          } else gl.disable(gl.CULL_FACE);
        };
        const opacityFor=item=>Math.round(item.opacity*30)/30;
        if (scene.global) {
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,scene.ib);
          const list=scene.groups;
          list.length=0;
          function group(mode,opacity,solid) {
            const part=scene.pool[list.length]??={items:[],mode,opacity,solid,first:0,count:0};
            part.items.length=0;
            part.mode=mode;part.opacity=opacity;part.solid=solid;
            list.push(part);
            return part;
          }
          // Preserve the first appearance of each opaque material and exact depth order within it.
          scene.lanes.length=0;
          for (const item of solid) {
            const mode=item.batch.mode;
            const lane=scene.lanes[mode]??=group(mode,1,true);
            lane.items.push(item);
          }
          for (const item of translucent) {
            const mode=item.batch.mode, opacity=opacityFor(item);
            if (opacity===0) continue;
            const last=list[list.length-1];
            const lane=last && !last.solid && last.mode===mode && last.opacity===opacity
              ? last : group(mode,opacity,false);
            lane.items.push(item);
          }
          if (legacy) {
            const signature=list.map(part=>part.items.map(item=>item.at).join(',')).join('/');
            const changed=signature!==scene.signature;
            let cursor=0;
            for (const part of list) {
              part.first=cursor;
              for (const item of part.items) {
                if (changed) scene.submitted.set(scene.global.subarray(item.at/2,item.at/2+item.count),cursor);
                cursor+=item.count;
              }
              part.count=cursor-part.first;
            }
            if (changed) {
              gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,scene.submitted.subarray(0,cursor),gl.DYNAMIC_DRAW);
              scene.signature=signature;
            }
          } else {
            // A batch occupies exactly one contiguous slot. Reuse it only if it was present
            // on the preceding submission at this offset and at the same level of detail.
            const frame=++scene.frame;
            let cursor=0, begin=Infinity, end=0;
            for (const part of list) {
              part.first=cursor;
              for (const item of part.items) {
                const source=item.at===item.batch.i ? item.fine : item.coarse;
                if (item.stamp!==frame-1 || item.first!==cursor || item.source!==source) {
                  scene.submitted.set(source,cursor);
                  begin=Math.min(begin,cursor);
                  end=cursor+source.length;
                  item.first=cursor;
                  item.source=source;
                }
                item.stamp=frame;
                cursor+=source.length;
              }
              part.count=cursor-part.first;
            }
            // Coalesce dirty spans into one driver call. Reallocate for growth or a full rewrite;
            // a shorter visible suffix needs no clearing because draw counts bound every read.
            if (end>begin) {
              if (cursor>scene.allocated || (begin===0 && end===cursor)) {
                gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,scene.submitted.subarray(0,cursor),gl.DYNAMIC_DRAW);
                scene.allocated=cursor;
              } else {
                gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER,begin*4,scene.submitted.subarray(begin,end));
              }
            }
          }
          for (const {mode,opacity,first,count,solid} of list) {
            if (!solid) paintSky();
            if (solid) gl.disable(gl.BLEND);
            else gl.enable(gl.BLEND);
            gl.depthMask(mode<material.shadow);
            cloudCulling(mode);
            brush(mode,opacity);
            gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_INT,first*4);
          }
        } else {
          const paint=({batch,opacity,at,count})=>{
            brush(batch.mode,opacity);
            pointers(batch.v);
            gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,at);
          };
          gl.disable(gl.BLEND);
          gl.depthMask(true);
          solid.forEach(paint);
          paintSky();
          gl.enable(gl.BLEND);
          for (const item of translucent) {
            gl.depthMask(item.batch.mode<material.shadow);
            cloudCulling(item.batch.mode);
            paint(item);
          }
        }
        gl.disable(gl.CULL_FACE);
        paintSky();
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(true);
        clearPass();
      }
      if (haze>.008) {
        gl.enable(gl.BLEND);
        gl.disable(gl.DEPTH_TEST);
        gl.depthMask(false);
        const u=applyView(vapour);
        bindQuad(vapour);
        gl.uniform2f(u.cloudSea,haze,clock);
        gl.uniformMatrix3fv(u.cloudBasis,false,site.basis);
        gl.uniform3fv(u.cloudEye,eye);
        gl.uniform1i(u.noiseMap,5);
        gl.drawArrays(gl.TRIANGLES,0,6);
        gl.depthMask(true);
        gl.enable(gl.DEPTH_TEST);
      }
      return true;
    }

    function drawPose(role,phase,origin,axes) {
      const actor=scene?.cast?.ranges[role];
      if (!actor) return;
      if (!actor.vertexBuffer) {
        actor.vertexBuffer=gl.createBuffer(); actor.indexBuffer=gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER,actor.vertexBuffer);
        gl.bufferData(gl.ARRAY_BUFFER,actor.vb,gl.STATIC_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,actor.indexBuffer);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,actor.ib,gl.STATIC_DRAW);
      }
      const span=actor.joints*8, samples=actor.samples, palette=actor.palette;
      const frame=clamp(phase,0,1)*(actor.frames-1);
      const floor=Math.floor(frame), a=floor*span, b=Math.min(actor.frames-1,floor+1)*span, t=frame-floor;
      for (let i=0;i<span;i+=8) {
        let dot=0;
        for (let j=0;j<4;j++) dot+=samples[a+i+j]*samples[b+i+j];
        const turn=dot<0?-t:t;
        let length=0;
        for (let j=0;j<4;j++) {
          const value=samples[a+i+j]*(1-t)+samples[b+i+j]*turn;
          palette[i+j]=value; length+=value*value;
        }
        const inv=1/Math.sqrt(length);
        for (let j=0;j<4;j++) palette[i+j]*=inv;
        for (let j=4;j<7;j++) palette[i+j]=samples[a+i+j]*(1-t)+samples[b+i+j]*t;
      }
      const u=applyView(castProgram);
      gl.enable(gl.CULL_FACE);
      gl.frontFace(gl.CW);
      gl.cullFace(gl.BACK);
      gl.uniform3fv(u.walkerOrigin,origin);
      gl.uniformMatrix3fv(u.walkerBasis,false,axes);
      gl.uniform4fv(u['jointPose[0]'],palette);
      gl.bindBuffer(gl.ARRAY_BUFFER,actor.vertexBuffer);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,actor.indexBuffer);
      const [normal,color,joints,weights]=castProgram.attributes;
      gl.enableVertexAttribArray(castProgram.position);
      for (const slot of castProgram.attributes) gl.enableVertexAttribArray(slot);
      gl.vertexAttribPointer(castProgram.position,3,gl.SHORT,false,20,0);
      gl.vertexAttribPointer(normal,3,gl.BYTE,true,20,6);
      gl.vertexAttribPointer(color,3,gl.UNSIGNED_BYTE,true,20,9);
      gl.vertexAttribPointer(joints,4,gl.UNSIGNED_BYTE,false,20,12);
      gl.vertexAttribPointer(weights,4,gl.UNSIGNED_BYTE,true,20,16);
      gl.drawElements(gl.TRIANGLES,actor.count,gl.UNSIGNED_SHORT,0);
      gl.disable(gl.CULL_FACE);
      for (const slot of castProgram.attributes) gl.disableVertexAttribArray(slot);
    }

    function release() {
      if (suspended) return;
      suspended=true;
      generation++;
      staging=null;
      if (!scene) return;
      gl.deleteBuffer(scene.vb);
      gl.deleteBuffer(scene.ib);
      gl.deleteTexture(scene.atlas);
      for (const actor of Object.values(scene.cast?.ranges ?? {})) {
        if (!actor.vertexBuffer) continue;
        gl.deleteBuffer(actor.vertexBuffer);
        gl.deleteBuffer(actor.indexBuffer);
      }
      scene=null;
    }
    return {warm,draw,drawPose,release,resume(){suspended=false;},
      get cast(){return scene?.cast;},get ready(){return !!scene;}};
  }
  return {create};
})();
