import {run} from './basic.mjs'
import assert from 'node:assert/strict'
async function enter(p,side){
 await p.click('#start')
 await p.play()
 await p.waitForFunction(()=>__qa.details().complete&&__qa.live.session.ready)
 await p.evaluate(side=>{
  const q=__qa,m=q.live.motion
  if(m.third)m.action('view')
  m.weather.chooseSky('clear');m.weather.choose(side===1?0:1)
  q.pos(side*7.12,side===1?-41.967:-36.766,side===1?-.645:1.155,.044,0,0,61)
  m.sendLocation(true)
 },side)
 await p.locator('#interact:visible').waitFor()
 assert.match(await p.locator('#interact').innerText(),/喷泉/)
}
const fn=()=>__qa.live.motion.fountain.current()
const pose=(p,...v)=>p.evaluate(pos=>__qa.pos(...pos),v)
const check=async p=>{
 const v=await p.evaluate(()=>{
  const q=__qa,scene=q.scene()
  const o=scene.getObjectByName('泮池 · 弧形喷流')
  const rays=o.material.uniforms.jets.value
  return [q.renderer().getContext().getError(),o.visible,rays.filter(o=>o.w>.05).length]
 })
 assert.deepEqual(v,[0,true,12])
}
await run(async(a,newplayer)=>{
 const b=await newplayer('',true)
 await enter(a,1);await enter(b,-1)
 await a.shot('fountain-first')
 await a.key('q')
 await b.waitForFunction(()=>__qa.live.motion.fountain.current()?.answer<0)
 await b.waitForFunction(()=>document.getElementById('interact').innerText.includes('向对岸'))
 await a.shot('fountain-solo',2531)
 await b.shot('fountain-answer')
 await b.locator('#interact').tap()
 await a.waitForFunction(()=>__qa.live.motion.fountain.current()?.answer>=0)
 const m=await a.evaluate(fn),n=await b.evaluate(fn)
 assert.ok(m.side===1&&m.answer===n.answer)
 console.log('Two visitors match',m,n)
 await b.shot('fountain-greeting',2277)
 await a.shot('fountain-pair')
 await check(a);await check(b)
 await pose(a,0,-52.611,.012,.177,0,0,48)
 await a.shot('fountain-end',2741)
 await b.evaluate(()=>__qa.live.motion.weather.choose(2))
 await b.shot('fountain-night')
 await pose(a,6.814,-44.122,-.444,.084,0,0,46)
 await a.shot('fountain-again',764)
 await a.waitForFunction(()=>__qa.live.motion.fountain.current()===null)
 await b.waitForFunction(()=>__qa.live.motion.fountain.current()===null)
 await a.waitForFunction(()=>__qa.scene().getObjectByName('泮池 · 弧形喷流').material.uniforms.jets.value.filter(o=>o.w>.01).length===2)
 await a.shot('fountain-quiet')
})
