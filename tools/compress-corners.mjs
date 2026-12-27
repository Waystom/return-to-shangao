import {cornerMagic} from '../src/corner-stream.mjs'
import {gzipSync} from 'node:zlib'

// Reset the dictionary for each mesh. Per-axis predictive integer deltas
// exploit Blender's repeated first fresh corners on the strips and quads.
// Within one mesh a reference can only name an earlier, identical position.
export function packCorners(raw,signature){
 const len=raw.readUInt32LE(0),off=(len+7)&~3
 const meta=JSON.parse(raw.subarray(4,4+len))
 const src=new Int32Array(raw.buffer,raw.byteOffset+off,(raw.length-off)/4)
 const count=src.length/10
 const links=Buffer.allocUnsafe(count*3)
 const pieces=[links,Buffer.allocUnsafe(count*15),Buffer.allocUnsafe(count*15),Buffer.allocUnsafe(count*15),Buffer.allocUnsafe(count*5)]
 const heads=new Uint32Array(5),ring=new Int32Array(256)
 const first=new Int32Array(3),last=new Int32Array(3)
 function write(k,delta){
  const data=pieces[k]
  let u=((delta<<1)^(delta>>31))>>>0,i=heads[k]
  while(u>127){data[i++]=128|(u&127);u>>>=7}
  data[i++]=u
  heads[k]=i
 }
 let j=0,emitted=0
 for(const [n] of meta.blocks){
  let used=0,material=0
  first.fill(0);last.fill(0)
  for(let end=j+n*10;j<end;j+=10){
   let leading=true
   for(let v=j;v<j+9;v+=3){
    let ref=0
    for(let k=used-1,lo=Math.max(0,used-96);k>=lo;k--){
     const q=ring[k&255]
     if(src[q]===src[v]&&src[q+1]===src[v+1]&&src[q+2]===src[v+2]){
      ref=used-k;break
     }
    }
    links[heads[0]++]=ref
    if(!ref){
     ring[used++&255]=v
     const predictor=leading?first:last
     for(let axis=0;axis<3;axis++){
      const value=src[v+axis]
      write(axis+1,(value-predictor[axis])|0)
      last[axis]=value
      if(leading)first[axis]=value
     }
     leading=false
     emitted++
    }
   }
   const m=src[j+9]
   write(4,m-material);material=m
  }
 }
 if(j!==src.length||heads[0]!==count*3)throw Error('Mesh boundaries do not match the source')
 // Blender's JSON spells many matrix components as long decimal strings.
 // Move only tokens *proved* equal to the exact Float32 spelling. Other
 // numbers, text, punctuation, UTF-8 and padding keep their original bytes.
 const numbers=[]
 const words=raw.subarray(4,4+len).toString('utf8')
 if(words.includes('\0'))throw Error('Unexpected zero byte in JSON')
 const template=Buffer.from(words.replace(/-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g,s=>{
  if(s.length>=9&&String(Math.fround(Number(s)))===s){
   numbers.push(Number(s));return '\0'
  }
  return s
 }))
 const head=Buffer.alloc(52+4*numbers.length+template.length)
 head.writeUInt32LE(cornerMagic)
 head.set(signature,4);head.writeUInt32LE(len,12)
 head.writeUInt32LE(template.length,16);head.writeUInt32LE(numbers.length,20)
 raw.copy(head,48,4+len,off)
 for(let k=0;k<numbers.length;k++)head.writeFloatLE(numbers[k],52+k*4)
 head.set(template,52+numbers.length*4)
 const boundaries=[head.length]
 for(let k=0;k<heads.length;k++)boundaries.push(boundaries[k]+heads[k])
 for(let k=0;k<boundaries.length;k++)head.writeUInt32LE(boundaries[k],24+k*4)
 const data=Buffer.concat([head,...pieces.map((v,k)=>v.subarray(0,heads[k]))])
 const compressed=gzipSync(data,{level:8})
 return {compressed,boundaries,emitted,size:data.length}
}
