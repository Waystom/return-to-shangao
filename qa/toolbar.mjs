import assert from 'node:assert/strict'
import {run} from './basic.mjs'
const sizes=[[320,568],[360,640],[390,844],[430,932],[768,1024],[1024,768],[844,390],[667,375],[568,320],[480,320],[1366,768]]
const tools=['#walkFilm','#walkRoll','#walkCycle','#aerial','#time','#walk','#exteriorWalk','#districtOpen','#photos','#help','#walkAudio','#quietView']
await run(async p=>{
 await p.tap('#start');await p.play()
 const issues=[]
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});await p.waitForTimeout(90)
  const problems=await p.evaluate(()=>{
   const selectors=['#location','.presence','#walkingBar','#bbQuick','#touchWalk','#chatNook','#socialDock','#actions']
   const bad=[],boxes=[]
   for(const sel of selectors){
    const r=document.querySelector(sel).getBoundingClientRect()
    if(!r.width||!r.height)continue
    if(r.left<-.5||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+1)bad.push(sel+' clipped')
    for(const [name,t] of boxes)if(Math.min(t.right,r.right)>Math.max(t.left,r.left)+1&&Math.min(t.bottom,r.bottom)>Math.max(t.top,r.top)+1)bad.push(name+' overlaps '+sel)
    boxes.push([sel,r])
   }
   return bad
  })
  if(problems.length||width===320||width===390||width===568)await p.shot('tools'+width,25)
  await p.tap('#moreWalk')
  await p.locator('#walkingTools:visible').waitFor()
  for(const t of tools)if(!await p.isVisible(t))problems.push('missing '+t)
  if(await p.evaluate(()=>document.getElementById('walkingTools').scrollWidth>document.getElementById('walkingTools').clientWidth+1))problems.push('tools too wide')
  if([320,390,568,1366].includes(width))await p.shot('toolsOpen'+width,40)
  await p.key('Escape');await p.waitForSelector('#walkingTools',{state:'hidden'})
  if(problems.length)issues.push({width,height,problems})
 }
 console.log('Toolbar',sizes.length,JSON.stringify(issues))
 await p.setViewportSize({width:390,height:844})
 await p.tap('#moreWalk')
 const prev=await p.getAttribute('#walkAudio','aria-pressed')
 await p.tap('#walkAudio')
 assert.notEqual(await p.getAttribute('#walkAudio','aria-pressed'),prev)
 await p.tap('#quietView')
 assert.ok(await p.isHidden('#schoolHud'))
 const y=await p.evaluate(()=>__qa.get().py)
 await p.keyboard.down('w');await p.waitForTimeout(370);await p.keyboard.up('w')
 const y2=await p.evaluate(()=>__qa.get().py)
 assert.ok(y2>y+.1)
 assert.ok(await p.isHidden('#schoolHud'))
 await p.shot('quietGate');await p.tap('#restoreUI')
 assert.ok(await p.isVisible('#schoolHud'))
 await p.tap('#recessNow')
 await p.waitForSelector('#recess[open]')
 await p.key('Escape')
 await p.tap('#moreWalk')
 await p.tap('#aerial')
 await p.waitForSelector('#airExit')
 await p.tap('#airExit')
 await p.waitForSelector('#schoolHud:visible')
 await p.tap('#moreWalk')
 await p.tap('#exteriorWalk')
 await p.waitForSelector('#exteriorStops:visible')
 await p.shot('toolsStreet')
 await p.tap('#moreWalk')
 await p.tap('#exteriorWalk')
 await p.waitForSelector('#exteriorStops',{state:'hidden'})
 await p.evaluate(()=>__qa.pos(-71.5,141.2,0,-.13))
 await p.waitForFunction(()=>document.querySelector('#interact').textContent.includes('羽毛球'))
 await p.shot('toolsNet')
 await p.tap('#interact')
 await p.waitForSelector('#sgBird[data-mode=menu]')
 await p.tap('#sgBird button[data-bird=close]')
 await p.tap('#map');await p.waitForSelector('#sheet:visible')
 console.log('✓ Audio, clear walking, activities, aerial, street, court context, map')
 assert.deepEqual(issues,[])
},true)
