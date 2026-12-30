// Bake small first-view light textures and the complete corner attributes.
// High resolution fields reuse the existing lossless predictor, with the UV
// prefix removed. No second UV download, and no new vertex buffers in play.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,gzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {split} from './split-world.mjs'
import {unpackField,fieldMagic} from '../shared/fields.mjs'
import {starter,starterMagic,steps,starterHeader} from '../shared/starter.mjs'
const dir='docs/assets/',get=name=>gunzipSync(readFileSync(dir+name+'.bin'))
function save(name,raw){
 const wire=gzipSync(raw,{level:9})
 const back=gunzipSync(wire)
 assert.ok(back.equals(raw))
 writeFileSync(dir+name+'.bin',wire)
 console.log('Checked',name,wire.length,'bytes')
 return back.buffer.slice(back.byteOffset,back.byteOffset+back.byteLength)
}
const even=get('contact'),day=get('daylight4')
const [id,crc,size,res,layers,total]=new Uint32Array(even.buffer,even.byteOffset,6)
assert.equal(id,11901)
assert.equal(crc,split.source.readUInt32LE(0))
assert.equal(size,split.source.readUInt32LE(4))
const uv=new Uint32Array(even.buffer,even.byteOffset+24,total)
const count=split.blocks.reduce((v,[n])=>v+3*n,0)
assert.ok(!uv.subarray(count).some(Boolean),'Tree LODs have nonzero coordinates')
const shades=Buffer.alloc(count),charts=[]
for(let i=0;i<count;i++){
 const value=uv[i]
 if(value<64)shades[i]=value
 else{assert.ok(value>>>16);shades[i]=255;charts.push(value)}
}
const xy=Buffer.from(new Uint32Array(charts).buffer)
let tex=even.subarray(24+total*4),w=res
assert.equal(tex.length,w*w*layers)
for(const suffix of ['','2']){
 const src=get('contactp'+suffix)
 assert.equal(src.readUInt32LE(0),fieldMagic)
 assert.ok(src.subarray(8,16).equals(split.source))
 assert.equal(src.readUInt32LE(24),total)
 const header=Buffer.from(src.subarray(0,28))
 split.signature.copy(header,8)
 header.writeUInt32LE(0,24)
 const wire=Buffer.concat([header,src.subarray(28+total*4)])
 const bytes=await unpackField(save('shade125'+(suffix?'s':''),wire),true)
 const ref=suffix?get('contact2'):even
 assert.ok(ref.subarray(24+total*4).equals(bytes.subarray(24)),'Occlusion pixels changed')
}
while(w>256){
 const tmp=Buffer.alloc(tex.length/4)
 for(let row=0,k=0;row<tex.length;row+=2*w)for(let j=row;j<row+w;j+=2){
  tmp[k++]=(2+tex[j]+tex[j+1]+tex[j+w]+tex[j+w+1])>>2
 }
 tex=tmp;w>>=1
}
const [x,y,z]=new Uint32Array(day.buffer,day.byteOffset,3),n=x*y*z
assert.equal(day.length,n*2+12)
const values=Buffer.alloc(2*n)
for(let i=0;i<n;i++){
 values[i]=Math.round(day[12+i*2]*steps/255)
 values[n+i]=Math.round(Math.sqrt(day[13+i*2]/255)*steps)
}
const header=Buffer.alloc(starterHeader)
;[starterMagic,0,0,count,charts.length,w,layers,x,y,z,steps].forEach((v,i)=>header.writeUInt32LE(v,4*i))
split.signature.copy(header,4)
const raw=save('first125',Buffer.concat([header,xy,shades,tex,values]))
const result=starter(new Uint8Array(raw))
result.verify(split.signature)
const cursor={index:0}
let from=0
for(const [n,name,,,layer] of split.blocks){
 const values=result.corners(from,n*3,cursor)
 const ref=uv.subarray(from,from+n*3)
 if(!values||name&&layer!=='kit')assert.ok(!ref.some(Boolean))
 else assert.ok(Buffer.from(values.buffer).equals(Buffer.from(ref.buffer,ref.byteOffset,ref.byteLength)))
 from+=n*3
}
assert.equal(cursor.index,charts.length)
assert.ok(tex.equals(result.atlas()))
const {field}=result.daylight()
let error=0,peak=0
for(let i=0;i<field.length;i++){
 const d=Math.abs(field[i]-day[12+i])
 error+=d;peak=Math.max(d,peak)
}
assert.ok(peak<=11&&error/field.length<1)
console.log('Lossless contact coordinates',count,'corners. Preview light error', (error/field.length).toFixed(3),'/ 255')
