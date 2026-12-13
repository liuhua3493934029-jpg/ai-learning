// These are offline test inputs only, never imported in production. Build each
// against its original module in memory to avoid storing a second full renderer.
const variants = {
  clusters: [
    [`  const castVertex=\`
`,`  // Our atlas batches are intentionally large (one batch spans the whole castle).
  // Reuse their exact index order, but reject off-screen runs of static triangles
  // before uploading them. Neither transparent ordering nor LOD selection changes.
  function clusterIndices(vertices,indices,batches) {
    const xyz=new Int16Array(vertices.buffer,vertices.byteOffset,vertices.byteLength/2);
    const stride=96; // 32 triangles, never split a primitive
    let maxRanges=0;
    function divide(base,first,count) {
      if (count<stride*2) return null;
      const end=first+count, bins=[];
      for (let at=first;at<end;at+=stride) {
        const stop=Math.min(at+stride,end);
        let x0=Infinity,y0=Infinity,z0=Infinity,x1=-Infinity,y1=-Infinity,z1=-Infinity;
        for (let i=at;i<stop;i++) {
          const v=base+indices[i]*8, x=xyz[v], y=xyz[v+1], z=xyz[v+2];
          x0=Math.min(x0,x);y0=Math.min(y0,y);z0=Math.min(z0,z);
          x1=Math.max(x1,x);y1=Math.max(y1,y);z1=Math.max(z1,z);
        }
        // Position units are 1/128; leave > 2 quantisation steps at the frustum edge.
        bins.push({at,stop,c:[(x0+x1)/256,(y0+y1)/256,(z0+z1)/256],
          e:[(x1-x0)/256+.02,(y1-y0)/256+.02,(z1-z0)/256+.02]});
      }
      return bins;
    }
    for (const batch of batches) {
      if (batch.mode===material.solid || batch.mode===material.leaves) {
        const first=batch.i/2;
        batch.nearBins=divide(batch.v/2,first,batch.count);
        batch.farBins=divide(batch.v/2,first+batch.count,batch.lod||0);
      }
      maxRanges+=Math.max(1,batch.nearBins?.length||0,batch.farBins?.length||0);
    }
    return {ranges:new Uint32Array(maxRanges*2),size:0};
  }

  function submitVisible(gl,scene,list,fits) {
    const cache=scene.clusters, ranges=cache.ranges;
    let n=0,cursor=0,changed=false;
    function append(start,stop) {
      if (ranges[n]!==start || ranges[n+1]!==stop) changed=true;
      ranges[n++]=start;ranges[n++]=stop;
      cursor+=stop-start;
    }
    for (const part of list) {
      part.first=cursor;
      for (const {batch,at,count} of part.items) {
        const bins=at===batch.i ? batch.nearBins : batch.farBins;
        if (!bins) {
          append(at/2,at/2+count);
          continue;
        }
        let start=-1;
        for (const bin of bins) {
          if (fits(bin.c,bin.e)) {
            if (start<0) start=bin.at;
          } else if (start>=0) {
            append(start,bin.at);
            start=-1;
          }
        }
        if (start>=0) append(start,at/2+count);
      }
      part.count=cursor-part.first;
    }
    if (!changed && n===cache.size) return;
    cache.size=n;
    let offset=0;
    for (let i=0;i<n;i+=2) {
      scene.submitted.set(scene.global.subarray(ranges[i],ranges[i+1]),offset);
      offset+=ranges[i+1]-ranges[i];
    }
    if (cursor) gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,scene.submitted.subarray(0,cursor),gl.DYNAMIC_DRAW);
  }

  const castVertex=\`
`],
    [`    const legacy=new URLSearchParams(globalThis.location?.search).get('kingdomIndices')!=='stream';
`,`    const options=new URLSearchParams(globalThis.location?.search);
    const legacy=options.get('kingdomIndices')!=='stream';
    const useClusters=mergeDraws && legacy && options.get('kingdomCull')!=='legacy';
`],
    [`          scene={vb,ib,atlas,batches,cast,global,submitted,signature:'',
`,`          scene={vb,ib,atlas,batches,cast,global,submitted,clusters:useClusters ? clusterIndices(vertices,indices,batches) : null,signature:'',
`],
    [`          if (legacy) {
`,`          if (scene.clusters) {
            submitVisible(gl,scene,list,fits);
          } else if (legacy) {
`],
  ],
  grad: [
    [`        vec4 painted=texture2D(kingdomAtlas,art);
`,`        vec4 painted;
        #ifdef SOLID_WHITE
        vec2 dx=dFdx(art),dy=dFdy(art);
        if (max(art.x,art.y)<.035) painted=vec4(1.);
        else painted=texture2DGradEXT(kingdomAtlas,art,dx,dy);
        #else
        painted=texture2D(kingdomAtlas,art);
        #endif
`],
    [`      const pass=pipeline(define+vertex+projection+worldVertex,define+fragment,
`,`      const pass=pipeline(define+vertex+projection+worldVertex,(mode==='0.' && new URLSearchParams(globalThis.location.search).get('kingdomCull')!=='legacy' && gl.getExtension('EXT_shader_texture_lod') && gl.getExtension('OES_standard_derivatives') ? '#extension GL_EXT_shader_texture_lod : enable\\n#extension GL_OES_standard_derivatives : enable\\n#define SOLID_WHITE\\n' : '') + define+fragment,
`],
  ],
};
module.exports=function variant(source,which) {
  if (!Object.hasOwn(variants,which)) throw Error('Expected clusters or grad');
  for (const [needle,replacement] of variants[which]) {
    if (source.split(needle).length!==2) throw Error('Source changed, check the '+which+' experiment before re-running');
    source=source.replace(needle,()=>replacement);
  }
  return source;
};
