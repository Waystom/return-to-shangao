// Optional public verification uses a fresh in-memory browser profile.
// Only local drafts, browser storage, and static model photos. No player joins.
import assert from 'node:assert/strict'
import {readFileSync,mkdirSync} from 'node:fs'
import {run} from './basic.mjs'
import {bookKey,encodeBook} from '../src/live/book-data.mjs'
mkdirSync('tmp/pdfs',{recursive:true})
const target=process.argv[2]?new URL(process.argv[2]):null
if(target)assert.ok(target.href===target.origin+'/'&&target.protocol==='https:')
const action=(p,k)=>p.click('#sgBook[open] [data-book="'+k+'"]')
const note=(p,k)=>p.click('#photoNote[open] [data-note="'+k+'"]')
const stage=(p,k)=>p.waitForSelector('#sgBook[open][data-shelf="'+k+'"]')
const edit=async(p,n)=>{
 await p.click('#sgBook [data-book=edit][data-place="'+n+'"]')
 await p.waitForSelector('#photoNote[open]')
}
const sample=new Map([
 [83,{title:'从办公室数到第四间',text:'走廊的这一头，还听得见同学在问最后一道题。再往前走几步，风从楼梯间拐了个弯。\n我把没来得及吃的半块面包放在窗台上，等你一起去看河面的光。'}],
 [74,{title:'桥的那一边',text:'下课铃一响，书包就递到了我手里。你说等一下，鞋带散了。\n后来每次走到桥头，还是会不自觉地停一下。'}],
 [15,{title:'再投一个',text:'球砸在篮筐外沿，又被你捡了回来。\n“最后一个。”\n我们都知道这一句今天已经说了七遍。'}],
 [47,{title:'借书卡的背面',text:'我在那里写过一个借书日期，后来那一行字被磨得只剩半个夏天。'}]
])
const sheets=async p=>p.locator('#sgProof .paperLeaf').evaluateAll(leaves=>leaves.map(l=>{
 const story=l.querySelector('.paperStory'),body=story?.querySelector('p')
 return {place:l.querySelector('.paperLocation b')?.textContent||'',text:body?.textContent||'',side:l.scrollWidth-l.clientWidth,
 bottom:story&&body?body.getBoundingClientRect().bottom-story.getBoundingClientRect().bottom:0}
}))
const noWorld=p=>p.evaluate(()=>performance.getEntriesByType('resource').every(r=>!r.name.includes('.bin?')&&!r.name.includes('.webp?')))
async function chooseFile(p,data){
 await action(p,'read')
 const file={name:'重返善高-手记备份.json',mimeType:'application/json',buffer:Buffer.from(data)}
 await p.setInputFiles('#bookFile',file)
}
async function visiblePaper(p){
 await stage(p,'proof')
 await p.waitForSelector('#sgBook [data-book=print]:enabled',{timeout:40000})
 await p.waitForFunction(()=>!!document.querySelector('.bookPreview .paperLeaf')?.style.transform)
 const proof=await sheets(p)
 for(const page of proof)assert.ok(page.side<=1&&page.bottom<=.2,'overflow '+JSON.stringify([page.side,page.bottom]))
 return proof
}
async function fits(p,width,height,k){
 await p.setViewportSize({width,height})
 await p.waitForTimeout(120)
 const checks=await p.evaluate(()=>['#sgBook','#bookScroll','.bookTools','#sgBook footer'].map(s=>{
  const el=document.querySelector(s);return el?[el.scrollWidth-el.clientWidth,Math.round(el.getBoundingClientRect().bottom-innerHeight)]:[0,0]
 }))
 assert.ok(checks.every(([x,y])=>x<=1&&y<=0),k+' overflow '+[width,height,checks])
 if(k)await p.shot(k)
}
const clickBox=(p,n)=>p.click('[data-choose="'+n+'"]')
await run(async(A,second)=>{
 const base=target?.origin||new URL(A.url()).origin
 const writes=[],leaks=[]
 const watch=p=>{
  p.on('request',r=>{
   if(r.method()!=='GET'&&r.method()!=='HEAD')writes.push(r.method())
   if(decodeURI(r.url()).includes('面包')||r.postData()?.includes('面包'))leaks.push(true)
  })
  p.on('websocket',()=>writes.push('ws'))
 }
 watch(A)
 await A.goto(base+'/#note=83')
 await A.waitForSelector('#noteBody')
 await A.fill('#noteTitle',sample.get(83).title);await A.fill('#noteBody',sample.get(83).text)
 await note(A,'book');await stage(A,'shelf')
 for(const [n,entry]of Array.from(sample).slice(1)){
  await action(A,'choose');await stage(A,'choose')
  assert.equal(await A.locator('#sgBook .shelfPlaces button').count(),61)
  await edit(A,n)
  await A.fill('#noteTitle',entry.title);await A.fill('#noteBody',entry.text)
  await note(A,'catalog')
  await stage(A,'shelf')
 }
 const local=p=>p.evaluate(k=>localStorage.getItem(k),bookKey)
 assert.equal(await local(A),null)
 await A.shot('notebook')
 await action(A,'save');await stage(A,'confirm')
 assert.equal(await local(A),null)
 await action(A,'confirm');await stage(A,'shelf')
 const backup=encodeBook(sample)
 assert.equal(await local(A),backup)
 await action(A,'download')
 const dl=A.waitForEvent('download')
 await action(A,'confirm')
 const file='qa/stills/sampleNotes.json'
 await (await dl).saveAs(file)
 assert.equal(readFileSync(file,'utf8'),backup)
 await A.reload()
 await A.goto(base+'/#book');await stage(A,'shelf')
 assert.equal(await A.locator('#sgBook .bookItem').count(),0)
 assert.ok(!(await A.innerText('#sgBook')).includes('面包'))
 await action(A,'read');await action(A,'restore');await stage(A,'merge')
 await action(A,'merge');await stage(A,'shelf')
 assert.equal(await A.locator('#sgBook .bookItem').count(),4)
 await edit(A,83)
 assert.equal(await A.inputValue('#noteBody'),sample.get(83).text)
 await note(A,'catalog');await action(A,'select')
 for(const n of [15,83,74])await clickBox(A,n)
 await action(A,'proof')
 const proof=await visiblePaper(A)
 assert.equal(proof.length,4)
 assert.deepEqual(proof.slice(1).map(x=>x.text),[15,83,74].map(n=>sample.get(n).text))
 assert.ok(!(await A.textContent('#sgProof')).includes('借书卡的背面'))
 await A.shot('bookProof')
 await action(A,'next');await A.shot('bookPrint')
 await A.pdf({path:'tmp/pdfs/book.pdf',preferCSSPageSize:true,printBackground:true})
 await action(A,'back')
 assert.equal(await A.locator('#sgProof').count(),0)
 assert.equal(await A.locator('#sgBook [data-choose]:checked').count(),3)
 await action(A,'route')
 await A.waitForSelector('#sgRoute[open]')
 assert.equal(new URL(A.url()).hash,'#route=15.83.74')
 assert.ok(!(await A.textContent('#sgRoute')).includes(sample.get(15).title))
 await A.click('[data-route=share]')
 assert.equal(await A.inputValue('#routeURL'),base+'/#route=15.83.74')
 await A.click('#sgRoute [data-route=close]')
 await A.goto(base+'/#book');await stage(A,'shelf')
 await action(A,'read');await action(A,'forget')
 await action(A,'cancel')
 assert.equal(await local(A),backup)
 await action(A,'forget');await action(A,'confirm')
 assert.equal(await local(A),null)
 assert.equal(await A.locator('#sgBook .bookItem').count(),4)
 await action(A,'close')
 await A.click('#prefoto');await A.click('#bookpic')
 await stage(A,'shelf')
 assert.equal(await A.locator('#sgBook .bookItem').count(),4)
 console.log('✓ Per-device save / explicit restore / no auto disclosure / real export / ordered 3-location proof + cover / local removal')
 const B=await second('',true)
 watch(B)
 await B.goto(base+'/#book')
 await stage(B,'shelf')
 await fits(B,390,844,'bookEmpty')
 assert.equal(await local(B),null)
 await chooseFile(B,backup)
 await stage(B,'merge');await action(B,'merge')
 for(const [w,h]of [[320,568],[390,844],[568,320],[844,390]])await fits(B,w,h,'book'+w)
 await B.setViewportSize({width:390,height:844})
 await edit(B,83)
 assert.equal(await B.inputValue('#noteBody'),sample.get(83).text)
 const own='第二台设备上的草稿'
 await B.fill('#noteBody',own)
 await B.key('Escape');await stage(B,'shelf')
 await chooseFile(B,backup)
 await stage(B,'merge')
 assert.ok(await B.isDisabled('[data-book=merge]'))
 await action(B,'replace');await action(B,'cancel')
 await stage(B,'merge');await action(B,'cancel');await action(B,'back')
 await edit(B,83)
 assert.equal(await B.inputValue('#noteBody'),own)
 await note(B,'catalog')
 await chooseFile(B,backup)
 await action(B,'replace');await action(B,'confirm')
 await edit(B,83)
 assert.equal(await B.inputValue('#noteBody'),sample.get(83).text)
 await note(B,'catalog')
 assert.equal(await local(B),null)
 await chooseFile(B,'{}')
 await B.waitForFunction(()=>document.querySelector('#bookStatus')?.textContent.includes('无法识别'))
 await action(B,'back')
 assert.equal(await B.locator('#sgBook .bookItem').count(),4)
 await action(B,'select');await clickBox(B,83);await action(B,'proof')
 assert.equal((await visiblePaper(B)).length,1)
 for(const [w,h]of [[320,568],[390,844],[568,320]])await fits(B,w,h,'page'+w)
 await action(B,'close')
 assert.ok(await noWorld(A)&&await noWorld(B))
 assert.deepEqual(leaks,[]);assert.deepEqual(writes,[])
 console.log('✓ New mobile browser accepts backup / conflict choices / rejected file / responsive proof / no world, writes, or player socket')
 if(target)return
 // Stress long text, line breaks, emoji grouping, and HTML-looking titles.
 const body=('在长廊的另一头，等你一起走回班。'.repeat(35)+'\n\n'+'这一段留给毕业以后的自己，'.repeat(65)).slice(0,1491)+'最后一句话。'
 const hostile='<b hidden>这一行是标题</b>'
 const long=new Map([[83,{text:body,title:hostile}],[15,{text:'🍃'.repeat(90)+'长句'.repeat(380),title:'等一阵风'}]])
 await A.reload();await A.goto(base+'/#book')
 await chooseFile(A,encodeBook(long));await action(A,'merge')
 assert.equal(await A.locator('#sgBook b[hidden]').count(),0)
 await action(A,'select');await action(A,'all');await action(A,'proof')
 const large=await visiblePaper(A)
 assert.ok(large.length>3)
 assert.equal(large.map(x=>x.text).join(''),Array.from(long.values()).map(x=>x.text).join(''))
 await A.pdf({path:'tmp/pdfs/bookLong.pdf',preferCSSPageSize:true,printBackground:true})
 console.log('✓ Long book layout',large.length,'sheets, exact text order including emoji')
})
