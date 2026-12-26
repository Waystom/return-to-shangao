// Lighting pyramids. Match the exact world extents and preserve every 0.5 m floor slice.
// Contact UVs (including corner-only shadows) are copied without modification.
import {gunzipSync,gzipSync} from 'node:zlib'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
const root='docs/assets/'
function half(src,width,height,depth,n){
 if(width%2||height%2||src.length!==width*height*depth*n)throw Error('Invalid lighting dimensions')
 const out=Buffer.allocUnsafe(src.length/4),stride=width*n
 let target=0
 for(let row=0;row<src.length;row+=stride*2)for(let a=row;a<row+stride;a+=n*2){
  for(let i=a;i<a+n;i++)out[target++]=(src[i]+src[i+n]+src[i+stride]+src[i+stride+n]+2)>>2
 }
 return out
}
function save(file,header,bytes){
 const raw=Buffer.concat([header,bytes])
 // Reuse verified streams for deterministic releases across Node/zlib versions.
 if(existsSync(root+file)){
  try{if(gunzipSync(readFileSync(root+file)).equals(raw))return}catch{}
 }
 writeFileSync(root+file,gzipSync(raw,{level:9}))
}
{
 const a=gunzipSync(readFileSync(root+'daylight.bin'))
 const [w,h,d]=new Uint32Array(a.buffer,a.byteOffset,3)
 const header=Buffer.from(a.subarray(0,12))
 let data=a.subarray(12)
 for(const scale of [2,4]){
  data=half(data,w*2/scale,h*2/scale,d,2)
  header.writeUInt32LE(w/scale,0);header.writeUInt32LE(h/scale,4)
  save('daylight'+scale+'.bin',header,data)
 }
}
{
 const a=gunzipSync(readFileSync(root+'contact.bin'))
 const [signature,,,w,layers,verts]=new Uint32Array(a.buffer,a.byteOffset,6)
 if(signature!==11901)throw Error('Unexpected contact format')
 const header=Buffer.from(a.subarray(0,24+verts*4))
 header.writeUInt32LE(w/2,12)
 save('contact2.bin',header,half(a.subarray(header.length),w,w,layers,1))
}
