// Same metre-space geometry for the walk and for Blender. +X east, +Y north,
// +Z up. Box/plate elevations are on the lower surface, not the centre.
// Primitives keep their points welded within the part. The renderer expands
// them only where the normal or the painted material differs.
import {T} from '../vendor/district117.mjs'
export const {abs,sqrt,hypot,sin,cos,atan2,min,max,ceil,floor,round,PI:pi}=Math
export const tau=pi*2
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const mul=(v,s)=>[v[0]*s,v[1]*s,v[2]*s]
export const axis=(p,q,t)=>add(p,mul(q,t))
const normal=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=v=>mul(v,1/(hypot(...v)||1))
export const mix=(a,b,t)=>axis(a,sub(b,a),t)
export function seed(n=17){
 return (lo=0,hi=1)=>{
  n=(Math.imul(n,1664525)+1013904223)>>>0
  return lo+(hi-lo)*(n/4294967296)
 }
}
export function transform(p,[x,y,z,a=0,sx=1,sy=1,sz=1]){
 const u=p[0]*sx,v=p[1]*sy
 return [x+u*cos(a)-v*sin(a),y+v*cos(a)+u*sin(a),z+p[2]*sz]
}
export const identity=()=>[0,0,0,0,1,1,1]
const cube=[[0,3,2,1],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]]
export class Piece{
 constructor(place,name,options){
  this.place=place
  this.name=name
  this.options=options
  this.points=[]
  this.faces=[]
  this.copies=[]
 }
 put(x=0,y=0,z=0,a=0,sx=1,sy=1,sz=1){
  this.copies.push([x,y,z,a,sx,sy,sz])
  return this
 }
 poly(points,panels,paint){
  const off=this.points.length
  for(const p of points)this.points.push(p)
  for(const face of panels){
   // Consistent, fixed diagonal for the two engines. Concave outlines
   // enter here already triangulated.
   for(let j=1;j<face.length-1;j++)this.faces.push([off+face[0],off+face[j],off+face[j+1],paint])
  }
  return this
 }
 tri(p,q,r,k){return this.poly([p,q,r],[[0,1,2]],k)}
 quad(p,q,r,s,k){return this.poly([p,q,r,s],[[0,1,2,3]],k)}
 // Local frame vectors represent full breadth, depth and height.
 frame(p,u,v,w,k){
  const pts=[]
  for(const z of [-.5,.5]){
   const centre=axis(p,w,z)
   for(const [x,y] of [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]])pts.push(axis(axis(centre,u,x),v,y))
  }
  return this.poly(pts,cube,k)
 }
 box(x,y,z,w,d,h,k,a=0){
  return this.frame([x,y,z+h/2],[w*cos(a),w*sin(a),0],[-d*sin(a),d*cos(a),0],[0,0,h],k)
 }
 beam(p,q,w,d,k,angle=0){
  const v=sub(q,p),n=unit(v),u=unit(normal(abs(n[2])>.999?[0,1,0]:[0,0,1],n))
  const t=normal(n,u),a=add(mul(u,cos(angle)),mul(t,sin(angle)))
  return this.frame(mix(p,q,.5),mul(a,w),mul(normal(n,a),d),v,k)
 }
 loft(rings,k,caps=true){
  const n=rings[0].length,idx=this.points.length
  for(let j=0;j<rings.length;j++){
   const ring=rings[j],a=idx+n*j
   for(let i=0;i<n;i++){
    this.points.push(ring[i])
    const b=a+i,c=a+(i+1)%n
    if(j)this.faces.push([b-n,c-n,c,k],[b-n,c,b,k])
   }
  }
  if(caps){
   const h=this.points.length-n
   for(let i=1;i<n-1;i++)this.faces.push([idx,idx+i+1,idx+i,k],[h,h+i,h+i+1,k])
  }
  return this
 }
 pipe(p,q,r,k,sides=9,endRadius=r,closed=true){
  const n=unit(sub(q,p)),u=unit(normal(abs(n[2])>.999?[0,1,0]:[0,0,1],n)),v=normal(n,u)
  const ring=(p,d)=>Array.from({length:sides},(_,j)=>{
   const a=tau*j/sides
   return axis(axis(p,u,d*cos(a)),v,d*sin(a))
  })
  return this.loft([ring(p,r),ring(q,endRadius)],k,closed)
 }
 post(x,y,z,h,r,k,n=9,r2=r){return this.pipe([x,y,z],[x,y,z+h],r,k,n,r2)}
 lathe(x,y,z,section,k,n=12,cap=true,sx=1,sy=1){
  return this.loft(section.map(([h,r])=>Array.from({length:n},(_,i)=>[x+sx*r*cos(tau*i/n),y+sy*r*sin(tau*i/n),z+h])),k,cap)
 }
 soft(x,y,z,w,d,h,r,k,count=3){
  const radius=min(w*.5,d*.5,r),lo=[],hi=[]
  for(let i=0;i<4;i++)for(let j=0;j<=count;j++){
   const a=(i+j/count)*pi*.5
   const u=x+(i===0||i===3?1:-1)*(w*.5-radius)+cos(a)*radius
   const v=y+(i<2?1:-1)*(d*.5-radius)+sin(a)*radius
   if(j===0&&i&&hypot(lo.at(-1)[0]-u,lo.at(-1)[1]-v)<1e-7)continue
   lo.push([u,v,z]);hi.push([u,v,z+h])
  }
  if(hypot(lo.at(-1)[0]-lo[0][0],lo.at(-1)[1]-lo[0][1])<1e-7){lo.pop();hi.pop()}
  return this.loft([lo,hi],k)
 }
 // Polygon face drawn in a local plane. Right × up points at the viewer.
 extrude(p,right,up,outline,k,depth=0,holes=[]){
  const pts=outline.map(([a,b])=>new T.Vector2(a,b))
  const cuts=holes.map(h=>h.map(([a,b])=>new T.Vector2(a,b)))
  const linked=T.ShapeUtils.triangulateShape(pts,cuts)
  const points=[pts,...cuts].flat()
  // When two interior outlines align exactly (for example in the digit
  // eight), the hole bridge can yield a zero-area connector triangle.
  const triangles=linked.filter(([a,b,c])=>{
   const i=points[a],j=points[b],q=points[c]
   return abs((i.x-q.x)*(j.y-q.y)-(i.y-q.y)*(j.x-q.x))>1e-13
  })
  const front=points.map(({x,y})=>axis(axis(p,right,x),up,y))
  if(!depth)return this.poly(front,triangles,k)
  const back=mul(unit(normal(right,up)),-depth),n=front.length
  const panels=[...triangles,...triangles.map(([a,b,c])=>[n+c,n+b,n+a])]
  let h=0
  for(const row of [pts,...cuts]){
   const ccw=(h===0)!==T.ShapeUtils.isClockWise(row)
   for(let j=0;j<row.length;j++){
    const a=h+j,b=h+(j+1)%row.length
    panels.push(ccw?[b,a,n+a,n+b]:[a,b,n+b,n+a])
   }
   h+=row.length
  }
  return this.poly([...front,...front.map(v=>add(v,back))],panels,k)
 }
}
export function campusPlan(){
 const parts=[],barriers=[],colors={}
 return {parts,barriers,colors,
  paint(key,title,rgb,kind=0,roughness=.64,metal=0,glow=0){
   if(Object.hasOwn(colors,key))throw Error('Repeated paint '+key)
   colors[key]=[title,rgb,kind,roughness,metal,glow]
  },
  part(area,name,settings={}){
   const part=new Piece(area,name,settings)
   parts.push(part)
   return part
  },
  line(x,y,X,Y,level=0){barriers.push([x,y,X,Y,level])},
  obstacle(x,y,r,level=0){
   this.line(x-r,y,x+r,y,level);this.line(x,y-r,x,y+r,level)
  }
 }
}
