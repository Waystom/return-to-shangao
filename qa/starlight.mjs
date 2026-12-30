import assert from 'node:assert/strict'
import {run} from './basic.mjs'
// Optional symmetric transport delay for the actual browser WebSocket.
async function lag(p){
 const delay=Number(process.env.STAGE_LAG||0)
 if(!delay)return
 await p.routeWebSocket(/\/live$/,ws=>{
  const server=ws.connectToServer()
  ws.onMessage(data=>setTimeout(()=>server.send(data),delay))
  server.onMessage(data=>setTimeout(()=>ws.send(data),delay))
 })
}
const seat=p=>p.evaluate(()=>__qa.live.motion.seat?.link)
const panel=p=>p.locator('#liveModal[data-page=lights]:visible').waitFor()
const select=(p,inSheet,key,arg)=>p.locator((inSheet?'#liveModal':'#starBar')+' [data-do=star'+key+']'+(arg?'[data-arg="'+arg+'"]':'')+':visible:enabled').first()
const live=(p,key,arg)=>select(p,false,key,arg)
const sheet=(p,key,arg)=>select(p,true,key,arg)
const shot=(p,name,time)=>p.shot('star-'+name,time)
const view=async(p,third)=>{
 if(await p.evaluate(()=>__qa.live.motion.third)!==third)await p.key('v')
}
async function enter(p,name){
 await lag(p)
 await p.fill('#guestNick',name)
 await p.click('#start')
 await p.play()
 await panel(p)
 await sheet(p,'Sit').waitFor()
}
async function seated(p){
 await p.waitForFunction(()=>__qa.live.motion.seat?.kind==='hall'&&!__qa.live.page)
 return seat(p)
}
async function choose(p,row,section,id){
 await p.locator('#stageRows').selectOption(String(row))
 await sheet(p,'Section',section).click()
 await sheet(p,'Chair',id).click()
 await sheet(p,'Sit').click()
 assert.equal(await seated(p),id)
}
async function fits(p){
 const ok=await p.evaluate(()=>{
  const host=document.querySelector('#liveModal .phoneBody')||document.querySelector('#starBar')
  const bad=Array.from(host.querySelectorAll('button:enabled')).filter(el=>el.scrollWidth>el.clientWidth+2).map(el=>el.innerText)
  return [host.scrollWidth>host.clientWidth+2,bad]
 })
 assert.deepEqual(ok,[false,[]])
}
async function gameplay(p,mobile=false){
 return p.evaluate(({mobile})=>{
  const live=__qa.live
  const todo=[]
  const targets=live.hall.round.sky
  const actions=[]
  for(const cue of targets){
   const c=mobile&&cue.other!==-1?[cue.other,cue.first]:[cue.first,cue.other]
   for(const k of c)if(k>=0){
    const time=cue.t-(mobile?5:60)
    todo.push(new Promise(res=>setTimeout(()=>{
     const btn=document.querySelector('#starBar button[data-do="starHit"][data-arg="'+k+'"]')
     if(!btn)return res(false)
     if(mobile){
      btn.dispatchEvent(new PointerEvent('pointerdown',{button:0,pointerType:'touch',bubbles:true}))
      btn.click()
     }else{
      const e=new KeyboardEvent('keydown',{bubbles:true,code:'Digit'+(k+1),key:String(k+1)})
      document.body.dispatchEvent(e)
     }
     actions.push(Math.round(live.hall.time-cue.t))
     res(true)
    },Math.max(0,time-live.hall.time))))
   }
  }
  return Promise.all(todo).then(()=>actions)
 },{mobile})
}
const info=p=>p.evaluate(()=>{
 const {motion,hall,session:s}=__qa.live,world=[]
 __qa.scene().traverseVisible(o=>{
  if(o.name?.includes('举灯')||o.name?.includes('星光接力')||o.name?.includes('阶梯排椅'))world.push([o.name,o.count,o.material?.opacity])
 })
 const r=hall.round
 return {rtt:s.rtt,n:hall.seats.size,here:motion.getPose(),third:motion.third,stage:world,lights:s.hallWands.size,ready:r?.ready,joined:r?.joined,
  score:r?.score,you:r?.you,last:hall.last}
})
await run(async(a,next)=>{
 const pair=!!process.env.PAIR
 await a.evaluate(()=>location.hash='hall=1')
 await enter(a,'看星星')
 await shot(a,'select')
 await fits(a)
 await choose(a,8,'2','08-21')
 await view(a,true)
 await shot(a,'seat')
 console.log('sat',await info(a))
 await live(a,'Open').click()
 await sheet(a,'Color','2').click()
 await shot(a,'style');await fits(a)
 await sheet(a,'Share').click()
 const hash=await a.locator('#stageURL').inputValue()
 assert.equal(new URL(hash).hash,'#hall=08-21')
 await sheet(a,'Card').click()
 await a.locator('#sendCard:visible').waitFor()
 await a.locator('#sendCard [data-card=save]:enabled').waitFor()
 await shot(a,'invite')
 await a.key('Escape')
 await a.closePage()
 let b
 if(pair){
  b=await next('#hall=08-21',true)
  await enter(b,'窗边')
  await shot(b,'touch-seat');await fits(b)
  await sheet(b,'Sit').tap()
  assert.equal(await seated(b),'08-22')
  await view(b,false)
  await a.waitForFunction(()=>__qa.live.hall.seats.size===2)
  await shot(a,'duo')
 }
 await view(a,false)
 await shot(a,'first')
 await live(a,'Start').click()
 await a.waitForFunction(()=>__qa.live.hall.round?.joined&&document.querySelector('#starBar.game:not([hidden])'))
 const aKeys=gameplay(a)
 let bKeys
 if(b){
  await live(b,'Join').tap()
  await b.waitForFunction(()=>__qa.live.hall.round?.joined&&document.querySelector('#starBar.game:not([hidden])'))
  bKeys=gameplay(b,true)
 }
 await shot(a,'opening',450)
 await shot(a,'lights',2660)
 console.log('lights',await info(a))
 if(b)await shot(b,'touch-play')
 await shot(a,'first-play',1630)
 await view(a,true)
 await shot(a,'side',1420)
 await shot(a,'show',1220)
 await shot(a,'show2',1590)
 console.log('a timings',await aKeys)
 if(b)console.log('b timings',await bKeys)
 await a.waitForFunction(()=>__qa.live.hall.round?.finished)
 await shot(a,'won')
 const player=await info(a)
 console.log('result',player)
 if(process.env.STAGE_LAG)assert.ok(player.rtt>=Number(process.env.STAGE_LAG))
 assert.ok(player.last.mine>=16)
 if(b){
  const friend=await info(b)
  assert.deepEqual(friend.score,player.score)
  assert.ok(friend.last.mine>=14)
  await shot(b,'touch-won')
 }
 await live(a,'Print').click()
 await a.locator('#keepPic img').waitFor()
 await shot(a,'ticket')
 await a.key('Escape')
 await live(a,'Open').click()
 await sheet(a,'Choose').click()
 await choose(a,20,'3','20-40')
 await shot(a,'corner')
 await live(a,'Rise').click()
 await a.waitForFunction(()=>!__qa.live.motion.seat)
 if(b){
  await b.waitForFunction(()=>__qa.live.hall.seats.size===1)
  await live(b,'Rise').tap()
  await a.waitForFunction(()=>!__qa.live.hall.seats.size)
 }
})
