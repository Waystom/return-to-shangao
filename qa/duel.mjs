import {run} from './basic.mjs'
import assert from 'node:assert/strict'
import {randomBytes} from 'node:crypto'
const pw=randomBytes(16).toString('hex')
async function register(p,name){
 await p.click('#accounts');await p.fill('#identify [name=name]',name);await p.fill('#identify [name=password]',pw)
 await p.click('#identify [type=submit]');await p.play()
 // A new account following a fixed basket link arrives directly on its
 // chosen basket. Only a normal first arrival opens the wardrobe.
 if(name==='小岚'){
  await p.waitForSelector('#liveModal[data-page=hoops]:visible')
  assert.equal(await p.inputValue('#bbCourts'),'c1')
  return
 }
 await p.waitForSelector('#liveModal[data-page=edit]:visible')
 if(name==='阿青'){
  await p.locator('button[data-section="1"]').click()
  await p.locator('button[data-field="hair"][data-choice="1"]').click()
  await p.locator('button[data-section="2"]').click()
  await p.locator('button[data-field="trim"][data-choice="2"]').click()
 }
 await p.do('saveLook')
}
async function waitTurn(p){await p.waitForSelector('#bbShoot:enabled',{timeout:14000})}
const act=(p,op)=>p.locator('#bbGame button[data-do="'+op+'"]').first().click()
await run(async(A,second)=>{
 await register(A,'阿青')
 await A.waitForSelector('#liveModal',{state:'hidden'})
 await A.do('hoops');await A.do('bbOpen')
 const link=await A.inputValue('#bbInvite')
 assert.ok(link.includes('#court=c1'))
 console.log('OPEN')
 const B=await second(new URL(link).hash)
 try{
  await register(B,'小岚')
  await B.waitForSelector('#liveModal[data-page=hoops]:visible')
  await B.shot('join')
  await B.do('bbJoin')
  await waitTurn(A)
  await A.shot('playingA');await B.shot('watchB')
  console.log('DUEL')
  for(let i=0;i<6;i++){
   const [p,other]=i%2?[B,A]:[A,B]
   await waitTurn(p)
   assert.equal(await other.locator('#bbShoot').count(),0)
   const ms=[643,60,769,65,857,55][i]
   await p.keyboard.down('Space')
   await p.waitForTimeout(ms)
   await p.keyboard.up('Space')
   if(i===0)await B.shot('ball',540)
   await Promise.all([p.waitForSelector('#bbResult:visible'),other.waitForSelector('#bbResult:visible')])
   const r=await p.innerText('#bbResult')
   assert.equal(await other.innerText('#bbResult'),r)
   console.log(i,r.replaceAll('\n',' '))
   if(i===2)await p.shot('nice',90)
  }
  for(const p of [A,B])await p.waitForSelector('#bbGame .bbSlip')
  const scores=async p=>p.locator('.bbLine strong').allTextContents()
  const a=await scores(A)
  assert.deepEqual(await scores(B),a)
  assert.ok(+a[0]>+a[1],a)
  await A.shot('victory');await B.shot('defeat')
  await act(A,'again');await act(B,'again');await waitTurn(B)
  await act(B,'leave')
  await A.getByText('对手离开了').waitFor()
  await act(A,'practice');await waitTurn(A)
  await act(A,'leave')
  await A.waitForSelector('#bbGame',{state:'hidden'})
  console.log('DUEL PASS',a)
 }catch(e){await B.shot('peerfail').catch(()=>{});throw e}
})
