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
