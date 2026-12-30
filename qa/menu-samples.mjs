import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const sizes=[[1280,766],[390,844],[320,568],[844,390],[990,580],[1366,620],[744,811]]
await run(async(a,next)=>{
 const b=await next('',true)
 for(const [w,h] of sizes){
  const p=w<900?b:a
  await p.setViewportSize({width:w,height:h})
  await p.shot('arrival'+w,225)
  await p.click('#coverPlay:visible,#widePlay:visible')
  await p.shot('games'+w,266)
  await p.key('Escape')
  const bad=await p.evaluate(()=>{
   const all=document.querySelectorAll('#cover button,#cover input,#cover h1,#cover .foot')
   const failures=[]
   for(const v of all){
    if(!v.clientWidth)continue
    if(v.clientWidth+3<v.scrollWidth||v.getBoundingClientRect().left<0||v.getBoundingClientRect().right>innerWidth+2)failures.push(v.id)
   }
   return failures
  })
  if(bad.length)console.log(w,'overflow',bad)
  assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('.bin?'))),false)
 }
})
