// End-to-end game and deep-link coverage in real, isolated browsers.
import {checkCode} from './check-code.mjs'
import {run} from './basic.mjs'
import {dailyCode,findDeck,chart,isRoom} from '../shared/find.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const choose=(p,id)=>p.click('[data-find="'+id+'"]:visible')
const wait=(p,k)=>p.waitForSelector('#findGame[data-phase="'+k+'"][open]:visible')
async function size(p,label,fit=true){
 const stats=await p.locator('#findGame').evaluate(el=>[el.offsetWidth,el.clientHeight,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
 console.log('SIZE',label,stats)
 assert.ok(stats[2]<2,'side overflow')
 if(fit)assert.ok(stats[3]<8,'vertical overflow '+stats)
 await p.shot(label,120)
}
async function ready(p){
 await wait(p,'pin')
 await p.waitForFunction(()=>document.querySelector('#findImage')?.naturalWidth&&document.querySelector('#findPlan')?.naturalWidth)
}
async function pin(p,card,touch=false){
 const box=await p.locator('#findBoard').boundingBox()
 const [x,y]=card.point
 const goal=[box.x+box.width*(x-chart.left)/chart.width,box.y+box.height*(chart.top-y)/chart.height]
 if(touch)await p.touchscreen.tap(...goal)
 else{
  await p.mouse.move(box.x+box.width*.5,box.y+box.height*.5)
  await p.mouse.down()
  await p.mouse.move(...goal,{steps:5});await p.mouse.up()
 }
 await p.waitForSelector('#findConfirm:enabled')
}
const before3d=p=>p.evaluate(()=>performance.getEntriesByType('resource').filter(a=>/(?:world(?:121|124|125)?|first125|leaves125|shade125s?)\.bin|assets\/textures/.test(a.name)).map(a=>a.name))
async function reveal(p,n=100){
 await choose(p,'pin');await wait(p,'reveal')
 assert.equal(await p.locator('.findVerdict strong').textContent(),'+'+n)
}
await run(async(A,second)=>{
 const day=dailyCode(),today=findDeck(day),base=new URL(A.url()).origin
 await A.shot('findCover')
 await A.click('#quickFind')
 await size(A,'findIntro')
 await choose(A,'today')
 await ready(A)
 await size(A,'findOne')
 assert.ok(await A.isDisabled('#findConfirm'))
 await choose(A,'zoom');await wait(A,'zoom')
 await A.key('Escape');await ready(A)
 await choose(A,'hint')
 await A.waitForSelector('.findPrompt p')
 assert.equal(await A.locator('.findPrompt p').textContent(),today[0].hint)
 await A.key('ArrowRight')
 assert.ok(await A.isEnabled('#findConfirm'))
 await pin(A,today[0]);await reveal(A,80)
 await size(A,'findAnswer')
 await choose(A,'close')
 await A.goto(base+'/index.html#quiz=today')
 for(let i=1;i<5;i++){
  await ready(A)
  assert.ok((await A.locator('.findRound').innerText()).startsWith('0'+(i+1)))
  await pin(A,today[i]);await reveal(A)
  await choose(A,'next')
 }
 await wait(A,'finish');await size(A,'findFinished',false)
 assert.equal(await A.locator('.findStamp strong').textContent(),'480')
 assert.deepEqual(await before3d(A),[])
 const saved=A.waitForEvent('download')
 await choose(A,'keep')
 await (await saved).saveAs('qa/stills/findCard.png')
 checkCode('qa/stills/findCard.png',base+'/#quiz='+day)
 console.log('✓ daily, local resume, drag, zoom, hint, correct final score, decodable card without 3D download')
 await choose(A,'create');await wait(A,'invite')
 await size(A,'findSame',false)
 const invite=await A.inputValue('#findURL'),url=new URL(invite)
 const code=new URLSearchParams(url.hash.slice(1)).get('quiz'),deck=findDeck(code)
 assert.ok(isRoom(code))
 checkCode(await A.locator('#findQR canvas').screenshot(),invite)
 const B=await second(url.hash,true)
 await wait(B,'join')
 await size(B,'findJoin')
 await choose(B,'join');await ready(B)
 await A.waitForSelector('#findRank>span:nth-child(2)')
 await choose(A,'dismiss');await ready(A)
 await size(B,'findMobile')
 await pin(B,deck[0],true);await reveal(B)
 await size(B,'findMobileReveal')
 await A.waitForFunction(()=>document.getElementById('findRank')?.innerText.includes('100 分'))
 await B.reload();await choose(B,'join');await ready(B)
 assert.equal(await B.locator('.findScore').innerText(),'100 分')
 for(let i=0;i<5;i++){
  await ready(A)
  if(i===1){
   await choose(A,'hint')
   await A.waitForFunction(()=>document.querySelector('.findPrompt b')?.innerText==='线索')
   await A.reload();await choose(A,'join');await ready(A)
   assert.equal(await A.locator('.findPrompt p').textContent(),deck[i].hint)
  }
  await pin(A,deck[i]);await reveal(A,i===1?80:100)
  if(i===2)await size(A,'findPlayRoom')
  await choose(A,'next')
  if(i){
   await ready(B);await pin(B,deck[i],true);await reveal(B);await choose(B,'next')
  }
 }
 await wait(A,'finish');await wait(B,'finish')
 await A.waitForFunction(()=>document.querySelector('#findRank strong')?.innerText==='500 分')
 await size(B,'findFinishSmall',false)
 await size(A,'findFinishGroup',false)
 assert.deepEqual(await before3d(B),[])
 console.log('✓ two devices, same problems, re-entry and live scores')
 await choose(B,'close')
 await B.shot('findCoverSmall')
 await B.click('#quickFind');await choose(B,'today');await ready(B)
 await size(B,'findPhoneSolo')
 await B.setViewportSize({width:320,height:568})
 await size(B,'findNarrow')
 await B.setViewportSize({width:844,height:390})
 await size(B,'findWide')
 await B.close()
 await choose(A,'go0')
 await A.play()
 assert.ok((await before3d(A)).length>0)
 console.log('✓ travel to',await A.label(),deck[0].spot)
 await A.shot('findHere')
 await A.key('Tab');await A.do('find');await wait(A,'menu')
 await choose(A,'today');await ready(A)
 await A.key('Escape')
 assert.ok(await A.isVisible('#ui'))
 assert.ok(!(await A.isVisible('#findGame')))
})
