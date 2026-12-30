import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const item=process.env.AT||'dinner'
const places={
 dinner:['dinner=1-075','mealInvite','mealCard','dinner','一楼 075 桌'],
 hall:['hall=08-20','starShare','starCard','lights','08 排 20 座'],
 stone:['stone=1','qiShare','qiCard','stones','蒙子桥东'],
 race:['race=400','invite','card','','一圈接力']
}
const [hash,share,card,name,label]=places[item]
const loc=(p,key)=>name?p.locator('#liveModal [data-do="'+key+'"]:visible:enabled').first():p.locator('#meet [data-rk="'+key+'"]:visible:enabled').first()
const arrive=async(p,n)=>{
 await p.fill('#guestNick',n);await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
}
await run(async(a,next)=>{
 await a.goto(new URL('#'+hash,a.url()).href)
 await arrive(a,'微风送我')
 const b=await next('',!process.env.MOBILE)
 try{
  await arrive(b,'夏天')
  await loc(a,share).click()
  await loc(a,card).click()
  await a.waitForSelector('#sendCard [data-card=save]:enabled')
  await a.waitForSelector('#sendCard [data-do=sendCall]')
  await a.shot('call-'+item)
  await a.click('#sendCard [data-do=sendCall]')
  await a.waitForSelector('#sendCard [data-do=endCall]')
  await b.click('#myCalls')
  await b.waitForSelector('#callsInbox [data-do=goCall]')
  assert.ok((await b.innerText('#callsInbox')).includes(label))
  await b.shot('call-'+item+'-read')
  await b.do('goCall')
  if(name){
   await b.waitForSelector('#liveModal[data-page='+name+']')
   assert.ok(!await b.evaluate(()=>__qa.live.motion.seat),'place invitation must not auto-seat')
   if(item==='dinner')assert.equal(await b.evaluate(()=>__qa.live.lunch.goal),'1-075')
   if(item==='hall')await b.waitForSelector('[data-do=starSit][data-arg="08-20"]')
  }else{
   await b.waitForSelector('#meet[data-kind=lobby]')
   await b.waitForFunction(()=>__qa.live.race.state.group.length===2)
  }
  await b.shot('call-'+item+'-joined')
  console.log('direct visit',item)
 }catch(e){await b.shot('call-'+item+'-failed');throw e}
})
