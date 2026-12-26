// Browser-side responsiveness measurements. No dev hooks and no cloud traffic.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
await run(async(A)=>{
 await A.addInitScript(()=>{
  const rec=window.entry={tasks:[],stages:[],gaps:[]}
  new PerformanceObserver(list=>{
   for(const it of list.getEntries())if(it.startTime>=rec.start)rec.tasks.push([it.startTime-rec.start,it.duration].map(Math.round))
  }).observe({type:'longtask'})
  document.addEventListener('DOMContentLoaded',()=>{
   const start=document.getElementById('start'),label=document.getElementById('bootLabel'),info=document.getElementById('bootInfo')
   start.addEventListener('click',()=>{
    let when=rec.start=performance.now()
    const loop=()=>{
     const now=performance.now()
     rec.gaps.push(Math.round(now-when));when=now
     if(!document.querySelector('#ui').hidden){rec.finish=Math.round(now-rec.start);return}
     requestAnimationFrame(loop)
    }
    requestAnimationFrame(loop)
    new MutationObserver(()=>rec.stages.push([Math.round(performance.now()-rec.start),label.textContent,info.textContent,Number(document.querySelector('#bootBar').getAttribute('aria-valuenow'))]))
      .observe(label.parentNode,{childList:true,subtree:true,characterData:true})
   },true)
  })
 })
 await A.reload()
 const session=process.argv.includes('--profile')&&await A.context().newCDPSession(A)
 if(session){
  await session.send('Profiler.enable')
  await session.send('Profiler.setSamplingInterval',{interval:2300})
  await session.send('Profiler.start')
 }
 await A.click('#start')
 await A.play()
 if(session){
  const {profile:{nodes,samples,timeDeltas}}=await session.send('Profiler.stop')
  const db=new Map(nodes.map(n=>[n.id,{name:n.callFrame.functionName||'@'+n.callFrame.lineNumber,self:0,sum:0}]))
  for(const n of nodes)for(const kid of n.children||[])db.get(kid).parent=db.get(n.id)
  for(let i=0;i<samples.length;i++){
   let n=db.get(samples[i]),d=timeDeltas[i]/1000
   n.self+=d
   while(n){n.sum+=d;n=n.parent}
  }
  const keep=[...db.values()].filter(n=>n.sum>135||n.self>69)
  for(const n of keep.sort((a,b)=>b.sum-a.sum).slice(0,52))console.log('TIME',Math.round(n.sum),Math.round(n.self),n.name,'<',n.parent?.name)
  await session.detach()
 }
 const res=await A.evaluate(()=>window.entry)
 const results={finishMS:res.finish,maxGap:Math.max(...res.gaps),frames:res.gaps.length,longest:Math.max(...res.tasks.map(r=>r[1])),tasks:res.tasks.filter(r=>r[1]>100),stages:res.stages.filter(r=>!/载入校园/.test(r[1])).slice(-8)}
 console.log(JSON.stringify(results))
 assert.ok(res.finish)
 if(!process.argv.includes('--baseline')){
  assert.ok(res.stages.some(r=>/搭建|布置|教室|整理/.test(r[1])))
  assert.ok(res.gaps.length>12)
  const events=res.stages
  assert.ok(events.every(([t,stage,label,n],i)=>Number.isInteger(n)&&n>=0&&n<=100&&
   (i===0||events[i-1][3]<=n)&&(!label.endsWith('%')||label===n+'%')))
  assert.equal(events.at(-1)[3],100)
  assert.ok(events.some(r=>r[2].includes(' MB')))
 }
})
