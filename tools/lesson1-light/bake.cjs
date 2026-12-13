// node bake.cjs /path/to/pristine/world.bin.gz /path/to/candidate/world.bin.gz
const fs=require("node:fs"),assert=require("node:assert/strict"),crypto=require("node:crypto"),path=require("node:path"),zlib=require("node:zlib"),{spawnSync}=require('node:child_process');
const [src,dst]=process.argv.slice(2);
assert(src&&dst&&path.resolve(src)!==path.resolve(dst),"Pass distinct source and output files");
const readSha=b=>crypto.createHash('sha256').update(b).digest('hex');
const file=fs.readFileSync(src),sourceSha=readSha(file);
assert.equal(sourceSha,"2fa2492591f35db26df17bad58e4b04c60537eb5f6939da3f0d1cbfd05baf74f","Kingdom asset changed: retune lamp and hall anchors before using this bake");
const b=zlib.gunzipSync(file);
assert.equal(b.readUInt32LE(0),0x31574b);
const end=8+b.readUInt32LE(4),off=(end+3)&~3,{vertexSize,indexSize,batches}=JSON.parse(b.slice(8,end));
assert.equal(off+vertexSize+indexSize,b.length);
const regions=['','town','workshop','castle','hall','home','land'];
const masks=new Uint8Array(vertexSize/16);
const groups=batches.map(({region,mode,v,i,count},bi)=>{
 const k=regions.indexOf(region);
 if(mode!==0||k<=0)return null;
 const a=v/16,t=(batches[bi+1]?.v??vertexSize)/16;
 masks.fill(k,a,t);
 for(let j=0;j<count;j++)assert(a+b.readUInt16LE(off+vertexSize+i+2*j)<t);
 return [k,a,t,i/2,count];
}).filter(Boolean);
const vertices=b.subarray(off,off+vertexSize);
const input=Buffer.concat([Buffer.from(Uint32Array.from([groups.length,vertexSize/16,indexSize/2,...groups.flat()]).buffer),b.subarray(off)]);
const run=spawnSync(path.join(__dirname,'bake-light'),{input,maxBuffer:20<<20});
if(run.error)throw run.error;
assert.equal(run.status,0,run.stderr.toString());
const out=run.stdout;assert.equal(out.length,vertexSize);
// Preserve luminous glass, the cream of the observatory wall and the heraldic carpet.
// This is the art-direction stage, in linear vertex coordinates, not a screen-space grade.
function finish(out,vertices,masks){
 for(let j=0;j<out.length;j+=16) {
  const r=masks[j>>4]; if(!r)continue;
  const [a,b,c]=vertices.subarray(j+6,j+9);
  const emissive=a===255&&((b===191&&c===104)||(b===218&&c===139));
  const warmGold=r===3 && a>186 && b>118 && c<=b*.65;
  const tile=(vertices.readUInt16LE(j+10)>>13)+8*(vertices.readUInt16LE(j+12)>>13);
  const lightPaper=r===5&&tile===1;
  let strength=[0,.53,.47,.55,.36,.45,.80][r];
  if(emissive||warmGold)strength=0;
  if(lightPaper)strength=.14;
  if(r===4 && a>1.5*b && b<c)strength=.17;
  const x=vertices.readInt16LE(j)/128,y=vertices.readInt16LE(j+2)/128,z=vertices.readInt16LE(j+4)/128;
  let lamp=0;
  if(r===4) lamp=.12*Math.exp(-(((x-6.97)/1.65)**2+((y-8.96)/1.7)**2+((z-33.24)/2.1)**2))+.14*Math.exp(-(((x-5.84)/1.83)**2+((y-8.66)/1.2)**2+((z-37.09)/1.35)**2));
  if(r===5) lamp=.17*Math.exp(-(((x-1.17)/1.54)**2+((y-1.79)/1.35)**2+((z-6.17)/1.43)**2));
  for(let i=0;i<3;i++) {
   const index=j+6+i,v=vertices[index];
   out[index]=Math.min(255,Math.round(v+(out[index]-v)*strength+lamp*[116,69,16][i]));
  }
 }
}

finish(out,vertices,masks);
const changed={};
for(let i=0;i<vertexSize;i++){
 if(out[i]===vertices[i])continue;
 assert(i%16>=6&&i%16<9&&masks[i>>4],"Only RGB of selected surfaces may change");
}
for(let j=0;j<vertexSize;j+=16)if(!out.subarray(j,j+16).equals(vertices.subarray(j,j+16))){
 const k=regions[masks[j>>4]];
 changed[k]=(changed[k]||0)+1;
}
out.copy(vertices);
const payload=zlib.gzipSync(b,{level:9});
assert(zlib.gunzipSync(payload).equals(b));
fs.writeFileSync(dst,payload);
console.log(JSON.stringify({sourceSha,candidateSha:readSha(payload),sourceBytes:file.length,candidateBytes:payload.length,sharedDecodedBytes:b.length,changed,geometryAndUVsIdentical:true},null,2));
