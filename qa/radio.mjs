// Test the break radio without publishing messages or opening the world.
// Optional HTTPS origin uses only a random, short-lived game and two visitors.
import {run} from './basic.mjs'
import {dailyCode,findDeck} from '../shared/find.mjs'
import {checkCode} from './check-code.mjs'
import assert from 'node:assert/strict'
const target=process.argv[2]?new URL(process.argv[2]):null
if(target)assert.ok(target.href===target.origin+'/'&&target.protocol==='https:')
const tap=(p,k)=>p.click('#findGame [data-find="'+k+'"]')
const at=(p,k)=>p.waitForSelector('#findGame[open].onAir[data-phase="'+k+'"]')
const size=async(p,tag,flex=false)=>{
 const box=await p.locator('#findGame').evaluate(el=>[el.clientWidth,el.clientHeight,el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])
 console.log(tag,box)
 assert.ok(box[2]<2&&(flex||box[3]<2),tag+' overflow')
 if(tag.startsWith('radio'))await p.shot(tag,120)
}
const net=p=>p.evaluate(()=>performance.getEntriesByType('resource').filter(a=>/\/assets\/(world|radio|daylight|contact|paper)/.test(a.name)).map(a=>new URL(a.name).pathname))
const before3d=async p=>assert.ok((await net(p)).every(k=>k.startsWith('/assets/radio/')))
async function play(p,finish=false){
 await tap(p,'listen')
 await p.waitForSelector('#tune[data-state="playing"]')
 await p.waitForFunction(()=>parseFloat(document.querySelector('#tuneHand')?.style.left)>2)
 if(finish)await p.waitForSelector('#tune[data-state="replay"]')
 else await tap(p,'listen')
}
async function answer(p,i,points,card){
 assert.deepEqual(await p.locator('.airChoice span').allTextContents(),card.options.map(o=>o.name))
 await tap(p,'pick'+i)
 await tap(p,'pin')
 await at(p,'reveal')
 assert.equal(await p.textContent('.findVerdict strong'),'+'+points)
 assert.equal(await p.textContent('.findVerdict b'),card.name)
}
await run(async(A,second)=>{
 const base=target?.origin||new URL(A.url()).origin
 const date=dailyCode(),deck=findDeck('snd'+date)
 // Record socket drops with a page-side test wrapper. No controls in the shipping game.
 await A.addInitScript(()=>{
  const WS=window.WebSocket
  window.WebSocket=class extends WS{constructor(...args){super(...args);window.testSocket=this}}
 })
 await A.goto(base+'/index.html#play',{timeout:60000})
 await A.click('#recess [data-choice=radio]')
 await at(A,'menu')
 await size(A,'radioMenu')
 assert.equal(new URL(A.url()).hash,'#radio')
 assert.deepEqual(await net(A),[])
 const cardShot=async(href,tag)=>{
  await tap(A,'card')
  const download=A.waitForEvent('download')
  await A.click('[data-card=save]:enabled')
  const path='qa/stills/'+tag+'.png'
  await (await download).saveAs(path)
  checkCode(path,href)
  await A.click('[data-card=close]')
 }
 await cardShot(base+'/#radio','radioPublic')
 const first=await A.innerText('.airNews b')
 await tap(A,'tuneNext')
 assert.notEqual(first,await A.innerText('.airNews b'))
 await play(A,true)
 assert.deepEqual(await net(A),['/assets/radio/bell.mp3'])
 await tap(A,'today')
 await at(A,'pin')
 assert.ok(await A.isDisabled('#findConfirm'))
 assert.ok(await A.isHidden('#tuneText'))
 await tap(A,'caption')
 assert.equal(await A.innerText('#tuneText'),deck[0].caption)
 await tap(A,'listen')
 await A.waitForSelector('#tune[data-state="playing"]')
 await size(A,'radioPlay')
 await playAfter(A)
 async function playAfter(p){
  const n=(await net(p)).length
  await p.waitForSelector('#tune[data-state="replay"]')
  await play(p)
  assert.equal((await net(p)).length,n)
 }
 await tap(A,'hint')
 await A.waitForSelector('.airClue')
 assert.equal(await A.isVisible('#tuneText'),true)
 await answer(A,deck[0].answer,80,deck[0])
 await size(A,'radioReveal')
 await tap(A,'close')
 await A.goto(base+'/#radio=today')
 await at(A,'pin')
 assert.match(await A.innerText('.findRound'),/^02/)
 assert.equal(await A.innerText('.findScore'),'80 分')
 for(let i=1;i<5;i++){
  await at(A,'pin')
  const card=deck[i]
  await tap(A,'caption')
  assert.equal(await A.innerText('#tuneText'),card.caption)
  await tap(A,'caption')
  await play(A)
  await answer(A,i===1?(card.answer+1)%3:card.answer,i===1?0:100,card)
  await tap(A,'next')
 }
 await at(A,'finish');await size(A,'radioEnd',true)
 assert.equal(await A.innerText('.findStamp strong'),'380')
 const save=A.waitForEvent('download')
 await tap(A,'keep')
 await (await save).saveAs('qa/stills/radioCard.png')
 checkCode('qa/stills/radioCard.png',base+'/#radio='+date)
 await before3d(A)
 console.log('✓ One click to listen / no autoplay / replay from RAM / captions / resumption / scorecard')
 await tap(A,'create')
 await at(A,'invite')
 const url=new URL(await A.inputValue('#findURL'))
 assert.ok(url.origin===base&&/^#radio=[a-f0-9]{16}$/.test(url.hash))
 checkCode(await A.locator('#findQR canvas').screenshot(),url.href)
 await cardShot(url.href,'radioShare')
 const shared=findDeck('snd'+url.hash.slice(7))
 const B=await second('',true)
 await B.goto(url.href,{timeout:60000})
 await at(B,'join');await size(B,'radioJoin')
 assert.deepEqual(await net(B),[])
 await tap(B,'join')
 await at(B,'pin')
 await A.waitForSelector('#findRank>span:nth-child(2)')
 await tap(A,'dismiss');await at(A,'pin')
 for(const [width,height] of [[320,568],[360,640],[390,844],[412,915],[568,320],[844,390]]){
  await B.setViewportSize({width,height})
  await size(B,'radioPin'+width)
 }
 await B.setViewportSize({width:390,height:844})
 await B.tap('#tune');await B.waitForSelector('#tune[data-state=playing]')
 await tap(B,'caption')
 await size(B,'radioMobile')
 await answer(B,shared[0].answer,100,shared[0])
 await size(B,'radioAnswer')
 await A.waitForFunction(()=>document.getElementById('findRank')?.innerText.includes('100 分'))
 await tap(A,'hint')
 await A.waitForSelector('.airClue')
 await A.evaluate(()=>window.testSocket.close())
 await A.waitForSelector('#findConfirm:disabled')
 await A.waitForFunction(()=>!document.getElementById('findConfirm')?.textContent.includes('重连')&&window.testSocket?.readyState===1)
 await A.waitForSelector('.airClue')
 await answer(A,shared[0].answer,80,shared[0])
 await B.waitForFunction(()=>document.getElementById('findRank')?.innerText.includes('80 分'))
 for(const p of [A,B])await tap(p,'next')
 for(const [i,card] of shared.entries()){
  if(i===0)continue
  await Promise.all([A,B].map(async p=>{
   await at(p,'pin')
   await answer(p,card.answer,100,card)
   await tap(p,'next')
  }))
 }
 for(const p of [A,B]){
  await at(p,'finish');await before3d(p)
  assert.equal(await p.innerText('.findStamp strong'),p===A?'480':'500')
  assert.deepEqual(await p.locator('#findRank strong').allTextContents(),['500 分','480 分'])
 }
 await size(B,'radioResults',true)
 await tap(B,'note0')
 await B.waitForSelector('#photoNote[open]')
 assert.equal(new URL(B.url()).hash,'#note='+shared[0].spot)
 assert.equal(await B.inputValue('#noteBody'),'')
 await before3d(B)
 console.log('✓ Same invite / two independent players / reconnect retains hint / private scores / direct photo note')
 assert.equal(await B.getAttribute('#noteBody','placeholder'),shared[0].memory)
 await B.fill('#noteBody','听到这个声音，记起了那时的课间。')
 await tap(A,'gather')
 await A.waitForSelector('#classPicker[open]')
 const select=(k,v)=>A.click('#classPicker [data-pick="'+k+'"]'+(v?'[data-value="'+v+'"]':''))
 await select('wing',2);await select('floor',3);await select('number',4);await select('apply')
 await A.waitForSelector('[data-find=gatherGo]')
 await B.click('#photoNote [data-note=catalog]')
 await at(B,'finish')
 assert.equal(new URL(B.url()).hash,url.hash)
 assert.equal(await B.innerText('#findClass b'),'二号楼 3 层 · 第 4 间')
 await size(B,'radioMeet',true)
 await tap(B,'note0')
 assert.ok((await B.inputValue('#noteBody')).startsWith('听到'))
 await B.key('Escape')
 await B.waitForSelector('#photoNote',{state:'hidden'})
 assert.ok(await B.isVisible('#findClass'))
 assert.equal(await A.locator('#findGame').getByText('听到这个声音，记起了那时的课间。').count(),0)
 await A.reload();await tap(A,'join');await at(A,'finish')
 assert.equal(await A.innerText('#findClass b'),'二号楼 3 层 · 第 4 间')
 await before3d(A);await before3d(B)
 console.log('✓ Room chosen during note / no automatic entry / same result survives closing the note or rejoining')
 if(target){
  await tap(A,'close');await B.close()
  return
 }
 const C=await second('#radio',true)
 for(const p of [A,B]){
  await tap(p,'gatherGo');await p.play()
  await p.waitForSelector('#liveModal[data-page=homeroom]')
  assert.ok((await p.locator('[data-do=classSeat][data-arg^="2-3-4:"]').count())>0)
 }
 await A.waitForFunction(()=>document.getElementById('onlineCount')?.innerText.includes('2'))
 await A.shot('radioClass')
 await A.close();await B.close()
 console.log('✓ Same 3D homeroom, two visitors by consent')
 await radioFallback(C)
})
async function radioFallback(B){
 const base=new URL(B.url()).origin
 // Accessibility fallback and late audio. A network error should never block playing.
 await B.route('**/assets/radio/*.mp3',r=>r.fulfill({status:200,contentType:'audio/mpeg',body:'corrupt'}))
 await B.goto(base+'/#radio=12300406')
 await at(B,'pin')
 await tap(B,'listen');await B.waitForSelector('#tune[data-state=error]')
 assert.ok(await B.isVisible('#tuneText'))
 const card=findDeck('snd12300406')[0]
 await answer(B,card.answer,100,card)
 await tap(B,'close');await B.unroute('**/assets/radio/*.mp3')
 await B.click('#quickFind');await tap(B,'switch')
 await at(B,'menu')
 for(let i=0;i<6&&await B.innerText('.airNews b')!=='蒙子桥南';i++)await tap(B,'tuneNext')
 await tap(B,'tuneGo')
 await B.waitForSelector('#photoNote[open]')
 assert.equal(new URL(B.url()).hash,'#note=74')
 await before3d(B)
 console.log('✓ Broken audio -> captions at full score / rotating bulletin -> bridge memory')
}
