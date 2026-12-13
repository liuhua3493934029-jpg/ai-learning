// Standalone regression: node verify.cjs <pristine.world.bin.gz> <candidate.world.bin.gz>.
const fs=require('node:fs'),zlib=require('node:zlib'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const [s,d]=process.argv.slice(2);
const src=fs.readFileSync(s),dst=fs.readFileSync(d);
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
assert.equal(sha(src),'2fa2492591f35db26df17bad58e4b04c60537eb5f6939da3f0d1cbfd05baf74f');
const a=zlib.gunzipSync(src),b=zlib.gunzipSync(dst);
assert.equal(a.length,b.length);assert.equal(a.readUInt32LE(0),0x31574b);
const end=8+a.readUInt32LE(4),base=(end+3)&~3,{vertexSize,indexSize,batches}=JSON.parse(a.slice(8,end));
assert.equal(base+vertexSize+indexSize,a.length);
assert(a.subarray(0,base).equals(b.subarray(0,base)),'Changed metadata');
assert(a.subarray(base+vertexSize).equals(b.subarray(base+vertexSize)),'Changed indices');
const changes={};let count=0;
for(const [n,{v,region,mode}] of batches.entries()) {
 const last=batches[n+1]?.v??vertexSize;
 for(let j=base+v;j<base+last;j+=16) {
  if(a.subarray(j,j+16).equals(b.subarray(j,j+16)))continue;
  assert(mode===0&&['town','workshop','castle','hall','home','land'].includes(region),'Modified protected region');
  assert(a.subarray(j,j+6).equals(b.subarray(j,j+6))&&a.subarray(j+9,j+16).equals(b.subarray(j+9,j+16)),'Position, alpha, UV or reserved bytes changed');
  count++;changes[region]=(changes[region]||0)+1;
 }
}
assert(count>0);
console.log(JSON.stringify({batches:batches.length,decodedBytes:a.length,compressedDeltaBytes:dst.length-src.length,changedVertexCount:count,changes,uncompressedSHA256:sha(b),compressedSHA256:sha(dst)},null,2));
