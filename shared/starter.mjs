// SGI1 · first walk. Every corner on the buildings keeps its original
// contact coordinates. A chart takes 4 bytes on the side. A corner shade
// (by far the common case) fits in a byte. There is no polygon remapping
// when the high resolution maps arrive. The leading field still contains
// all 48 floor slices so upstairs lamps do not leak through the slab.
export const starterMagic=0x31494753
export const starterHeader=44
export const steps=23
const bad=()=>{throw Error('首屏光照数据不完整。')}
export function starter(bytes){
 if(bytes.byteLength<starterHeader||bytes.byteOffset%4)bad()
 const [magic,crc,size,count,charts,w,layers,dx,dy,dz,q]=new Uint32Array(bytes.buffer,bytes.byteOffset,11)
 const uvStart=starterHeader,shadeStart=uvStart+4*charts
 const atlasStart=shadeStart+count,lightStart=atlasStart+w*w*layers,n=dx*dy*dz
 if(magic!==starterMagic||!size||!count||charts>count||count>30000000||w<1||w>1024||!layers||layers>8||
    n<1||n>8000000||dx>512||dy>512||dz>128||q!==steps||lightStart+2*n!==bytes.length)bad()
 const coords=new Uint32Array(bytes.buffer,bytes.byteOffset+uvStart,charts)
 const shades=bytes.subarray(shadeStart,atlasStart)
 function corners(first,vertices,at){
  if(first<0||vertices<0||first+vertices>count)bad()
  let src=first,end=first+vertices,j=at.index
  while(src<end&&!shades[src])src++
  if(src===end)return null
  const uv=new Uint32Array(vertices)
  for(;src<end;src++){
   const value=shades[src]
   if(value<64)uv[src-first]=value
   else if(value===255&&j<charts)uv[src-first]=coords[j++]
   else bad()
  }
  at.index=j
  return new Uint16Array(uv.buffer)
 }
 function daylight(){
  const linear=new Uint8Array(q+1),quadratic=new Uint8Array(q+1)
  for(let i=0;i<=q;i++){
   linear[i]=Math.round(255*i/q)
   quadratic[i]=Math.round(255*(i/q)**2)
  }
  const field=new Uint8Array(n*2)
  for(let i=0,j=lightStart;i<n;i++,j++){
   const x=bytes[j],y=bytes[j+n]
   if(x>q||y>q)bad()
   field[i*2]=linear[x]
   field[i*2+1]=quadratic[y]
  }
  return {field,width:dx,height:dy,depth:dz}
 }
 function verify(signature){
  const dv=new DataView(signature.buffer,signature.byteOffset,signature.byteLength)
  if(signature.length!==8||dv.getUint32(0,true)!==crc||dv.getUint32(4,true)!==size)bad()
 }
 return {verify,corners,count,charts,daylight,atlas:()=>bytes.slice(atlasStart,lightStart),w,layers}
}
