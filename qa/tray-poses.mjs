import {createStudent} from '../src/live/student.mjs'
import {T} from '../src/vendor/district117.mjs'
import assert from 'node:assert/strict'

let count=0,off=0,worst
for(const stature of [0,1,2,3,4,5,6])for(const shape of [0,1,2,3]){
 const actor=createStudent({stature,shape},true)
 let t=0
 for(const action of ['idle','walk','run','crouch','jump','sit','idle']){
  for(let j=0;j<18;j++){
   const seat=action==='sit'?'meal:1-016:3':''
   const meal={dish:13,seat,eating:seat?j/18:0,slot:1}
   actor.animate({t,action,meal},.05)
   t+=.05
   actor.group.updateMatrixWorld(true)
   const pose=actor.tray
   for(const k of [-1,1]){
    const hand=actor.group.getObjectByName((k<0?'左':'右')+'手')
    const place=hand.localToWorld(new T.Vector3(0,-65,0))
    assert.ok(Number.isFinite(place.length()))
    if(seat||action==='idle'&&j<5)continue
    const d=place.distanceTo(new T.Vector3(pose.x+k*.19,pose.y-.026,pose.z+.016))
    if(d>off){off=d;worst={stature,shape,action,t}}
    count++
   }
  }
 }
 actor.animate({action:'idle'},.09)
 assert.ok(!actor.tray)
 actor.dispose()
}
console.log({count,worst,worstMm:off*1000})
assert.ok(off<.001)
