import {run} from './basic.mjs'
import {length,stops} from '../shared/bike.mjs'
import assert from 'node:assert/strict'
const back=process.argv.includes('--back')
const night=process.argv.includes('--night')
const day=process.argv.includes('--day')
const key=back?'back':'out'
await run(async a=>{
 const url=new URL(a.url()).origin
 await a.goto(url+'/#ride='+(back?'shop':'gate'))
 await a.click('[data-cycle=start]')
 await a.waitForSelector('#cycleHUD:visible',{timeout:90000})
 await a.evaluate(day=>{
  const q=__qa;q.live.motion.weather.choose(day);q.live.motion.weather.chooseSky('clear')
  const qa=globalThis.cycleRun={since:performance.now(),last:0,max:0,n:0,spans:[],prev:0,lost:0,hard:0,near:0}
  function frame(t){
   if(!q.live.hunt.bike.inGame)return
   const h=q.live.hunt.bike.reading()
   if(qa.last&&h){
    const dt=(t-qa.last)/1000,gap=Math.abs(h.s-qa.prev)
    if(gap>dt*9+.14){qa.hard++;qa.jump=[h.s,gap,dt,h.v]}
    if(!Number.isFinite(h.s+q.cam().position.x+q.cam().position.y))qa.lost++
    qa.spans.push(t-qa.last)
    qa.max=Math.max(gap,qa.max)
   }
   qa.last=t;qa.n++;qa.prev=h.s
   requestAnimationFrame(frame)
  }
  requestAnimationFrame(frame)
 },night?2:day?0:1)
 await a.click('[data-cycle=rush]')
 const sample=[17,47,68,127,179,220,282,289.3,294,308,362,412,541,633,719,788,920,998,1088,1132.7,1144.5,1154.3,1172,1285,1380,1405,1522,1600,1716,1798,1808]
 for(const target of (back?sample.reverse():sample)){
  await a.waitForFunction(([s,b])=>{
   const p=__qa.live.hunt.bike.reading().s
   return b?p<=s:p>=s
  },[target,back])
  console.log(key,target,await a.evaluate(()=>[document.getElementById('cycleNext').innerText.replace(/\n/g,' '),__qa.renderer().info.render.triangles]))
  await a.shot('road'+key+target,1)
 }
 await a.waitForFunction(([s,b])=>__qa.live.hunt.bike.view.s===(b?0:s),[length,back])
 const summary=await a.evaluate(()=>{
  let {since,spans,max,n,hard,lost,jump}=cycleRun
  const seconds=(performance.now()-since)*.001
  spans.sort((a,b)=>a-b)
  const report={seconds,fps:n/seconds,p95ms:spans[Math.floor(spans.length*.95)],max,hard,lost,jump,meters:__qa.live.hunt.bike.view.meters,heap:performance.memory?.usedJSHeapSize}
  return report
 })
 console.log(summary)
 assert.equal(summary.meters,length)
 assert.equal(summary.lost,0)
 assert.ok(summary.seconds>272&&summary.seconds<309)
 await a.shot('road'+key+'Finish')
 await a.click('[data-cycle=park]');await a.click('[data-cycle=leave]');await a.play()
 console.log('✓ full-length journey, correct distance and automatic stop')
})
