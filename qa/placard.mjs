import {T} from '../src/vendor/district117.mjs'
import {createStudent} from '../src/live/student.mjs'
import {walkGrid} from '../tools/walk-grid.mjs'
import {atGate,stripes} from '../src/grounds/gate.mjs'
import {cards,nearGate,examPoint} from '../shared/placards.mjs'
import {motions} from '../shared/gestures.mjs'
import assert from 'node:assert/strict'
const g=walkGrid()
assert.equal(stripes.length,7)
const [name,x,y,yaw,pitch]=g.locs[115]
assert.deepEqual([x,y,yaw,pitch],[examPoint.x,examPoint.y,examPoint.yaw,examPoint.pitch])
assert.ok(nearGate(examPoint))
let steps=0
function test(u,v,open=true){
 const [x,y]=atGate(u,v)
 g.pos(x,y,0)
 assert.equal(g.walk(x,y),open,JSON.stringify({u,v,x,y}))
 steps++
}
for(let u=-1.72;u<=1.76;u+=.24)for(let v=-18.01;v<=4.3;v+=.044)test(u,v)
for(const u of [-4.821,-3.766])for(let v=-4;v<=.42;v+=.037)test(u,v)
for(const u of [4.658,4.922,5.261,5.667])test(u,-.601,false)
for(const v of stripes){const [x,y,z]=atGate(.124,v);assert.ok(nearGate({x,y,z,u:0,zone:'campus'}))}
let ground=0,toe=0,heel=0,worst=0,wrist=0,smallest=1e3,n=0
const {span}=motions.placard
for(const stature of [0,2,4,6])for(const shape of [0,1,2,3]){
 const p=createStudent({shape,stature,uniform:(shape+stature)%6},true)
 const bone=name=>p.group.getObjectByName(name)
 const face=bone('头')
 for(let style=0;style<cards.length;style++)for(let i=0;i<99;i++){
  const t=i*span/98
  p.animate({t:t+.1131,gesture:{t,span,kind:'placard',style}},1/60)
  const card=bone('合影 · 双手祝福牌')
  if(!card.visible)continue
  p.group.updateMatrixWorld(true)
  const h=bone('左脚').getWorldPosition(new T.Vector3()).y
  const rigScale=p.group.children[0].scale.x
  ground=Math.max(ground,Math.abs(h/rigScale-80))
  if(t>1.23&&t<span-1.23){
   const shoe=bone('右脚').getWorldPosition(new T.Vector3())
   heel=Math.max(heel,Math.abs(shoe.y/rigScale-80))
   toe=Math.max(toe,Math.abs(shoe.z/rigScale+119))
  }
  for(const s of [1,-1]){
   const hand=bone((s===1?'右':'左')+'手')
   const pos=v=>card.worldToLocal(hand.localToWorld(v))
   const at=pos(new T.Vector3())
   const delta=at.distanceTo(new T.Vector3(s*351,-61,67))
   worst=Math.max(worst,delta)
   const v=pos(new T.Vector3(-s*28,-96,-3))
   wrist=Math.max(wrist,Math.hypot(v.x-s*327,v.z))
  }
  const top=card.localToWorld(new T.Vector3(0,108,0))
  smallest=Math.min(smallest,face.getWorldPosition(new T.Vector3()).y-top.y)
  n++
 }
 p.animate({t:0})
 assert.ok(!bone('合影 · 双手祝福牌').visible)
 p.dispose()
}
console.log({steps,n,worst,wrist,smallest,ground,toe,heel})
assert.ok(ground<.23&&toe<.2&&heel<.3)
assert.ok(smallest>.145&&worst<15&&wrist<27)
