// Real mouse/keyboard, separate browser contexts and no permanent users.
import {checkCode} from './check-code.mjs'
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
const act=(p,cmd)=>p.locator('#bbGame [data-do="'+cmd+'"]').first().click()
const ready=p=>p.waitForSelector('#bbShoot:enabled',{timeout:14000})
const result=p=>p.waitForSelector('#bbResult:visible',{timeout:8000})
const throwBall=async(p,ms)=>{
 await ready(p)
 await p.keyboard.down('Space')
 await p.waitForTimeout(ms)
 await p.keyboard.up('Space')
}
await run(async(A,next)=>{
 await A.shot('cover123')
 await A.fill('#guestNick','小禾')
 await A.click('#start')
 await A.waitForSelector('#arrival:visible')
 await A.shot('loading',320)
 await A.play()
 await A.do('hoops')
 await A.shot('court123')
 await A.do('bbInviteOnly')
 const link=new URL(await A.inputValue('#bbInvite'))
 await act(A,'showQR')
 await A.waitForSelector('#bbQR canvas')
 checkCode(await A.locator('#bbQR canvas').screenshot(),link.href)
 await A.shot('ballCode')
 await act(A,'showQR')
 assert.equal(link.origin,new URL(A.url()).origin)
 assert.match(link.hash,/^#court=c1&game=\d+&pass=[a-zA-Z\d_-]{32}$/)
 console.log('INVITE')
 await act(A,'warmup')
 await A.shot('warmup')
 await throwBall(A,641);await result(A)
 await ready(A)
 assert.equal(await A.locator('.bbScore strong').first().innerText(),'2')
 await act(A,'shareLink')
 assert.ok((await A.inputValue('#bbInvite'))===link.href)
 await act(A,'warmup')
 const B=await next(link.hash,true)
 try{
  await B.shot('inviteEntry')
  assert.equal(await B.innerText('#load'),'赴约打球')
  await B.fill('#guestNick','春树')
  await B.click('#start');await B.play()
  await A.waitForSelector('.bbTurn')
  await B.waitForSelector('.bbTurn')
  assert.equal(new URL(B.url()).hash,'')
  assert.deepEqual(await A.locator('.bbScore strong').allTextContents(),['0','0'])
  assert.ok((await A.innerText('.bbScore')).includes('春树'))
  assert.ok((await B.innerText('.bbScore')).includes('小禾'))
  console.log('GUEST LINK / RESET PASS')
  await B.shot('duelMobile')
  for(const [i,ms] of [643,643,769,71,857,857].entries()){
   const p=i%2?B:A
   await throwBall(p,ms)
   await Promise.all([result(A),result(B)])
   assert.equal(await A.innerText('#bbResult'),await B.innerText('#bbResult'))
   console.log('ROUND',i,(await A.innerText('#bbResult')).replaceAll('\n',' '))
  }
  for(const p of [A,B]){
   await p.waitForSelector('#bbGame [data-do=ticket]')
   const saved=p.waitForEvent('download',{timeout:10000})
   await act(p,'ticket')
   if(p===B){
    await p.waitForFunction(()=>document.querySelector('#keepPic img')?.naturalWidth===1080)
    await p.tap('[data-keep=download]');await p.tap('[data-keep=close]')
   }
   const file='qa/stills/'+(p===A?'ticket':'mobileTicket')+'.png'
   await (await saved).saveAs(file)
   assert.ok(statSync(file).size>75000)
  }
  await A.shot('done123')
  await act(A,'replay')
  await A.waitForSelector('.bbSlow')
  await A.shot('slow',1620)
  await A.waitForSelector('#bbGame .bbSlip')
  if(process.env.EXIT_EARLY){
   await B.close()
   await A.waitForSelector('#bbGame [data-do=practice]')
   assert.deepEqual(await A.locator('.bbLine strong').allTextContents(),['7','5'])
   const after=A.waitForEvent('download',{timeout:10000})
   await act(A,'ticket')
   await (await after).saveAs('qa/stills/afterExit.png')
   await act(A,'replay')
   await A.getByText(/慢动作回放.*春树/).waitFor({timeout:2500})
   await act(A,'backScore')
   await act(A,'practice');await ready(A);await act(A,'leave')
   console.log('OPPONENT CLOSED / SCORE / DOWNLOAD / REPLAY / PRACTICE PASS')
   return
  }
  await act(B,'again');await act(A,'again');await ready(B)
  await act(A,'leave')
  await B.getByText('对手离开了').waitFor()
  await act(B,'leave')
  await B.goto(link.href)
  await B.waitForSelector('.bbExpired')
  await B.shot('expired')
  console.log('REPLAY / TICKET / REMATCH / EXPIRY PASS')
 }catch(e){
  await B.shot('inviteFailure').catch(()=>{})
  throw e
 }
})
