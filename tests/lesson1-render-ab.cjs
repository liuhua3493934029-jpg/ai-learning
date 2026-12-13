// Run inside the Phase 2 repository: CHROMIUM_PATH=/path/to/chromium node tests/lesson1-render-ab.cjs [output.json] [mob|desk] [clusters|grad|lod]
// Isolated first-lesson world, not whole-route FPS. No external assets or services.
const fs=require('node:fs'),path=require('node:path'),{chromium}=require('playwright');
const base=path.resolve(__dirname,'..');
const [output,mode='mob',variant='clusters']=process.argv.slice(2);
const game=fs.readFileSync(base+'/space.js','utf8');
const snippet=(a,b)=>game.slice(game.indexOf(a),game.indexOf(b,game.indexOf(a)));
const literals=['workshop','panoramaStart','dockEye','dockAim','cloudDescent','cloudBreakout','keepSight','keepEntry','crownSceneStart','crownSceneEnd','streetReturn'].map(a=>game.match(new RegExp('const '+a+' = [^;]+;'))[0]).join('\n');
const stage=[snippet('const projection = ','const skyVertex'),snippet('const entryVertex = ','// The atmosphere'),snippet('function setView(','function routePose('),snippet('function kingdomFrustum(','const formatPosition'),literals,snippet('function workshopPoint(','const valleyTrack'),snippet('const valleyTrack =','\n  ];').replace('...approachTrack.slice(0,-1),','')+'];'].join('\n');

