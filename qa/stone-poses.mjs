import {createStudent} from '../src/live/student.mjs'
import {T} from '../src/vendor/district117.mjs'
import {casting} from '../src/live/student-stone.mjs'
import assert from 'node:assert/strict'
let clear=1,near=0,far=0,contact=0,samples=0,seat=1
const from=new T.Vector3(.208,.879,-.643)
for(const stature of [0,1,2,3,4,5,6])for(const shape of [0,1,2,3]){
 const a=createStudent({stature,shape})
 for(const i of [0,1,2,3])for(let frame=0;frame<50;frame++){
  const t=.016*frame,cast=i%2?0:casting(t*1e3)
  const stone={i,cast,focus:.147}
  a.animate({stone,action:'sit',pitch:-.39,t},.016)
  a.group.updateMatrixWorld(true)
  for(const [s,label] of [[1,'右'],[-1,'左']]){
   const finger=a.group.getObjectByName(label+'指尖')
   const hand=a.group.getObjectByName(label+'手')
   const wrist=hand.localToWorld(new T.Vector3())
   for(const z of [21,1,-26]){
    const v=finger.localToWorld(new T.Vector3(-18*s,-49,z))
    const r=Math.hypot(v.x,1.042+v.z)
    if(r<.58)clear=Math.min(clear,v.y-.744)
    else seat=Math.min(seat,r-.58)
    far=Math.max(far,wrist.distanceTo(v))
    if(s===1&&z===1&&cast>.999)near=Math.max(near,from.distanceTo(v))
    if(!cast&&s===1&&i%2===0)contact=Math.max(contact,v.y-.744)
    samples++
   }
  }
 }
 a.dispose()
}
console.log({samples,near,clear,contact,far,seat})
assert.ok(near<.06&&clear>.002&&contact<.038&&far<.19)
