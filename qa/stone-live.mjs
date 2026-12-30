import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const sheet=(p,k,v)=>p.locator('#liveModal [data-do="qi'+k+'"]'+(v==null?'':'[data-arg="'+v+'"]')+':visible:enabled').first()
const shot=(p,k,ms)=>p.shot('stone-'+k,ms)
const click=(p,k,v)=>sheet(p,k,v).click()
const inSeat=(p,i)=>p.waitForFunction(i=>__qa.live.motion.seat?.i===i,i)
async function open(p,name,id=0){
 console.log('open',name)
 await p.fill('#guestNick',name)
 await p.click('#start')
 await p.play()
 await sheet(p,'Seat',id).waitFor()
 console.log('arrived',name)
}
const place=async(p,n,touch=false)=>{
 await p.locator('#qiBoard.qi-can').waitFor()
 const b=await p.locator('#qiBoard').boundingBox()
 const x=b.x+(n%15+1)*b.width/16,y=b.y+(Math.floor(n/15)+1)*b.height/16
 if(touch){
  await p.touchscreen.tap(x,y)
  await sheet(p,'Place').waitFor()
  await p.touchscreen.tap(x,y)
 }else await p.mouse.click(x,y)
}
async function grid(p){
 await p.waitForTimeout(360)
 // Sample a rendered screenshot at 15 intersections. Reading the source
 // canvas alone misses compositor filtering and non-integer scale factors.
 const png=await p.locator('#qiBoard').screenshot()
 const v=await p.evaluate(async bytes=>{
  const img=new Image();img.src='data:image/png;base64,'+bytes
  await img.decode()
  const sheet=document.createElement('canvas')
  const w=sheet.width=img.width
  sheet.height=img.height
  const c=sheet.getContext('2d')
  c.drawImage(img,0,0)
  const data=c.getImageData(0,0,w,w).data
  function diff(row){
   const val=i=>data[(row?Math.floor(w*2.5/16)*w+i:i*w+Math.floor(w*2.5/16))*4]
   return Array.from({length:15},(_,k)=>{
    const x=Math.round(w*(k+1)/16)
    return Math.max(val(x-5),val(x+5))-Math.min(val(x),val(x-1),val(x+1),val(x-2))
   })
  }
  return [w,Math.min(...diff(true)),Math.min(...diff(false))]
 },png.toString('base64'))
 console.log('grid minimum contrast',v)
 assert.ok(v[1]>28&&v[2]>28)
}
const waitPly=(p,k)=>p.waitForFunction(k=>__qa.live.stone.round?.moves.length===k,k)
async function fits(p){
 const w=await p.evaluate(()=>{
  const b=document.querySelector('#liveModal .phoneBody')
  return [b.clientWidth,b.scrollWidth,b.clientHeight,b.scrollHeight,
   [...b.querySelectorAll('button:enabled')].filter(n=>n.scrollWidth-n.clientWidth>3).map(n=>n.innerText)]
 })
 console.log('bounds',w)
 assert.ok(w[1]-w[0]<2&&!w[4].length)
}
await run(async(p,newplayer)=>{
 await p.goto(new URL('/#stone=1',p.url()).href)
 await p.reload()
 await open(p,'一江春水')
 await fits(p);await shot(p,'bank')
 if(!process.env.PAIR){
 await click(p,'Study')
 await place(p,90)
 await shot(p,'problem')
 await place(p,114)
 await p.locator('.qi-solved').waitFor()
 await click(p,'Lesson',11)
 await place(p,114)
 await p.locator('.qi-solved').waitFor()
 await fits(p);await shot(p,'fork')
 await click(p,'Solo')
 for(const n of [112,127,113,111,97,82,141,98,128,126,143,110,144,145,142])await place(p,n)
 await click(p,'Number');await shot(p,'solo')
 await click(p,'Review')
 await p.locator('#qiSeek').focus()
 await p.key('End')
 await shot(p,'review')
 await click(p,'Live')
 await click(p,'Save')
 await shot(p,'saved',610)
 await p.key('Escape')
 await click(p,'Return')
 }
 await click(p,'Seat',0);await inSeat(p,0)
 await shot(p,'host')
 if(!process.env.PAIR){
 await click(p,'Share')
 await click(p,'Card')
 await shot(p,'card',1120)
 await p.key('Escape')
 await click(p,'Return')
 await click(p,'Look');await shot(p,'perspective',1070)
 await p.key('q')
 await click(p,'Rise')
 return
 }
 const b=await newplayer('#stone=1',true)
 await open(b,'新生小树',2)
 await fits(b);await shot(b,'touch-arrive')
 await click(b,'Seat',2)
 await inSeat(b,2);await waitPly(p,0)
 await fits(b);await grid(b);await shot(b,'touch-player')
 await place(p,112);await waitPly(b,1)
 await place(b,97,true);await waitPly(p,2)
 await click(p,'Undo');await sheet(b,'Accept').waitFor()
 await shot(b,'touch-accept')
 await click(b,'Accept');await waitPly(p,0)
 assert.equal(await sheet(p,'Undo').count(),0)
 await click(p,'Look');await p.key('w')
 await sheet(p,'Cancel').waitFor();await click(p,'Cancel')
 await p.locator('#qiBoard').focus()
 await p.key('Enter');await p.key('Enter')
 await waitPly(b,1)
 await place(b,97,true);await waitPly(p,2)
 assert.deepEqual(await p.evaluate(()=>__qa.live.stone.round.moves),[112,97])
 await p.evaluate(()=>__qa.live.session.ws.close())
 await b.waitForFunction(()=>__qa.live.stone.round?.paused===true)
 await shot(b,'touch-grace',42)
 await inSeat(p,0);await p.waitForFunction(()=>__qa.live.stone.round?.paused===false)
 console.log('Reclaimed same seat after disconnect')
 if(await p.evaluate(()=>!__qa.live.page))await p.key('q')
 await p.locator('#qiBoard.qi-can').waitFor()
 for(const [i,n] of [114,99,113,111,128,126,145,144,115,142,116].entries()){
  await place(i%2?b:p,n,!!(i%2));await waitPly(i%2?p:b,i+3)
 }
 await fits(b)
 assert.equal(await b.evaluate(()=>__qa.live.stone.round.end.winner),0)
 await shot(b,'touch-won')
 await shot(p,'won')
 await click(b,'Look');await shot(b,'touch-side',811)
 await b.locator('#interact').tap();await click(b,'Again')
 await click(p,'Look')
 if(await p.evaluate(()=>__qa.live.motion.third))await p.key('v')
 await shot(p,'head',1309)
 await p.key('q')
 await click(p,'Again')
 await waitPly(p,0)
 assert.equal(await p.evaluate(()=>__qa.live.stone.round.black),2)
 await place(b,84,true);await waitPly(p,1)
 await click(p,'Resign');await click(p,'Give')
 await b.waitForFunction(()=>__qa.live.stone.round?.end?.reason==='resign')
 await click(b,'Rise');await click(p,'Rise')
 await b.waitForFunction(()=>!__qa.live.stone.round)
 await click(b,'Study')
 await place(b,114,true);await b.locator('.qi-solved').waitFor()
 await fits(b);await shot(b,'touch-solved')
 await b.setViewportSize({width:844,height:390})
 await fits(b);await grid(b);await shot(b,'landscape')
 await b.setViewportSize({width:320,height:568})
 await fits(b);await grid(b);await shot(b,'short')
 await b.setViewportSize({width:390,height:844})
 await click(b,'Return');await click(b,'Archive')
 await shot(b,'touch-review')
 console.log('PASS desktop and mobile, undo, reconnect, line, change black, resign, replay, problem')
})
