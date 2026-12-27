import * as T from 'three'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {unpackWorld} from '../src/world-codec.mjs'
import {unpackField} from '../shared/fields.mjs'
import {flatNormals} from '../src/blocks.mjs'

export async function campusBatches(callback,loadLight='contactp.bin'){
 const {bytes}=await unpackWorld(readFileSync('docs/assets/world124.bin'))
 const len=new DataView(bytes).getUint32(0,true)
 const meta=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,len)))
 const data=new Int32Array(bytes,(len+7)&~3)
 const field=loadLight&&await unpackField(Uint8Array.from(gunzipSync(readFileSync('docs/assets/'+loadLight))).buffer,true)
 const ao=field&&new Uint16Array(field.buffer,field.byteOffset+24,new DataView(field.buffer,field.byteOffset).getUint32(20,true)*2)
 const mats=meta.mats.map((m,i)=>[...m.slice(0,3).map(c=>Math.floor(c*255)),m[3],meta.ink?.[i]])
 let accumulated=0
 for(const [n,k,skip,id,layer] of meta.blocks){
  const start=accumulated
  accumulated+=n
  if(!(layer==='kit'||(!k&&id>=49&&!layer)))continue
  const p=new Float32Array(n*9),c=new Uint8Array(n*9),a=new Uint8Array(n*3)
  for(let i=0,j=10*start;i<n;i++,j+=10){
   const col=mats[data[j+9]],t=col[4]
   for(let v=0;v<3;v++){
    const e=j+3*v,f=9*i+3*v
    p[f]=data[e]/1000;p[f+1]=data[e+2]/1000;p[f+2]=-data[e+1]/1000
    a[3*i+v]=col[3]
    c[f]=t?t[1+2*v]:col[0];c[f+1]=t?t[2+2*v]:col[1];c[f+2]=t?t[0]:col[2]
   }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('normal',new T.BufferAttribute(flatNormals(p),3,true))
  g.setAttribute('kind',new T.BufferAttribute(a,1))
  g.setAttribute('color',new T.BufferAttribute(c,3,true))
  const u=ao&&ao.subarray(start*6,(start+n)*6)
  if(u&&u.some(x=>x!==0))g.setAttribute('surfaceShadow',new T.BufferAttribute(u,2,false))
  callback(g,{id,layer,n,name:meta.names[id]||k})
 }
}
