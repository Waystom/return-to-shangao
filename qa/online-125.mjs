// Release-only verification. Use two fresh, unnamed guests. For public URLs
// start only on an idle campus. No registrations, chats, posts or uploads.
// No screenshots, identifiers, invitation URLs or packet contents are recorded.
import {chromium} from 'playwright-core'
import {PNG} from 'pngjs'
import jsQR from 'jsqr'
import {createHash} from 'node:crypto'
import {mkdtempSync,readFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {start} from '../server/start.mjs'
const scratch=mkdtempSync(join(tmpdir(),'sg125-ready-'))
const main=readFileSync('docs/index.html')
const digest=b=>createHash('sha256').update(b).digest('hex')
const faults=[]
let app,site,browser,step='input'
const args=['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']
const button=(p,k)=>p.locator('#airfield [data-air="'+k+'"]:visible').first()
const state=(p,s,timeout=25000)=>p.waitForSelector('#airfield[open][data-kind="'+s+'"]',{timeout})
const read=async path=>{
 const res=await fetch(site+path,{signal:AbortSignal.timeout(24000),redirect:'error'})
 assert(res.ok)
 return res.json()
}
async function admission(small,href){
 const p=await browser.newPage(small?{viewport:{width:390,height:844},isMobile:true,hasTouch:true}:{viewport:{width:1344,height:776}})
 p.setDefaultTimeout(33000)
 const pieces=new Map(),work=[]
 let count=0
 p.on('pageerror',e=>faults.push(e.name))
 p.on('websocket',s=>s.on('framereceived',f=>{
  if(typeof f.payload==='string'&&JSON.parse(f.payload).t==='welcome')count++
 }))
 p.on('response',r=>{
  const u=new URL(r.url())
  if(!r.ok()||!u.searchParams.has('part'))return
  const file=u.pathname,part=Number(u.searchParams.get('part'))
  if(!pieces.has(file))pieces.set(file,[])
  work.push(r.body().then(bytes=>pieces.get(file)[part]=bytes).catch(()=>faults.push('part')))
 })
 const page=await p.goto(href,{waitUntil:'domcontentloaded',timeout:120000})
 assert.equal(digest(await page.body()),digest(main))
 await p.waitForSelector('#start:visible')
 assert.equal(await p.evaluate(()=>typeof globalThis.__qa),'undefined')
 assert.equal(await p.innerText('#load'),'去西看台')
 const limit=await p.locator('#entryData').getAttribute('aria-pressed')
 if((limit==='true')!==small)await p.click('#entryData')
 const start=performance.now()
 if(small)await p.tap('#start')
 else await p.click('#start')
 await state(p,'aim',200000)
 const arrival=performance.now()-start
 if(!small)await p.waitForFunction(()=>document.getElementById('detailNote').textContent==='校园画面已就绪',null,{timeout:200000})
 await Promise.all(work)
 assert.equal(count,1)
 const sizes=[]
 for(const [key,values] of pieces){
  assert.ok(/^\/assets\/[a-z0-9]+\.(bin|webp)$/.test(key))
  const remote=Buffer.concat(values),local=readFileSync('docs'+key)
  assert.equal(digest(remote),digest(local))
  sizes.push(remote.length)
 }
 assert.equal(pieces.size,small?3:7)
 console.log('PASS',small?'touch low-data':'desktop full','entered in',Math.round(arrival),'ms,',sizes.length,'assets verified, bytes',sizes.reduce((a,b)=>a+b,0))
 return p
}
try{
 assert(!main.includes('__qa'),'production build required')
 if(process.argv[2]){
  const url=new URL(process.argv[2])
  assert(url.href===url.origin+'/'&&(url.protocol==='https:'||(url.protocol==='http:'&&url.hostname==='127.0.0.1')))
  site=url.origin
 }else{
  app=await start({host:'127.0.0.1',port:0,path:join(scratch,'game.sqlite'),origin:'',weatherEnabled:false})
  site='http://127.0.0.1:'+app.port
 }
 step='check idle'
 const h=await read('/health')
 assert(h.ok&&h.edition===125&&h.online===0&&h.quiz===0)
 step='desktop enter'
 browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args})
 const a=await admission(false,site+'/#fly=1')
 step='invitation'
 await button(a,'invite').click()
 await a.waitForSelector('#sendCard [data-card=save]:enabled')
 const png=await a.locator('#sendCard canvas').evaluate(c=>c.toDataURL().split(',')[1])
 const {data,width,height}=PNG.sync.read(Buffer.from(png,'base64'))
 const code=jsQR(new Uint8ClampedArray(data),width,height,{inversionAttempts:'dontInvert'})
 const link=new URL(code.data)
 assert.equal(link.origin,site)
 assert(/^#fly=[0-9a-f]{16}$/.test(link.hash))
 await a.click('#sendCard [data-card=close]')
 const before=await read('/play')
 assert.equal(before.online,1)
 assert.equal(before.games.length,0)
 step='mobile enter'
 const b=await admission(true,link.href)
 await button(a,'swap').waitFor()
 await b.locator('#glLane').waitFor()
 assert(!(await b.evaluate(()=>location.hash.includes('fly='))))
 step='two people start'
 const status=await read('/health')
 assert.equal(status.online,2)
 assert.equal((await read('/play')).games.length,0)
 await a.keyboard.down('Space')
 await delay(725)
 await a.keyboard.up('Space')
 await Promise.all([state(a,'flight'),state(b,'flight')])
 await b.locator('#glLane').tap()
 step='compare scores'
 await Promise.all([state(a,'done'),state(b,'done')])
 const stats=p=>p.locator('.glRecord strong,.glRecord span').allTextContents()
 const mine=await stats(a)
 assert(mine.length>=4)
 assert.deepEqual(mine,await stats(b))
 console.log('PASS one private invitation decoded, no public listing, touch control and same scores')
 step='swap before leaving'
 await button(a,'next').click()
 await a.locator('#glLane').waitFor()
 await button(b,'cast').waitFor()
 await button(a,'exit').click()
 await button(b,'invite').waitFor()
 await button(b,'exit').tap()
 await b.locator('#airfield').waitFor({state:'hidden'})
 assert.deepEqual(faults,[])
 await browser.close();browser=null
 for(let i=0;i<5;i++){
  if(!(await read('/health')).online)break
  await delay(400)
 }
 const end=await read('/health')
 assert(end.ok&&end.edition===125)
 console.log('PASS role swap, clean leave. Campus occupancy',end.online,'quiz',end.quiz)
}catch(e){
 console.error('Release check failed at',step,e.name,e.code||'')
 if(app)console.error(e.stack?.split('\n').filter(line=>line.includes('online-125.mjs:')).map(line=>line.split('online-125.mjs:').at(-1)))
 process.exitCode=1
}finally{
 await browser?.close()
 await app?.stop()
 rmSync(scratch,{force:true,recursive:true})
}
