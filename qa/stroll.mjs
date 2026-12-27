import {run} from './basic.mjs'
import {checkCode} from './check-code.mjs'
import assert from 'node:assert/strict'
const panel='#strollBook[open]'
const hit=(p,k)=>p.locator(panel+' [data-pals="'+k+'"]').first().click()
const visit=async p=>{
 await p.click('#recessNow')
 await p.click('#recess [data-choice=stroll]')
 await p.waitForSelector(panel)
}
const pose=p=>p.evaluate(()=>__qa.live.motion.getPose())
const shift=(p,x,y,a=0)=>p.evaluate(([x,y,a])=>{
 const m=__qa.live.motion
 m.weather.choose(1);m.weather.chooseSky('clear')
 __qa.pos(x,y,a,-.02,0)
 m.sendLocation(true)
},[x,y,a])
const sizes=[[320,568],[390,844],[430,932],[568,320],[844,390],[1000,730]]
const fit=async(p,phase)=>{
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height});await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok())))));await p.waitForTimeout(180)
  const bad=await p.evaluate(()=>{
   const error=[]
   for(const b of document.querySelectorAll('#strollBook[open],#strollBook[open] :is(button,section,select)')){
    if(!b.clientWidth)continue
    if(b.scrollWidth>b.clientWidth+2)error.push([b.dataset.pals||b.tagName,b.scrollWidth,b.clientWidth])
   }
   if(!document.querySelector('#strollBook[open]')){
    const a=document.querySelector('#strollDock').getBoundingClientRect()
    for(const sel of ['#location','#walkingBar','#bbQuick','#touchWalk','#actions','#chatNook']){
     const r=document.querySelector(sel).getBoundingClientRect()
     if(Math.min(r.right,a.right)-Math.max(r.left,a.left)>1&&Math.min(r.bottom,a.bottom)-Math.max(r.top,a.top)>1)error.push([sel,Math.round(a.top),Math.round(a.bottom),Math.round(r.top),Math.round(r.bottom)])
    }
    if(a.x<0||a.y<0||a.right>innerWidth+1||a.bottom>innerHeight+1)error.push('dock')
   }
   return error
  })
  if(bad.length)await p.shot('strollBug'+phase+width,20)
  assert.deepEqual(bad,[],[phase,width,height,JSON.stringify(bad)].join(' '))
  if(width===320||width===390||width===568||width===1000)await p.shot('stroll'+phase+width,55)
 }
 await p.setViewportSize({width:390,height:844})
}
await run(async(A,next)=>{
 const start=new URL(A.url()).origin
 await A.fill('#guestNick','操场的晚霞');await A.click('#start');await A.play()
 await visit(A);await hit(A,'invite');await A.waitForSelector('#strollURL')
 const url=await A.inputValue('#strollURL')
 assert(url.startsWith(start+'/#stroll=')&&url.split('=').at(-1).length===20)
 await A.shot('strollInvite')
 await hit(A,'card');await A.waitForSelector('#sendCard [data-card=save]:enabled')
 const got=A.waitForEvent('download')
 await A.click('#sendCard [data-card=save]')
 await (await got).saveAs('qa/stills/strollCode.png')
 checkCode('qa/stills/strollCode.png',url)
 await A.click('#sendCard [data-card=close]')
 await hit(A,'back')
 const B=await next(new URL(url).hash,true);await B.shot('strollCover')
 await B.fill('#guestNick','等风来');await B.tap('#start');await B.play()
 await B.waitForSelector(panel)
 await B.shot('strollJoin')
 await hit(B,'join')
 await B.waitForSelector('#strollPlace');await A.waitForSelector('#strollDock')
 assert.equal(await B.evaluate(()=>location.hash),'')
 await A.click('#strollDock')
 await hit(A,'say3')
 await B.waitForFunction(()=>document.getElementById('strollNote').textContent.includes('来拍一张'))
 const was=await pose(B)
 await shift(A,-130.2,65.49,-1.63)
 await hit(A,'look')
 await B.waitForSelector('[data-pals=peek]')
 await fit(B,'Pair')
 await hit(B,'peek')
 await B.waitForSelector('#sgFilm[open]')
 await B.shot('strollLook')
 assert.equal((await pose(B)).x,was.x)
 await B.click('#sgFilm [data-film=close]')
 await B.click('#strollDock');await hit(B,'meet')
 assert(Math.hypot((await pose(B)).x+130.2,(await pose(B)).y-65.49)<2.4)
 await hit(A,'back')
 await fit(B,'Map')
 console.log('✓ one-use QR, confirmation, partner signal and shared scene, explicit meetup, 12 layouts')
 // Walk up the middle of the playing field, turning east, then sprint.
 await shift(A,27,111);await shift(B,27.03,109.18)
 await B.waitForTimeout(510)
 await B.click('#strollDock');await hit(B,'follow')
 await B.waitForFunction(()=>__qa.live.stroll.following)
 await A.keyboard.down('w');await A.waitForTimeout(2780);await A.keyboard.up('w')
 await B.shot('strollFollow',180)
 await A.keyboard.down('Shift');await A.keyboard.down('d');await A.waitForTimeout(2160)
 await A.keyboard.up('d');await A.keyboard.up('Shift');await A.waitForTimeout(1180)
 const a=await pose(A),b=await pose(B)
 console.log('turn',a.x,a.y,b.x,b.y)
 assert(a.y>116&&a.x>33&&b.y>115&&b.x>31&&Math.hypot(a.x-b.x,a.y-b.y)<2.55)
 await B.key('w');await B.waitForFunction(()=>!__qa.live.stroll.following)
 await A.waitForTimeout(440)
 await B.click('#strollDock');await hit(B,'follow')
 await B.waitForFunction(()=>__qa.live.stroll.following)
 await shift(A,-48,-33)
 await B.waitForFunction(()=>!__qa.live.stroll.following)
 const stuck=await pose(B)
 assert(stuck.y>115)
 await B.click('#strollDock');await hit(B,'leave')
 await A.waitForSelector('#strollDock',{state:'detached'})
 await visit(A);await A.waitForSelector('#callTo-stroll');await A.click('#strollBook [data-do=sendCall]')
 await B.waitForSelector('#myCalls:visible');await B.tap('#myCalls')
 await B.click('[data-do=goCall]')
 await B.waitForSelector('#strollDock')
 await A.waitForSelector('#strollPlace')
 await B.evaluate(()=>__qa.live.session.ws.close())
 await A.waitForSelector('#strollDock',{state:'detached'})
 console.log('✓ moving leader, walking, sprint, manual takeover, jump cut, peer invite, disconnect')
})
