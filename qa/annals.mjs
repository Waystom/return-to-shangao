import {takeView} from '../src/live/window-view.mjs'
import {walkGrid} from '../tools/walk-grid.mjs'
import {cameraHash,frameLink} from '../shared/camera-place.mjs'
import {footPairs} from '../src/grounds/annals.mjs'
import assert from 'node:assert/strict'
const g=walkGrid()
const [name,x,y,yaw,pitch]=g.locs[96]
const p={zone:'campus',x,y,yaw,pitch,u:0}
const count=footPairs.length
let checked=0
assert.equal(count,9)
for(const vertical of [false,true]){
 const a=takeView(p,vertical)
 assert.ok(a&&a.id==='gallery')
 assert.deepEqual([a.x,a.y],[p.x,p.y])
 for(const d of [{zone:'street'},{x:-51.14},{u:2},{action:'sit'},{action:'jump'},{y:0}])assert.equal(takeView({...p,...d}),undefined)
 const frame={...p,z:g.height(x,y),moment:{lens:a.lens,time:0,sky:'clear'}}
 assert.deepEqual(frameLink(cameraHash(frame)).moment.lens,a.lens)
}
for(let i=-12;i<=12;i++){
 const d=i/9
 g.pos(x+d,-22,0)
 for(let j=0;j<=1075;j++){
  const k=-22+j*.04
  assert.ok(g.walk(x+d,k),[d,k])
  checked++
  g.pos(x+d,k,0)
 }
}
console.log('✓ '+checked+' samples along gallery to 2nd teaching block, '+2*count+' blue posts, both shutter formats')
