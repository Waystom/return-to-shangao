import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const menu='#sgHunt[open][data-mode="menu"]'
const click=(p,k)=>p.click('#sgHunt[open] [data-hunt="'+k+'"]')
await run(async (a,next)=>{
 const p=await next('#hide')
 await p.waitForSelector(menu)
 await p.shot('huntMenu')
 await click(p,'single')
 await p.click('[data-area="wing"]')
 await p.shot('planesMenu')
 const mobile=await next('#planes=meal',true)
 await mobile.waitForSelector(menu)
 for(const [w,h] of [[390,844],[320,568],[568,320],[844,390],[412,915],[768,1024]]){
  await mobile.setViewportSize({width:w,height:h})
  await mobile.shot('planesMenu'+w,110)
  const data=await mobile.evaluate(()=>{
   const window=document.querySelector('#sgHunt')
   const list=[...window.querySelectorAll('button,.huntSheet,input,footer')].filter(e=>e.clientWidth)
   return {wide:list.filter(o=>o.scrollWidth-o.clientWidth>2).map(o=>o.textContent.slice(0,22)),overflow:window.scrollHeight-window.clientHeight}
  })
  console.log(w,h,data)
  assert.ok(data.wide.length===0&&data.overflow<=2)
 }
 await click(mobile,'close')
 assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('.bin?'))),false)
 await click(p,'group')
 await click(p,'card')
 await p.waitForSelector('#sendCard[open] [data-card=save]:enabled')
 await p.key('Escape')
 await click(p,'close')
})
