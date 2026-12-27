import {run} from './basic.mjs'
import {checkCode} from './check-code.mjs'
import {PNG} from 'pngjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {frameLink} from '../shared/camera-place.mjs'
const click=(p,k,v)=>p.click('#sgFilm [data-film="'+k+'"]'+(v!=null?'[data-value="'+v+'"]':''))
const set=(p,n)=>p.fill('#oldShare',String(n))
const card=(p,k)=>p.click('#sameView [data-same="'+k+'"]')
const file=async(p,k,src)=>{
 const wait=p.waitForEvent('filechooser')
 await click(p,'reference')
 await (await wait).setFiles(src)
 await p.waitForSelector(k)
}
const save=async(p,name)=>{
 await card(p,'make')
 const ev=p.waitForEvent('download')
 await p.click('#keepPic [data-keep=download]')
 const path='qa/stills/'+(process.env.PREFIX||'')+name+'.png'
 await (await ev).saveAs(path)
 await p.click('#keepPic [data-keep=close]')
 return path
}
const sizes=[[320,568],[390,844],[568,320],[480,320],[667,375],[844,390],[768,1024],[412,915]]
async function fit(p,part){
 let bad=[]
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height])
  await p.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))))
  await p.waitForTimeout(155)
  bad=bad.concat(await p.evaluate(stage=>{
   const report=[]
   const q=stage==='Review'?'#sameView header,#sameView footer button,#samePanel,#sameTools,#sameView .samePhoto,#sameView #sameLocate button':
    '#sgFilm button,#sgFilm input,#sgFilm header,#sgFilm .filmFace,#sgFilm footer'
   for(const n of document.querySelectorAll(q)){
    const r=n.getBoundingClientRect()
    if(!r.width||!r.height)continue
    const a=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
    if(n.scrollWidth>n.clientWidth+2||r.left<-.5||r.right>innerWidth+.5||
      !n.closest('#samePanel')&&(r.top<-.5||r.bottom>innerHeight+.5||n.matches('input,button')&&a!==n&&!n.contains(a)))
     report.push([innerWidth,n.dataset.film||n.dataset.same||n.id||n.className||n.tagName,n.scrollWidth-n.clientWidth,r.y,r.bottom,a?.tagName])
   }
   const plate=document.querySelector('#sgFilm .oldLayer canvas'),scene=document.getElementById('render')
   if(stage==='Take'){
    const p=plate.getBoundingClientRect(),s=scene.getBoundingClientRect()
    if(Math.max(...['left','top','bottom','right'].map(k=>Math.abs(p[k]-s[k])))>1)report.push([innerWidth,'drift'])
   }
   return report
  },part))
  if([320,390,568].includes(width))await p.shot('old'+part+width)
 }
 console.log(part,JSON.stringify(bad))
 return bad
}
await run(async(a,next)=>{
 const fitOnly=process.argv.includes('--fit')
 const traffic=[],errors=[],privateWord='中庭那扇深绿色的窗'
 a.on('websocket',ws=>ws.on('framesent',e=>{if(typeof e.payload==='string')traffic.push(e.payload)}))
 const requests=[]
 a.on('request',r=>{
  if(r.method()!=='GET'||r.url().includes(encodeURIComponent(privateWord)))requests.push(r.method())
 })
 await a.click('#start');await a.play()
 await a.evaluate(()=>{__qa.jump(0);__qa.live.motion.weather.choose(0);__qa.live.motion.weather.chooseSky('clear')})
 await a.waitForTimeout(260);await a.key('Shift+P')
 await a.waitForSelector('#sgFilm[open]')
 await file(a,'#filmStatus:not([hidden])',{name:'fake.jpg',mimeType:'image/jpeg',buffer:Buffer.from('not an image')})
 assert.ok((await a.innerText('#filmStatus')).includes('无法读取'))
 await file(a,'#sgFilm[data-ref=yes]','docs/assets/photos/01.jpg')
 await a.waitForFunction(()=>document.getElementById('filmStatus').hidden)
 await a.shot('sameGhost')
 await set(a,39);await click(a,'split')
 assert.equal(await a.innerText('#oldControl output'),'39%')
 await a.shot('sameSplit')
 if(fitOnly)errors.push(...await fit(a,'Take'))
 await click(a,'shutter')
 await a.waitForSelector('#sgFilm[data-sheet=print]')
 assert.equal(await a.innerText('[data-film=same]'),'对照卡')
 if(fitOnly)errors.push(...await fit(a,'Print'))
 await click(a,'same')
 await a.waitForSelector('#sameView[open]')
 assert.ok(!await a.isChecked('#sameView input[type=checkbox]'))
 assert.deepEqual(await a.locator('.sameOld canvas').evaluate(el=>[getComputedStyle(el).clipPath,getComputedStyle(el).opacity]),['none','1'])
 await a.click('#sameView .sameNow',{position:{x:104,y:69}})
 await a.fill('#sameView textarea',privateWord)
 assert.equal(await a.locator('#samePhotos i:visible').count(),2)
 await a.evaluate(()=>Object.defineProperty(navigator,'clipboard',{get(){return null},configurable:true}))
 await card(a,'copy')
 const url=await a.inputValue('#sameLink')
 assert.ok(frameLink(new URL(url).hash))
 assert.equal(new URL(url).search,'')
 if(fitOnly)errors.push(...await fit(a,'Review'))
 else{
  const single=await save(a,'sameCard')
  checkCode(single,url)
  await a.check('#sameView input[type=checkbox]')
  await a.shot('sameCheck')
  const pair=await save(a,'sameBoth')
  assert.ok(PNG.sync.read(readFileSync(pair)).height>PNG.sync.read(readFileSync(single)).height)
  checkCode(pair,url)
 }
 assert.ok(traffic.every(x=>!x.includes(privateWord)&&!x.includes('base64')&&!x.includes('.jpg')&&x.length<600),traffic.filter(x=>x.length>600).map(x=>x.length))
 assert.deepEqual(requests,[])
 await card(a,'undo')
 assert.equal(await a.locator('#samePhotos i:visible').count(),0)
 await card(a,'close');await click(a,'back')
 await a.waitForSelector('#oldControl:visible')
 assert.equal(await a.innerText('#oldControl output'),'39%')
 assert.ok(await a.locator('.oldLayer canvas').evaluate(el=>el.style.clipPath.includes('61%')))
 await click(a,'clearOld');assert.ok(await a.isHidden('#oldControl'))
 await click(a,'close')
 if(!fitOnly){
  const b=await next(new URL(url).hash,true)
  await b.tap('#start');await b.waitForSelector('#sgFilm[data-sheet=take]',{timeout:78000})
  assert.ok(await b.isHidden('#oldControl'))
  assert.ok(!(await b.innerText('#sgFilm')).includes(privateWord))
  await b.shot('sameReshoot')
 }
 assert.deepEqual(errors,[])
 console.log('✓ private old reference, fitted overlay, mark, repeat and opt-in comparison. No photo, file name or note sent.')
},process.argv.includes('--fit'))
