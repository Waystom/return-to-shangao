import {marks} from './bike-marks.mjs'

export const length=marks.at(-1)[0]/1000
export const stops=Object.freeze([
 ['gate','北校门',0],['bus','高级中学公交站',54],['river','砖桥港',133],['west','施家南路口',290],
 ['sports','施家路体育馆站',542],['market','原农工商一带',792],['mall','大润发',1164],
 ['canal','康济桥',1401],['violet','紫薇园',1544],['shop','绝味鸭脖',length]
])
export const gears={stop:0,slow:3.72,ride:5.29,rush:6.88}
export const bellGap=1600,reserve=20000
export const codeOK=v=>typeof v==='string'&&/^[0-9a-f]{16}$/.test(v)
export const bounded=(x,a,b)=>Math.max(a,Math.min(b,x))
export const deltaAngle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b))
export function onRoad(s,lane=0){
 const at=bounded(s,0,length)*1000
 let a=0,b=marks.length-1
 while(a+1<b){
  const j=(a+b)>>1
  if(marks[j][0]>at)b=j
  else a=j
 }
 const p=marks[a],q=marks[b],k=lane===1?4:1
 const t=(at-p[0])/(q[0]-p[0])
 return {x:(p[k]+t*(q[k]-p[k]))*.001,
  y:(p[k+1]+t*(q[k+1]-p[k+1]))*.001,z:(p[k+2]+t*(q[k+2]-p[k+2]))*.001}
}
export function closestRoad(x,y){
 let best=Infinity,at=0
 for(let j=1;j<marks.length;j++){
  const f=marks[j-1],t=marks[j]
  const x0=(f[1]+f[4])*.0005,y0=(f[2]+f[5])*.0005
  const u=(t[1]+t[4])*.0005-x0,v=(t[2]+t[5])*.0005-y0
  const a=bounded(((x-x0)*u+(y-y0)*v)/(u*u+v*v),0,1)
  const d=(x-x0-a*u)**2+(y-y0-a*v)**2
  if(d<best){best=d;at=(f[0]+a*(t[0]-f[0]))*.001}
 }
 return {at,d:Math.sqrt(best)}
}
export function stage(s,d=1){
 return d===1?(stops.find(a=>a[2]>s+.13)||stops.at(-1)):(stops.findLast(a=>a[2]<s-.13)||stops[0])
}
export function vicinity(s){
 let stop=stops[0]
 for(const p of stops)if(Math.abs(s-p[2])<Math.abs(s-stop[2]))stop=p
 if(Math.abs(s-stop[2])<36)return stop[1]
 return s<290?'人民大道':s<1791?'施家南路':'施家北路'
}
export function axis(s,lane,dir){
 const rear=onRoad(s-dir*.56,lane),front=onRoad(s+dir*.56,lane)
 const x=front.x-rear.x,y=front.y-rear.y
 return {yaw:Math.atan2(x,y),slope:Math.atan2(front.z-rear.z,Math.hypot(x,y))}
}
export function roadPose(s,lane,dir,v){
 const p=onRoad(s,lane),{yaw}=axis(s,lane,dir)
 return {...p,zone:'street',yaw,pitch:-.048,u:0,place:vicinity(s),action:v<.03?'idle':v>4.4?'run':'walk'}
}
export function cyclePose(s,lane,dir,v,distance,signal=0){
 const p=roadPose(s,lane,dir,v)
 const now=axis(s,lane,dir),next=axis(s+dir*1.18,lane,dir),prior=axis(s-dir*1.18,lane,dir)
 const bend=deltaAngle(next.yaw,prior.yaw)/2.36
 p.bike={
  speed:v,distance,grade:now.slope,steer:bounded(Math.atan(bend*1.05),-.58,.58),
  lean:bounded(Math.atan(bend*v*v/9.81),-.24,.24),signal
 }
 return p
}
// Braking distances along the existing walking route. The sharp turns at
// Shijia South and Luoxing are deliberately slower than the long straights.
const corners=[[289.6,2.01],[1133.23,1.74],[1155.03,1.74],[1800,3.02]]
export function limit(s,d){
 let target=gears.rush
 for(const [at,slow] of corners){
  const dist=Math.abs(at-s)
  if(dist<19)target=Math.min(target,Math.sqrt(slow*slow+Math.max(0,dist-2.31)*3.51))
 }
 const remaining=d===1?length-s:s
 return Math.min(target,Math.sqrt(Math.max(0,remaining)*3.88))
}
export function advance(state,seconds){
 let {s,d,v,meters,gear}=state
 for(let t=seconds;t>1e-7;t-=.025){
  const dt=Math.min(t,.025),target=Math.min(gears[gear],limit(s,d))
  const end=v+bounded(target-v,-dt*(gear==='stop'?3.84:2.65),dt*1.92)
  const q=bounded(s+d*(end+v)*dt*.5,0,length)
  meters+=Math.abs(q-s);v=end;s=q
  if((d===1?length-s:s)<.006){
   const x=d===1?length:0
   meters+=Math.abs(s-x);s=x;v=0;gear='stop';break
  }
  if(!v&&gear==='stop')break
 }
 Object.assign(state,{s,v,meters,gear})
 return state
}
