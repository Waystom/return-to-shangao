import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {randomUUID} from 'node:crypto'

const select=(p,k,v)=>p.tap('#sgFilm [data-film='+k+']'+(v!=null?'[data-value="'+v+'"]':''))
const sheet=(p,id)=>p.waitForSelector('#sgFilm[data-sheet='+id+']')
const mode=async(p,w,h)=>{
 await p.setViewportSize({width:w,height:h})
 await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[w,h])
 // Wait for the orientation change to be presented, even under GPU load.
 await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(()=>ok()))))
}
const sizes=[[390,844],[320,568],[568,320],[480,320],[640,360],[740,370],[844,390],[1024,768],[768,1024],[1180,560],[360,640],[412,915]]
const expectBox=async p=>{
 const {bad,drift}=await p.evaluate(()=>{
  const bad=[]
  for(const o of document.querySelectorAll('#sgFilm button,#sgFilm input,#sgFilm header,#sgFilm footer,#sgFilm .filmFace,#sgFilm .filmLight')){
   const r=o.getBoundingClientRect()
   if(!r.width||!r.height)continue
   const a=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
   const target=o.dataset.film||o.id||o.className||o.tagName
   if(r.bottom>innerHeight+1||r.top<-.5||r.left<-.5||r.right>innerWidth+.5||o.scrollWidth>o.clientWidth+2)bad.push(target+' outside '+[r.left,r.top,r.right,r.bottom,o.clientWidth,o.scrollWidth].join(','))
   if(o.matches('button,input')&&a!==o&&!o.contains(a))bad.push(target+' covered by '+a?.className)
  }
  const v=document.querySelector('#render').getBoundingClientRect()
  const t=document.querySelector('.filmFace')?.getBoundingClientRect()
  return {bad,drift:t?Math.max(...['left','right','top','bottom'].map(k=>Math.abs(t[k]-v[k]))):0}
 })
 return bad.concat(drift>1?['projection offset '+drift]:[])
}
await run(async p=>{
 if(process.env.TRACE){
  p.on('console',m=>{if(m.type()==='log')console.log(m.text().slice(0,128))})
  await p.evaluate(()=>{
   for(const k of ['click','pointerdown','pointerup','pointercancel'])document.addEventListener(k,e=>console.log(k,e.target.closest('[data-film]')?.dataset.film,e.target.id,e.clientX,e.clientY),true)
  })
 }
 const reduced=process.argv.includes('--blocked')
 if(reduced)await p.evaluate(()=>Object.defineProperty(window,'indexedDB',{get(){throw new Error('not available')}}))
 await p.tap('#start');await p.play()
 await p.tap('#moreWalk');await p.tap('#walkFilm')
 await sheet(p,'take');await p.shot('snapsPhone')
 const errors=[]
 if(!reduced){
  for(const [w,h] of sizes){
   await mode(p,w,h);await p.waitForTimeout(110)
   let trouble=await expectBox(p)
   await select(p,'settings');await p.waitForTimeout(70)
   trouble=trouble.concat(await expectBox(p))
   if(trouble.length||w===390||w===568)await p.shot('snapsSettings'+w,60)
   await select(p,'settings')
   if(trouble.length)errors.push([w,h,trouble])
  }
  console.log('Viewfinder',JSON.stringify(errors))
  await mode(p,390,844)
  await select(p,'grid')
  await select(p,'settings');await select(p,'day',1);await select(p,'sky','clear')
  await select(p,'settings')
  const hit=await p.locator('#filmHole').boundingBox()
  const x=hit.x+hit.width*.5,y=hit.y+hit.height*.5
  const session=await p.context().newCDPSession(p)
  const send=async(t,a)=>session.send('Input.dispatchTouchEvent',{type:t,touchPoints:a.map(([x,y],i)=>({x,y,id:i+1}))})
  await send('touchStart',[[x-50,y],[x+50,y]])
  await send('touchMove',[[x-70,y],[x+70,y]])
  await send('touchEnd',[])
  await p.waitForFunction(()=>document.querySelector('#filmFocal').textContent==='1.4×')
  await send('touchStart',[[x,y]])
  await send('touchMove',[[x-25,y+20]])
  await send('touchEnd',[])
  await p.waitForTimeout(180)
  await session.detach()
  await p.shot('snapsPortrait')
 }
 await select(p,'shutter');await sheet(p,'print')
 await p.waitForFunction(()=>document.querySelector('#filmPrint')?.naturalWidth===1200)
 if(reduced){
  await select(p,'save')
  await p.waitForFunction(()=>document.querySelector('#filmStatus')?.textContent.includes('无法使用本机胶卷'))
  await select(p,'download');await p.waitForSelector('#keepPic[open]')
  await p.tap('[data-keep=close]');await select(p,'write')
  await p.waitForSelector('#draftFrame[data-lens=true]');console.log('✓ blocked storage still permits original and framing');return
 }
 for(const [w,h] of sizes){
  await mode(p,w,h);await p.waitForTimeout(85)
  const trouble=await expectBox(p)
  if(trouble.length||[320,390,568,844].includes(w))await p.shot('snapsPhoto'+w,55)
  if(trouble.length)errors.push([w,h,trouble])
 }
 await mode(p,390,844)
 await select(p,'save')
 await p.waitForSelector('.filmCap [data-film=album]')
 await select(p,'write')
 await p.waitForSelector('#draftFrame[data-lens=true]')
 await p.shot('snapsDraft')
 await p.fill('#postStory [name=title]','记得校门口')
 await p.fill('#postStory [name=text]','夏天的傍晚，今天轮到我们倒垃圾。')
 await p.do('carryDraft');await p.do('register')
 await p.fill('#identify [name=name]','听雨')
 await p.fill('#identify [name=password]',randomUUID())
 await p.tap('#identify [type=submit]')
 await p.waitForSelector('#draftFrame[data-lens=true]')
 assert.equal(await p.inputValue('#postStory [name=title]'),'记得校门口')
 await p.do('detach')
 assert.equal(await p.locator('#draftFrame').getAttribute('data-lens'),'false')
 await p.closePage()
 await p.tap('#moreWalk');await p.tap('#walkRoll')
 await p.waitForSelector('.rollGrid .noFilm')
 await select(p,'take');await select(p,'format')
 await select(p,'shutter')
 await p.waitForFunction(()=>document.querySelector('#filmPrint')?.naturalWidth===1440)
 await select(p,'save')
 await p.waitForSelector('.filmCap [data-film=album]');await select(p,'close')
 await p.evaluate(()=>__qa.jump(11))
 await p.waitForTimeout(290)
 await p.tap('#moreWalk');await p.tap('#walkRoll')
 await select(p,'frame',0);await select(p,'visit')
 await sheet(p,'take')
 await p.waitForFunction(()=>__qa.get().py< -91)
 await select(p,'close')
 console.log('✓ 3 formats, pinch, guest handoff and account isolation, visit from a different place')
 assert.deepEqual(errors,[])
},true)
