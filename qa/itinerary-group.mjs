// Only runs on the disposable loopback campus. Exercise the full group and the
// tight cluster of windows and stairs with actual independent browser contexts.
import {run} from './basic.mjs'
import {checkCode} from './check-code.mjs'
import assert from 'node:assert/strict'
const click=(p,k)=>p.click('#sgRoute [data-route="'+k+'"]')
const size=(p,n)=>p.waitForFunction(n=>document.querySelectorAll('.tripPeer').length===n,n)
const at=(p,j)=>p.waitForSelector('#sgRoute[open][data-station="'+j+'"]')
const stop=(p,i)=>p.click('.routeStops [data-at="'+i+'"]')
const noWorld=p=>p.evaluate(()=>performance.getEntriesByType('resource').every(r=>!/\/assets\/(world|daylight|paper|contact)/.test(r.name)))
await run(async(A,next)=>{
 const path='#route=83.81.80.30.69.78.77.29'
 const address=A.url()+path
 await A.goto(address)
 await click(A,'ask');await click(A,'start')
 await A.waitForFunction(()=>document.querySelector('.routeShareStatus')?.textContent.includes('1 人'))
 const invitation=new URL(await A.inputValue('#routeURL'))
 assert.ok(invitation.hash.startsWith(path+'&trip='))
 checkCode(await A.locator('#routeQR canvas').screenshot(),invitation.href)
 await click(A,'back')
 const all=[A]
 for(let j=1;j<8;j++){
  const p=await next(invitation.hash,j%2===1)
  await click(p,'join')
  await size(p,j+1)
  all.push(p)
 }
 await Promise.all(all.map(p=>size(p,8)))
 const extra=await next(invitation.hash,true)
 await click(extra,'join')
 await extra.waitForFunction(()=>document.querySelector('.routeCompany').textContent.includes('已满'))
 await extra.shot('routeFull')
 await Promise.all(all.map(p=>click(p,'stamp')))
 await Promise.all(all.map(p=>p.waitForSelector('.routeSign.together span')))
 for(const p of all){
  assert.equal(await p.locator('.tripPeer:disabled').count(),1)
  assert.ok(await noWorld(p))
 }
 await all[1].setViewportSize({width:320,height:568})
 await all[1].shot('route320Full')
 await all[1].tap('.tripPeer[data-i="7"]')
 await click(all[1],'map')
 await all[1].shot('routeNear')
 const positions=await all[1].locator('.routeMap button').evaluateAll(nodes=>nodes.map(n=>{
  const r=n.getBoundingClientRect()
  return [r.x+r.width/2,r.y+r.height/2,r.width,document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===n]
 }))
 assert.equal(positions.length,8)
 positions.forEach(([x,y,w,top],i)=>{
  assert.ok(top&&w>=23)
  positions.slice(i+1).forEach(([a,b])=>assert.ok(Math.hypot(x-a,y-b)>=w-.1,'crowded'))
 })
 for(let j=7;j>=0;j--){
  if(j!==7)await click(all[1],'map')
  await all[1].tap('.routeMap [data-at="'+j+'"]')
  await at(all[1],j)
 }
 await click(all[1],'leave')
 await size(A,7)
 await click(extra,'join');await size(extra,8)
 assert.equal(await extra.getAttribute('.tripPeer:disabled','data-i'),'1')
 assert.equal(await extra.textContent('.tripPeer:disabled span'),'印章 0/8')
 console.log('✓ 8 separate browsers, ninth denied, deliberate departure, colour reused without marks, eight close labels selected by touch')
 await click(all[1],'close')
 all[1]=extra
 const old=all[1].url()
 await all[1].reload()
 await all[1].waitForSelector('[data-route=join]')
 await size(A,7)
 await click(all[1],'join');await size(A,8)
 assert.equal(all[1].url(),old)
 await click(all[1],'stamp')
 const partner=all[7]
 for(let i=1;i<8;i++){
  for(const p of [A,partner]){
   await stop(p,i)
   await click(p,'stamp')
  }
  await A.waitForSelector('.routeSign.together span')
  await partner.waitForSelector('.routeSign.together span')
 }
 await A.waitForFunction(()=>document.querySelectorAll('.routeStops .joined').length===8)
 assert.ok((await A.innerText('.routeStatus')).includes('8 站有同行章'))
 await A.shot('routeAll')
 await click(A,'ticket')
 await A.waitForFunction(()=>document.querySelector('#keepPic img')?.naturalHeight>1700)
 await A.shot('routeLong')
 const dl=A.waitForEvent('download')
 await A.click('#keepPic [data-keep=download]')
 const file='qa/stills/eightStations.png'
 await (await dl).saveAs(file)
 checkCode(file,address)
 await A.click('[data-keep=close]')
 await Promise.all(all.map(p=>click(p,'close')))
 const base=new URL(A.url()).origin
 await A.waitForFunction(async b=>(await (await fetch(b+'/health')).json()).quiz===0,base)
 console.log('✓ Rejoin after refresh, 8 shared stamps even on adjacent floors, 8-station PNG with neutral QR, no participants left')
})
