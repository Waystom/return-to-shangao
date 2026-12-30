// A tiny orthographic illustration of the current 3-D order, printed on
// the menu and keepsake. No other WebGL context, photo or network asset.
import {campusPlan} from '../grounds/form.mjs'
import {paintSchool} from '../grounds/materials.mjs'
import {blank,plated,foodColours} from '../grounds/lunchware.mjs'

const brushes=campusPlan()
paintSchool(brushes)
foodColours(brushes)
const colours=Object.fromEntries(Object.entries(brushes.colors).map(([name,[,hex]])=>[name,[0,2,4].map(i=>parseInt(hex.slice(i,i+2),16))]))
const {abs,cos,sin,hypot,min,max,floor,ceil}=Math

// The largest four canvases are ~4MB on a phone. Never cache meals for a
// different player or keep maps by their id.
const pictures=new Map()
export function lunchPicture(code,bites=0,width=654){
 const key=code+':'+bites+':'+width
 if(pictures.has(key))return pictures.get(key)
 const h=Math.round(width*.666)
 const canvas=document.createElement('canvas')
 canvas.width=width;canvas.height=h
 const ctx=canvas.getContext('2d'),im=ctx.createImageData(width,h),data=im.data
 const depth=new Float32Array(h*width).fill(-1000)
 const m=plated(blank(),code,false,bites),scale=width*1.94
 const a=.057,b=.885,cs=cos(a),sn=sin(a),vv=sin(b),av=cos(b)
 const p=m.points.map(([x,y,z],k)=>{
  const u=x*cs-y*sn,v=x*sn+y*cs
  return [u*scale+.5*width,h*.613-(v*vv+z*av)*scale,(z*vv-v*av)*scale,m.tint?.[k]??1]
 })
 for(const [i,j,k,tone] of m.faces){
  const [x,y,z,b1]=p[i],[xx,yy,zz,b2]=p[j],[xxx,yyy,zzz,b3]=p[k]
  const u=xx-x,v=yy-y,r=zz-z,U=xxx-x,V=yyy-y,R=zzz-z
  const nz=u*V-v*U
  if(abs(nz)<.025)continue
  const nx=v*R-V*r,ny=r*U-u*R,S=(nz<0?-1:1)/hypot(nx,ny,nz)
  const key=max(0,(-.469*nx-.559*ny+.689*nz)*S)
  const rim=max(0,(-.21*nx-.788*ny+.559*nz)*S)
  const burn=(.674+.389*key+.073*rim)
  const shine=11*max(0,(-.272*nx-.388*ny+.882*nz)*S)**15
  const rgb=colours[tone]
  let x0=max(0,floor(min(x,xx,xxx))),x1=min(width-1,ceil(max(x,xx,xxx)))
  const y0=max(0,floor(min(y,yy,yyy))),y1=min(h-1,ceil(max(y,yy,yyy)))
  const A=V/nz,B=-U/nz,C=-v/nz,D=u/nz
  for(let row=y0;row<=y1;row++){
   let a=A*(x0-x)+B*(row-y),b=C*(x0-x)+D*(row-y)
   for(let col=x0;col<=x1;col++,a+=A,b+=C){
    if(a<0||b<0||a+b>1)continue
    const idx=row*width+col,d=z+r*a+R*b
    if(d<=depth[idx])continue
    depth[idx]=d
    const s=idx*4
    const level=burn*Math.sqrt(b1+(b2-b1)*a+(b3-b1)*b)
    data[s]=rgb[0]*level+shine;data[s+1]=rgb[1]*level+shine;data[s+2]=rgb[2]*level+shine;data[s+3]=255
   }
  }
 }
 ctx.putImageData(im,0,0)
 if(pictures.size>=4)pictures.delete(pictures.keys().next().value)
 pictures.set(key,canvas)
 return canvas
}
