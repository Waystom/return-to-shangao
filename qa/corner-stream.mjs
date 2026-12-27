import {readFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {cornerStream} from '../src/corner-stream.mjs'
import {unpackWorld} from '../src/world-codec.mjs'
import {openWorld} from '../src/blocks.mjs'
import {packCorners} from '../tools/compress-corners.mjs'
const b=readFileSync('docs/assets/world124.bin')
const older=readFileSync('docs/assets/world121.bin')
const reference=gunzipSync(readFileSync('docs/assets/world.bin'))
const data=gunzipSync(b)
const r=cornerStream(data)
const before=performance.now()
let pos=r.header
for(const [count] of r.meta.blocks){
 const v=r.block(count)
 assert.ok(reference.subarray(pos,pos+v.byteLength).equals(Buffer.from(v.buffer,v.byteOffset,v.byteLength)))
 pos+=v.byteLength
}
r.finish()
assert.equal(pos,reference.length)
console.log('Decoded',r.meta.blocks.length,'blocks in',Math.round(performance.now()-before),'ms')
assert.ok(b.length<older.length*.46)
for(const source of [b,older]){
 const {bytes,signature}=await unpackWorld(source)
 assert.ok(reference.equals(new Uint8Array(bytes)))
 assert.ok(readFileSync('docs/assets/world.bin').subarray(-8).equals(signature))
}
for(const size of [0,1,64,1024,data.length-1])assert.throws(()=>cornerStream(data.subarray(0,size)))
const bad=data.slice(0)
function corrupt(index,length,number){
 const v=Buffer.from(bad)
 if(length===1)v[index]=number
 else v.writeUInt32LE(number,index)
 return v
}
for(const test of [[0,4,124],[8,4,0xffffffff],[16,4,111],[20,4,0],[24,4,60],[28,4,0]])assert.throws(()=>cornerStream(corrupt(...test)))
assert.throws(()=>cornerStream(data,r.offsets.slice(1)))
const wrong=cornerStream(corrupt(r.offsets[0],1,1))
assert.throws(()=>{for(const [n] of wrong.meta.blocks)wrong.block(n)})
const missing=cornerStream(data)
assert.throws(()=>missing.finish())
assert.throws(()=>missing.block(-1))
// Unusual bit patterns and repeated vertices, reset at block boundaries.
// Also preserve escaped names, short decimals and exact source whitespace.
for(const n of [0,1,2,8,511]){
 const txt=Buffer.from(JSON.stringify({mats:['短','玉兰 \u0000'],blocks:[[n],[0],[n]],float:0.2953299880027771,other:1e-10,tag:'0.2953299880027771 0.0000000000000'}))
 const head=(7+txt.length)&~3,src=Buffer.alloc(head+n*80,32)
 src.writeUInt32LE(txt.length);txt.copy(src,4)
 const d=new Int32Array(src.buffer,head)
 for(let i=0;i<d.length;i+=10){
  for(let j=0;j<9;j++)d[i+j]=i%30===20?d[i-10+j]:j===0?-2147483648:j===7?2147483647:i**3%11007
  d[i+9]=i%20?1:0
 }
 const {compressed,boundaries}=packCorners(src,gzipSync(src).subarray(-8))
 const q=await openWorld(compressed,boundaries)
 for(const [count] of q.meta.blocks)q.block(count)
 q.finish()
 assert.ok(src.equals(new Uint8Array((await unpackWorld(compressed)).bytes)))
}
console.log('✓ identical original bytes, signature and metadata, bounded corner references, truncated streams and unusual integers')
