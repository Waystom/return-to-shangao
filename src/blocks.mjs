import {cornerMagic,cornerStream} from './corner-stream.mjs'
// The 121 representation encodes ten independent streams of deltas. Keep a cursor for each,
// then decode just the next Blender mesh into one reusable working buffer.
// The encoder embeds the verified column boundaries in the client bundle.
export async function openWorld(raw,positions){
 const unzipped=new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip')))
 let file=new Uint8Array(await unzipped.arrayBuffer())
 const head=new DataView(file.buffer)
 if(head.getUint32(0,true)===cornerMagic)return cornerStream(file,positions)
 const fail=()=>{throw Error('校园模型分块与资源清单不一致')}
 if(head.getUint32(0,true)!==0x31444753||positions.length!==11)fail()
 const len=head.getUint32(12,true)
 if(positions[0]!==12+((len+7)&~3)||positions[10]!==file.length)fail()
 const meta=JSON.parse(new TextDecoder().decode(file.subarray(16,16+len)))
 const starts=positions.slice(),last=new Int32Array(10)
 let maximum=0,total=0
 for(const [count] of meta.blocks){
  if(!Number.isSafeInteger(count)||count<0)fail()
  maximum=Math.max(maximum,count)
  total+=count
 }
 if(40*total+positions[0]-12!==head.getUint32(8,true)||maximum>2000000)fail()
 const signature=file.slice(4,12)
 let scratch=new Int32Array(10*maximum),blockIndex=0
 function block(count){
  if(meta.blocks[blockIndex++]?.[0]!==count)fail()
  const stop=count*10
  for(let c=0;c<10;c++){
   let v=last[c],j=starts[c]
   for(let i=c;i<stop;i+=10){
    let u=file[j++]
    if(u&128){
     let b=file[j++]
     u=(u&127)|((b&127)<<7)
     if(b&128){
      b=file[j++];u|=(b&127)<<14
      if(b&128){
       b=file[j++];u|=(b&127)<<21
       if(b&128){b=file[j++];if(b>15)fail();u|=b<<28}
      }
     }
    }
    v=(v+((u>>>1)^-(u&1)))|0
    scratch[i]=v
   }
   if(j>positions[c+1])fail()
   starts[c]=j;last[c]=v
  }
  return scratch.subarray(0,stop)
 }
 function finish(){
  if(blockIndex!==meta.blocks.length)fail()
  for(let i=0;i<10;i++)if(starts[i]!==positions[i+1])fail()
  file=null;scratch=null
 }
 return {meta,block,signature,finish,bufferSize:scratch.byteLength}
}

// Unindexed flat triangles. Match the two Float32 rounding steps of
// computeVertexNormals() before quantizing each component on the CPU.
export function flatNormals(p){
 const a=new Int8Array(p.length),round=Math.round,f=Math.fround
 for(let i=0;i<p.length;i+=9){
  const x=p[i+6]-p[i+3],y=p[i+7]-p[i+4],z=p[i+8]-p[i+5]
  const u=p[i]-p[i+3],v=p[i+1]-p[i+4],w=p[i+2]-p[i+5]
  const nx=f(y*w-z*v),ny=f(z*u-x*w),nz=f(x*v-y*u)
  const k=1/(Math.sqrt(nx*nx+ny*ny+nz*nz)||1)
  a[i]=a[i+3]=a[i+6]=round(f(nx*k)*127)
  a[i+1]=a[i+4]=a[i+7]=round(f(ny*k)*127)
  a[i+2]=a[i+5]=a[i+8]=round(f(nz*k)*127)
 }
 return a
}
