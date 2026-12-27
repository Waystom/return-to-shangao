import assert from 'node:assert/strict'
import {makeStoryIndex,storiesAt} from '../src/live/story-near.mjs'
import {spawn} from '../server/validate.mjs'
import {performance} from 'node:perf_hooks'
const origin={...spawn(),x:-4,y:11.98,yaw:0}
const make=(id,x,y,z=0,zone='campus',owner='me')=>({id:String(id),title:'重逢',owner,at:id,pose:{...origin,x,y,z,zone}})
const list=[make(1,-4,13),make(2,-3.88,13.03),make(3,-4,10),make(4,-4,12,3),make(5,-4,12.1,0,'street'),
 make(7,-4,13,0,'campus','hidden'),make(6,-4,15)]
const index=makeStoryIndex(list)
const groups=storiesAt(index,origin,id=>id==='hidden')
assert.deepEqual(groups.map(g=>g.entries.map(a=>a.id)),[['1','2'],['6'],['3']])
let queries=0
const same=Array.from({length:2000},(_,i)=>make(i,-4,13))
const wall=storiesAt(makeStoryIndex(same),origin,()=>false,(x,y,z,u,v,w,len)=>{queries++;return len*.4})
assert.equal(wall.length,0);assert.equal(queries,1)
const batch=makeStoryIndex(Array.from({length:2000},(_,i)=>make(i,(i*151)%312-210,(i*17)%400-128)))
const begin=performance.now()
for(let i=0;i<1800;i++)storiesAt(batch,{...origin,x:Math.cos(i)*21,y:Math.sin(i*4)*30},()=>false)
console.log('✓ Cross tile edges, zone, audience, height, gaze, wall, 2000 crowded posts + 1800 checks in '+(performance.now()-begin).toFixed(1)+'ms (distributed)')
