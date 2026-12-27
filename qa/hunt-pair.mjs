// Two independent people, including a phone. No position injection.
import {run} from './basic.mjs'
import {checkCode} from './check-code.mjs'
import assert from 'node:assert/strict'
const hit=(p,k,x='#sgHunt[open]')=>p.locator(x+' [data-hunt="'+k+'"]:visible').first().click()
const act=(p,k)=>hit(p,k,'#huntField')
const wait=(p,k,timeout=16000)=>p.waitForSelector(k,{timeout})
const done='#sgHunt[data-mode="end"][open]', lobby='#sgHunt[data-mode=lobby][open]'
const wire=p=>{
 const seen=[],sent=[]
 p.on('websocket',socket=>{
  socket.on('framesent',e=>sent.push(JSON.parse(e.payload)))
  socket.on('framereceived',e=>{
   if(typeof e.payload!=='string')return
   const m=JSON.parse(e.payload)
   if(m.t==='error'||m.t==='denied')console.warn('error',m.message,m.request)
   seen.push(m)
  })
 })
 return {seen,sent}
}
await run(async (A,next)=>{
 const host=new URL(A.url()).origin
 const bag=new Map([[A,wire(A)]])
 await A.goto(host+'/#hide=shelf')
 await A.fill('#huntNick','清晨')
 await hit(A,'create')
 await A.play()
 await wait(A,lobby)
 const link=await A.inputValue('#huntURL')
 assert.ok(link.startsWith(host+'/#hide=')&&link.endsWith('&arena=shelf'))
 assert.ok(await A.isDisabled('[data-hunt=begin]'))
 const B=await next(link.slice(host.length+1),true)
 bag.set(B,wire(B))
 await hit(A,'card')
 const got=A.waitForEvent('download')
 await A.click('#sendCard [data-card=save]:enabled')
 const file='qa/stills/HidePass.png'
 await (await got).saveAs(file)
 checkCode(file,link)
 await A.key('Escape')
 await hit(A,'public')
 await wait(A,'[data-hunt=public][aria-pressed=true]')
 await hit(A,'public')
 await wait(A,'[data-hunt=public][aria-pressed=false]')
 await B.fill('#huntNick','阿晴')
 await hit(B,'join')
 await B.play()
 await wait(B,lobby)
 await wait(A,'[data-hunt=begin]:enabled')
 await Promise.all([A.shot('HuntLobby'),B.shot('HuntMobile')])
 console.log('✓ Fresh desktop, phone and scannable private link')
 await hit(A,'begin')
 for(const p of [A,B])await wait(p,'#huntField[data-phase=hide]:visible')
 const S=await A.isVisible('#huntField.blind')?A:B,D=S===A?B:A
 assert.ok(await D.isVisible('#huntField:not(.blind)'))
 await Promise.all([S.shot('HuntWait'),D.shot('HuntHide')])
 await act(D,'sound')
 await act(S,'sound')
 for(const p of [A,B])await wait(p,'.huntSound[aria-pressed=true]')
 await act(D,'crouch')
 await wait(D,'.huntDuck[aria-pressed=true]')
 await act(D,'map')
 await wait(D,'.huntMini[aria-pressed=true]')
 await D.shot('HuntMap')
 await act(D,'map')
 const dev=await D.evaluate(()=>!!window.__qa)
 if(dev&&!process.env.NORETRY){
  const reset=bag.get(D).seen.filter(m=>m.op==='joined').length
  await D.evaluate(()=>new Promise(resolve=>{const ws=__qa.live.session.ws;ws.addEventListener('close',()=>resolve(true),{once:true});ws.close()}))
  await D.waitForFunction(()=>__qa.live.ready&&__qa.live.hunt.view?.group.some(g=>g.id===__qa.live.session.id),{},{timeout:6400})
  await D.waitForTimeout(510)
  assert.ok(bag.get(D).sent.some(m=>m.op==='resume'))
  assert.equal(bag.get(D).seen.filter(m=>m.op==='joined').length,reset+1)
  console.log('✓ Reconnected to same match after WebSocket close')
 }
 assert.ok(await S.isVisible('#huntField.blind'))
 assert.equal(bag.get(S).seen.some(m=>m.op==='frame'),false)
 console.log('✓ Blindfold hides other coordinates on the wire')
 await wait(S,'#huntField[data-phase=seek]:visible',23000)
 await wait(D,'#huntField[data-phase=seek]:visible')
 await act(D,'hint')
 await D.locator('.huntToast').filter({hasText:'假脚步'}).waitFor({timeout:2600})
 await act(S,'hint')
 await S.locator('.huntToast').filter({hasText:'脚步声'}).waitFor({timeout:2600})
 assert.match(await D.innerText('.huntToast'),/假脚步/)
 assert.match(await S.innerText('.huntToast'),/脚步声/)
 await Promise.all([S.shot('HuntSeek'),D.shot('HuntHider')])
 if(!await S.isVisible('#huntField.aimed')){
  await S.keyboard.down('ArrowRight')
  try{await wait(S,'#huntField.aimed',5700)}finally{await S.keyboard.up('ArrowRight')}
 }
 await S.shot('HuntFind')
 await act(S,'catch')
 await Promise.all([wait(S,done),wait(D,done)])
 await hit(A,'stats')
 assert.match(await A.innerText('.huntLog'),/找到/)
 await Promise.all([A.shot('HuntEnd'),B.shot('HuntMobileResult')])
 for(const p of [A,B]){
  const {sent,seen}=bag.get(p)
  assert.equal(sent.filter(m=>m.t==='move').some(m=>m.pose.place.includes('图书馆')),false)
  assert.equal(seen.filter(m=>m.op==='state').some(m=>m.group.some(q=>q.pos||q.x||q.key)),false)
 }
 console.log('✓ False footsteps, direction finding, tag, final score and privacy')
 await hit(D,'again')
 await wait(D,'[data-hunt=ready]')
 await hit(S,'again')
 await wait(D,'#huntField.blind:visible')
 await wait(S,'#huntField[data-phase=hide]:visible')
 await act(S,'quit')
 await act(S,'quit')
 await wait(S,'#schoolHud:visible')
 await wait(D,done)
 await hit(D,'leave',done+' footer')
 await wait(D,'#schoolHud:visible')
 console.log('✓ Rotating roles on rematch and returning to campus')
},false)
