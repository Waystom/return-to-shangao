import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const press=(p,sel)=>p.locator(sel+':visible').first().click()
const pass='#spot=116&time=0&sky=exam'
const pair=!!process.env.PAIR
const capture=async(p,label,prefix)=>{
 await p.waitForSelector('#signBar [data-sign=save]',{timeout:18000})
 await p.click('#signBar [data-sign=save]')
 await p.waitForSelector('#keepPic[open]')
 await p.shot(label)
 const file=p.waitForEvent('download')
 await p.click('#keepPic [data-keep=download]')
 await (await file).saveAs('qa/stills/'+(prefix||'')+label+'.png')
 await p.click('#keepPic [data-keep=close]')
}
const gate=async p=>{
 await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 const row=await p.evaluate(()=>[__qa.live.motion.getPose(),__qa.live.motion.weather.skyMode])
 console.log(row)
 assert.equal(row[1],'exam')
 assert.ok(row[0].zone==='campus'&&Math.abs(row[0].y+99.466)<.01)
 await p.waitForFunction(()=>document.querySelector('#interact').textContent.includes('举牌留影'),undefined,{timeout:13000})
}
const button='#signMenu [data-sign=hold]'
await run(async(a,next)=>{
 await a.click('#coverPlay')
 await a.click('#recess [data-picks=stroll]')
 await a.click('#recess [data-choice=exam]')
 await gate(a)
 await a.shot('gate-entry')
 let b
 if(pair){
  b=await next(pass,true);await gate(b)
  await b.evaluate(()=>{
   const q=__qa,m=q.live.motion
   if(m.third)m.action('view')
   q.pos(2.025,-102.61,-.039,-.152,0)
   m.sendLocation(true)
  })
  await b.waitForTimeout(300)
 }
 await a.key('q')
 await a.waitForSelector(button,{timeout:9000})
 assert.equal(await a.locator(button).count(),6)
 await a.shot('gate-cards')
 await a.click(button+'[data-style="0"]')
 await a.waitForFunction(()=>__qa.live.signs.active?.t>1.124,undefined,{timeout:14000})
 if(b){
  const peers=await b.evaluate(()=>[...__qa.live.signs.poses.values()].map(q=>q.gesture))
  console.log(peers)
  assert.equal(peers[0].style,0)
  await b.shot('gate-wave',65)
 }
 await a.shot('gate-smile',5)
 await capture(a,'gate-print',process.env.PREFIX)
 await a.key('Shift+u')
 await press(a,'button[data-sign=cards]')
 assert.equal(await a.locator(button).count(),6)
 await a.click('#signMenu [data-sign=writeHere]')
 await a.waitForSelector('input[name=sceneSky]:checked',{state:'attached',timeout:8200})
 assert.equal(await a.locator('input[name=sceneSky]:checked').inputValue(),'exam')
 await a.shot('gate-write')
 await a.closePage()
 if(b){
  await b.evaluate(()=>{
   const q=__qa,m=q.live.motion
   q.pos(1.212,-94.018,.04,0,0)
   m.sendLocation(true)
  })
  await b.waitForFunction(()=>document.querySelector('#interact').textContent.includes('举牌留影'),undefined,{timeout:6500})
  await b.tap('#interact')
  await b.shot('gate-touch-menu')
  await b.tap(button+'[data-style="2"]')
  await b.waitForFunction(()=>__qa.live.signs.active?.t>1.32,undefined,{timeout:14500})
  await b.shot('gate-touch-pose',50)
  await capture(b,'gate-touch-print',process.env.PREFIX)
 }
 console.log('✓ Exam crossing, gesture, souvenir and story')
})
