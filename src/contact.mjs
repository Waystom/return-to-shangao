import {T} from './vendor/district117.mjs'
import {getAsset} from './assets.mjs'
import {readField} from './field-reader.mjs'

// A monochrome atlas for small-scale occlusion, with separate UVs per
// triangle. Corners which have no chart carry a six-bit shade instead.
// Each layer is 4096 pixels on a side. The coarser field works on its own.
const texture=(data,n,size)=>{
 const result=new T.DataArrayTexture(data,size,size,n)
 result.format=T.RedFormat;result.type=T.UnsignedByteType
 result.generateMipmaps=size>1
 result.minFilter=size>1?T.LinearMipmapLinearFilter:T.LinearFilter
 result.magFilter=T.LinearFilter;result.unpackAlignment=1
 result.needsUpdate=true;return result
}
const off=()=>{}
export const contactSettings={
 contactAtlas:{value:texture(new Uint8Array([0]),1,1)},
 contactLayers:{value:1},contactStrength:{value:0}
}
export async function loadContacts(file='contactp.bin'){
 try{
  const res=await getAsset('./assets/'+file)
  if(!res.ok)return off
  const field=await readField(res,true),buf=field.buffer
  const [signature,crc,len,w,layers,verts]=new Uint32Array(buf,field.byteOffset,6)
  if(signature!==11901||field.byteLength!==24+verts*4+layers*w*w||w>4096||!layers)throw Error('bad contact bundle')
  const pixels=field.subarray(24+verts*4)
  const uv=new Uint16Array(buf,field.byteOffset+24,verts*2)
  return (raw)=>{
   const data=new DataView(raw.buffer,raw.byteOffset+raw.length-8,8)
   if(data.getUint32(0,true)!==crc||data.getUint32(4,true)!==len)return off
   contactSettings.contactAtlas.value=texture(pixels.slice(),layers,w)
   contactSettings.contactLayers.value=layers
   contactSettings.contactStrength.value=.924
   return (geo,start,count)=>{
    const a=uv.subarray(start*6,(start+count)*6)
    if(a.length&&a.some(x=>x!==0))geo.setAttribute('surfaceShadow',new T.BufferAttribute(a.slice(),2,false))
   }
  }
 }catch(e){
  console.warn('接触阴影未载入，保留原有光照。',e)
  return off
 }
}
export function firstContacts(preview,signature){
 preview.verify(signature)
 contactSettings.contactAtlas.value.dispose()
 contactSettings.contactAtlas.value=texture(preview.atlas(),preview.layers,preview.w)
 contactSettings.contactLayers.value=preview.layers
 contactSettings.contactStrength.value=.924
 const cursor={index:0}
 const bind=(geo,start,count)=>{
  const uv=preview.corners(start*3,count*3,cursor)
  if(uv)geo.setAttribute('surfaceShadow',new T.BufferAttribute(uv,2,false))
 }
 bind.check=n=>{
  if(n*3!==preview.count||cursor.index!==preview.charts)throw Error('阴影与建筑版本不一致。')
 }
 return bind
}
export async function shadowTexture(file,signature){
 const response=await getAsset('./assets/'+file)
 if(!response.ok)throw Error('Missing '+file)
 const field=await readField(response,true)
 const [magic,crc,len,w,layers,verts]=new Uint32Array(field.buffer,field.byteOffset,6)
 const data=new DataView(signature.buffer,signature.byteOffset,8)
 if(magic!==11901||verts||data.getUint32(0,true)!==crc||data.getUint32(4,true)!==len||
   w>4096||!layers||layers!==contactSettings.contactLayers.value||field.byteLength!==24+w*w*layers)
   throw Error('接触阴影与建筑版本不一致。')
 return texture(field.subarray(24),layers,w)
}
export const contactHeader=`
 uniform highp sampler2DArray contactAtlas;
 uniform float contactStrength;
 varying vec3 shadowPatch;
 float getContact(){
   if(contactStrength<.001)return 1.;
   float shadow=shadowPatch.z<-.5?shadowPatch.x*.851:texture(contactAtlas,shadowPatch).r;
   return 1.-clamp(shadow*contactStrength,0.,.914);
 }
`
export const contactVertex=`
 attribute vec2 surfaceShadow;
 uniform float contactLayers;
 varying vec3 shadowPatch;
 void contactPoint(){
   vec2 p=surfaceShadow*(1./65535.);
   float d=p.y*contactLayers;
   shadowPatch=surfaceShadow.y<.5?vec3(surfaceShadow.x/63.,0.,-1.):vec3(p.x,fract(d),floor(d));
 }
`
