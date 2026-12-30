import {run} from './basic.mjs'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {seedWalk,pieces} from './page-fixture.mjs'
import {pageHash} from '../shared/pages.mjs'
import {checkCode} from './check-code.mjs'

const spine=(p,id,index)=>p.click('#spine [data-spine="'+id+'"]'+(index!=null?'[data-i="'+index+'"]':''))
const walk=(p,k,i)=>p.click('#sgPaperWalk [data-reel='+k+']'+(i!=null?'[data-i="'+i+'"]':''))
const linkOnly=process.argv.includes('--lite')
const sTitle=i=>pieces[i][5]
const active=async(p,i)=>{
 await p.waitForFunction(title=>document.querySelector('#readScene[open] h1')?.textContent===title,sTitle(i))
 const c=await p.evaluate(()=>[__qa.cam().position.x,-__qa.cam().position.z,__qa.get().day])
 await p.waitForFunction(([x,y])=>Math.abs(__qa.cam().position.x-x)<.03&&Math.abs(__qa.cam().position.z+y)<.03,pieces[i].slice(1,3))
 assert.equal(await p.evaluate(()=>__qa.get().day),i%3)
}
const measure=async(p,w,h,sel)=>{
 await p.setViewportSize({width:w,height:h})
 await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
 const issues=await p.evaluate(sel=>{
  const dialog=document.querySelector(sel)
  return [dialog,...dialog.querySelectorAll('header,footer,footer button,section,.spineFind,.spineChosen,#paperScene,#spineLine,#spineCatalog')].filter(a=>{
   const r=a.getBoundingClientRect()
   return r.width&&(r.bottom>innerHeight+.5||r.left<-.5||r.top<-.5||r.right>innerWidth+.5||a.scrollWidth>a.clientWidth+2)
  }).map(a=>a.id||a.className||a.outerHTML.slice(0,76))
 },sel)
 assert.deepEqual(issues,[],[w,h,...issues].join(' '))
}
const sizes=[[390,844],[320,568],[568,320],[844,390],[412,915],[760,980],[1200,820]]
await run(async(p,next,path)=>{
 const {ids,hash,hidden}=seedWalk(path,34)
 const base=new URL(p.url()).origin
 if(linkOnly){
  const partial=pageHash([ids[1],hidden,randomUUID(),ids[7],ids[4],ids[6]])
  await p.goto(base+'/'+partial)
  await p.waitForSelector('#paperScene h3')
  assert.equal(await p.innerText('#paperScene h3'),sTitle(1))
  assert.equal(await p.locator('[data-reel=pick]:disabled').count(),2)
  await walk(p,'next')
  assert.equal(await p.innerText('#paperScene h3'),sTitle(7))
  await p.key('ArrowLeft')
  assert.equal(await p.innerText('#paperScene h3'),sTitle(1))
  for(const [w,h] of sizes){
   await measure(p,w,h,'#sgPaperWalk')
   if([390,320,568,1200].includes(w))await p.shot('paperWalk'+w,30)
  }
  assert.ok(await p.evaluate(()=>performance.getEntriesByType('resource').every(e=>!/(?:world(?:121|124|125)?|first125|leaves125|shade125s?)\.bin|assets\/textures/.test(e.name))))
  assert.equal(await p.evaluate(async()=> (await (await fetch('/health')).json()).online),0)
  await p.key('Escape')
  assert.equal(new URL(p.url()).hash,'')
  await p.goto(base+'/'+pageHash([hidden,randomUUID()]))
  await p.waitForSelector('.paperNone [data-reel=reload]')
  await walk(p,'close')
  console.log('✓ Reader skips private and missing pages, empty link handled, 7 layouts, no campus download')
  return
 }
 await p.goto(base+'/'+hash)
 await p.waitForSelector('#paperScene h3')
 await walk(p,'pick',1);await walk(p,'enter')
 await p.waitForSelector('#readScene[open]',{timeout:60000*(+process.env.QA_WAIT||1)})
 await active(p,1)
 const origin=await p.evaluate(()=>__qa.live.motion.getPose())
 await p.shot('walkSecond')
 await p.click('[data-read=next]');await active(p,2);await p.shot('walkThird')
 await p.key('ArrowLeft');await active(p,1)
 await p.key('Escape')
 await p.waitForSelector('.walkRibbon')
 assert.deepEqual(await p.evaluate(()=>__qa.live.motion.getPose()),origin)
 await p.do('walkContents');await p.waitForSelector('#spine[data-dir=true][open]')
 await p.shot('spineContents')
 await spine(p,'view',0);await active(p,0);await p.key('Escape')
 await p.do('walkPick');await p.waitForSelector('#spine[data-dir=false][open]')
 assert.equal(await p.locator('#spineLine [data-spine=view]').count(),1)
 assert.ok(await p.isDisabled('#spine [data-spine=copy]'))
 await p.fill('#spineSearch','蒙子桥')
 await spine(p,'pick',ids[5])
 await p.fill('#spineSearch','')
 await spine(p,'pick',ids[2]);await spine(p,'up',2)
 assert.equal(await p.innerText('#spineLine [data-i="1"] b'),sTitle(2))
 await spine(p,'remove',2)
 for(const i of [1,3,4,5,6,7])await spine(p,'pick',ids[i])
 await p.shot('spineEdit')
 if(process.argv.includes('--fit')){
  for(const [w,h] of sizes){
   await measure(p,w,h,'#spine')
   if([390,320,568,1200].includes(w))await p.shot('spineEdit'+w,50)
  }
 }
 await p.context().grantPermissions(['clipboard-write','clipboard-read'])
 await spine(p,'copy')
 const address=base+'/'+pageHash([ids[0],ids[2],ids[1],...ids.slice(3)])
 await p.waitForFunction(async expected=>await navigator.clipboard.readText()===expected,address)
 await spine(p,'card')
 await p.waitForSelector('#sendCard [data-card=save]:enabled')
 const download=p.waitForEvent('download')
 await p.click('[data-card=save]')
 const file='qa/stills/spineInvitation.png';await (await download).saveAs(file)
 checkCode(file,address)
 await p.key('Escape')
 await spine(p,'start');await active(p,0);await p.key('ArrowRight');await active(p,2)
 await p.key('Escape');await p.do('back');await p.do('walkEdit')
 assert.equal(await p.locator('#spineLine [data-spine=view]').count(),8)
 await spine(p,'close')
 console.log('✓ Guest handoff to exact spot, no movement, weather, directory, local picks, search, reorder, 8-page QR, return')
},linkOnly)
