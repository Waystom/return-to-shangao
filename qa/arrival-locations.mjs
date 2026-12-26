// Development build only. Use the real decoded collision grid and classroom doors.
import {run} from './basic.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {roomAt} from '../shared/fixtures.mjs'
const ids=JSON.parse(readFileSync('src/album.json','utf8')).map(r=>r[2])
await run(async A=>{
 assert.ok(await A.evaluate(()=>!!globalThis.__qa),'use npm run dev for the collision grid')
 await A.click('#start');await A.play()
 const all=await A.evaluate(ids=>{
  const q=globalThis.__qa
  q.recording=true
  const result=ids.map(n=>{
   const spots=[]
   for(let i=0;i<8;i++){
    q.jump(n-1)
    q.live.motion.lineUp(i)
    const {px,py,up,yaw,pitch}=q.get()
    const z=q.height(px,py)
    spots.push([px,py,z,up,yaw,pitch,q.can(px,py,up)])
   }
   return [n,spots]
  })
  q.recording=false
  return result
 },ids)
 const counts={},tight=[]
 let max=0,blocked=[],clash=[]
 for(const [id,spots]of all){
  const [x,y,z,u,a,b]=spots[0]
  const places=[]
  for(const [X,Y,Z,U,A,B,valid]of spots){
   assert.equal(U,u);assert.equal(A,a);assert.equal(B,b)
   assert.equal(roomAt(x,y,u),roomAt(X,Y,U))
   assert.ok(Math.abs(Z-z)<=.211, 'change in floor '+id)
   if(!valid)blocked.push(id)
   max=Math.max(max,Math.hypot(X-x,Y-y))
   if(places.some(([p,q])=>p===X&&q===Y))continue
   if(places.some(([p,q])=>Math.hypot(p-X,q-Y)<.64))clash.push(id)
   places.push([X,Y])
  }
  counts[places.length]=(counts[places.length]||0)+1
  if(places.length<8)tight.push([id,places.length])
 }
 console.log(JSON.stringify({counts,tight,max,blocked,clash}))
 assert.equal(blocked.length+clash.length,0)
 assert.equal(counts[8],ids.length)
 assert.ok(max<=2.86)
})
