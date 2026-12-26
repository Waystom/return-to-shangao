// Optional Playwright engine tests in addition to the main Chrome suite.
// Set ENGINE to webkit or firefox after installing that engine in Playwright.
// A touch viewport here emulates layout and input, not a physical iOS device.
import {firefox,webkit} from 'playwright-core'
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {start} from '../server/start.mjs'
const engine=process.env.ENGINE||'webkit'
assert.ok(['webkit','firefox'].includes(engine))
mkdirSync('qa/stills',{recursive:true})
const touch=engine==='webkit'
const dest=mkdtempSync(join(tmpdir(),'sg123-cross-'))
const server=await start({host:'127.0.0.1',port:0,path:join(dest,'q.sqlite'),origin:'',weatherEnabled:false})
const base='http://127.0.0.1:'+server.port+'/'
let browser,page
const errors=[]
try{
 const b={webkit,firefox}[engine]
 browser=await b.launch({headless:true})
 page=await browser.newPage(touch?{isMobile:true,viewport:{width:390,height:844},hasTouch:true}:{viewport:{width:1280,height:800}})
 page.setDefaultTimeout(18000)
 page.on('pageerror',e=>{errors.push(e.name);console.log('ERROR',e.message.slice(0,160),e.stack?.slice(0,200))})
 page.on('console',msg=>{if(msg.type()==='error'||/WebGL: INVALID_/.test(msg.text())){errors.push(msg.type());console.log('CONSOLE',msg.text().slice(0,156))}})
 await page.goto(base+'#note=83')
 console.log(engine,'launched',browser.version())
 const click=s=>touch?page.tap(s):page.click(s)
 const shot=n=>page.screenshot({path:'qa/stills/'+engine+'-'+n+'.jpg',quality:88})
 await page.waitForSelector('#photoNote[open] .notePicture')
 await page.waitForFunction(()=>document.querySelector('.notePicture img').naturalWidth>0)
 await shot('note')
 await page.fill('#noteBody','下课了。\n从窗台去桥边。')
 await click('[data-note=save]')
 await page.waitForFunction(()=>document.querySelector('#keepPic img')?.naturalWidth===1200)
 await click('[data-keep=next]')
 await page.waitForFunction(()=>document.querySelector('#keepPic .keepPages span')?.textContent==='2 / 2')
 await click('[data-keep=close]')
 await click('[data-note=catalog]')
 await page.waitForSelector('#contactSheet button.hasNote')
 await click('#contactSheet button.hasNote')
 await click('#writepic')
 assert.equal(await page.inputValue('#noteBody'),'下课了。\n从窗台去桥边。')
 await click('[data-note=close]');await click('#exitviewer')
 console.log('✓',engine,'album, PNG 2/2, saved in page')
 await page.goto(base+'#play=2-3-4')
 await page.waitForSelector('#recess[open]')
 await shot('play')
 assert.equal(await page.getAttribute('#recess [data-choice=room]','href'),'#room=2-3-4')
 await click('[data-choice=place]')
 await click('[data-pick=wing][data-value="3"]')
 await click('[data-pick=apply]')
 assert.equal(await page.getAttribute('#recess [data-choice=room]','href'),'#room=3-3-4')
 await click('[data-choice=quiz]')
 await page.waitForFunction(()=>document.querySelector('#findImage')?.naturalWidth&&document.querySelector('#findPlan')?.naturalWidth)
 await click('#findBoard')
 await page.waitForSelector('#findConfirm:enabled')
 await click('#findConfirm')
 await page.waitForSelector('#findGame[data-phase=reveal]')
 await shot('find')
 console.log('✓',engine,'activity, custom class, find game touch/mouse')
 await click('[data-find=close]')
 await page.goto(base+'#radio')
 await page.waitForSelector('#airBulletin')
 await click('#tune')
 await page.waitForSelector('#tune:is([data-state=playing],[data-state=replay],[data-state=error])')
 assert.notEqual(await page.getAttribute('#tune','data-state'),'error','bell decode failed')
 await click('[data-find=today]')
 await page.waitForSelector('.airChoice')
 await click('#tune')
 await page.waitForSelector('#tune:is([data-state=playing],[data-state=replay],[data-state=error])')
 assert.notEqual(await page.getAttribute('#tune','data-state'),'error','sound decode failed')
 await click('#tuneSub')
 await page.waitForSelector('#tuneText:visible')
 await shot('listen')
 await click('[data-find=pick1]');await click('#findConfirm')
 await page.waitForSelector('#findGame[data-phase=reveal] .airMemory')
 await click('[data-find=close]')
 console.log('✓',engine,'user-initiated audio / game captions / answer')
 const gl=await page.evaluate(()=>!!document.createElement('canvas').getContext('webgl2'))
 console.log('webgl',gl)
 await page.goto(base+'#room=3-1-2')
 await page.waitForFunction(()=>document.querySelector('#coverLead').textContent.includes('三号楼'))
 if(await page.getAttribute('#coverGraphics','aria-pressed')!=='true')await click('#coverGraphics')
 await click('#start')
 await page.locator('#visitLight[open],#liveModal[data-page=homeroom]:visible').first().waitFor({timeout:125000})
 if(await page.isVisible('#visitLight')){
  assert.equal(gl,false,'WebGL detected but failed during startup')
  await click('[data-light=note]');await page.waitForSelector('#noteBody')
  console.log('✓',engine,'3D unavailable on this machine, opened lightweight photos')
 }else{
  await shot('class')
  await click('[data-do=classSeat][data-arg="3-1-2:s20"]')
  await page.waitForFunction(()=>document.querySelector('#interact span')?.textContent.startsWith('起身'))
  await shot('seat')
  console.log('✓',engine,'full 3D WebGL + seat')
 }
 assert.equal(errors.length,0)
 console.log('PASS',engine)
}catch(e){console.log(e.message?.slice(0,780),e.stack?.slice(-260));process.exitCode=1;await page?.screenshot({path:'qa/stills/'+engine+'-failure.jpg',quality:88,timeout:3500}).catch(()=>{})}
finally{await browser?.close();await server.stop();rmSync(dest,{recursive:true,force:true})}
