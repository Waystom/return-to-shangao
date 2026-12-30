// Reproducible browser entry report. Disposable loopback scope by default.
// A manual HTTPS check observes only our anonymous tab, when the site is idle.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const target=process.argv[2]?.startsWith('https://')?new URL(process.argv[2]):null
if(target)assert.equal(target.origin+'/',target.href)
const down=Number(process.env.DOWN||0),rtt=Number(process.env.RTT||0)
const smooth=process.argv.includes('--smooth'),runs=Number(process.env.RUNS||1)
if(target)assert.ok(!down&&!rtt&&runs===1)
await run(async p=>{
 const origin=target?.origin||new URL(p.url()).origin
 if(target){
  const health=await(await fetch(origin+'/health',{signal:AbortSignal.timeout(12000)})).json()
  if(!health.ok||health.online||health.quiz){console.log('Site is in use. Skipping anonymous visit.');return}
 }
 await p.addInitScript(({profile})=>{
  localStorage.setItem('sg120.graphics',JSON.stringify(profile))
  const rec=window.entryStats={changes:[],tasks:[],frames:[],errors:[]}
  new PerformanceObserver(batch=>{for(let t of batch.getEntries())if(t.startTime>=rec.start)rec.tasks.push([Math.round(t.startTime-rec.start),Math.round(t.duration)])}).observe({type:'longtask'})
  document.addEventListener('DOMContentLoaded',()=>{
   const label=id=>document.getElementById(id)
   let last='',t=0
   label('start').addEventListener('click',()=>{
    t=rec.start=performance.now()
    const update=()=>{
     const next=performance.now(),name=label('bootLabel').textContent
     if(last!==name){rec.changes.push([Math.round(next-rec.start),name]);last=name}
     if(!rec.shown&&!label('ui').hidden&&label('cover').hidden)rec.shown=Math.round(next-rec.start)
     rec.frames.push(next-t)
     t=next
     if(!rec.shown||next<rec.start+rec.shown+7000)requestAnimationFrame(update)
    }
    requestAnimationFrame(update)
   },{capture:true,once:true})
  })
 },{profile:smooth?'smooth':'detail'})
 let cdp
 if(down||rtt){
  cdp=await p.context().newCDPSession(p)
  await cdp.send('Network.enable')
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:rtt,downloadThroughput:down||-1,uploadThroughput:250000})
 }
 p.setDefaultTimeout(target?180000:96000*(+process.env.QA_WAIT||1))
 for(let i=0;i<runs;i++){
  const goal=origin+'/'
  const started=Date.now()
  await p.goto(goal,{waitUntil:'domcontentloaded',timeout:76000})
  await p.waitForSelector('#start:enabled')
  const shell=Date.now()-started
  if(target)assert.equal(await p.evaluate(()=>!!window.__qa),false)
  const version=await p.title()
  await p.click('#start')
  await p.waitForFunction(()=>!!window.entryStats.shown)
  const read=async()=>p.evaluate(()=>{
   const rec=window.entryStats,doc=performance.getEntriesByType('navigation')[0]
   const assets=performance.getEntriesByType('resource').filter(e=>e.name.includes('/assets/'))
   const simple=v=>Math.round(v)
   const aw=assets.filter(e=>!e.name.includes('photos/')&&!e.name.includes('/district/'))
   const seen=aw.map(e=>[new URL(e.name).pathname.split('/').at(-1),simple(e.startTime-rec.start),simple(e.responseStart-rec.start),simple(e.responseEnd-rec.start),e.transferSize,e.encodedBodySize,e.nextHopProtocol])
   const progress=window.__qa?.details?.()
   return {shellBytes:doc.transferSize,first:rec.shown,ms:simple(performance.now()-rec.start),transferred:aw.reduce((n,e)=>n+e.transferSize,0),longest:Math.max(...rec.tasks.map(t=>t[1])),stages:rec.changes,assets:seen,progress}
  })
  const common={version,run:i+1,down,rtt,smooth,shell}
  console.log('ARRIVED',JSON.stringify({...common,...await read()}))
  assert.ok(await p.locator('#cover').isHidden())
  if(process.env.PREVIEW)await p.shot('first'+i,30)
  if(process.env.SETTLE){
   await p.waitForTimeout(Number(process.env.SETTLE))
   console.log('IDLE',JSON.stringify({...common,...await read()}))
   if(process.env.PREVIEW)await p.shot('settled'+i,20)
  }
 }
 if(cdp)await cdp.detach()
})
