// End-to-end browser rehearsal with stories written only into a fresh temporary database.
import {checkCode} from './check-code.mjs'
import {run} from './basic.mjs'
import {Store} from '../server/store.mjs'
import {randomUUID} from 'node:crypto'
import {roomStart} from '../shared/rooms.mjs'
import assert from 'node:assert/strict'
const pw=randomUUID()
const page=(p,k)=>p.waitForSelector('#liveModal[data-page="'+k+'"]:visible',{timeout:14000})
const btn=(p,k,v)=>p.locator('#liveModal [data-do="'+k+'"][data-arg="'+v+'"]').first().click()
const title='最后一节晚自习'
const poster='青禾'
const reader='小雨'
const account=async(p,n)=>{
 await p.fill('#identify [name=name]',n);await p.fill('#identify [name=password]',pw)
 await p.click('#identify [type=submit]');await p.play()
}
const width=async p=>assert.ok(await p.locator('.phoneBody').evaluate(el=>el.scrollWidth<=el.clientWidth+2),'overflow')
async function write(p,pub){
 await p.do('compose')
 await page(p,'compose')
 assert.equal(await p.inputValue('#postStory select'),'private')
 await p.fill('#postStory [name=title]',pub?title:'一封没交出去的信')
 await p.fill('#postStory [name=text]',pub?'走廊尽头的窗台上，粉笔灰落了一层。\n有人在黑板角落里画了最后一架纸飞机。':'只留给自己。')
 if(pub){
  await p.check('[name=period][value="2"]');await p.check('[name=sceneSky][value=snow]')
  await p.shot('storyWeather')
  await p.selectOption('#postStory select','public')
 }
 await p.click('#postStory button[type=submit]')
 await page(p,'read')
}
function seed(path){
 const db=new Store(path)
 const id=randomUUID()
 const name='南窗'
 try{
  db.register({id,name,alias:name,salt:Buffer.alloc(16),verifier:Buffer.alloc(32),look:{}})
  let t=Date.now()-200000
  for(const [x,y,place,title,room]of [
   [1,-99,'校门 · 人民大道','进校第一天'],[-80,51,'三号教学楼','从四楼往下看','3-4-3'],
   [-70,50,'三号教学楼','窗外那条河','3-3-2'],[-125,65,'蒙子桥','桥上风很大'],
   [-53,185,'食堂','那个最先开窗的档口'],[-180,196,'体艺馆','合唱排练'],
   [-77,139,'篮球场','踩线了，算两分'],[25,146,'操场','四乘一百米'],
   [10,-370,'校外步道','放学的路'],[-78,258,'宿舍','熄灯以后'],
  ]){
   const pose={zone:y<-150?'street':'campus',x,y,u:0,z:0,pitch:0,yaw:0,...(room?roomStart(room):{}),place,action:'idle'}
   db.addStory({owner:id,id:randomUUID(),visibility:'public',at:t++,pose,title,text:'测试内容'})
  }
 }finally{db.close()}
}
await run(async(A,second,path)=>{
 await A.click('#accounts');await account(A,poster)
 await page(A,'edit');await A.closePage()
 await A.key('y');await A.do('storyMap')
 await A.waitForFunction(()=>document.querySelector('#memoryPlate')?.naturalWidth)
 await A.shot('emptyPlate');await width(A)
 await btn(A,'storyWalk','22')
 await A.waitForTimeout(450)
 assert.match(await A.label(),/桥|门|河/)
 await A.do('myClass');await btn(A,'classWing','3');await btn(A,'classFloor','1')
 await btn(A,'chooseRoom','3-1-2');await A.do('roomJournal')
 await write(A,false)
 assert.equal(await A.locator('#storyEchoes,[data-do=storyShare]').count(),0)
 await A.do('back');await write(A,true);await A.waitForSelector('#echoForm')
 await A.do('readHere')
 await A.waitForSelector('#readScene[open]')
 await A.shot('readWriter',840)
 assert.equal(await A.locator('[data-read=print]').count(),1)
 await A.click('[data-read=print]')
 await A.waitForFunction(()=>document.querySelector('#keepPic img')?.naturalWidth===1200)
 await A.click('[data-keep=close]')
 assert.equal(await A.textContent('#scenePage'),'1 / 2')
 assert.equal(await A.innerText('#sceneParagraph'),'走廊尽头的窗台上，粉笔灰落了一层。')
 await A.keyboard.press('ArrowRight')
 assert.match(await A.innerText('#sceneParagraph'),/纸飞机/)
 await A.keyboard.press('h');await A.waitForSelector('#readScene.landscape')
 await A.keyboard.press('Escape');await A.waitForSelector('#readScene',{state:'detached'})
 await A.do('starStory')
 await A.do('storyShare');await page(A,'storyShare')
 const url=new URL(await A.inputValue('#storyURL'))
 await A.do('postcard')
 await A.waitForSelector('#sendCard [data-card=save]:enabled')
 const card=A.waitForEvent('download')
 await A.click('#sendCard [data-card=save]')
 await (await card).saveAs('qa/stills/letterCard.png')
 checkCode('qa/stills/letterCard.png',url.href)
 await A.click('#sendCard [data-card=close]')
 assert.match(url.hash,/^#story=[\w-]{36}$/)
 await A.do('back');await page(A,'read')
 console.log('EMPTY ATLAS / WALK / PRIVATE / WRITE / SHARE PASS')
 seed(path)
 const B=await second(url.hash,true)
 try{
  assert.equal(await B.innerText('#load'),'读同学的故事')
  await B.waitForSelector('#storyLetter .storySheet p')
  assert.equal(await B.innerText('#storyLetter h3'),title)
  assert.equal(await B.evaluate(()=>performance.getEntriesByType('resource').some(r=>r.name.includes('?v='))),false)
  assert.equal(await B.evaluate(async()=>(await (await fetch('/health')).json()).online),1)
  await B.shot('storyLetter')
  await B.click('[data-letter=enter]');await B.play();await page(B,'read')
  await B.waitForSelector('[data-do=echoLogin]')
  assert.equal(await B.innerText('.storySheet h3'),title)
  assert.equal(await B.locator('#echoForm').count(),0)
  await width(B);await B.shot('storyGuest')
  // Only this local browser's story connection is interrupted. Keep the
  // textarea focused while the new socket rebuilds the index and thread.
  await B.evaluate(()=>{
   window.hellos=0
   window.WebSocket=class extends WebSocket{
    constructor(...args){
     super(...args)
     if(!this.url.endsWith('/live'))return
     window.testSocket=this
     this.addEventListener('message',e=>{
      if(typeof e.data==='string'&&JSON.parse(e.data).t==='welcome')window.hellos++
     })
    }
   }
  })
  await B.do('echoLogin');await page(B,'login');await B.do('register')
  await account(B,reader);await page(B,'read');await B.waitForSelector('#echoForm')
  await B.fill('#echoForm textarea','我记得，还画了一只小船。')
  await B.evaluate(()=>window.testSocket.close(4000,'test interruption'))
  await B.waitForFunction(()=>document.querySelector('#echoForm button:disabled'))
  await B.waitForFunction(()=>window.hellos===2&&document.querySelector('#echoForm button:enabled'))
  assert.equal(await B.inputValue('#echoForm textarea'),'我记得，还画了一只小船。')
  assert.equal(await B.evaluate(()=>document.activeElement===document.querySelector('#echoForm textarea')),true)
  assert.equal(await A.locator('.echo').count(),0)
  await A.fill('#echoForm textarea','还记得是谁画的吗？')
  await A.click('#echoForm button')
  await B.waitForSelector('.echo')
  assert.equal(await B.inputValue('#echoForm textarea'),'我记得，还画了一只小船。')
  await B.click('#echoForm button');await A.waitForSelector('.echo:nth-child(2)')
  await B.waitForSelector('.echo:nth-child(2)')
  assert.equal(await B.locator('.echo').count(),2)
  console.log('✓ Socket renewed, focused reply retained, incoming replies live, nothing sent without pressing send')
  await B.shot('storyEcho',2550);await width(B);await A.shot('storyEchoDesk')
  assert.equal(await B.inputValue('#echoForm textarea'),'')
  await B.do('readHere');await B.waitForSelector('#readScene[open]')
  await B.shot('readPhone',630)
  assert.equal(await B.locator('[data-read=print]').count(),0)
  assert.match(await B.textContent('#weatherLine'),/降雪/)
  assert.match(await B.textContent('#readScene small'),/晚自习/)
  assert.match(await B.innerText('#scenePage'),/1 \/ 2/)
  await B.mouse.move(240,361);await B.mouse.down();await B.mouse.move(90,379,{steps:4});await B.mouse.up()
  await B.shot('readPan',360);await B.tap('[data-read=reset]')
  await B.tap('[data-read=next]');await B.tap('[data-read=next]')
  await B.waitForSelector('#readScene',{state:'detached'})
  await B.waitForFunction(()=>document.activeElement===document.querySelector('#echoForm textarea'))
  assert.doesNotMatch(await B.textContent('#weatherLine'),/预览/)
  assert.match(await B.label(),/大道|校门/)
  await B.do('relive');await B.waitForTimeout(400);assert.match(await B.label(),/三号/)
  console.log('IN-SITU WEATHER / READER / PAN / RETURN PASS')
  await B.do('myClass');await B.do('roomJournal')
  assert.equal(await B.locator('.entry').count(),1)
  await B.do('all')
  assert.equal(await B.locator('.entry').count(),11)
  await B.do('storyMap')
  await B.waitForFunction(()=>document.querySelector('#memoryPlate')?.naturalWidth)
  await B.shot('mobileAtlas');await width(B)
  await B.fill('#findStory','三号楼')
  assert.equal(await B.locator('.entry').count(),3)
  await B.fill('#findStory','')
  await B.selectOption('#findFloor','3')
  assert.equal(await B.locator('.entry').count(),1)
  await B.selectOption('#findFloor','')
  await B.fill('#findStory',poster)
  assert.equal(await B.locator('.entry').count(),1)
  await B.fill('#findStory','')
  await btn(B,'pinStories','outside')
  assert.equal(await B.locator('.entry').count(),1)
  await btn(B,'pinStories','')
  await btn(B,'pinStories',url.hash.slice(7))
  assert.equal(await B.locator('.entry').count(),3)
  await B.shot('mobileCluster')
  await B.locator('.entry').filter({hasText:title}).click()
  await page(B,'read');await B.waitForSelector('.echo')
  await B.do('storyPeer');await page(B,'peer');await B.do('back');await page(B,'read')
  await B.do('echoReport');await page(B,'report')
  assert.match(await B.inputValue('#reportForm textarea'),/接写编号/)
  await B.do('back');await page(B,'read')
  console.log('GUEST / REGISTER / LIVE REPLIES / PRESERVE DRAFT / MAP / ROOM / FILTER PASS')
  await A.reload();await A.click('#start');await A.play()
  await A.key('y');await A.do('storyMap')
  await A.waitForFunction(()=>document.querySelector('#memoryPlate')?.naturalWidth)
  await A.shot('atlas');await width(A);await A.do('myStars')
  assert.equal(await A.locator('.entry').count(),1)
  await A.locator('.entry').first().click();await A.waitForSelector('.echo:nth-child(2)')
  A.on('dialog',d=>d.accept())
  await A.locator('.echo:nth-child(2) [data-do=echoRemove]').click()
  await B.locator('.echo:nth-child(2)').waitFor({state:'hidden'})
  assert.equal(await B.locator('.echo').count(),1)
  await A.do('delete');await page(A,'journal');await page(B,'journal')
  await B.goto(url.origin+'/index.html'+url.hash)
  await B.waitForSelector('#letterMissing')
  assert.doesNotMatch(await B.innerText('#storyLetter'),/晚自习/)
  await B.click('[data-letter=enter]');await B.play();await page(B,'journal')
  assert.equal(await B.locator('.entry').filter({hasText:title}).count(),0)
  assert.equal(await B.locator('.entry').filter({hasText:'一封没交出去的信'}).count(),0)
  console.log('FAVORITES / REFRESH / RETRACT / DELETE / DEAD LINK PASS')
 }catch(e){await B.shot('storyFail',0);throw e}
 finally{await B.close()}
})
