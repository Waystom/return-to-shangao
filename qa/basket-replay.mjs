import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {readFileSync} from 'node:fs'

await run(async p=>{
 const mobile=!!process.env.MOBILE
 async function task(k,i=''){
  const loc=p.locator('#bbGame [data-do='+k+']'+(i===''?'':'[data-arg="'+i+'"]'))
  return mobile?loc.tap():loc.click()
 }
 await p.click('#start');await p.play()
 await p.do('hoops')
 await p.selectOption('#bbCourts',process.env.COURT||'c1')
 await p.do('bbSolo')
 const play=()=>p.waitForSelector('#bbShoot:enabled',{timeout:10000})
 const seconds=()=>p.locator('#replayTime').evaluate(e=>+e.value)
 const state=()=>p.evaluate(()=>{
  const s=__qa.live.session
  const g=Array.from(s.courts.values()).find(g=>g.ids[0]===s.id)
  return [g.id,g.seq,g.scores[0],g.charge]
 })
 await play()
 async function shot(ms){
  await p.evaluate(async ms=>{
   const b=document.getElementById('bbShoot')
   const key=type=>b.dispatchEvent(new KeyboardEvent(type,{key:' ',code:'Space',bubbles:true,cancelable:true}))
   key('keydown')
   await new Promise(r=>setTimeout(r,ms))
   key('keyup')
  },ms)
  await p.waitForSelector('#bbShoot:disabled',{timeout:4200})
  await play()
 }
 await shot(634)
 await p.waitForSelector('#bbGame [data-do=review]:enabled')
 await shot(771)
 const base=await state()
 console.log('PRACTICE',base)
 await p.shot('ready')
 await task('review')
 await task('shotRim')
 await task('shotLens',2)
 const moment=await seconds()
 await p.shot('basket-bottom',330)
 assert.equal(await seconds(),moment)
 assert.equal(await p.innerText('#bbGame [data-do=shotPlay]'),'播放')
 await p.keyboard.press('ArrowLeft')
 assert.ok(await seconds()<moment)
 await p.keyboard.press('ArrowRight')
 assert.ok(Math.abs(await seconds()-moment)<9)
 await task('shotLens',3)
 await p.shot('basket-above',180)
 const saved=p.waitForEvent('download',{timeout:14000})
 await task('shotStill')
 if(mobile){
  await p.tap('#keepPic [data-keep=download]')
  await p.tap('#keepPic [data-keep=close]')
 }
 const output='qa/stills/'+(process.env.PREFIX||'')+'rim.png'
 await (await saved).saveAs(output)
 const data=readFileSync(output)
 const w=data.readUInt32BE(16),h=data.readUInt32BE(20)
 assert.equal(Math.max(w,h),1600)
 assert.equal(w<h,mobile)
 console.log('STILL',w,h,data.length)
 await task('shotPrev')
 await task('shotRim')
 await task('shotLens',1)
 await p.shot('basket-wide')
 assert.equal(await p.innerText('.bbTransport span'),'1 / 2')
 await task('shotNext')
 await task('shotRim')
 assert.equal(await p.innerText('.bbTransport span'),'2 / 2')
 await task('shotSpeed')
 await p.locator('#replayTime').evaluate(el=>{el.value=231;el.dispatchEvent(new Event('input',{bubbles:true}))})
 assert.equal(await seconds(),231)
 await p.keyboard.press('Space')
 await p.waitForTimeout(220)
 await p.keyboard.press('Space')
 assert.ok(await seconds()>231)
 if(mobile){
  await p.setViewportSize({width:730,height:363})
  await task('shotLens',2);await task('shotRim')
  await p.shot('basket-wide-touch')
 }
 assert.deepEqual(await state(),base)
 await task('backScore')
 await play()
 if(!mobile){
  await p.keyboard.press('r')
  await p.waitForSelector('#replayTime')
  await p.keyboard.press('Escape')
  await play()
 }
 await p.key('Escape')
 await p.locator('#bbGame').waitFor({state:'hidden'})
 console.log('REPLAY PASSED: previous/next, 3 lenses, 120 Hz step, seek, playback, untouched score, practice, exit')
})
