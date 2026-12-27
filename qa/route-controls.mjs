// Check that both route buttons can be pressed in the normal in-game HUD.
import assert from 'node:assert/strict'
import {run} from './basic.mjs'
await run(async A=>{
 const origin=new URL(A.url()).origin
 await A.goto(origin+'/#route=83.74.15')
 await A.tap('[data-route=enter]')
 await A.waitForSelector('#routeLens',{timeout:120000})
 await A.waitForTimeout(1000)
 const issues=[]
 for(const [width,height] of [[320,568],[360,640],[375,812],[390,844],[412,915],[541,801],[768,1024],[1024,768],[844,390],[667,375],[568,320]]){
  await A.setViewportSize({width,height})
  await A.waitForTimeout(125)
  const state=await A.evaluate(()=>{
   const hit=[]
   const subjects=['#routeQuick','#routeLens']
   const others=['.presence','#location','nav','#lesson','#operate','#actions','#touchWalk','#socialDock','#chatNook']
   const rect=sel=>document.querySelector(sel)?.getBoundingClientRect()
   for(const sel of subjects){
    const r=rect(sel)
    if(!r||r.width<=0||r.height<=0){hit.push(sel+' hidden');continue}
    if(r.left<0||r.top<0||r.bottom>innerHeight||r.right>innerWidth)hit.push(sel+' clipped')
    const at=document.elementFromPoint(r.left+r.width*.5,r.top+r.height*.5)
    if(!at?.closest(sel))hit.push(sel+' hit '+at?.outerHTML?.slice(0,32))
    for(const o of others){
     const b=rect(o)
     if(b?.height>0&&b.width>0&&Math.min(b.right,r.right)>Math.max(b.left,r.left)+1&&Math.min(b.bottom,r.bottom)>Math.max(b.top,r.top)+1)hit.push(sel+' meets '+o)
    }
   }
   return {hit,weather:document.getElementById('weatherLine').textContent}
  })
  if(state.hit.length)issues.push([width,state.hit])
  if([320,360,390,568,667,844].includes(width)||state.hit.length)await A.shot('routeHUD'+width,40)
  console.log(width,'×',height,state.hit.join(' / ')||'clear')
 }
 assert.deepEqual(issues,[])
},true)
