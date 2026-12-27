// Two fresh profiles. Only start an unlisted activity with our own guests.
// Never publish a story, send a message, register, or log the invitation.
import {chromium,firefox,webkit} from 'playwright-core'
import {checkCode} from './check-code.mjs'
import {start} from '../server/start.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import assert from 'node:assert/strict'
import {setTimeout as delay} from 'node:timers/promises'
const scratch=mkdtempSync(join(tmpdir(),'sg124-release-'))
const mixed=process.env.PAIR_ENGINES==='1'
let app,browser,touchBrowser,step='setup'
const faults=[]
try{
 if(!process.argv[2])app=await start({host:'127.0.0.1',port:0,origin:'',path:join(scratch,'game.sqlite'),weatherEnabled:false})
 const site=app?'http://127.0.0.1:'+app.port:new URL(process.argv[2]).origin
 if(!app)assert(site.startsWith('https://')||site.startsWith('http://127.0.0.1:'))
 const stat=async path=>{
  const resp=await fetch(site+path,{redirect:'error',signal:AbortSignal.timeout(18000)})
  assert(resp.ok)
  return resp.json()
 }
 const idle=async()=>{
  const h=await stat('/health')
  return h.ok&&h.edition===124&&h.online===0&&h.quiz===0
 }
 step='check for idle 124 and anonymous list'
 assert(await idle())
 const first=await stat('/play')
 assert(first.ok&&first.online===0&&first.games.length===0)
 if(mixed){
  assert(app,'Cross-engine verification is local only')
  browser=await firefox.launch({headless:true})
  touchBrowser=await webkit.launch({headless:true})
  console.log('Desktop Firefox',browser.version(),'and touch WebKit',touchBrowser.version())
 }else browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,
  args:['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 async function profile(touch=false){
  const p=await (touch&&touchBrowser||browser).newPage(touch?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1120,height:712}})
  p.setDefaultTimeout(90000)
  await p.addInitScript(()=>localStorage.setItem('sg120.graphics','"smooth"'))
  p.on('pageerror',()=>faults.push('page'))
  const r={p,welcome:0,echo:0,live:0}
  p.on('websocket',ws=>{
   ws.on('framereceived',f=>{
    if(typeof f.payload!=='string')return
    const a=JSON.parse(f.payload)
    if(a.t==='probe')r.echo++
    if(a.t==='welcome'&&a.guest&&a.probe===1&&typeof a.pass==='string')r.welcome++
    if(a.t==='bird'&&a.op==='state'&&a.phase==='play'&&a.group.length===2&&a.style==='rally')r.live++
   })
  })
  return r
 }
 const a=await profile(),b=await profile(true)
 const visit=async(p,url)=>{
  await p.goto(url,{waitUntil:'domcontentloaded',timeout:90000})
  if(!app)assert(!(await p.evaluate(()=>!!window.__qa)))
  await p.locator('#sgBird [data-bird=start]:visible').first().click()
  await p.waitForSelector('#sgBird[open][data-mode=lobby]')
 }
 step='desktop admission'
 await visit(a.p,site+'/#bird=rally')
 assert.equal(a.welcome,1)
 const link=await a.p.inputValue('#birdURL')
 assert(link.startsWith(site+'/#bird=')&&link.endsWith('&style=rally'))
 const board=await stat('/play')
 assert.equal(board.games.length,0)
 step='private QR'
 await a.p.click('#sgBird [data-bird=card]')
 await a.p.waitForSelector('#sendCard [data-card=save]:enabled')
 const png=await a.p.locator('#sendCard canvas').evaluate(c=>c.toDataURL().split(',')[1])
 checkCode(Buffer.from(png,'base64'),link)
 await a.p.click('#sendCard [data-card=close]')
 step='touch admission'
 await visit(b.p,link)
 assert.equal(b.welcome,1)
 await a.p.click('#sgBird [data-bird=begin]:enabled')
 await Promise.all([a,b].map(r=>r.p.waitForSelector('#birdHUD:visible')))
 for(let i=0;i<75&&(!a.echo||!b.echo||!a.live||!b.live);i++)await delay(150)
 assert(a.echo&&b.echo&&a.live&&b.live)
 console.log('✓ Both foreground sessions received a probe reply and the same private two-player game started')
 step='leave and disconnect'
 await b.p.tap('[data-cue=leave]')
 await b.p.tap('[data-cue=confirm]')
 await b.p.waitForSelector('#schoolHud:visible')
 await a.p.waitForSelector('#sgBird[open][data-mode=end]')
 await a.p.locator('#sgBird [data-bird=leave]:visible').first().click()
 await touchBrowser?.close()
 touchBrowser=null
 await browser.close()
 browser=null
 assert.equal(faults.length,0)
 const h=await stat('/health')
 console.log('✓ Private game ended cleanly. Remaining site occupancy:',h.online,'quiz:',h.quiz)
}catch(e){
 console.log('Release check failed at',step,e.name)
 if(app)console.log('Test location',e.stack?.split('\n').find(line=>line.includes('live-recess.mjs:'))?.split('live-recess.mjs:').at(-1)?.split(')')[0])
 process.exitCode=1
}finally{
 await touchBrowser?.close()
 await browser?.close()
 await app?.stop()
 rmSync(scratch,{recursive:true,force:true})
}
