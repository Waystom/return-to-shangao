// Real taps and a disposable server. No story is published.
import {readFileSync} from 'node:fs'
import {run} from './basic.mjs'
import {photoIndex,prompts} from '../src/live/photo-note.mjs'
import {checkCode} from './check-code.mjs'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'

const album=JSON.parse(readFileSync('src/album.json'))
assert.equal(new Set(album.map(a=>a[2])).size,61)
assert.equal(new Set(album.map(row=>prompts[row[2]])).size,album.length)
assert.ok(album.every(row=>prompts[row[2]]?.endsWith('？')))
for(const [i,row]of album.entries())assert.equal(photoIndex(album,'#note='+row[2]),i)
for(const key of ['#note=0','#note=3.5','#note=83&words=hello','#note=83%00','#note=<svg>'])assert.equal(photoIndex(album,key),-1)
const write=(p,k)=>p.click('#photoNote [data-note='+k+']')
const keep=(p,k)=>p.click('#keepPic [data-keep='+k+']')
const opened=p=>p.waitForFunction(()=>document.querySelector('#photoNote[open] .notePicture img')?.naturalWidth>0)
const title='课间的那扇窗'
const excerpt='穿过四间教室，走到楼梯间再往前几步。下课那十分钟，我们经常就这么趴在窗台上，看河面一点点亮起来。'
const body=excerpt+'\n下课铃早就响过。🍃\n下一次回去，我想从教学楼走到蒙子桥。'
const no3d=async p=>assert.ok(await p.evaluate(()=>performance.getEntriesByType('resource').every(r=>!r.name.includes('.bin?')&&!r.name.includes('.webp?'))))
async function save(p,k,file){
 const download=p.waitForEvent('download')
 await p.click(k);await (await download).saveAs('qa/stills/'+file)
 return readFileSync('qa/stills/'+file)
}
async function width(p,id){
 const box=await p.locator(id).evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,el.getBoundingClientRect().right-window.innerWidth])
 assert.ok(box[0]<2&&box[2]<2,id+' horizontal overflow '+JSON.stringify(box))
 return box
}
await run(async(A,other)=>{
 const base=new URL(A.url()).origin+'/'
 const B=await other('',true)
 const addr=base+'#note=83'
 let sockets=0
 A.on('websocket',()=>sockets++);B.on('websocket',()=>sockets++)
 await B.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(n,...args){return n==='webgl2'||n==='webgl'?null:get.call(this,n,...args)}
 })
 await B.goto(addr);await B.reload();await opened(B)
 assert.equal(await B.evaluate(()=>!!document.createElement('canvas').getContext('webgl2')),false)
 assert.match(await B.textContent('#notePlace'),/窗台/)
 await B.fill('#noteTitle',title);await B.fill('#noteBody',body)
 for(const [w,h] of [[320,568],[390,844],[568,320],[844,390],[360,640]]){
  await B.setViewportSize({width:w,height:h});await B.waitForTimeout(100)
  const dimensions=await width(B,'#photoNote')
  console.log('NOTE',w,h,dimensions.map(Math.round))
  if(w!==360)await B.shot('albumNote'+w,100)
 }
 await B.setViewportSize({width:390,height:844})
 await write(B,'save')
 await B.waitForFunction(()=>document.querySelector('#keepPic img')?.naturalWidth===1200)
 for(const [widthPx,height] of [[320,568],[568,320],[390,844]]){
  await B.setViewportSize({width:widthPx,height})
  await width(B,'#keepPic');await width(B,'#keepPic header')
 }
 const paragraphCount=await B.innerText('.keepPages span')
 assert.equal(paragraphCount,'1 / 3')
 const png=await save(B,'[data-keep=download]','windowNote.png')
 const page=PNG.sync.read(png)
 assert.deepEqual([page.width,page.height],[1200,1540])
 await keep(B,'next');await B.waitForFunction(()=>document.querySelector('.keepPages span')?.textContent==='2 / 3')
 const second=await save(B,'[data-keep=download]','windowNote2.png')
 assert.ok(!png.equals(second))
 await keep(B,'next');await B.waitForFunction(()=>document.querySelector('.keepPages span')?.textContent==='3 / 3')
 const txt=await save(B,'[data-keep=text]','windowNote.txt')
 assert.ok(txt.toString().endsWith(body))
 await keep(B,'close');await write(B,'enter')
 assert.match(await B.textContent('#noteTip'),/无法启动/)
 assert.equal(await B.inputValue('#noteBody'),body)
 await write(B,'card')
 await B.waitForSelector('#sendCard [data-card=save]:enabled')
 await B.click('[data-card=save]')
 await B.waitForFunction(()=>document.querySelector('#keepPic img')?.naturalWidth===1080)
 const card=await save(B,'[data-keep=download]','writeInvite.png')
 checkCode(card,addr)
 if(await B.isVisible('#keepPic[open]'))await keep(B,'close')
 await B.click('[data-card=close]')
 await B.context().grantPermissions(['clipboard-read','clipboard-write'])
 await write(B,'copy')
 await B.waitForFunction(async a=>await navigator.clipboard.readText()===a,addr)
 await A.goto(addr);await opened(A);await A.shot('albumDesk')
 assert.equal(await A.inputValue('#noteBody'),'');assert.equal(await A.inputValue('#noteTitle'),'')
 assert.equal(await B.evaluate(t=>[...Object.values(localStorage),...Object.values(sessionStorage)].some(s=>s.includes(t)),title),false)
 await write(B,'catalog')
 await B.waitForSelector('#contactSheet:visible')
 assert.equal(await B.locator('#contactSheet button.hasNote:focus').count(),1)
 await B.tap('#gridpic');await B.tap('#exitviewer')
 await B.tap('#prefoto');await B.tap('#writepic');await opened(B)
 assert.equal(await B.inputValue('#noteBody'),'')
 await write(B,'close')
 await B.tap('#gridpic')
 const marked=B.locator('#contactSheet button').nth(photoIndex(album,'#note=83'))
 await marked.scrollIntoViewIfNeeded()
 assert.equal(await B.locator('#contactSheet button.hasNote').count(),1)
 await marked.tap()
 assert.equal(await B.innerText('#writepic'),'继续手记')
 await B.tap('#writepic');await opened(B)
 assert.equal(await B.inputValue('#noteBody'),body)
 await write(B,'close');await B.tap('#exitviewer')
 await B.tap('#start');await B.tap('[data-light=note]')
 await opened(B)
 await no3d(A);await no3d(B)
 assert.equal(sockets,0)
 console.log('✓ No WebGL or socket required. Real PNG/text, independent drafts, QR and blank link match')
 await B.close()
 if(process.argv.includes('--light'))return
 let packets=[]
 A.on('websocket',s=>s.on('framesent',m=>{if(typeof m.payload==='string')packets.push(m.payload)}))
 await A.fill('#noteTitle',title);await A.fill('#noteBody',body)
 await write(A,'enter');await A.play()
 await A.waitForSelector('#postStory')
 assert.equal(await A.inputValue('#postStory textarea'),body)
 assert.equal(await A.inputValue('#postStory [name=title]'),title)
 assert.equal(await A.inputValue('#postStory [name=period]:checked'),'1')
 assert.match(await A.label(),/窗台/)
 await A.shot('windowHandoff')
 await A.click('#postStory [type=submit]')
 await A.waitForSelector('#readScene[open]')
 assert.equal(await A.innerText('#sceneParagraph'),excerpt)
 assert.equal(new URL(A.url()).hash,'')
 assert.ok(!packets.some(frame=>frame.includes(excerpt)||frame.includes(title)))
 console.log('✓ Visitor entered the matching window viewpoint, transfer to editor did not send the writing')
 await A.click('[data-read=return]')
 const revision=body+'\n回来以后才发现，最想念的是这阵风。'
 await A.fill('#postStory textarea',revision)
 await A.do('saveInBook')
 await A.waitForSelector('#sgBook[open][data-shelf=entry]')
 assert.equal(await A.getAttribute('#sgBook [data-book=add]','data-place'),'83')
 assert.equal(await A.locator('#sgBook .bookItem').count(),2)
 await A.click('[data-book=add]');await A.click('#sgBook [data-book=edit][data-place="83"]')
 await opened(A)
 assert.equal(await A.inputValue('#noteBody'),revision)
 await write(A,'catalog')
 await A.click('#sgBook [data-book=close]')
 assert.equal(await A.inputValue('#postStory textarea'),revision)
 assert.ok(!packets.some(frame=>frame.includes('最想念的是')||frame.includes(title)))
 console.log('✓ In-world edits can go back to the original photo without sending')
})
