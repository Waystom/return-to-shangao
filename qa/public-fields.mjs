// Only the temporary server opened by basic.mjs. No remote option.
import assert from 'node:assert/strict'
import {run} from './basic.mjs'
const wait=(p,s)=>p.waitForSelector(s,{timeout:80000})
const choose=(p,attr,id)=>p.locator('[data-public-'+attr+'="'+id+'"]').first().click()
const menu=async p=>{
 await p.click('#recessNow')
 await p.click('#recess [data-picks=live]')
 await wait(p,'#pickupRows:not([hidden]) h4')
}
const flight=(p,k)=>p.locator('#airfield [data-air='+k+']:visible').first()
const race=(p,k)=>p.locator('#meet [data-rk='+k+']:visible').first()
await run(async(a,next)=>{
 await a.goto(new URL('/#play=open',a.url()).href)
 await a.fill('#recessNick','风满楼')
 const read=()=>fetch(new URL('/play',a.url())).then(v=>v.json())
 let b
 for(const k of ['fly','sprint','relay']){
  if(b)await menu(a)
  await choose(a,'new',k)
  const confirm=a.locator('[data-public-yes="'+k+'"]')
  await confirm.waitFor()
  assert.equal((await read()).games.length,0)
  await confirm.click()
  const board=k==='fly'?'#airfield[open][data-kind=aim]':'#meet[open][data-kind=lobby]'
  await wait(a,board)
  const before=await read()
  assert.equal(before.games.length,1,k)
  assert.equal(before.games[0].id,k)
  assert(!JSON.stringify(before).includes('风满楼'))
  if(!b){
   b=await next('#play=open',true)
   await b.fill('#recessNick','轻舟')
   assert.equal(await b.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('.bin?'))),false)
  }else await menu(b)
  await choose(b,'join',k)
  await wait(b,board)
  if(k==='fly'){
   await flight(a,'swap').waitFor()
   await wait(b,'#glLane')
   assert.equal((await read()).games.length,0)
   await flight(b,'exit').tap()
   await flight(a,'exit').click()
  }else{
   await a.waitForFunction(()=>document.querySelectorAll('#meet .rkRoster>div').length===2)
   assert.equal((await read()).games[0].largest,2)
   await race(a,'list').click()
   await a.waitForFunction(()=>document.querySelector('#meet [data-rk=list]')?.textContent==='公开等人')
   assert.equal((await read()).games.length,0)
   await race(b,'exit').tap()
   await race(a,'exit').click()
  }
  for(const p of [a,b])await p.locator(k==='fly'?'#airfield':'#meet').waitFor({state:'hidden'})
  assert.deepEqual((await read()).games,[])
  console.log('PASS consent, board, distinct place, anonymous, admitted, no lingering match:',k)
 }
})
