import assert from 'node:assert/strict'
import {run} from './basic.mjs'

const press=(p,k)=>p.locator(k+':visible').last().click()
const choose=async(p,k)=>{
 await p.click('#recessNow');await p.click('#recess [data-picks=friends]')
 await p.click('#recess [data-choice="'+k+'"]')
}
const ask='dialog[open] [data-call-list=play] button[data-do=sendCall]'
const clear='dialog[open] [data-call-list=play] button[data-do=endCall]'
const receipt=async(b,name)=>{
 await b.waitForSelector('#myCalls:visible')
 await b.click('#myCalls')
 await b.waitForSelector('#callsInbox [data-do=goCall]')
 const note=await b.innerText('#callsInbox .callRow')
 assert.ok(note.includes(name),note)
 assert.ok(!note.includes('#')&&!note.includes('http'))
}
const allin=()=>__qa.live.hunt.view.group?.length===2||__qa.live.hunt.view.people?.length===2
await run(async(a,next)=>{
 const b=await next('',true)
 for(const [p,n] of [[a,'鹭鸶'],[b,'阿晓']]){
  p.on('websocket',ws=>ws.on('framereceived',e=>{
   if(typeof e.payload!=='string')return
   const m=JSON.parse(e.payload)
   if(m.t==='error'||m.t==='call')console.log(n,m.t,m.op,m.game,m.message||'')
  }))
  await p.fill('#guestNick',n);await p.click('#start')
 }
 await Promise.all([a.play(),b.play()])
 await choose(a,'bird');await press(a,'[data-bird=start]')
 await a.waitForSelector(ask)
 await a.shot('playAsk')
 await a.click(ask);await receipt(b,'羽毛球接力');await a.shot('playSent')
 await b.shot('playReceipt')
 await b.do('goCall')
 await b.waitForSelector('#sgBird[open][data-mode=lobby]')
 await a.waitForFunction(allin)
 await a.shot('playPaired')
 await press(a,'[data-bird=leave]')
 await b.waitForSelector('#sgBird[open] [data-bird=leave]')
 await press(b,'[data-bird=leave]')
 await b.play();await a.play()
 await choose(b,'planes');await press(b,'[data-hunt=team]')
 await b.waitForSelector(ask)
 for(const [width,height] of [[320,568],[568,320],[390,844]]){
  await b.setViewportSize({width,height})
  await b.waitForTimeout(210)
  const fit=await b.evaluate(()=>[...document.querySelectorAll('dialog[open] :is(.huntSheet,.directCall,button)')].filter(p=>p.offsetWidth&&p.scrollWidth>p.clientWidth+2).map(n=>n.className))
  assert.deepEqual(fit,[])
  await b.shot('playPicker'+width)
 }
 await b.tap(ask);await receipt(a,'一起找纸飞机')
 await a.shot('playReply')
 await a.do('goCall')
 await a.waitForSelector('#sgHunt[open][data-mode=lobby]')
 await b.waitForFunction(allin)
 await press(a,'[data-hunt=leave]');await press(b,'[data-hunt=leave]')
 await a.play();await b.play()
 // Reuse the clients after a relogin to avoid the per-pair cooldown.
 await a.reload()
 await a.fill('#guestNick','白鹭');await a.click('#start');await a.play()
 await choose(a,'ride')
 await press(a,'[data-cycle=start]');await press(a,'[data-cycle=invite]')
 await a.click(ask)
 await a.waitForSelector(clear);await a.shot('playRide')
 await receipt(b,'放学骑一程');await b.do('goCall')
 await b.waitForSelector('#cycleHUD:visible')
 await a.waitForFunction(allin)
 assert.equal(await b.locator('#liveModal').isVisible(),false)
 assert.equal(await a.locator('#sgCycle').isVisible(),false)
 console.log('✓ voluntary visits over one session: desktop and mobile host, play and ride, no invite link')
})
