import assert from 'node:assert/strict'
import {run} from './basic.mjs'
const tap=(a,k)=>a.locator('button[data-sign="'+k+'"]:visible').first().click()
const button=p=>p.locator('#schoolHud [data-do=signs]:visible').first().click()
const wait=(a,sel,timeout=5500)=>a.waitForSelector(sel,{timeout})
const saved=async(a,file)=>{
 await tap(a,'save');await wait(a,'#keepPic[open]')
 const got=a.waitForEvent('download')
 await a.click('#keepPic [data-keep=download]')
 await (await got).saveAs('qa/stills/'+file+'.png')
 await a.click('#keepPic [data-keep=close]')
}
await run(async (A,next)=>{
 const B=await next('',true)
 const dev=await A.evaluate(()=>!!globalThis.__qa)
 for(const [p,n] of [[A,'清明'],[B,'红梅']]){
  p.on('websocket',ws=>ws.on('framereceived',e=>{
   if(typeof e.payload!=='string')return
   const m=JSON.parse(e.payload);if(m.t==='error'||m.t==='gesture')console.log(n,m.t,m.op,m.kind,m.message||m.note||'')
  }))
  await p.fill('#guestNick',n)
  await p.click('#start')
 }
 await Promise.all([A.play(),B.play()])
 if(dev){
  for(const [i,p] of [A,B].entries()){
   await p.evaluate(i=>{
    const {session:s,motion:m}=__qa.live
    s.send({t:'look',look:{...s.me.look,hair:i?1:0,stature:i?1:6,bag:i?3:1,uniform:i?1:0,trim:i?3:0}})
    m.weather.choose(0);m.weather.chooseSky('clear')
    __qa.pos(i?1.06:-1.05,-74.55,i?-1.57:1.57,-.007,0)
    m.sendLocation(true)
   },i)
  }
 }
 await A.waitForTimeout(660)
 await A.shot('beforeSigns')
 await A.key('Shift+u')
 await wait(A,'#signMenu[open]')
 await A.shot('signs',680)
 await tap(A,'heart')
 await wait(A,'body[data-signing=true] #signBar')
 await A.shot('heart',1370)
 await B.shot('watchHeart')
 await wait(A,'#signBar [data-sign=save]')
 await saved(A,'heart')
 console.log('✓ Solo body gesture, spectators, downloadable still')
 await button(B)
 await wait(B,'#signMenu [data-sign=offer]')
 await B.shot('signsPhone',730)
 await tap(B,'offer')
 await wait(A,'#signNote [data-sign=yes]')
 await A.shot('signsAsk')
 await tap(A,'yes')
 for(const p of [A,B])await wait(p,'body[data-signing] #signBar')
 await Promise.all([A.shot('highFive',1790),B.shot('highFivePhone',1790)])
 for(const p of [A,B])await wait(p,'#signBar [data-sign=save]')
 await Promise.all([saved(A,'fiveA'),saved(B,'fiveB')])
 if(dev){
  for(const [i,p] of [A,B].entries()){
   const {x,y}=await p.evaluate(()=>__qa.live.motion.getPose())
   assert.ok(Math.abs(x-(i?1.06:-1.05))<.04&&Math.abs(y+74.55)<.1)
  }
 }
 console.log('✓ Two-party consent, views, capture, neither origin moved')
 await button(A)
 await tap(A,'offer')
 await wait(B,'#signNote [data-sign=yes]')
 await B.shot('ignorePhone')
 await tap(B,'quiet')
 await A.waitForSelector('#signNote',{state:'hidden'})
 await button(B);await wait(B,'#signMenu [data-sign=quiet][aria-pressed=false]')
 await tap(B,'quiet');await tap(B,'close')
 await button(A)
 await tap(A,'stretch')
 await wait(A,'body[data-signing] #signBar')
 await A.key('w')
 await A.waitForSelector('body[data-signing]',{state:'detached'})
 console.log('✓ Silent mode, decline, movement cancels action')
},false)
