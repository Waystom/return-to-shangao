import {takeView} from '../src/live/window-view.mjs'
import {walkGrid} from '../tools/walk-grid.mjs'
import {fovFor} from '../src/live/framing.mjs'
import {cameraHash,frameLink} from '../shared/camera-place.mjs'
import {berth} from '../src/grounds/skiff.mjs'
import {reach} from '../src/river.mjs'
import {strict as assert} from 'node:assert'
import {readFileSync,writeFileSync} from 'node:fs'
const g=walkGrid(),spots={}
for(const [i,y] of [-30.68,10.3655,49.384,51.189].entries()){
 for(let u=0;u<=(i===3?0:4);u++){
  for(const vertical of [true,false]){
   const x=i===3?-120.221:-105.221
   g.pos(x,y,u)
   const at={x,y,u,zone:'campus'}
   assert.ok(g.walk(x,y))
   const f=takeView(at,vertical)
   assert.ok(f)
   for(const d of [{zone:'street'},{x:-98},{u:1.5},{action:'jump'},{action:'sit'},{u:5},{y:40}]){
    assert.ok(!takeView({...at,...d}))
   }
   for(let n=0;n<=100;n++)assert.ok(g.walk((f.x-x)*n/100+x,(f.y-y)*n/100+y),[i,u,n,f.x,f.y])
   const lens=f.lens
   const q={...at,x:f.x,y:f.y,z:g.height(f.x,f.y),moment:{lens,time:0,sky:'clear'}}
   const hash=cameraHash(q)
   assert.deepEqual(frameLink(hash).moment.lens,lens)
   if(!vertical)spots['c'+(1+i)+u]=[f.x,f.y,f.yaw,f.pitch,u,0,fovFor(lens)]
  }
 }
}
const path=JSON.parse(readFileSync('src/main.js','utf8').match(/const waterCourse=(.*)/)[1])
const geo=reach(path),uv=geo.attributes.uv
for(const [i,a] of path.entries()){
 const width=a[1]-a[2]
 assert.ok(width>13)
 for(const n of [2*i,2*i+1])assert.ok(Math.abs(uv.getX(n)+uv.getY(n)-width)<.00001)
}
const [x,y,z]=berth
assert.ok(Math.abs(x+130)<5&&y>53&&y<60&&z===-1.587)
if(process.argv.includes('--points'))writeFileSync('tmp/frames.json',JSON.stringify(spots))
console.log('✓ 3 wings × 5 floors and both aspects at the bridge, 32 walks × 101 samples, saved lenses and '+path.length+' bank widths')
