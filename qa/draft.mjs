import {run} from './basic.mjs'
import assert from 'node:assert/strict'
import {Store} from '../server/store.mjs'
import {randomUUID} from 'node:crypto'
const title='池边的晚霞'
const line='跑过泮池，风把作业本吹翻了两页。'
const body=line+'\n'+'在这里等到黄昏。'.repeat(163)
await run(async(A,second,path)=>{
 const db=new Store(path)
 const count=()=>db.q('SELECT count(*) AS n FROM stories').get().n
 let sent=[]
 A.on('websocket',ws=>ws.on('framesent',m=>{if(typeof m.payload==='string')sent.push(m.payload)}))
 try{
  await A.goto(new URL(A.url()).origin+'/index.html#spot=2&time=1&sky=rain')
  await A.play()
  await A.waitForFunction(()=>document.getElementById('weatherLine').textContent.includes('小雨'))
  const place=await A.label()
  assert.match(place,/钟楼|泮池/)
  await A.key('y');await A.do('compose')
  await A.fill('#postStory [name=title]',title)
  await A.fill('#postStory [name=text]',body)
  assert.equal(await A.locator('#postStory [name=visibility]').count(),0)
  assert.equal(await A.inputValue('#postStory [name=sceneSky]:checked'),'rain')
  assert.equal(await A.inputValue('#postStory [name=period]:checked'),'1')
  await A.click('#postStory button[type=submit]')
  await A.waitForSelector('#readScene[open]')
  assert.equal(await A.textContent('#sceneParagraph'),line)
  assert.equal(await A.locator('[data-read=visit]').count(),0)
  await A.shot('guestDraft',4400)
  await A.click('[data-read=next]')
  assert.ok((await A.innerText('#sceneParagraph')).length>25)
  await A.click('[data-read=return]')
  await A.closePage();await A.key('y');await A.do('compose')
  assert.equal(await A.inputValue('#postStory textarea'),body)
  assert.equal(count(),0)
  assert.equal(await A.evaluate(t=>Object.values(localStorage).some(v=>v.includes(t)),line),false)
  await A.do('carryDraft');await A.do('register')
  await A.fill('[name=name]','泮池');await A.fill('[name=password]',randomUUID())
  await A.click('#identify [type=submit]');await A.play()
  await A.waitForSelector('#postStory [name=visibility]')
  assert.equal(await A.inputValue('#postStory textarea'),body)
  assert.equal(await A.inputValue('#postStory select'),'private')
  await A.do('previewDraft');await A.waitForSelector('#sceneParagraph')
  await A.keyboard.press('Escape')
  assert.equal(await A.inputValue('#postStory textarea'),body)
  assert.equal(count(),0)
  assert.ok(!sent.some(t=>t.includes(line)))
  await A.click('#postStory button[type=submit]')
  await A.waitForSelector('[data-do=readHere]')
  assert.equal(count(),1)
  const row=db.q('SELECT pose,text,visibility FROM stories').get()
  assert.deepEqual(JSON.parse(row.pose).moment,{time:1,sky:'rain',seated:false})
  assert.equal(row.text,body)
  assert.equal(row.visibility,'private')
  assert.equal(await A.label(),place)
  console.log('✓ Guest draft never sent or written to local storage; login transfers text and returns to location; explicit private save only')
 }finally{db.close()}
},true)
