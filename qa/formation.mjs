import {run} from './basic.mjs'
import assert from 'node:assert/strict'
import {formation} from '../src/live/yearbook-stage.mjs'
import {writeFileSync} from 'node:fs'
import {options} from '../src/live/student-look.mjs'
for(let i=1;i<=48;i++){
 const {slots}=formation(i,0)
 assert.equal(slots.length,i)
 for(const a of slots)for(const b of slots){
  if(a!==b)assert.ok(Math.hypot(a.x-b.x,a.back-b.back)>.6)
 }
}
const actors=Array.from({length:48},(_,i)=>({pose:[1,2,0,0,3,0,2][i%7],look:Object.fromEntries(options.map(o=>[o.key,(i+(o.key==='stature'?3:0))%o.choices.length]))}))
await run(async A=>{
 await A.click('#start');await A.play()
 await A.evaluate(()=>__qa.live.motion.weather.choose(1))
 const list=process.argv.includes('--quick')?[[2,0],[6,1],[9,2]]:[[1,0],[2,0],[4,0],[6,1],[10,2],[16,0],[48,0],[48,1],[48,2]]
 for(const [n,where] of list){
  const info=await A.evaluate(async([where,students])=>{
   const q=__qa,get=()=>{const {px,py,up,day}=q.get();return [px,py,up,day]}
   const before=get(),start=performance.now()
   const canvas=await q.graduationFrame({where,students})
   const smaller=document.createElement('canvas')
   smaller.width=1024;smaller.height=618
   smaller.getContext('2d').drawImage(canvas,0,0,1024,618)
   return {before,after:get(),duration:Math.round(performance.now()-start),data:smaller.toDataURL('image/jpeg',.94)}
  },[where,actors.slice(0,n)])
  assert.deepEqual(info.before,info.after)
  console.log(n,'at',where,info.duration)
  writeFileSync('qa/stills/set'+n+'-'+where+'.jpg',Buffer.from(info.data.split(',')[1],'base64'))
 }
 await A.shot('afterSet')
})
