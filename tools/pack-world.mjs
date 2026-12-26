import assert from 'node:assert/strict'
import fs from 'node:fs'
import zlib from 'node:zlib'
import {openWorld} from '../src/blocks.mjs'
import {unpackWorld} from '../src/world-codec.mjs'
const file='docs/assets/world.bin',out='docs/assets/world121.bin'
// Git tracks one lossless representation. Rebuild the uncompressed layout used
// by route checks from that representation on a clean checkout. Never replace
// an artist's local export. The stored signature binds the baked contacts.
if(!fs.existsSync(file)&&fs.existsSync(out)){
 const source=fs.readFileSync(out)
 const {bytes,signature}=await unpackWorld(source)
 const restored=zlib.gzipSync(new Uint8Array(bytes),{level:6})
 assert.ok(restored.subarray(-8).equals(signature),'Bad original world signature')
 fs.writeFileSync(file,restored,{flag:'wx'})
 console.log('Reconstructed local world.bin from the tested world121.bin')
}
const raw=fs.readFileSync(file),plain=zlib.gunzipSync(raw)
const off=(plain.readUInt32LE()+7)&~3
assert.ok(off>=4&&off<plain.length&&(plain.length-off)%40===0)
const data=new Int32Array(plain.buffer,plain.byteOffset+off,(plain.length-off)/4)
const dst=Buffer.allocUnsafe(12+off+5*data.length)
dst.write('SGD1')
raw.copy(dst,4,raw.length-8)
plain.copy(dst,12,0,off)
export const boundaries=[]
let j=12+off
for(let c=0;c<10;c++){
  boundaries.push(j)
  let last=0
  for(let i=c;i<data.length;i+=10){
    const v=data[i], delta=(v-last)|0
    last=v
    let u=((delta<<1)^(delta>>31))>>>0
    while(u>127){dst[j++]=128|(u&127);u>>>=7}
    dst[j++]=u
  }
}
boundaries.push(j)
const compressed=zlib.gzipSync(dst.subarray(0,j),{level:6})
console.log({triangles:data.length/10,original:raw.length,compressed:compressed.length,originalPayload:plain.length,newPayload:j,percentReduction:(100*(1-compressed.length/raw.length)).toFixed(2)})
const {bytes,signature}=await unpackWorld(compressed)
assert.ok(Buffer.from(bytes).equals(plain),'Geometry must match before shipping')
assert.ok(Buffer.from(signature).equals(raw.subarray(-8)),'Contact signature must match')
const feed=await openWorld(compressed,boundaries)
let cursor=0
for(const [count]of feed.meta.blocks){
 const part=feed.block(count)
 assert.ok(Buffer.from(part.buffer,part.byteOffset,part.byteLength).equals(plain.subarray(off+cursor,off+cursor+part.byteLength)),'Per-block decode differs')
 cursor+=part.byteLength
}
assert.equal(off+cursor,plain.length)
assert.deepEqual(feed.signature,new Uint8Array(signature))
feed.finish()
console.log('Verified all '+feed.meta.blocks.length+' blocks. Triangle scratch bytes '+feed.bufferSize+' (was '+cursor+')')
if(!fs.existsSync(out)||!compressed.equals(fs.readFileSync(out))){
 fs.writeFileSync(out+'.tmp',compressed)
 fs.renameSync(out+'.tmp',out)
}
