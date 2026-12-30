import {radius as ballRadius} from '../../shared/shot.mjs'
import {knotMesh,turn,hooks,depths} from '../grounds/netting.mjs'

// A tiny position-based cloth solver in hoop space, metres, z up. The ball
// path remains authoritative. A deterministic re-simulation also lets a
// replay seek backwards without inheriting motion from a previous frame.
const dt=1/120,cord=ballRadius+.008,first=hooks*3
const sq=x=>x*x
const {sqrt}=Math

export function netLayout(radius){
 const {nodes,cords,pairs}=knotMesh(radius)
 const edges=[]
 for(const list of [cords,pairs]){
  for(const [i,j,rest] of list){
   const hard=list===cords
   const stretch=hard?.896:.174
   const shrink=hard?.262:.085
   edges.push(i*3,j*3,rest,stretch,shrink,j<hooks?0:.5)
  }
 }
 return {flat:new Float64Array(nodes.flat()),edges:new Float64Array(edges)}
}

export function netAt(x,y,z){
 let layer=1
 while(layer<depths.length&&-z>(depths[layer-1]+depths[layer])*.5)layer++
 const row=layer-1
 const j=Math.round(Math.atan2(y,x)/turn-(row%2)*.5)
 return row*hooks+(j+hooks)%hooks
}
export function netSolver(c,shot){
 const {flat,edges}=netLayout(c.radius)
 const p=flat.slice(),prev=flat.slice(),path=shot.path
 const canTouch=v=>Math.abs(v.z-c.z+.228)<.366&&sq(v.x-c.x)+sq(v.y-c.y)<.38*.38
 const firstFrame=path.findIndex(canTouch)
 if(firstFrame<0)return null
 let end=path.length-1
 while(end>firstFrame&&!canTouch(path[end]))end--
 let frame=firstFrame-1
 const contactEnd=end
 end+=137
 const smooth=x=>x*x*(3-2*x)
 function step(f){
  const ball=path[f]
  const active=ball&&f<=contactEnd&&canTouch(ball)
  let x=0,y=0,z=0
  if(active){x=ball.x-c.x;y=ball.y-c.y;z=ball.z-c.z}
  const k=f>contactEnd?.0071:.004
  for(let j=first;j<p.length;j++){
   const q=p[j]
   p[j]=q+(q-prev[j])*.963+(flat[j]-q)*k
   prev[j]=q
  }
  // A little gravity keeps the bottom ring hanging. The taper at the end
  // removes the last few mm of residual motion when a new shot starts.
  for(let j=first+2;j<p.length;j+=3)p[j]-=dt*dt*3.41
  for(let iter=0;iter<(active?15:4);iter++){
   for(let a=0;a<edges.length;a+=6){
    const u=edges[a],v=edges[a+1]
    const dx=p[u]-p[v],dy=p[u+1]-p[v+1],dz=p[u+2]-p[v+2]
    const length=sqrt(dx*dx+dy*dy+dz*dz)+1e-12
    const err=1-edges[a+2]/length
    const m=err*(err>0?edges[a+3]:edges[a+4]),w=edges[a+5]*m,t=m-w
    p[u]-=t*dx;p[u+1]-=t*dy;p[u+2]-=t*dz
    if(w){p[v]+=w*dx;p[v+1]+=w*dy;p[v+2]+=w*dz}
   }
   if(active)for(let j=first;j<p.length;j+=3){
    const a=p[j]-x,b=p[j+1]-y,d=p[j+2]-z,dist=a*a+b*b+d*d
    if(dist>=cord*cord||dist<1e-13)continue
    const h=cord/sqrt(dist)-1
    p[j]+=h*a;p[j+1]+=h*b;p[j+2]+=h*d
   }
  }
  if(f>end-30){
   const weight=smooth((end-f)/30)
   for(let i=first;i<p.length;i++)p[i]=flat[i]+(p[i]-flat[i])*weight
  }
 }
 function advance(n){
  if(n<firstFrame||n>=end)return null
  if(n<frame){p.set(flat);prev.set(flat);frame=firstFrame-1}
  while(frame<n)step(++frame)
  return p
 }
 return {at:t=>advance(Math.floor(t/dt+1e-6)),advance,flat,firstFrame,end}
}
