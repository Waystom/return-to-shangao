import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const sizes=[[320,568],[360,640],[375,667],[390,844],[430,932],[540,720],[768,1024],[1024,768],[400,320],[480,320],[568,320],[667,375],[844,390],[1179,573],[1366,768]]
const act=(a,key)=>a.tap('[data-cycle="'+key+'"]:visible')
const issues=[]
const check=async(a,name,shell,buttons=false)=>{
 for(const [width,height] of sizes){
  await a.setViewportSize({width,height})
  await a.waitForTimeout(125)
  const errors=await a.evaluate(({shell,buttons})=>{
   const overlaps=(a,b)=>Math.min(a.right,b.right)-Math.max(a.left,b.left)>1&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>1
   const bad=[]
   for(const sel of shell){
    const el=document.querySelector(sel)
    if(!el||el.hidden){bad.push(sel+' hidden');continue}
    const box=el.getBoundingClientRect()
    if(box.left<-.5||box.top<-.5||box.right>innerWidth+.5||box.bottom>innerHeight+.5||el.scrollWidth>el.clientWidth+3)bad.push(sel+' outside viewport')
    if(buttons){
     const ui=[...document.querySelectorAll('#cycleHUD button,#cycleStatus,#cycleSeat,#cycleCredit,#cycleSpeed')].filter(el=>el.offsetWidth)
     for(let i=0;i<ui.length;i++){
      const b=ui[i],r=b.getBoundingClientRect()
      const key=b.dataset.cycle||b.id
      if(r.left<-.1||r.top<-.1||r.right>innerWidth+.1||r.bottom>innerHeight+.1||b.scrollWidth>b.clientWidth+2)bad.push(key+' clipped')
      for(const other of ui.slice(i+1))if(overlaps(r,other.getBoundingClientRect()))bad.push(key+' collides '+(other.dataset.cycle||other.id))
     }
    }
   }
   return bad
  },{shell,buttons})
  if(width===568||width===390||width===320||errors.length)await a.shot(name+width,15)
  if(errors.length)issues.push([width,height,name,...errors])
 }
}
await run(async a=>{
 await a.goto(new URL('#ride=bus',a.url()).href)
 await check(a,'rideMenu',['#sgCycle','.cycleFrom','#sgCycle footer'])
 assert.ok(await a.evaluate(()=>performance.getEntriesByType('resource').every(e=>!e.name.includes('assets/world'))))
 await act(a,'start')
 await a.waitForSelector('#cycleHUD:visible',{timeout:92000})
 await a.evaluate(()=>__qa.live.motion.weather.choose(0))
 await check(a,'rideTouch',['#cycleHUD'],true)
 await act(a,'invite')
 await check(a,'rideInvite',['#sgCycle','#rideURL','#sgCycle footer'])
 await act(a,'close');await act(a,'park')
 await check(a,'ridePark',['#sgCycle','#sgCycle .huntSheet','#sgCycle footer'])
 await act(a,'leave');await a.play()
 console.log('Bicycle controls',JSON.stringify(issues))
 assert.deepEqual(issues,[])
},true)
