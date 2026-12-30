import {createStudent} from '../src/live/student.mjs'
import {T} from '../src/vendor/district117.mjs'
import assert from 'node:assert/strict'
import {order} from '../shared/lunch.mjs'
const p=new T.Vector3(),tip=new T.Vector3(),target=new T.Vector3()
let samples=0,cuts=0
const worst={}
function check(key,value,cause){
 assert.ok(Number.isFinite(value),key)
 if(!worst[key]||value>worst[key].mm)worst[key]={mm:value,at:cause}
}
for(const stature of [0,3,6])for(const shape of [0,3]){
 const actor=createStudent({stature,shape,bag:1})
 actor.firstHands(true)
 const arms=actor.group.getObjectByName('低头 · 手臂')
 assert.ok(arms.visible&&arms.geometry.getIndex().count>1200)
 assert.equal(arms.layers.mask,1<<12)
 actor.cast(true);assert.ok(!arms.visible);actor.cast(null)
 assert.ok(arms.visible)
 const hand=actor.group.getObjectByName('右手')
 const head=actor.group.getObjectByName('头')
 for(const floor of [1,2])for(let i=0;i<8;i++)for(let slot=0;slot<3;slot++){
  let last=null
  const meal={dish:order(i,i%4,i%4),seat:'meal:'+floor+'-012:'+i%6,slot,bites:1<<slot}
  for(let j=1;j<=40;j++){
   meal.eating=j/40
   actor.animate({t:i+j*.038,pitch:-.17*(i%4),action:'sit',meal},.038)
   actor.group.updateMatrixWorld(true)
   const {grip,tip:stick,dir,drink,ready}=actor.tray.service
   hand.localToWorld(p.set(-21*ready,-65-30*ready,-26*ready))
   const cause=[stature,shape,floor,i,slot,j]
   check('grip',p.distanceTo(grip)*1000,cause)
   if(last)check('travel',last.distanceTo(p)*1000,cause)
   last=p.clone()
   if(slot<2){
    check('leverage',Math.abs(stick.distanceTo(grip)-.18)*1000,cause)
    check('axis',Math.abs(dir.length()-1)*1000,cause)
    if(meal.eating===.6){
     head.localToWorld(target.set(0,-6,-107))
     check('mouth',target.distanceTo(stick)*1000,cause)
    }
   }else if(meal.eating===.6){
    const k=i%4
    tip.copy(k===0?new T.Vector3(0,.042,.047):k===3?new T.Vector3(0,.169,0):new T.Vector3(.017,.189,.004))
    tip.applyQuaternion(drink.q).add(drink.position)
    head.localToWorld(target.set(0,-6,-107))
    check('sip',target.distanceTo(tip)*1000,cause)
   }
   samples++
  }
 }
 actor.firstHands(false)
 assert.ok(!arms.visible)
 cuts+=arms.geometry.index.count/3
 actor.dispose()
}
console.log(JSON.stringify({samples,cuts,worst},null,0))
for(const k of ['mouth','sip','leverage','axis'])assert.ok(worst[k].mm<.1,k)
assert.ok(worst.grip.mm<7)
assert.ok(worst.travel.mm<95)
