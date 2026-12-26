// SGF1 wraps the original 119 light volumes and occlusion atlases. The pixel
// predictor and byte shuffling are reversible. The gzip shell stays native.
// Work in strips so there is no second, volume-sized allocation at runtime.
export const fieldMagic=0x31464753
export const uvStrip=262144
export const rowsPerStrip=128
export function predict(left,above,diagonal){
 // Median edge detector. Each plane uses zero outside the current strip.
 return diagonal>=Math.max(left,above)?Math.min(left,above):
  diagonal<=Math.min(left,above)?Math.max(left,above):left+above-diagonal
}
export function layout(bytes,contact){
 const b=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const get=i=>b.getUint32(i*4,true)
 const width=get(contact?3:0),height=contact?width:get(1)
 const layers=get(contact?4:2),vertices=contact?get(5):0
 const channels=contact?1:2,header=contact?24:12
 const offset=header+4*vertices
 if(!width||width>4096||!height||height>4096||!layers||layers>256||
   (contact&&get(0)!==11901)||offset+width*height*channels*layers!==bytes.length)throw Error('Unexpected light field layout')
 return {width,height,layers,vertices,channels,header,offset}
}
export async function unpackField(buffer,contact,pause){
 if(new DataView(buffer).getUint32(0,true)!==fieldMagic)throw Error('Unexpected light field version')
 const bytes=new Uint8Array(buffer,4)
 const {width,vertices,channels,header,offset}=layout(bytes,contact)
 const step=width*rowsPerStrip*channels
 const tmp=new Uint8Array(Math.max(vertices?uvStrip*4:0,step))
 let time=performance.now()
 // Interleave low and high bytes of the two independent 16-bit coordinates.
 for(let i=0;i<vertices;i+=uvStrip){
  const n=Math.min(uvStrip,vertices-i),base=header+4*i
  tmp.set(bytes.subarray(base,base+4*n))
  for(let k=0,j=base;k<n;k++){
   bytes[j++]=tmp[k]
   bytes[j++]=tmp[k+n]
   bytes[j++]=tmp[k+2*n]
   bytes[j++]=tmp[k+3*n]
  }
  if(pause&&performance.now()-time>12){await pause();time=performance.now()}
 }
 for(let base=offset;base<bytes.length;base+=step){
  const n=Math.min(step,bytes.length-base)/channels
  tmp.set(bytes.subarray(base,base+n*channels))
  for(let c=0;c<channels;c++){
   const start=c*n
   for(let row=0;row<n;row+=width){
    let left=0,diagonal=0
    for(let i=row+start,end=i+width,j=base+c+row*channels;i<end;i++,j+=channels){
     const above=row?tmp[i-width]:0
     left=(predict(left,above,diagonal)+tmp[i])&255
     diagonal=above
     tmp[i]=left
     bytes[j]=left
    }
   }
  }
  if(pause&&performance.now()-time>12){await pause();time=performance.now()}
 }
 return bytes
}
