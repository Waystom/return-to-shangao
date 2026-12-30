import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const touch=!!process.env.MOBILE
const pair=!!process.env.PAIR
const relay=!!process.env.RELAY
const mode=relay?400:100
const snap=(p,k,ms=228)=>p.shot('run-'+k,ms)
const button=(p,k)=>p.locator('#meet [data-rk="'+k+'"]:visible').first()
const hit=(p,k)=>button(p,k).click()
const wait=(p,kind)=>p.waitForFunction(k=>document.getElementById('meet').open&&document.getElementById('meet').dataset.kind===k,kind)
const where=(p,m)=>p.waitForFunction(ms=>__qa.live.race.time>=ms,m)
const arrived=(p,n)=>p.waitForFunction(n=>__qa.live.race.state?.group.length===n,n)
const label=(p,selector)=>p.locator(selector).textContent()
async function fit(p){
 const errs=await p.evaluate(()=>{
  const dlg=document.getElementById('meet')
  if(dlg.dataset.kind==='run'&&dlg.querySelector('.rkScale').clientWidth<122)return ['pace ribbon invisible']
  const els=[dlg,...dlg.querySelectorAll('.rkSlip,.rkPaper,.rkDial,.rkDash,.rkTape,.rkFilm,.rkRoster,button')]
  return els.filter(e=>e.clientWidth&&e.scrollWidth>e.clientWidth+3).map(e=>[e.id,e.className,e.scrollWidth,e.clientWidth])
 })
 assert.deepEqual(errs,[])
}
async function exit(p){
 if(await button(p,'exit').count())await hit(p,'exit')
 else {await p.key('Escape');await hit(p,'exit')}
 await p.waitForFunction(()=>!__qa.live.race.active&&!document.getElementById('meet').open)
 await p.waitForFunction(()=>__qa.live.motion.near().some(f=>f.t==='race'))
}
async function signin(p,n){
 await p.fill('#guestNick',n)
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.live.race.on())
}
async function exercise(p,small){
 await wait(p,'run')
 // Exercise real keys / touch before the WSS ping, coast and sprint.
 const go=()=>small?p.locator('#rkPush').tap():p.keyboard.down('Space')
 const free=()=>small?p.locator('#rkPush').tap():p.keyboard.up('Space')
 const passed=(mark)=>p.waitForFunction(d=>{
  const a=__qa.live.race
  return a.frame.rows[a.state.me].d>d
 },mark)
 const row=await p.evaluate(()=>__qa.live.race.frame.rows[__qa.live.race.state.me])
 if(row.started==null){
  await p.waitForFunction(()=>{
   const a=__qa.live.race,m=a.frame.rows[a.state.me-1]
   return m.length-m.d<9
  })
 }else await where(p,0)
 await go()
 for(let i=0;i<row.length;i+=100){
  for(const d of [24,61]){
   await passed(i+d-.51)
   await free()
   await passed(i+d+8.61)
   await go()
  }
 }
 const pass=relay&&pair&&row.lane===0
 await passed(row.length-(pass?9:2.71))
 if(small)await p.locator('#rkHand').evaluate(b=>b.click())
 else await p.key('f')
 if(!small)await free()
}
async function setDay(p){
 await p.evaluate(()=>{
  __qa.live.motion.weather.chooseSky('clear')
  __qa.live.motion.weather.choose(0)
  __qa.setTime(0)
 })
}
await run(async(p,second)=>{
 await p.evaluate(m=>location.hash='race='+m,mode)
 await p.waitForFunction(()=>document.getElementById('load').textContent.includes('起跑线'))
 await signin(p,'河边散步')
 await wait(p,'menu')
 await setDay(p)
 if(touch)await hit(p,'toggle')
 await fit(p)
 await snap(p,'menu')
 console.log('menu',mode,touch)
 let b
 if(pair){
  await hit(p,'invite');await wait(p,'lobby')
  const key=await p.evaluate(()=>__qa.live.race.state.code)
  await hit(p,'card')
  await p.locator('#sendCard [data-card=save]:enabled').waitFor()
  await snap(p,'qr')
  await p.locator('#sendCard [data-card=close]').click()
  const hash='#race='+mode+'-'+key
  assert.match(hash,/^#race=(100|400)-[a-f0-9]{16}$/)
  b=await second(hash,true)
  await signin(b,'去田径场')
  await setDay(b)
  await arrived(b,2);await arrived(p,2)
  await hit(b,'toggle')
  await fit(b);await fit(p)
  await snap(b,'friend-lane');await snap(p,'lobby')
  console.log('joined',hash)
  await hit(p,'gun')
 }else await hit(p,'solo')
 await wait(p,'run')
 await snap(p,'ready',500)
 await fit(p)
 const controls=[exercise(p,touch)]
 if(b)controls.push(exercise(b,true))
 async function views(){
  await where(p,822)
  await snap(p,'start',101)
  if(!b||relay){
   await where(p,2440);await p.key('v')
   await snap(p,'head',602)
   await p.key('v')
   await snap(p,'side',676)
   await p.key('v')
  }
  if(b)await snap(b,'other',275)
  await where(p,6630);await snap(p,'breath',415)
  if(b&&relay){
   await where(p,22250);await snap(p,'trade',100)
   await where(b,24400);await snap(b,'got',105)
   await where(p,32200);await snap(p,'front',75)
  }
 }
 await Promise.all([...controls,views()])
 await wait(p,'done')
 if(b)await wait(b,'done')
 await fit(p);await snap(p,'done')
 if(b){await fit(b);await snap(b,'other-done')}
 const rows=v=>v.evaluate(()=>__qa.live.race.state.h.rows.map(r=>({first:r.first,finish:r.finish,len:r.length,energy:r.fuel,lean:r.stretch,wind:r.wind,pass:r.exchange,marks:r.marks})))
 const all=await rows(p)
 console.log('timing',JSON.stringify(all))
 if(b)assert.deepEqual(await rows(b),all)
 for(const r of all){
  assert.ok(r.first!=null&&r.wind>0,'input not received')
  assert.ok(r.finish>0&&r.marks.length===r.len/25)
 }
 await hit(p,'ticket')
 await p.locator('#keepPic img').waitFor()
 await snap(p,'ticket')
 await p.locator('#keepPic [data-keep=close]').click()
 await hit(p,'film');await wait(p,'film')
 await fit(p);await snap(p,'slow',900)
 await p.locator('#rkBar').evaluate(b=>{b.value='645';b.dispatchEvent(new Event('input',{bubbles:true}))})
 await snap(p,'line',431)
 assert.equal(await label(p,'#meet [data-rk=pause]'),'播放')
 await p.key('v');await snap(p,'slow-follow')
 await hit(p,'back');await wait(p,'done')
 await hit(p,'again')
 if(b)await hit(b,'again')
 await wait(p,'run')
 if(b){
  await wait(b,'run')
  await p.evaluate(()=>__qa.live.session.ws.close())
  await b.waitForFunction(()=>__qa.live.race.state?.paused===true)
  await snap(b,'dropped',70)
  await b.waitForFunction(()=>__qa.live.race.state?.paused===false)
  await p.waitForFunction(()=>__qa.live.race.state?.paused===false&&__qa.live.session.ready)
  console.log('pause and reclaim')
 }
 await exit(p)
 if(b&&!relay)await exit(b)
 if(b)await b.waitForFunction(()=>!__qa.live.race.active)
 await snap(p,'out')
 await p.key('q')
 await wait(p,'menu')
 await p.key('Escape')
 console.log('PASS ticket, film, again, exit, track Q')
})
