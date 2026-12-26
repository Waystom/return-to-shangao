import {T} from '../vendor/district117.mjs'

export const {PI,sin,cos,sqrt,min,max,abs,pow}=Math
export const TAU=2*PI
export const V=(x,y,z)=>new T.Vector3(x,y,z)
export const clamp=(n,a=0,b=1)=>max(a,min(n,b))
export const smooth=(n,a=0,b=1)=>{let t=clamp((n-a)/(b-a));return t*t*(3-2*t)}
const palette=new Map()
export function color(c){
 if(typeof c!=='number')return c
 let a=palette.get(c)
 if(!a){a=new T.Color(c).toArray();palette.set(c,a)}
 return a
}
export function mix(c,d,t){
 const a=color(c),b=color(d)
 return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]
}
export function shade(c,k){
 let a=color(c);return [a[0]*k,a[1]*k,a[2]*k]
}
const blend=(a,b,c,d,t)=>b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
export function sample(path,t){
 const j=clamp(t)*(path.length-1),i=min(path.length-2,j|0)
 const a=path[max(0,i-1)],b=path[i],c=path[i+1],d=path[min(path.length-1,i+2)]
 return b.map((v,k)=>blend(a[k],v,c[k],d[k],j-i))
}
// All parts share one indexed vertex-coloured skin. Body coordinates in mm,
// local y is up, -z faces the camera. No external meshes or texture maps.
export function builder(low=false){
 const pos=[],col=[],idx=[],bones=[],mass=[]
 const out={joint:0,low,shiftY:0}
 function grid(n,m,at,paint,wrap=false,reverse=false){
  const start=pos.length/3,w=wrap?n:n+1
  const fixed=typeof paint==='function'?null:color(paint)
  const bone=out.joint
  for(let j=0;j<=m;j++){
   const v=j/m
   for(let i=0;i<w;i++){
    const u=i/n
    const [x,y,z]=at(u,v,i,j)
    pos.push(x,y+out.shiftY,z)
    const c=fixed||color(paint(u,v,x,y,z))
    col.push(c[0],c[1],c[2])
    const b=typeof bone==='function'?bone(x,y,z,u,v):bone
    if(Array.isArray(b)){
     bones.push(b[0],b[1],0,0)
     const r=clamp(b[2])
     mass.push(1-r,r,0,0)
    }else{bones.push(b,0,0,0);mass.push(1,0,0,0)}
    if(j===m||(!wrap&&i===n))continue
    const p=start+j*w+i,q=start+j*w+(i+1)%w
    if(reverse)idx.push(p,q,p+w,q,q+w,p+w)
    else idx.push(p,p+w,q,q,p+w,q+w)
   }
  }
 }
 function ell(c,x,y,z,rx,ry,rz,n=12,m=7,angle=0){
  const cs=cos(angle),sn=sin(angle)
  grid(n,m,(u,v)=>{
   const t=TAU*u,p=PI*(v-.5),a=rx*sin(t)*cos(p),b=ry*sin(p)
   return [x+cs*a-sn*b,y+cs*b+sn*a,z-rz*cos(t)*cos(p)]
  },c,true)
 }
 // A loft section is [y, x radius, z radius, z offset, x offset, optional squareness].
 function loft(c,rows,n=20,steps=1){
  let row
  grid(n,steps*(rows.length-1),(u,v,i,j)=>{
   if(!i)row=steps===1?rows[j]:sample(rows,v)
   const [y,rx,rz,z=0,x=0,p=1]=row
   let a=sin(u*TAU),b=cos(u*TAU)
   if(p!==1){a=Math.sign(a)*pow(abs(a),p);b=Math.sign(b)*pow(abs(b),p)}
   return [x+rx*a,y,z-rz*b]
  },c,true)
 }
 // Transport a tangent frame along a curved seam, a lock of hair or a finger.
 // Path rows contain [x,y,z,half width,optional half depth].
 function sweep(c,path,n=6,steps=1,normal=[0,0,-1]){
  let a,b,w,h,x,y,z
  const path5=path.map(([x,y,z,w,h=w])=>[x,y,z,w,h])
  const m=(path.length-1)*steps,P=steps===1?path5:Array.from({length:m+1},(_,j)=>sample(path5,j/m))
  let seed=V(...normal).normalize()
  grid(n,m,(u,v,i,j)=>{
   if(!i){
    const p=P[max(0,j-1)],q=P[min(m,j+1)]
    const t=V(q[0]-p[0],q[1]-p[1],q[2]-p[2]).normalize()
    if(abs(seed.dot(t))>.995)seed=abs(t.x)<.5?V(1,0,0):V(0,1,0)
    a=seed.clone().cross(t).normalize()
    b=seed=t.clone().cross(a).normalize()
    ;[x,y,z,w,h=w]=P[j]
   }
   const l=w*sin(u*TAU),s=h*cos(u*TAU)
   return [x+l*a.x+s*b.x,y+l*a.y+s*b.y,z+l*a.z+s*b.z]
  },c,true)
 }
 function finish(){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(bones,4))
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(mass,4))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
 }
 return Object.assign(out,{grid,ell,loft,sweep,finish})
}
