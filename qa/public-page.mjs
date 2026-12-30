// Independent test guest on a newly published site. No registration, chat or stories.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
const origin=new URL(process.argv[2])
assert.ok((origin.protocol==='https:'||origin.protocol==='http:'&&origin.hostname==='127.0.0.1')&&origin.href===origin.origin+'/')
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage']})
try{
 const page=await browser.newPage({viewport:{width:1400,height:820}})
 const errors=[],pieces=new Map(),tasks=[]
 page.on('pageerror',e=>errors.push(e.name))
 page.on('response',res=>{
  const u=new URL(res.url())
  if(!u.searchParams.has('part'))return
  const part=Number(u.searchParams.get('part'))
  if(!pieces.has(u.pathname))pieces.set(u.pathname,[])
  tasks.push(res.body().then(buf=>{pieces.get(u.pathname)[part]=buf}).catch(()=>errors.push('body')))
 })
 await page.goto(origin.origin+'/#court=c1',{timeout:50000})
 assert.match(await page.title(),/125 放学别走/)
 const start=performance.now()
 await page.click('#start')
 await page.waitForSelector('#liveModal[data-page=hoops]:visible',{timeout:140000})
 await page.waitForFunction(()=>document.getElementById('detailNote')?.textContent==='校园画面已就绪',null,{timeout:160000})
 await Promise.all(tasks)
 assert.equal(pieces.size,7)
 assert.equal(await page.evaluate(()=>typeof window.__qa),'undefined')
 const hash=b=>createHash('sha256').update(b).digest('hex')
 for(const [name,items] of pieces){
  assert.ok(/^\/assets\/[a-z0-9]+\.(bin|png|webp)$/.test(name))
  assert.equal(hash(Buffer.concat(items)),hash(readFileSync('docs'+name)))
 }
 assert.equal(await page.inputValue('#bbCourts'),'c1')
 assert.deepEqual(errors,[])
 console.log('PASS HTTPS + WSS, guest entered, 7 assets match, invitation opens c1',Math.round((performance.now()-start)/1000),'s')
 if(process.argv.includes('--invite')){
  const health=await (await fetch(origin.origin+'/health',{signal:AbortSignal.timeout(10000)})).json()
  if(health.online===1&&health.ok&&await page.locator('[data-do=bbInviteOnly]').isVisible()){
   await page.click('[data-do=bbInviteOnly]')
   const link=new URL(await page.inputValue('#bbInvite'))
   assert.ok(link.origin===origin.origin&&/^#court=c1&game=\d+&pass=[a-zA-Z\d_-]{32}$/.test(link.hash))
   await page.click('[data-do=warmup]')
   const peer=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
   peer.on('pageerror',e=>errors.push(e.name))
   try{
    await peer.goto(link.href,{timeout:50000})
    assert.ok(await peer.innerText('#load')==='赴约打球')
    await peer.tap('#start')
    await peer.waitForSelector('.bbTurn',{timeout:140000})
    await page.waitForSelector('.bbTurn',{timeout:15000})
    assert.ok(!new URL(peer.url()).hash)
    assert.deepEqual(await page.locator('.bbScore strong').allTextContents(),['0','0'])
    assert.deepEqual(await peer.locator('.bbScore strong').allTextContents(),['0','0'])
    assert.deepEqual(errors,[])
    await peer.locator('#bbGame [data-do=leave]').first().tap()
    await page.getByText('对手离开了').waitFor({timeout:10000})
    await page.locator('#bbGame [data-do=leave]').first().click()
    console.log('PASS two remote guests, touch join from URL, both scoreboards, leave')
   }catch(e){throw Error('Public invitation check failed ('+e.name+')')}
  }else console.log('SKIP invitation check, campus in use')
 }
}finally{await browser.close()}
