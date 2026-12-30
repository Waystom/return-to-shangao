// One draw call per basketball. Generate the pebble grain and the four
// recessed channels in spherical coordinates. Share the maps across courts.
import {T} from '../vendor/district117.mjs'
import {radius} from '../../shared/shot.mjs'
import {seed} from '../grounds/form.mjs'
const {PI,sin,cos,atan,abs,max,min,round}=Math
let globe
function rubber(){
 const w=512,h=256
 const pigment=new Uint8Array(w*h*4)
 const grain=new Float32Array(w*h)
 const normals=new Uint8Array(w*h*4)
 const R=seed(9107)
 const channels=[],bar=[]
 for(let i=0;i<w;i++){
  const a=2*PI*(i+.5)/w
  channels.push(atan(.579+.376*cos(2*a)))
  bar.push(min(abs(cos(a)),abs(sin(a))))
 }
 for(let j=0;j<h;j++){
  const lat=PI*((j+.5)/h-.5)
  const t=cos(lat),row=round(116*(j+.5)/h)
  const cols=round(247*t)
  for(let i=0;i<w;i++){
   const n=j*w+i,k=n*4
   const d=min(t*bar[i],abs(abs(lat)-channels[i]))
   const line=max(0,min(1,(.026-d)/.009))
   const edge=max(0,min(1,(.045-d)/.022))
   const dot=sin(cols*(i+.5)/w*2*PI+PI*(row%2))*.38+cos(116*(j+.5)/h*2*PI)*.46
   const relief=dot+R(-.36,.35)
   const v=(1+.113*relief)*(.933+.067*sin((i+j*.4)*.117)*cos(j*.098))
   const ink=.901*line+.099*edge
   pigment[k]=round(220*v*(1-ink)+ink*29)
   pigment[k+1]=round(92*v*(1-ink)+ink*24)
   pigment[k+2]=round(31*v*(1-ink)+ink*21)
   pigment[k+3]=255
   grain[n]=relief*(1-edge)*.24-.57*ink-.27*edge
  }
 }
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  const k=(j*w+i)*4
  normals[k]=128+75*(grain[j*w+(i+w-1)%w]-grain[j*w+(i+1)%w])
  normals[k+1]=128+75*(grain[max(0,j-1)*w+i]-grain[min(h-1,j+1)*w+i])
  normals[k+2]=255;normals[k+3]=255
 }
 function tex(src,color=false){
  const map=new T.DataTexture(src,w,h)
  map.wrapS=T.RepeatWrapping;map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter;map.generateMipmaps=true
  if(color)map.colorSpace=T.SRGBColorSpace
  map.needsUpdate=true
  return map
 }
 const map=tex(pigment,true),normalMap=tex(normals)
 const material=intensity=>new T.MeshStandardMaterial({
  map,normalMap,roughness:.74,emissiveMap:map,emissive:0xffefe1,emissiveIntensity:intensity
 })
 return {skin:new T.SphereGeometry(radius,48,32),inside:material(.51),outside:material(.126)}
}
export function basketball(){
 globe??=rubber()
 const mesh=new T.Mesh(globe.skin,globe.outside)
 mesh.name='篮球 · 压纹球皮'
 mesh.indoor=flag=>{mesh.material=flag?globe.inside:globe.outside}
 return mesh
}
