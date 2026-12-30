import {createStudent} from '../src/live/student.mjs'
import {flightView} from '../src/live/glider-pose.mjs'
import {T} from '../src/vendor/district117.mjs'
import {launch,baseAim,task,Y} from '../shared/glider.mjs'
import assert from 'node:assert/strict'
let max=0,stopped=0,min=10,after=0,phase,hand,steps=0
const f=launch({...baseAim,power:54,angle:11},task(0))
const game={group:[{},{}],pair:true,press:f.grabAt-.446,caught:'caught',controls:[{t:.64,to:f.goal.y-Y}]}
for(let shape=0;shape<4;shape++)for(let stature=0;stature<=6;stature++){
 const look={shape,stature,uniform:shape+2},s=createStudent(look,true)
 const right=s.group.getObjectByName('右手'),left=s.group.getObjectByName('左手')
 const step=(a,b)=>{
  s.group.position.set(a.x,a.z,-a.y)
  s.group.rotation.y=-a.yaw
  s.animate({...a,t:b},1/60)
  s.group.updateMatrixWorld(true)
 }
 // Before launch neither a trajectory nor a press exists on the wire.
 for(const t of [-1,-.12,.1,2]){
  const state={group:[{},{}],pair:t>=0}
  const {receiver}=flightView(state,baseAim,t>=0?f:null,t,t+.7,look)
  step(receiver,t)
  for(const joint of [right,left])assert.ok(joint.matrixWorld.elements.every(Number.isFinite),'bad posture before press')
 }
 for(let i=-75;i<=20;i++){
  const t=i/60,v=flightView(game,baseAim,f,t,t+1.251,look)
  step(v.lead,t)
  const {x,y,z}=v.plane,plane=new T.Vector3(x,z,-y)
  if(i<=0){
   const dist=right.localToWorld(new T.Vector3(0,-90,0)).distanceTo(plane)
   min=Math.min(min,dist)
   if(dist>max){max=dist;phase=[look,t]}
   if(i===0)after=Math.max(after,dist)
  }
  const r=f.grabAt+(i+12)/60
  const {plane:p,receiver}=flightView(game,baseAim,f,r,r,look)
  step(receiver,t)
  if(r>=f.grabAt){
   for(const j of [left,right]){
    const end=j.localToWorld(new T.Vector3(0,-93,0))
    const d=end.distanceTo(new T.Vector3(p.x,p.z,-p.y))
    if(d>stopped){hand=[look,r-f.grabAt];stopped=d}
   }
  }
  steps+=2
 }
 s.dispose()
}
console.log({max,min,phase,after,stopped,hand,steps})
assert.ok(max<.072&&after<.067&&stopped<.087)
