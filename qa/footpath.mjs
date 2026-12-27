import assert from 'node:assert/strict'
import {footpath} from '../src/live/footpath.mjs'
const point=(x,y,u=0)=>({x,y,u,zone:'campus'})
let steps=0
for(const hz of [15,23,30,54,60,90,120,144])for(const s of [2.65,6.4])for(const stride of [5,10]){
 let p=point(0,-1.4),path=footpath(),a=point(0,0),sample=-1
 for(let t=0;t<37/s+3;t+=1/hz){
  const clock=Math.floor(stride*t)
  if(clock!==sample){
   sample=clock
   const r=Math.min(37,clock*s/stride)
   a=point(Math.max(0,Math.min(14,r-12)),Math.min(12,r)+Math.max(0,r-26))
  }
  const out=path.step(p,a,1/hz)
  assert(!out.stop,JSON.stringify({hz,s,stride,p,a,out}))
  assert(Math.hypot(out.x||0,out.y||0)<=6.71/hz+.00001)
  p=point(p.x+(out.x||0),p.y+(out.y||0))
  const err=Math.min(Math.abs(p.x),Math.abs(p.y-12),Math.abs(p.x-14))
  assert(err<.82)
  steps++
 }
 assert(Math.hypot(p.x-a.x,p.y-a.y)<1.14)
}
for(const type of ['door','stairs','zone','warp','seat']){
 const p=point(0,0),a=point(0,3),path=footpath()
 assert(path.step(p,a,.03).y>0)
 if(type==='stairs')a.u=1
 if(type==='zone')a.zone='street'
 if(type==='warp')a.x=4
 if(type==='seat')a.action='sit'
 let stop=false
 for(let i=0;i<27&&!stop;i++)stop=path.step(p,a,.03).stop
 assert(stop)
}
console.log('PASS bounded following, corners, 5/10 Hz network, 15–144 fps, walking, sprint and stops',steps)
