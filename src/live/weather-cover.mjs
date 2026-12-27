import {T} from '../vendor/district117.mjs'
// The baked daylight volume encodes indirect visibility. A bright walkway
// beneath an upper gallery can be fully sheltered despite a lot of daylight.
// Rasterise the top surface of each selected triangle in the existing
// camera index. One byte per 25 cm cell, 12.5 cm in height; no extra download.
const left=-255,bottom=-149,width=1536,height=1920,density=4
const {min,max,ceil,floor,abs}=Math
function bytes(data,w,h){
 const texture=new T.DataTexture(data,w,h,T.RedFormat,T.UnsignedByteType)
 texture.magFilter=texture.minFilter=T.NearestFilter;texture.needsUpdate=true
 return texture
}
export const coverField={value:bytes(new Uint8Array(1),1,1)}
export const snowCover={value:0},skyTime={value:0},breeze={value:0}
export function rainCover(){
 const pixels=new Uint8Array(width*height)
 function add(ax,ay,az,bx,by,bz,cx,cy,cz){
  if(max(az,bz,cz)<430)return
  const x=ax*.004-left*density-.5,y=ay*.004-bottom*density-.5
  const a=(bx-ax)*.004,b=(by-ay)*.004,c=(cx-ax)*.004,d=(cy-ay)*.004
  const det=a*d-b*c
  if(abs(det)<1.28)return
  const i0=max(0,ceil(x+min(0,a,c))),i1=min(width-1,floor(x+max(0,a,c)))
  const j0=max(0,ceil(y+min(0,b,d))),j1=min(height-1,floor(y+max(0,b,d)))
  const inv=1/det
  for(let j=j0;j<=j1;j++){
   const col=(j-y)*inv,row=j*width
   for(let i=i0;i<=i1;i++){
    const m=(i-x)*inv,r=m*d-col*c,s=a*col-b*m
    if(r>=-.00001&&s>=-.00001&&r+s<=1.00001){
     const h=floor((az+(bz-az)*r+(cz-az)*s)*.008+.5)
     if(h>pixels[row+i])pixels[row+i]=min(255,h)
    }
   }
  }
 }
 return {add,finish(){
  if(coverField.value)coverField.value.dispose()
  coverField.value=bytes(pixels,width,height)
 },sample:(x,y)=>read(pixels,x,y)}
}
function read(pixels,x,y){
 const i=floor((x-left)*density),j=floor((y-bottom)*density)
 return i<0||i>=width||j<0||j>=height?0:(pixels[j*width+i]||0)*.125
}
export const roofAt=(x,y)=>read(coverField.value.image.data,x,y)
export const coverGLSL=`
 uniform highp sampler2D highCover;
 float topSurface(vec3 point){
  vec2 p=(vec2(point.x,-point.z)-vec2(${left.toFixed(1)},${bottom.toFixed(1)}))*${density.toFixed(1)};
  vec2 uv=p/vec2(${width.toFixed(1)},${height.toFixed(1)});
  if(min(uv.x,uv.y)<0.||max(uv.x,uv.y)>=1.)return -8.;
  return texture(highCover,uv).r*(255.*.125);
 }
`