(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']});
 try{
 const page=await b.newPage();
 const size=mode==='desk' ? [592,370] : [320,693];
 const stock=fs.readFileSync(base+'/space-worlds/kingdom.js','utf8');
 const src=variant==='lod' ? stock : require('./lesson1-render-variants.cjs')(stock,variant);
 await page.route('**/*',async route=>{
    const p=new URL(route.request().url()).pathname;
    if(p==='/')return route.fulfill({contentType:'text/html',body:'<canvas width="'+size[0]+'" height="'+size[1]+'"></canvas><script>'+stage+'</script>'});
    if(p==='/renderer.js')return route.fulfill({contentType:'text/javascript',body:src});
    const name=path.basename(p);
    if(!['atlas.webp','world-baked.bin.gz','cast.bin.gz'].includes(name)) return route.abort();
    return route.fulfill({contentType:name.includes('webp')?'image/webp':'application/octet-stream',body:fs.readFileSync(base+'/space-world-assets/kingdom/'+name)});
 });
 await page.goto('https://kingdom-render.invalid/');
 const result=await page.evaluate(async variant=>{
 const canvas=document.querySelector('canvas'),gl=canvas.getContext('webgl',{antialias:false,alpha:false});
 if(!gl)throw Error('WebGL is not available in this browser');
 if(variant==='grad'&&(!gl.getExtension('EXT_shader_texture_lod')||!gl.getExtension('OES_standard_derivatives')))throw Error('Gradient extension unavailable');
 if(!gl.getExtension('OES_element_index_uint'))throw Error('No uint indices');
 const w=canvas.width,h=canvas.height;window.viewWidth=w;window.viewHeight=h; window.basis=new Float32Array(9); window.lens=new Float32Array(3);window.eye=new Float32Array(3);
 const quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,1,1,-1,-1,1,1,-1,1]),gl.STATIC_DRAW);
 gl.activeTexture(gl.TEXTURE5);const noise=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,noise);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([150,120,180,255]));gl.generateMipmap(gl.TEXTURE_2D);
 const world={site:{basis:[1,0,0,0,1,0,0,0,1],scale:1,origin:[0,0,0]}};
 let timers,draws=[],brush;
 function pipeline(vs,fs,names){
 const kind=vs.match(/#define PAINT_MODE (\S+)/)?.[1]||'other';
 const t=performance.now(),p=gl.createProgram();
 for(const [mode,src] of [[gl.VERTEX_SHADER,vs],[gl.FRAGMENT_SHADER,fs]]){
 const s=gl.createShader(mode);gl.shaderSource(s,src);gl.compileShader(s);gl.attachShader(p,s);gl.deleteShader(s)}
 gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));const pass={program:p,uniforms:Object.fromEntries(names.map(n=>[n,gl.getUniformLocation(p,n)])),position:gl.getAttribLocation(p,'position')};timers.push([kind,performance.now()-t]);return pass;}
 const draw=gl.drawElements.bind(gl);gl.drawElements=(...args)=>{draws.push([brush,...args]);draw(...args)};
 const uniform=gl.uniform4f.bind(gl);gl.uniform4f=(n,...args)=>{brush=args;uniform(n,...args)};
 function applyView({program,uniforms:u}){gl.useProgram(program);gl.uniformMatrix3fv(u.viewBasis,false,basis);gl.uniform3fv(u.lens,lens);gl.uniform3fv(u.cameraPosition,eye);gl.uniform1f(u.aspect,w/h);return u;}
 async function build(name){
 history.replaceState(null,'','/?kingdomCull='+name);
 const {spaceKingdom}=await import('/renderer.js');timers=[];
 const k=spaceKingdom.create(gl,{pipeline,applyView,projection,entryVertex,sitePoint:(s,...a)=>a,frustum:kingdomFrustum,inView:kingdomInView,bindQuad:({position})=>{gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.enableVertexAttribArray(position);gl.vertexAttribPointer(position,2,gl.FLOAT,false,8,0)}});
 const t=performance.now();await Promise.race([new Promise(r=>k.warm(r)),new Promise((_,rej)=>setTimeout(()=>rej(Error('warm failed')),7000))]);
 return {name,k,timers,ms:performance.now()-t}}

 const models=[await build('legacy'),await build('on')];
 const buffer=[new Uint8Array(w*h*4),new Uint8Array(w*h*4)];
 gl.enable(gl.DEPTH_TEST);gl.clearColor(.5,.8,.98,1);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 const records=[];
 for(let round=0;round<(variant==='lod'?1:5);round++)for(let i=0;i<valleyTrack.length;i++){
 const [a,pos,aim,focal,roll]=valleyTrack[i];const [x,y,z]=aim.map((p,j)=>p-pos[j]);setView(Math.atan2(x,z),Math.atan2(y,Math.hypot(x,z)),roll);lens.set([0,0,focal]);eye.set(pos);
 const times=[],calls=[];for(const j of (i+round)%2?[0,1]:[1,0]){
 draws=[];const start=performance.now();gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);models[j].k.draw(world,a,1,1,eye,12+a,variant==='lod'?j===1:(round===2||round===3),()=>{});gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buffer[j]);times[j]=performance.now()-start;calls[j]=draws;
 if(gl.getError())throw Error('GL error '+i+' path '+j);
 }
 if(variant!=='lod'&&JSON.stringify(calls[0].map(c=>c[0]))!==JSON.stringify(calls[1].map(c=>c[0])))throw Error('material mismatch '+i);
 let max=0,changed=0;for(let q=0;q<buffer[0].length;q++)if(buffer[0][q]!==buffer[1][q]){changed++;max=Math.max(max,Math.abs(buffer[0][q]-buffer[1][q]))}
 const mask={};
 if(variant==='lod'){
   let pixels=0,visible=0,counts=0;
   for(let z=0;z<buffer[0].length;z+=4){
     let d=0;for(let k=0;k<3;k++)d=Math.max(d,Math.abs(buffer[0][z+k]-buffer[1][z+k]));
     if(d)pixels++;if(d>12)visible++;if(d>40)counts++;
   }
   Object.assign(mask,{pixels,visible,counts});
 }
 records.push({round,a,times,max,changed,...mask,draws:calls[0].length,indices:calls.map(group=>group.reduce((sum,c)=>sum+c[2],0))});
 }
 return {w,h,renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),programs:models.map(({name,ms,timers})=>({name,ms,timers})),records}
 },variant);
 result.version=b.version();result.variant=variant;result.mode=mode;
 if(output)fs.writeFileSync(output,JSON.stringify(result,null,2));
 const records=result.records;
 if(records.length!==(variant==='lod'?46:230)||!records.some(r=>r.draws))throw Error('Expected 46 fixed world poses per round');
 console.log(result.w,result.h,result.renderer,result.version,'frames:',records.length,'draws:',records.reduce((s,r)=>s+r.draws,0),'diff channels:',records.reduce((s,r)=>s+r.changed,0),'max:',Math.max(...records.map(r=>r.max)));
 if(variant==='lod'){
   console.log('key pose / indices omitted / changed pixels / max channel delta >12 / >40 / share >12');
   for(const r of records.filter(r=>r.indices[0]!==r.indices[1]||r.pixels)) {
     console.log(r.a,r.indices[0]-r.indices[1],r.pixels,r.visible,r.counts,(100*r.visible/(result.w*result.h)).toFixed(2)+'%');
   }
   return;
 }
 console.log('phase [samples, mean submitted indices, mean ms, p50 ms, p95 ms] (original first)');
 const summarize=(f)=>[0,1].map(j=>{const rows=records.filter(f),t=rows.map(r=>r.times[j]).sort((a,b)=>a-b);return [t.length,Math.round(rows.reduce((s,r)=>s+r.indices[j],0)/t.length),Number((t.reduce((a,b)=>a+b,0)/t.length).toFixed(2)),t[Math.ceil(t.length*.5)-1],t[Math.ceil(t.length*.95)-1]]});
 const phases={full:[0,2],flight:[.705,2],low:[.720,.772],exit:[.804,.826],side:[.957,.986],study:[.986,2]};
 for(const [k,[a,z]] of Object.entries(phases)) console.log(k,summarize(r=>r.round>0&&r.a>=a&&r.a<z));
 if(records.some(r=>r.changed))throw Error('RGBA mismatch');
 if(variant==='clusters'&&!records.some(r=>r.indices[0]>r.indices[1]))throw Error('No culling observed');
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
