import {run} from './basic.mjs'
import {checkCode} from './check-code.mjs'
import assert from 'node:assert/strict'
const hit=(p,k)=>p.locator('#sgBird [data-bird="'+k+'"]').first().click()
const visible=(p,k)=>p.waitForSelector(k,{timeout:50000})
const done='#sgBird[open][data-mode=end]'
await run(async(A)=>{
 const host=new URL(A.url()).origin,url=host+'/#bird=solo'
 await A.goto(url)
 await visible(A,'#birdNick')
 await A.fill('#birdNick','饮冰')
 await A.shot('birdIntro')
 await hit(A,'start')
 await visible(A,'#birdHUD:visible')
 await A.click('[data-cue=audio]')
 await visible(A,'[data-cue=audio][aria-pressed=true]')
 await A.shot('birdBoard',550)
 for(let i=1;i<=9;i++){
  await A.waitForFunction(i=>__qa.live.hunt.view.turn===i,i)
  const target=A.locator('.birdCells .star')
  if(i%2===1)await target.click()
  else{
   const {lane,depth}=await A.evaluate(()=>__qa.live.hunt.view.goal)
   await A.key('Digit'+(depth*3+2+lane))
  }
  assert.equal(await target.getAttribute('aria-pressed'),'true')
  if(i===1){
   await A.key('Space')
   await A.shot('birdFlight',400)
  }
  await A.waitForFunction(()=>document.querySelector('.birdTiming').dataset.step==='clean'&&!document.querySelector('.birdScale i').hidden,null,{timeout:8500,polling:'raf'})
  if(i%2)await A.key('Space')
  else await A.locator('[data-cue=swing]').click()
  const state=await A.evaluate(()=>__qa.live.hunt.view)
  console.log(i,'of 9',state.total,state.spots,state.next?.grade)
  if(i===2||i===4||i===5||i===7)await A.shot('birdPlay'+i,({2:981,4:471,5:585,7:1246})[i])
 }
 await visible(A,done)
 await A.shot('birdSoloResult')
 const state=await A.evaluate(()=>__qa.live.hunt.view)
 console.log('Finished',state.total,state.clean,state.chart)
 assert.equal(state.spots,9)
 assert.ok(state.total>=370)
 assert.equal(state.reason,'training')
 assert.deepEqual(state.chart[0],Array(9).fill(1))
 await hit(A,'ticket')
 const got=A.waitForEvent('download')
 await A.click('#keepPic [data-keep=download]')
 const file='qa/stills/BirdRun.png'
 await (await got).saveAs(file)
 checkCode(file,url)
 await A.click('#keepPic [data-keep=close]')
 await hit(A,'again');await visible(A,'#birdHUD:visible')
 await A.key('Escape')
 await A.click('[data-cue=stay]')
 await A.click('[data-cue=leave]')
 await A.click('[data-cue=confirm]')
 await visible(A,'#schoolHud:visible')
 const after=await A.evaluate(()=>[__qa.live.hunt.view,__qa.live.session.huntActors,__qa.live.motion.getPose()])
 assert.deepEqual(after.slice(0,2),[null,null])
 assert.ok(Math.abs(after[2].x+71)>8)
 console.log('✓ Solo with nine different targets, aiming by tap and number, ticket QR, rematch, cancelling exit and returning to campus')
})
