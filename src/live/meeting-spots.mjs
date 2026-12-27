import {points} from '../../shared/find-spots.mjs'
import {levelAt} from '../../shared/snapshot.mjs'
import {roomAt} from '../../shared/fixtures.mjs'

const {abs,hypot,cos,sin,PI}=Math
// Only a deliberate visit may request a position. Never move seated readers,
// authors at an exact viewpoint, court players or people already walking.
export function meetingSpots(p,ground,boom){
 const spots=[{x:p.x,y:p.y}]
 const room=roomAt(p.x,p.y,p.u)
 function probe(dx,dy,gap,comfort){
  const x=p.x+dx,y=p.y+dy,d=hypot(dx,dy)
  if(roomAt(x,y,p.u)!==room||spots.some(v=>hypot(v.x-x,v.y-y)<gap))return
  if(comfort){
   for(const [a,b] of [[.22,0],[-.22,0],[0,-.22],[0,.22]]){
    const z=ground(x+a,y+b)
    if(!Number.isFinite(z)||abs(z-p.z)>.21)return
   }
  }
  // Sweep the player collision mask from the exact camera. A valid end
  // point on the opposite side of a door, railing, or desk is not enough.
  const steps=Math.ceil(d/.065)
  for(let i=1;i<=steps;i++){
   const z=ground(p.x+dx*i/steps,p.y+dy*i/steps)
   if(!Number.isFinite(z)||abs(z-p.z)>.21)return
  }
  if(boom&&boom(p.x,p.y,p.z+1.34,dx/d,dy/d,0,d+.12)<d+.06)return
  spots.push({x,y})
 }
 // The dormitory doorway and the aisle beside the office desk are
 // narrower than a standard row. Try model-tested marks in those two gaps.
 // Any furniture or door change falls back to the general search.
 for(const n of [16,79]){
  const [cx,cy]=points[n]
  if(p.u!==levelAt(n)||hypot(p.x-cx,p.y-cy)>.02)continue
  const marks=n===16?[[.32,-.76],[-.36,-.76],[0,-1.5],[-.72,-1.5],[.72,-1.5],[-.46,.81],[.41,.81]]:
   [[-.72,-.05],[-.04,.84],[-.82,.83],[-.06,-.87],[-.83,-.94],[-.48,1.75],[.14,2]]
  for(const [dx,dy]of marks)probe(dx,dy,.65,false)
  if(spots.length===8)return spots
  spots.splice(1)
 }
 // Occupy two staggered rows where the pavement allows it. Keep the
 // original anchor and first companion, and only use reachable positions.
 const x=cos(p.yaw),y=-sin(p.yaw)
 for(const [side,back]of [[1,0],[-1,0],[.5,1],[-.5,1],[1.5,1],[-1.5,1],[2,0],[-2,0],[.5,-1],[-.5,-1],[1.5,-1],[-1.5,-1]]){
  probe(.865*(side*x-back*y),.865*(side*y+back*x),.81,true)
  if(spots.length===8)return spots
 }
 // A partial row can occupy the only way to fit eight on a narrow
 // landing. Re-run the radial search from the original anchor there.
 spots.splice(1)
 // Create a stable set for all eight colours regardless of arrival order.
 for(const r of [.865,1.56,2.32,.88,1.52,1.33,1.95,.68,2.85]){
  const divisions=r>1.2?48:32
  const spacing=r===.865?.81:r===1.56?.76:.65
  const order=[0,16,-4,-12,4,12,8,-8,-2,2,-14,14,-6,6,-10,10]
  for(let j=0;j<divisions;j++){
   const angle=p.yaw+PI/2+(j<order.length?order[j]*PI/16:(j-order.length)*2*PI/(divisions-order.length)+PI/(divisions-order.length))
   probe(r*sin(angle),r*cos(angle),spacing,r===.865||r===1.56)
   if(spots.length===8)return spots
  }
 }
 return spots
}
export const nearby=(p,q,d=.68)=>q.zone===p.zone&&abs(q.z-p.z)<1.15&&hypot(p.x-q.x,p.y-q.y)<d
export function vacancy(origin,spots,preferred,others){
 const free=v=>!others.some(q=>nearby({...origin,...v},q,.628))
 return spots[preferred]&&free(spots[preferred])?spots[preferred]:spots.find(free)
}
