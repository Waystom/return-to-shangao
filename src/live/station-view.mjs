import {stature} from './student-look.mjs'
const {sin,cos,abs,hypot,atan,atan2,PI,max,min,tan}=Math

// The server orders the opt-in poses, so the first look direction is the same
// for every visitor. No avatar is moved for a picture. Compare projected head
// sizes with gaps, then check the actual campus before accepting a camera.
export function stationView(cam,local,s,rooms,poses,can,check){
 const size=poses.length
 const mean=k=>poses.reduce((v,p)=>v+p[k],0)/size
 const mx=mean('x'),my=mean('y'),mz=mean('z')
 const members=poses.map(p=>({...p,h:stature(s.players.get(p.id)?.look)}))
 const views=[]
 const start=poses[0].yaw+PI
 for(let k=0;k<64;k++){
  const a=start+k*PI/32,dx=sin(a),dy=cos(a)
  const row=members.map(p=>({
   p,u:(p.x-mx)*dy-(p.y-my)*dx,v:(p.x-mx)*dx+(p.y-my)*dy
  }))
  const width=max(...row.map(r=>abs(r.u)+.47))
  const front=max(...row.map(r=>r.v))
  // The observatory is above the highest layer of the static boom.
  // Keep its lens under the low roof and use a wider angle indoors.
  const tower=local.u===8
  const radius=(tower?max(2.04,width*.97):max(2.76,width*1.21))+front
  const heights=tower?[1.68,2.03,2.41]:size>2?[1.68,2.22,2.76,3.24,3.96,4.67]:[1.68,2.18]
  for(const h of heights){
   const z=mz+h
   const hi=max(...row.map(({p,v})=>atan2(p.z+max(1.89,p.h+.1)-z,radius-v)))
   const lo=min(...row.map(({p,v})=>atan2(p.z-.08-z,radius-v)))
   const tilt=(hi+lo)*.5+.014
   const st=sin(tilt),ct=cos(tilt)
   let field=tan((hi-lo)*.5+.073)
   const faces=[]
   for(const {p,u,v} of row){
    const d=radius-v,b=p.z-z+p.h-.106
    const depth=ct*d+st*b
    faces.push({u:u/depth,v:(ct*b-st*d)/depth,d:depth})
    const nearest=ct*d+st*(p.z-z+1.95)
    field=max(field,(abs(u)+.39)/(cam.aspect*nearest))
   }
   const fov=max(38,atan(field)*360/PI)
   if(fov>70)continue
   let gap=3,bad=0,spread=0
   for(let i=1;i<size;i++)for(let j=0;j<i;j++){
    const f=faces[i],g=faces[j]
    const d=hypot(f.u-g.u,(f.v-g.v)*.76)/(.103*(1/f.d+1/g.d))
    gap=min(gap,d)
    bad+=max(0,1.52-d)**2
    spread+=min(d,2.5)
   }
   const off=front*.3+radius*.06+abs(h-1.68)*.34+abs(fov-49)*.012
   const cost=off-cos(a-start)*.83+bad*19-min(gap,size===2?3:1.7)*(size===2?1.23:.85)-spread*.026
   views.push({a,x:mx+dx*radius,y:my+dy*radius,z,tilt,fov,cost,dx,dy,gap})
  }
 }
 views.sort((a,b)=>a.cost-b.cost)
 const boom=rooms?.boom
 function hit(p,c,h,side=0){
  if(!boom)return false
  const x=p.x+side*c.dy,y=p.y-side*c.dx,z=p.z+h
  const dx=c.x-x,dy=c.y-y,dz=c.z-z,d=hypot(dx,dy,dz)
  return boom(x,y,z,dx/d,dy/d,dz/d,d+.15)<d+.14
 }
 function choose(previous){
  let best=null,lowest=Infinity
  for(const c of views){
   if(previous.some(v=>cos(v.a-c.a)>.93&&abs(c.z-v.z)<1.13))continue
   if(c.tested){
    if(c.penalty<lowest){lowest=c.penalty;best=c}
    continue
   }
   if(c.cost>=lowest)break
   c.tested=true;c.penalty=Infinity
   if(members.some(p=>hit(p,c,p.h-.115)))continue
   let cost=c.cost
   // A full-height ray alone can go through a narrow gap, or over a
   // balustrade. Prefer views with a clear path down to the subject's feet.
   if(can){
    const d=hypot(c.x-mx,c.y-my),steps=Math.ceil(d/.16)
    for(let i=1;i<=steps;i++){
     const x=mx+(c.x-mx)*i/steps,y=my+(c.y-my)*i/steps
     if(!can(x,y,local.u))cost+=i===steps?1.15:.19
    }
   }
   if(cost>=lowest){c.tested=false;continue}
   for(const p of members){
    if(hit(p,c,p.h-.11,.125)||hit(p,c,p.h-.11,-.125))cost+=7
    if(hit(p,c,p.h*.69))cost+=3
    if(hit(p,c,.29))cost+=.96
    if(cost>=lowest){c.tested=false;break}
   }
   c.penalty=cost
   if(cost<lowest){lowest=cost;best=c}
  }
  return best
 }
 // The navigation grid does not contain every leaf, skylight or high
 // ceiling. Check the leading view against the actual render depth and
 // only try other directions if a face or body is blocked.
 const tried=[]
 let penalty=Infinity,best=null
 for(let attempt=0;attempt<6;attempt++){
  const view=choose(tried)
  if(!view)break
  const obstruction=check?check(view,members):0
  if(obstruction<penalty){best=view;penalty=obstruction}
  if(penalty<.05)break
  tried.push(view)
 }
 if(!best||penalty>65)return null
 const {x,y,z,a,tilt,fov}=best
 const rot=cam.rotation.clone().set(tilt,-a-PI,0,'YXZ')
 return {
  pos:cam.position.clone().set(x,z,-y),rot,fov,freeze:true,
  party:new Set(poses.map(p=>p.id)),
  samples:new Map(poses.map((p,i)=>[p.id,{...p,action:p.gesture===1?'wave':'idle',prop:p.gesture===2?'book':p.gesture===3?'water':'',frameTime:1+i*.73,pitch:0}]))
 }
}
