import {run} from './basic.mjs'
import assert from 'node:assert/strict'
await run(async p=>{
 if(process.env.SMOOTH&&await p.getAttribute('#coverGraphics','aria-pressed')==='false')await p.click('#coverGraphics')
 await p.click('#start');await p.play()
 assert.ok(await p.evaluate(()=>!!globalThis.__qa),'Use npm run dev first')
 await p.evaluate(()=>{
  const w=__qa.live.motion.weather
  w.choose(0)
  const style=document.createElement('style')
  style.textContent='#ui,#liveToast{visibility:hidden!important}'
  document.head.appendChild(style)
 })
 await p.key('v')
 const trail=async (x,y,yaw,pitch,w,day=0)=>{
  await p.evaluate(({x,y,yaw,pitch,w,day})=>{
   const q=__qa,weather=q.live.motion.weather
   weather.choose(day);weather.chooseSky(w)
   q.pos(x,y,yaw,pitch,0);q.draw()
  },{x,y,yaw,pitch,w,day})
  await p.waitForTimeout(311)
 }
 const walk=async n=>{
  await p.keyboard.down('KeyW');await p.waitForTimeout(n);await p.keyboard.up('KeyW')
  await p.waitForTimeout(250)
 }
 const inspect=()=>p.evaluate(()=>__qa.traceStatus())
 const lookDown=()=>p.evaluate(()=>{
  const q=__qa,s=q.get()
  q.pos(s.px,s.py,s.yaw+Math.PI,-.76)
 })
 await trail(-70.95,135.5,0,-.1,'snow')
 await walk(2080);await lookDown()
 const marks=await inspect()
 assert.ok(marks.count>=3&&marks.visible,JSON.stringify(marks))
 for(let i=1;i<marks.count;i++)assert.notEqual(marks.prints[i][3],marks.prints[i-1][3])
 await p.shot('snowTrail',440)
 await trail(-69.93,141.2,.31,-.28,'pour')
 await p.shot('pourCourt',720)
 assert.equal((await inspect()).count,0)
 await trail(-48.51,-24.3,0,-.2,'pour')
 await walk(1530)
 const indoors=await inspect()
 assert.equal(indoors.count,0,JSON.stringify(indoors))
 await p.shot('poolShelter',260)
 await trail(.5,-109,0,-.12,'pour')
 await walk(1900)
 await p.shot('pourGate',320)
 assert.ok((await inspect()).count>0)
 await lookDown();await p.shot('puddleTrail')
 await trail(.5,-103,0,.065,'snow')
 await p.shot('snowGate',360)
 await trail(.5,-103,0,.065,'clear')
 assert.ok(!(await inspect()).visible)
 await p.shot('dayGate',360)
 await trail(-127,65.35,-1.58,-.18,'rain',1)
 await p.shot('duskBridge',510)
 await trail(-130.9,65.7,0,-.22,'pour',0)
 await p.shot('pourWater',710)
 await trail(-130.9,65.7,0,-.12,'snow',0)
 await p.shot('snowCanal',610)
 assert.ok(!(await p.evaluate(()=>__qa.renderer().getContext().getError())))
 console.log('✓ Alternating shoe impressions',marks.count,'roof shelter',indoors.count,'clear resets, no GL errors')
})
