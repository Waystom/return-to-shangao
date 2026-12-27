// Measurements from the browser's Web Audio graph are collected only in this test.
import assert from 'node:assert/strict'
import {run} from './basic.mjs'
const hit=(a,k)=>a.locator('[data-hunt="'+k+'"]:visible').last().click()
await run(async a=>{
 await a.addInitScript(()=>{
  const A=window.AudioContext
  const records=globalThis.mix={loaded:[],playing:[],contexts:[],pans:[]}
  window.AudioContext=class extends A{
   constructor(opt){super(opt);records.contexts.push(this)}
   async decodeAudioData(b){const q=await super.decodeAudioData(b);records.loaded.push(q.duration);return q}
   createStereoPanner(){
    const n=super.createStereoPanner()
    records.pans.push(n)
    return n
   }
   createBufferSource(){
    const s=super.createBufferSource(),start=s.start.bind(s)
    s.start=(...args)=>{records.playing.push({loop:s.loop,d:s.buffer.duration});start(...args)}
    return s
   }
  }
 })
 const assets=[]
 a.on('request',req=>{
  const path=new URL(req.url()).pathname
  if(path.endsWith('.mp3'))assets.push(path.split('/').pop())
 })
 await a.reload()
 await a.evaluate(()=>location.hash='planes=wing')
 await hit(a,'planes')
 await a.play()
 await a.waitForSelector('#huntField:visible')
 const dev=await a.evaluate(()=>!!window.__qa)
 assert.equal(await a.evaluate(()=>mix.contexts.length),0)
 assert.equal(assets.length,0)
 await a.key('b')
 await a.waitForSelector('.huntSound[aria-pressed=true]')
 await a.waitForFunction(()=>mix.loaded.some(v=>v>.5&&v<.7),{},{timeout:4000})
 assert.ok(assets.includes('fold.mp3'))
 assert.equal(assets.includes('eaves.mp3'),false)
 assert.equal(assets.includes('canal.mp3'),false)
 if(dev){
  await a.evaluate(()=>__qa.live.motion.fx('fold'))
  await a.waitForFunction(()=>mix.playing.some(q=>q.d>.5&&q.d<.7))
 }
 await hit(a,'sound')
 await a.waitForFunction(()=>mix.contexts.length>0&&mix.contexts[0].state==='suspended')
 console.log('✓ silent until gesture, paper Foley, mute suspends audio')
 await hit(a,'quit');await hit(a,'quit')
 await a.waitForSelector('#schoolHud:visible')
 if(dev){
  await a.evaluate(()=>{
   const m=__qa.live.motion
   m.weather.choose(0);m.weather.chooseSky('clear')
   __qa.pos(-118,71.3,0,-.04,0);m.audio(true)
  })
  await a.waitForFunction(()=>mix.playing.some(q=>q.loop&&q.d>15&&q.d<16))
  await a.waitForFunction(()=>mix.playing.some(q=>q.loop&&q.d>13.5&&q.d<14))
  await a.waitForFunction(()=>mix.pans.some(q=>q.pan.value<-.67))
  const choose=await a.evaluate(()=>{
   const p=mix.pans.findIndex(q=>q.pan.value<-.67)
   __qa.pos(-118,71.3,Math.PI,-.04,0)
   return p
  })
  await a.waitForFunction(n=>mix.pans[n].pan.value>.65,choose)
  await a.evaluate(()=>__qa.live.motion.weather.chooseSky('pour'))
  await a.waitForFunction(()=>mix.playing.some(q=>q.loop&&q.d>12.95&&q.d<13.05))
  await a.evaluate(()=>__qa.live.motion.audio(false))
  await a.waitForFunction(()=>mix.contexts[0].state==='suspended')
  assert.equal(assets.filter(q=>q==='canal.mp3').length,1)
  assert.equal(assets.filter(q=>q==='leaves.mp3').length,1)
  assert.equal(assets.filter(q=>q==='eaves.mp3').length,1)
  console.log('✓ Canal changes sides on rotation, foliage and rain triggered separately',assets)
 }
},false)
