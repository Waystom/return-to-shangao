import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {fieldMagic,layout,uvStrip,rowsPerStrip,predict,unpackField} from '../shared/fields.mjs'

function pack(src,contact){
 const {width,vertices,channels,header,offset}=layout(src,contact)
 const raw=Buffer.allocUnsafe(src.length+4)
 raw.writeUInt32LE(fieldMagic)
 const out=raw.subarray(4)
 src.copy(out,0,0,header)
 for(let i=0;i<vertices;i+=uvStrip){
  const n=Math.min(uvStrip,vertices-i),base=header+4*i
  for(let k=0,j=base;k<n;k++)for(let c=0;c<4;c++)out[base+k+c*n]=src[j++]
 }
 const step=width*rowsPerStrip*channels
 for(let base=offset;base<src.length;base+=step){
  const n=Math.min(step,src.length-base)/channels
  let dst=base
  for(let c=0;c<channels;c++){
   for(let row=0;row<n;row+=width){
    let left=0,diagonal=0
    for(let i=base+row*channels+c,end=i+width*channels;i<end;i+=channels){
     const above=row?src[i-width*channels]:0
     out[dst++]=src[i]-predict(left,above,diagonal)
     diagonal=above;left=src[i]
    }
   }
  }
  assert.equal(dst,base+n*channels)
 }
 return raw
}
const root='docs/assets/'
for(const [kind,suffixes] of [['daylight',['','2','4']],['contact',['','2']]])for(const suffix of suffixes){
 const name=kind+'p'+suffix+'.bin',contact=kind==='contact'
 const old=readFileSync(root+kind+suffix+'.bin')
 const original=gunzipSync(old)
 async function valid(blob){
  const decoded=gunzipSync(blob)
  const bytes=decoded.byteOffset===0&&decoded.buffer.byteLength===decoded.length?decoded.buffer:decoded.buffer.slice(decoded.byteOffset,decoded.byteOffset+decoded.byteLength)
  return original.equals(await unpackField(bytes,contact))
 }
 let wire
 if(existsSync(root+name)){
  const current=readFileSync(root+name)
  try{if(await valid(current))wire=current}catch{}
 }
 if(!wire){
  wire=gzipSync(pack(original,contact),{level:9})
  assert.ok(await valid(wire),'Lighting must match before shipping')
  writeFileSync(root+name,wire)
 }
 console.log('Verified',name,old.length,'→',wire.length,'bytes, identical after decode')
}
