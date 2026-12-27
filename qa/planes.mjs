import {walkTo} from './walk-to.mjs'
// Deterministic playthrough. Requires a dev build for step-by-step navigation.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
import {yard,heading,separation} from '../shared/yard.mjs'
import {turnPoints} from './trail.mjs'
import {checkCode} from './check-code.mjs'
const id=process.argv[2]||'shelf',f=yard(id)
const hit=(p,k)=>p.click('#sgHunt[open] [data-hunt="'+k+'"]')
await run(async A=>{
 const host=new URL(A.url()).origin
 await A.goto(host+'/#planes='+id)
 await A.waitForSelector('#sgHunt[open]')
 const sent=[],resets=[]
 A.on('websocket',ws=>{
  ws.on('framesent',d=>sent.push(JSON.parse(d.payload)))
  ws.on('framereceived',d=>{
   if(typeof d.payload!=='string')return
   const m=JSON.parse(d.payload)
   if(m.op==='reset')resets.push(m.pos)
   if(m.t==='error')console.log(m.request,m.message)
  })
 })
 await hit(A,'planes')
 await A.play()
 await A.waitForSelector('#huntField[data-phase=planes]:visible')
 assert.ok(await A.evaluate(()=>!!globalThis.__qa),'Use npm run dev for qa/planes.mjs')
 const pose=()=>A.evaluate(()=>__qa.live.motion.getPose())
 const v=await A.evaluate(()=>__qa.live.hunt.view)
 const start=await pose()
 assert.equal(start.u,f.g.u)
 assert.ok(separation(start,f.spawns[0])<.08)
 console.log('✓ Opened',id,v.phase,'in world',start.place)
 await A.shot(id+'Run')
 await A.key('e')
 await A.waitForFunction(()=>__qa.live.hunt.view.bonus===5000)
 await A.shot(id+'Help')
 const goals=v.planes.slice()
 for(let i=1;i<=5;i++){
  const p=await pose()
  goals.sort((a,b)=>separation(p,a)-separation(p,b))
  const q=goals.shift(),steps=turnPoints(f,p,q,5)
  const result=await walkTo(A,steps,q)
  console.log(i,result,'resets',resets.length,steps.length)
  assert.ok(separation(result,q)<2)
  await A.waitForSelector('#huntField.aimed')
  if(i===1)await A.shot(id+'Pick')
  await A.key('q')
  await A.waitForFunction(i=>__qa.live.hunt.view.group[0].score===i,i,{timeout:4500})
 }
 await A.waitForSelector('#sgHunt[data-mode=end]')
 await A.shot(id+'Results')
 await hit(A,'result')
 const file='qa/stills/'+id+'Run.png'
 await A.waitForSelector('#keepPic[open]')
 const got=A.waitForEvent('download')
 await A.click('#keepPic [data-keep=download]')
 await (await got).saveAs(file)
 checkCode(file,host+'/#planes='+id)
 await A.click('#keepPic [data-keep=close]')
 await hit(A,'again')
 await A.waitForSelector('#huntField[data-phase=planes]:visible')
 await A.click('#huntField [data-hunt=quit]')
 await A.click('#huntField [data-hunt=quit]')
 await A.waitForSelector('#schoolHud:visible')
 assert.ok(Math.abs((await pose()).y+97)<7)
 assert.equal(sent.filter(m=>m.t==='move').some(m=>m.pose.place.includes(f.g.name)),false)
 console.log('✓ All planes picked, replay, leave, no private positions sent on campus wire')
},process.env.MOBILE==='1')
