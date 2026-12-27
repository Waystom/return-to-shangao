import {run} from './basic.mjs'
import {checkCode} from './check-code.mjs'
import assert from 'node:assert/strict'
const style=process.argv[2]||'rally'
const hit=(p,k)=>p.locator('#sgBird [data-bird="'+k+'"]').first().click()
const visible=(p,k)=>p.waitForSelector(k,{timeout:54000})
const done='#sgBird[open][data-mode=end]',lobby='#sgBird[open][data-mode=lobby]',play='#birdHUD:visible'
const read=p=>p.evaluate(()=>__qa.live.hunt.view)
const press=async(p,touch)=>{
 await p.waitForFunction(()=>document.querySelector('.birdTiming').dataset.step==='clean'&&!document.querySelector('.birdTiming .birdScale i').hidden,null,{timeout:7500,polling:'raf'})
 if(touch)await p.tap('[data-cue=swing]')
 else await p.key('Space')
}
await run(async(A,next)=>{
 const host=new URL(A.url()).origin
 await A.goto(host+'/#bird='+style)
 await A.fill('#birdNick','浅水')
 await hit(A,'start')
 await visible(A,lobby)
 const link=await A.inputValue('#birdURL')
 assert.ok(link.startsWith(host+'/#bird=')&&link.endsWith('&style='+style))
 assert.ok(await A.isDisabled('[data-bird=begin]'))
 await hit(A,'card')
 const got=A.waitForEvent('download')
 await A.click('#sendCard [data-card=save]:enabled')
 const file='qa/stills/BirdPass.png'
 await (await got).saveAs(file)
 checkCode(file,link)
 await A.key('Escape')
 await hit(A,'public')
 await A.locator('#sgBird [data-bird=public]').filter({hasText:'取消公开'}).waitFor()
 await hit(A,'public')
 await A.locator('#sgBird [data-bird=public]').filter({hasText:'公开找球友'}).waitFor()
 const B=await next(link.slice(host.length+1),true)
 await B.fill('#birdNick','湖畔')
 await B.shot('birdInvite')
 await hit(B,'start')
 await visible(B,lobby)
 await visible(A,'[data-bird=begin]:enabled')
 await Promise.all([A.shot('birdCourtLobby'),B.shot('birdCourtPhone')])
 await hit(A,'begin')
 await Promise.all([A,B].map(p=>visible(p,play)))
 console.log('✓ Fresh desktop and mobile through one QR')
 const state=await read(A)
 assert.equal(state.style,style);assert.equal((await read(B)).me,1)
 assert.deepEqual(state.flight,(await read(B)).flight)
 if(!process.env.NORETRY){
  await B.evaluate(()=>new Promise(resolve=>{const ws=__qa.live.session.ws;ws.addEventListener('close',()=>resolve(true),{once:true});ws.close()}))
  await A.waitForFunction(()=>__qa.live.hunt.view?.freeze>0)
  await A.shot('birdFreeze',70)
  await B.waitForFunction(()=>__qa.live.ready&&__qa.live.hunt.view?.resumeAt>0&&__qa.live.hunt.view?.group.some(g=>g.id===__qa.live.session.id),{},{timeout:10000})
  assert.ok((await read(B)).flight.at>state.flight.at)
  console.log('✓ Held serve and returned after reconnecting')
 }
 await Promise.all([A.shot('birdPair'),B.shot('birdPairPhone')])
 const ps=[A,B]
 for(const p of ps){
  const visible=await p.evaluate(()=>{
   let count=0,frames=0
   __qa.scene().traverseVisible(o=>{if(o.name==='羽毛球拍')count++;if(o.name==='同学')frames++})
   return [count,frames]
  })
  assert.deepEqual(visible,[2,2])
 }
 console.log('✓ Both local and remote students with rackets visible on each side')
 for(let i=1;i<=6;i++){
  const v=await read(A)
  assert.equal(v.flight.n,i);assert.equal(v.turn,1)
  const p=ps[1-v.flight.from]
  if(style==='rally'){
   if(p===B)await p.tap('.birdCells .star')
   else await p.click('.birdCells .star')
  }else{
   await p.key(i%3===1?'Digit7':i%3===0?'Digit6':'Digit2')
  }
  await press(p,p===B)
  await Promise.all(ps.map(e=>e.waitForFunction(i=>__qa.live.hunt.view?.chain===i,i,{timeout:4100})))
  if(i===2||i===4)await Promise.all([A.shot('birdReturn'+i,120),B.shot('birdReturnPhone'+i,120)])
  console.log('✓',i,(await read(B)).total)
 }
 const last=await read(A)
 assert.deepEqual(last.returns,[3,3]);const far=await read(B);assert.equal(far.me,1);assert.deepEqual(last,{...far,me:0})
 assert.equal(last.best,6)
 if(style==='rally'){
  assert.equal(last.spots,6)
  await Promise.all(ps.map(p=>visible(p,done)))
  assert.equal((await read(A)).reason,'lives')
  await Promise.all([A.shot('birdRallyScore'),B.shot('birdRallyScorePhone')])
  await hit(A,'again');await hit(B,'again')
  await Promise.all(ps.map(p=>visible(p,play)))
  assert.equal((await read(A)).round,2)
  console.log('✓ Same results, mutual replay')
 }
 await B.tap('[data-cue=leave]')
 await B.tap('[data-cue=confirm]')
 await visible(B,'#schoolHud:visible')
 await visible(A,done)
 assert.equal((await read(A)).reason,'left')
 await hit(A,'other')
 await visible(A,'[data-bird=start]')
 await hit(A,'close')
 await visible(A,'#schoolHud:visible')
 assert.equal(await read(A),null)
 console.log('✓ Leaving, switching modes and restoring positions')
},false)
