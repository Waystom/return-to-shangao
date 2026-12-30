// The original 4096 atlas is the source of truth. WebP here is a lossless
// storage format for two GPU levels. No encoder is shipped to the browser.
import {PNG} from 'pngjs'
import encode,{init as initEncoder} from '@jsquash/webp/encode.js'
import decode,{init as initDecoder} from '@jsquash/webp/decode.js'
import {simd} from 'wasm-feature-detect'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
const root='docs/assets/'
const wasm=path=>new WebAssembly.Module(readFileSync(new URL(import.meta.resolve('@jsquash/webp/codec/'+path+'.wasm'))))
await initDecoder(wasm('dec/webp_dec'))
let encoderReady=false

function half({width:w,height:h,data}){
 assert.ok(w%2===0&&h%2===0)
 const out=Buffer.allocUnsafe(data.length/4)
 // Average in linear light, like an sRGB mip chain. This atlas is opaque.
 const linear=Array.from({length:256},(_,v)=>v<=10?v/3294.6:((v/255+.055)/1.055)**2.4)
 const byte=x=>Math.round((x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055)*255)
 for(let i=0,j=0;i<data.length;i+=8*w)for(let k=i;k<i+4*w;k+=8){
  for(let l=k;l<k+3;l++)out[j++]=byte((linear[data[l]]+linear[data[l+4]]+linear[data[l+4*w]]+linear[data[l+4*w+4]])*.25)
  out[j++]=255
 }
 return {data:out,width:w/2,height:h/2}
}
async function save(name,img){
 const valid=async bytes=>{
  const back=await decode(bytes)
  return back.width===img.width&&back.height===img.height&&Buffer.from(back.data.buffer,back.data.byteOffset,back.data.byteLength).equals(img.data)
 }
 let bytes
 if(existsSync(root+name)){
  const current=readFileSync(root+name)
  try{if(await valid(current))bytes=current}catch{}
 }
 if(!bytes){
  if(!encoderReady){
   await initEncoder(wasm('enc/webp_enc'+(await simd()?'_simd':'')))
   encoderReady=true
  }
  bytes=Buffer.from(await encode(img,{lossless:1,quality:100,method:6,exact:1}))
  assert.ok(await valid(bytes),'Print atlas must be pixel-exact')
  writeFileSync(root+name,bytes)
 }
 console.log('Verified RGBA',img.width+' × '+img.height,name,bytes.length,'bytes')
}
const full=PNG.sync.read(readFileSync(root+'paper.png'))
assert.equal(full.width,4096)
assert.equal(full.height,4096)
for(let i=3;i<full.data.length;i+=4)if(full.data[i]!==255)throw Error('Mip generator requires opaque ink')
await save('paper.webp',full)
const smooth=half(full)
await save('paper2.webp',smooth)
// The first mip is replaced in place once the selected lossless level arrives.
if(!encoderReady)await initEncoder(wasm('enc/webp_enc'+(await simd()?'_simd':'')))
const first=half(smooth)
const out=Buffer.from(await encode(first,{quality:87,method:6,use_sharp_yuv:1}))
const check=await decode(out)
assert.ok(check.width===1024&&check.height===1024)
let error=0
for(let i=0;i<first.data.length;i++)error+=Math.abs(first.data[i]-check.data[i])
assert.ok(error/first.data.length<7,'Initial print atlas drifted')
writeFileSync(root+'ink125.webp',out)
console.log('First labels',out.length,'bytes, average pixel error',(error/first.data.length).toFixed(2))
