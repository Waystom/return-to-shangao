import {createStudent} from '../src/live/student.mjs'
import {T} from '../src/vendor/district117.mjs'
import assert from 'node:assert/strict'
let bound=0,worst=null,gap=Infinity,samples=0,ceiling=0
for(const stature of [0,3,6])for(const shape of [0,1,2,3]){
 const a=createStudent({stature,shape})
 for(let frame=0;frame<48;frame++)for(const mask of [0,1,2,3,4,5,6,7,8]){
  const t=frame*.18,k=frame%12/11
  const raises=[1,2,4].map(bit=>mask&bit?k:0)
  const glow={style:frame%4,raises,offset:.391,finish:mask===8}
  a.animate({glow,action:'sit',pitch:.03,t},1/60)
  a.group.updateMatrixWorld(true)
  const rods=['左','右'].map(side=>a.group.getObjectByName('举灯 · '+side))
  const hands=['左','右'].map(side=>a.group.getObjectByName(side+'手'))
  const cause=[stature,shape,mask,frame]
  for(let i=0;i<2;i++){
   const center=rods[i].localToWorld(new T.Vector3())
   const wrist=hands[i].localToWorld(new T.Vector3())
   const length=center.distanceTo(wrist)
   assert.ok(length>.08&&length<.12,'grip '+cause)
  }
  for(const y of [-92,0,282]){
   const [a,b]=rods.map(o=>o.localToWorld(new T.Vector3(0,y,0)))
   const x=Math.max(-a.x,b.x)
   if(x>bound){bound=x;worst=cause}
   gap=Math.min(gap,b.x-a.x)
   ceiling=Math.max(ceiling,a.y,b.y)
   assert.ok(Number.isFinite(x+gap+ceiling),'finite '+cause)
  }
  samples++
 }
 a.animate({action:'sit',t:0},.2)
 assert.equal(a.group.getObjectByName('举灯 · 左').visible,false)
 a.dispose()
}
console.log({samples,bound,worst,gap,ceiling})
assert.ok(bound<.287&&gap>.1)
