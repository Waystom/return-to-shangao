import {createStudent} from '../src/live/student.mjs'
import {V} from '../src/live/student-mesh.mjs'
import {heat,position,advance,power,gesture,running} from '../shared/track.mjs'
import assert from 'node:assert/strict'
const shoe=[[0,-80,56],[0,-76,61],[0,-80,-168],[0,-76,-179],[0,-61,-191]]
let count=0,contact=0,soleMin=10,highest=0,bad=0,grip=0,one,passing=0,miss,ground
const clip=v=>Math.round(1e3*v)
function check(a,p,t){
 a.animate({...p,t:t/1e3},.016)
 const body=a.group
 body.updateMatrixWorld(true)
 const hook=k=>body.getObjectByName(k),run=p.run
 const baton=hook('接力棒')
 let floor=2
 for(const name of ['左','右']){
  const foot=hook(name+'脚')
  for(const more of shoe)floor=Math.min(floor,foot.localToWorld(V(...more)).y)
  for(const part of ['脚','手','小腿','前臂']){
   const point=hook(name+part).localToWorld(V(0,0,0))
   if(!Number.isFinite(point.x+point.y+point.z))bad++
   highest=Math.max(highest,point.y)
  }
 }
 if(floor<soleMin){soleMin=floor;ground=t}
 if(floor<.008)contact++
 if(run.baton){
  const which=run.leftHand?'左':'右'
  const palm=hook(which+'手').localToWorld(V(run.leftHand?26:-26,-95,-3))
  const actual=baton.worldToLocal(palm.clone())
  const gap=Math.hypot(actual.x,actual.z,Math.max(0,Math.abs(actual.y)-131))*.001
  if(gap>grip){grip=gap;one=[t,run.velocity,run.reach,run.leanIn,run.lean,run.switchHand]}
  assert.ok(baton?.visible)
 }else if(baton)assert.ok(!baton.visible)
 count++
}
for(const stature of [0,3,6]){
 const a=createStudent({stature,shape:stature/3})
 for(let j=0;j<5;j++)for(let k=0;k<150;k++){
  const r=heat(100,2)
  r.rows[0].v=[0,3,5,7,9.3][j]
  r.rows[0].d=k*.42;r.rows[0].stride=k/75
  check(a,position(r,0),k*16)
 }
 const h=heat(400,4)
 while(!h.end){
  const i=running(h),r=h.rows[i]
  if(i<3&&r.d>94)power(h,i+1,true)
  power(h,i,!(r.d>21&&r.d<34||r.d>58&&r.d<71))
  if(r.d>94)gesture(h,i)
  const p=position(h,i)
  check(a,p,h.time)
  if(i<3&&r.d>90){
   const b=position(h,i+1)
   check(a,b,h.time)
   if(r.d>99.93){
    const palm=a.group.getObjectByName('左手').localToWorld(V(26,-95,-3))
    check(a,p,h.time)
    const dst=a.group.getObjectByName('右手').localToWorld(V(-26,-95,-3))
    palm.x+=.748
    if(palm.distanceTo(dst)>passing){passing=palm.distanceTo(dst);miss=[h.time,...palm.toArray().map(clip),...dst.toArray().map(clip)]}
   }
  }
  advance(h,h.time+10)
 }
 for(let i=0;i<4;i++)check(a,position(h,i,h.end+5290),h.end+5290)
 a.dispose()
}
console.log({count,contact,soleMin,highest,bad,grip,one,passing,miss,ground})
assert.ok(bad===0&&soleMin>-.006&&highest<2.1&&grip<.018&&passing>.08&&passing<.222)
