import {T} from '../src/vendor/district117.mjs'
import {createStudent} from '../src/live/student.mjs'
import {stature} from '../src/live/student-look.mjs'
import {motions,meet} from '../shared/gestures.mjs'
import assert from 'node:assert/strict'
const top=(a,b)=>Math.min(a,b)*.787+.306
const V=(...v)=>new T.Vector3(...v)
let worst=0,pairs=0,stats={},frames=0
for(let shape=0;shape<4;shape++)for(let h=0;h<=6;h++){
 const look={shape,stature:h,uniform:shape,hair:shape,bag:shape}
 const p=createStudent(look,true)
 p.group.updateMatrixWorld(true)
 const hand=p.group.getObjectByName('右手'),bones=[]
 p.group.traverse(o=>{if(o.isBone)bones.push(o)})
 const people=[{x:1.03,y:40,z:5.31,yaw:-2.72},{x:2.47,y:41.13,z:5.32,yaw:3.09}]
 const gap=.75
 for(const [kind,{span,peak}] of Object.entries(motions)){
  for(let h2=0;h2<(kind==='five'?7:1);h2++){
   const high=top(stature(look),stature({stature:h2}))
   let prev=null
   for(let n=0;n<=Math.ceil(span*60);n++){
    const t=n/60
    p.animate({t:4.12+t,gesture:{t,kind,span,gap,top:high}},1/60)
    frames++
    for(let i=0;i<bones.length;i++){
     assert.ok(Number.isFinite(bones[i].quaternion.w))
     if(prev){
      const angle=bones[i].quaternion.angleTo(prev[i])
      if(angle>(stats[kind]?.angle||0))stats[kind]={angle,bone:bones[i].name,h,h2,t}
     }
    }
    prev=bones.map(b=>b.quaternion.clone())
   }
   if(kind!=='five')continue
   const {pair,mid}=meet(people,peak)
   for(let i=0;i<2;i++){
    const a=pair[i]
    p.group.position.set(a.x,a.z,-a.y);p.group.rotation.y=-a.yaw
    p.animate({t:4.12+peak,gesture:{t:peak,kind,span,gap,top:high}},1/60)
    p.group.updateMatrixWorld(true)
    const palm=hand.localToWorld(V(-25,-56,0))
    worst=Math.max(worst,palm.distanceTo(V(mid.x,mid.z+high,-mid.y)))
    pairs++
   }
  }
 }
 p.dispose()
}
console.log('Palms',pairs,'max deviation (mm)',worst*1e3,'frames',frames,'max rotation',stats)
assert.ok(worst<.009)
for(const {angle} of Object.values(stats))assert.ok(angle<.6)
