// Expressive actions are short-lived events, independent of movement and
// storage. Both views use seconds from the same start for the palm contact.
export const motions=Object.freeze({
 applause:{name:'鼓掌',span:2.75,peak:1.17},
 heart:{name:'比心',span:3.5,peak:1.52},
 placard:{name:'举牌留影',span:4.65,peak:2.31},
 cheer:{name:'加油',span:3.1,peak:1.21},
 stretch:{name:'伸懒腰',span:4.28,peak:1.46},
 five:{name:'双人击掌',span:3.6,peak:1.81}
})
export const knownMotion=k=>typeof k==='string'&&Object.hasOwn(motions,k)
export const radius=3.1
export const canStand=a=>a&&a.zone==='campus'&&Number.isInteger(a.u)&&!['sit','jump','crouch'].includes(a.action)
export const closeForFive=(a,b)=>canStand(a)&&canStand(b)&&a.u===b.u&&Math.abs(a.z-b.z)<.16&&Math.hypot(a.x-b.x,a.y-b.y)<=radius
export const still=(a,b)=>canStand(a)&&a.u===b.u&&Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)<.23
const mix=(a,b,t)=>a+(b-a)*t
const tween=(t,a,b)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
export function meet(people,t){
 const [a,b]=people
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
 const face=d>.09?Math.atan2(dx,dy):a.yaw
 const mid={x:(a.x+b.x)*.5,y:(a.y+b.y)*.5,z:(a.z+b.z)*.5}
 // Close the gap with two short, symmetric steps. Always return to each
 // starting spot. Turns wrap by the shorter arc, including at due south.
 const turn=tween(t,.02,.57)*(1-tween(t,2.84,3.5))
 const travel=tween(t,.32,1.15)*(1-tween(t,2.51,3.32))
 const gap=.75
 const steps=(tween(t,.22,.45)-tween(t,.98,1.24)+tween(t,2.4,2.63)-tween(t,3.18,3.39))*Math.min(1,Math.abs(gap-d)*1.42)
 const u=Math.sin(face),v=Math.cos(face)
 const pair=people.map((p,i)=>{
  const s=i?1:-1
  const angle=face+i*Math.PI-p.yaw
  return {x:mix(p.x,mid.x+u*s*gap/2,travel),y:mix(p.y,mid.y+v*s*gap/2,travel),
   z:mix(p.z,mid.z,travel),yaw:p.yaw+turn*Math.atan2(Math.sin(angle),Math.cos(angle)),steps}
 })
 return {pair,mid,face,gap}
}
