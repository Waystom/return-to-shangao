// SGV2. Coordinates are signed 32-bit millimetres. Within each Blender
// block a corner either cites a recent unique vertex, or extends the ring.
// Position equality is exact. Normals, UVs, materials and face order are
// deliberately reconstructed per-corner, as in the original export.
export const cornerMagic=0x32564753
export const streamCount=5
const fail=()=>{throw Error('校园模型与当前版本不符，请刷新重试。')}
export function cornerStream(bytes,expected,restore=false){
 const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 if(bytes.length<52||data.getUint32(0,true)!==cornerMagic)fail()
 const length=data.getUint32(12,true),header=(length+7)&~3
 const size=data.getUint32(8,true),count=data.getUint32(20,true)
 const start=52+count*4,end=start+data.getUint32(16,true)
 if(header<4||end>bytes.length||size<header||size>512*1024*1024||(size-header)%40||count>length/9)fail()
 const offsets=Array.from({length:6},(_,i)=>data.getUint32(24+4*i,true))
 if(expected&&(expected.length!==6||offsets.some((v,i)=>v!==expected[i])))fail()
 if(offsets[0]!==end||offsets[5]!==bytes.length||offsets.some((v,i)=>i&&v<offsets[i-1]))fail()
 let p=52
 // JSON never contains a literal NUL, so only verified numerical tokens
 // occupy these slots. Recreate the exact source for offline round-trip QA.
 const text=new TextDecoder().decode(bytes.subarray(start,end)).replace(/\0/g,()=>{
  if(p>=start)fail()
  const value=data.getFloat32(p,true);p+=4
  return String(value)
 })
 if(p!==start)fail()
 const meta=JSON.parse(text)
 let source
 if(restore){
  source=new Uint8Array(header)
  const raw=new TextEncoder().encode(text)
  if(raw.length!==length)fail()
  source.set(bytes.subarray(12,16))
  source.set(raw,4)
  source.set(bytes.subarray(48,48+header-length-4),4+length)
 }
 let max=0,total=0
 for(const [count] of meta.blocks){
  if(!Number.isSafeInteger(count)||count<0||count>2000000)fail()
  max=Math.max(max,count);total+=count
 }
 if(total*40+header!==size||total*3+offsets[0]!==offsets[1])fail()
 const ring=new Int32Array(256),pos=offsets.slice(),first=new Int32Array(3),last=new Int32Array(3)
 let index=0,scratch=new Int32Array(max*10)
 function shift(k){
  let j=pos[k],b=bytes[j++],u=b&127
  if(b&128){
   b=bytes[j++];u|=(b&127)<<7
   if(b&128){
    b=bytes[j++];u|=(b&127)<<14
    if(b&128){
     b=bytes[j++];u|=(b&127)<<21
     if(b&128){
      b=bytes[j++]
      if(b>15)fail()
      u|=b<<28
     }
    }
   }
  }
  pos[k]=j
  return (u>>>1)^-(u&1)
 }
 function block(count){
  if(index>=meta.blocks.length||meta.blocks[index++][0]!==count||!scratch)fail()
  let corner=pos[0],unique=0,material=0
  last.fill(0);first.fill(0)
  for(let base=0,stop=10*count;base<stop;base+=10){
   let leading=true
   for(let slot=base;slot<base+9;slot+=3){
    const k=bytes[corner++]
    if(k){
     if(k>unique)fail()
     const src=ring[(unique-k)&255]
     scratch[slot]=scratch[src];scratch[slot+1]=scratch[src+1];scratch[slot+2]=scratch[src+2]
    }else{
     const predictor=leading?first:last
     for(let axis=0;axis<3;axis++){
      const n=(predictor[axis]+shift(axis+1))|0
      if(leading)first[axis]=n
      scratch[slot+axis]=last[axis]=n
     }
     ring[unique++&255]=slot
     leading=false
    }
   }
   material=(material+shift(4))|0
   if(material<0||material>=meta.mats.length)fail()
   scratch[base+9]=material
  }
  pos[0]=corner
  for(let j=0;j<streamCount;j++)if(pos[j]>offsets[j+1])fail()
  return scratch.subarray(0,count*10)
 }
 function finish(){
  if(index!==meta.blocks.length||!scratch)fail()
  for(let j=0;j<streamCount;j++)if(pos[j]!==offsets[j+1])fail()
  scratch=null;bytes=null
 }
 return {meta,size,header,source,offsets,block,finish,signature:bytes.slice(4,12),bufferSize:scratch.byteLength}
}
