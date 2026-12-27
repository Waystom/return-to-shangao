// Metres. Origin is the midpoint of the removable net on court #132.
// Side 0 faces north. Rotate both axes for side 1 so left always means left.
export const NET={x:-71.035,y:144.652,z:.125,top:1.598}
export const launcher={x:3.94,y:4.95,yaw:-.38}
export const courtHalf=3.05,baseLine=6.7,strokeHeight=1.9
export const laneWidth=2.03,depths=[1.82,3.94,5.88]
export const facing=side=>side?-1:1
export const contact={right:.677,front:.455}
export const styles=['solo','rally','duel']
export const trainingBalls=9
export const windowMs=1030,perfect=486,green=124,steady=302,maxLead=962,minLead=45
export const judge=lead=>lead>maxLead?'early':lead<minLead?'late':Math.abs(lead-perfect)<=green?'clean':Math.abs(lead-perfect)<=steady?'good':'edge'
export const opposite=n=>1-n
export const validSpot=(lane,depth)=>Number.isInteger(lane)&&Math.abs(lane)<=1&&Number.isInteger(depth)&&depth>=0&&depth<3
export function spot(side,lane,depth){
 const f=facing(side)
 return {x:f*lane*laneWidth,y:f*depths[depth]}
}
const clamp=t=>Math.max(0,Math.min(1,t))
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
const drag=.89,gravity=9.81
const travel=t=>-Math.expm1(-drag*t)/drag
// Solve v' = g - k v with fixed endpoints. Time is in milliseconds on the
// game clock. All renderers receive those same endpoints, never frame steps.
export function sampleShot(v,now){
 const ms=Math.min(v.ms,Math.max(0,now-v.at)),t=ms*.001,T=v.ms*.001
 const s=travel(T),a=travel(t)/s,b=Math.exp(-drag*t)/s
 const dx=v.x1-v.x0,dy=v.y1-v.y0,dz=.035-v.z0
 return {x:v.x0+dx*a,y:v.y0+dy*a,z:v.z0+dz*a+gravity/drag*(T*a-t),
  vx:dx*b,vy:dy*b,vz:dz*b+gravity/drag*(T*b-1)}
}
export function netClearance(v){
 const t=travel(.001*v.ms)*v.y0/(v.y0-v.y1)
 return sampleShot(v,v.at-1000*Math.log1p(-drag*t)/drag).z-NET.top
}
function interception(v){
 // Descending root at racket height, past the apex.
 let a=v.at,b=v.at+v.ms
 for(let i=0;i<19;i++){
  const mid=(a+b)/2
  if(sampleShot(v,mid).z>strokeHeight)a=mid
  else b=mid
 }
 return Math.round((a+b)*.5)
}
function trajectory(v){
 for(let i=0;i<16;i++){
  v.hitAt=interception(v)
  const p=sampleShot(v,v.hitAt)
  if(netClearance(v)>.12&&p.y*facing(v.from)>.66&&v.hitAt-v.at>970)break
  v.ms+=50
 }
 return v
}
export function service(n,from,at,lane=0,feed=false){
 const f=facing(from)
 return trajectory({n,from,at,x0:feed?-f*(launcher.x+.208*Math.sin(launcher.yaw)):f*contact.right,
  y0:f*(feed?-launcher.y+.208*Math.cos(launcher.yaw):-3.62+contact.front),z0:feed?1.34:strokeHeight,
  x1:f*lane*1.51,y1:f*(feed?4.78:4.08),ms:feed?2120:1990,lane,depth:2,grade:'serve',kind:feed?'feed':'serve'})
}
export function returnShot(prev,lane,depth,grade,duel=false){
 const from=opposite(prev.from),f=facing(from),p=sampleShot(prev,prev.hitAt)
 const tight=grade==='clean',loose=grade==='edge',out=loose&&duel
 const pos=spot(from,lane,depth)
 const ms=loose?2080:[tight?1520:1780,tight?1330:1630,tight?2010:2180][depth]
 const kind=out?'out':loose?'loft':depth===0?'drop':depth===2?'clear':tight?'smash':'drive'
 // Even a mistimed stroke travels over the net. In a duel it lands outside
 // the side line. In the two practice modes it becomes an easy central lob.
 return trajectory({n:prev.n+1,at:prev.hitAt,from,x0:p.x,y0:p.y,z0:p.z,
  x1:out?f*(lane||1)*3.61:loose?0:pos.x,y1:loose?f*4.63:pos.y,
  ms,lane,depth,grade,kind})
}
export const responds=(style,v)=>v&&v.kind!=='out'&&(style!=='solo'||v.from===1)
export const targetHit=(goal,v)=>!!(goal&&v.grade!=='edge'&&goal.lane===v.lane&&goal.depth===v.depth)
export function stance(side,v,next,now){
 const f=facing(side),receiver=side!==v.from
 const at=receiver?v.hitAt:v.at,dt=(now-at)*.001
 const p=receiver?sampleShot(v,at):{x:v.x0,y:v.y0}
 // Get behind the point of contact. Use the same ready position at both
 // ends so that arrival and recovery are continuous across the shot switch.
 let w=0,run=0,direction=1
 if(receiver&&v.kind!=='out'){
  const t=(now-v.at-54)/(v.hitAt-v.at-220)
  w=smooth(t);run=t>0&&t<1?4*t*(1-t):0
 }else if(!receiver){
  const t=(now-v.at-222)/(v.hitAt-v.at-302)
  w=1-smooth(t);run=t>0&&t<1?4*t*(1-t):0;direction=-1
 }
 const dx=p.x-f*contact.right,dy=p.y-f*contact.front+3.62*f
 const swinging=!receiver||!!next
 return {x:w*dx,y:-3.62*f+w*dy,yaw:side?Math.PI:0,
  action:run*Math.hypot(dx,dy)>.23?'run':'idle',
  racket:{t:swinging?dt:-2,reach:w,phase:dt*12,slide:run*direction*dx*f/Math.max(.72,Math.hypot(dx,dy)),
   stride:run*direction*dy*f/Math.max(.72,Math.hypot(dx,dy)),kind:receiver?next?.kind:v.kind}}
}
export const currentShot=(g,now)=>g.next&&now>=g.next.at?g.next:g.flight
