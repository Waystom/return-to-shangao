// Suppress only responses on our own loopback WebSocket. No network changes.
import assert from 'node:assert/strict'
import {run} from './basic.mjs'
await run(async A=>{
 const base=new URL(A.url()).origin
 await A.addInitScript(()=>{
  window.probes=0;window.welcomes=0;window.hideQA=false;window.drop=0
  Object.defineProperty(document,'hidden',{get(){return window.hideQA}})
  window.switchAway=value=>{window.hideQA=value;document.dispatchEvent(new Event('visibilitychange'))}
  window.WebSocket=class extends WebSocket{
   constructor(...args){
    super(...args)
    this.addEventListener('message',e=>{
     if(typeof e.data!=='string')return
     const m=JSON.parse(e.data)
     if(m.t==='welcome'){
      window.welcomes++
      this.guestPass=m.pass
     }
     if(m.t==='probe'&&window.drop>0){
      e.stopImmediatePropagation()
      window.drop--
      if(window.stall)this.stuck=true
     }
    })
   }
   send(data){
    if(typeof data==='string'&&JSON.parse(data).t==='probe')window.probes++
    super.send(data)
   }
   close(...args){
    if(this.stuck)return
    super.close(...args)
   }
  }
 })
 await A.goto(base)
 await A.fill('#guestNick','明月')
 await A.tap('#start');await A.play()
 const wait=fn=>A.waitForFunction(fn)
 const stats=()=>A.evaluate(()=>{
  const s=__qa.live.session
  return [window.welcomes,s.id,s.me.name,s.players.size,s.account.balance]
 })
 await wait(()=>__qa.live.session.rtt>0)
 await A.key('Tab');await A.do('roster')
 await A.waitForFunction(()=>document.querySelector('#connectionLine')?.textContent.includes('毫秒'))
 await A.shot('serverDelay')
 const before=await stats()
 assert.equal(before[0],1)
 const n=await A.evaluate(()=>{
  window.switchAway(true)
  return window.probes
 })
 await A.waitForTimeout(9750)
 assert.equal(await A.evaluate(()=>window.probes),n)
 await A.evaluate(()=>{window.drop=1;window.switchAway(false)})
 await A.waitForFunction(n=>window.probes>=n+2,n)
 assert.deepEqual(await stats(),before)
 console.log('✓ Hidden page quiet, one lost reply tolerated on foreground, measured RTT shown privately')
 await A.waitForTimeout(950)
 await A.evaluate(()=>{window.stall=true;window.drop=2;dispatchEvent(new Event('online'))})
 await wait(()=>window.welcomes===2&&__qa.live.ready)
 await wait(()=>__qa.live.session.rtt>0)
 const after=await stats()
 assert.deepEqual(after,[2,...before.slice(1)])
 assert.equal((await (await fetch(base+'/health')).json()).online,1)
 assert.equal(await A.evaluate(()=>{
  const secret=__qa.live.session.ws.guestPass
  return !!secret&&[JSON.stringify(localStorage),JSON.stringify(sessionStorage),location.href,document.body.innerText].every(x=>!x.includes(secret))
 }),true)
 console.log('✓ Forced blackhole with no close event, recovered once with matching ID, one avatar and no saved credentials')
},true)
