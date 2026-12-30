// One pass against a deployment. Guests never post, draw, register or touch facilities.
// Write cards only on explicit request and only for public, non-personal addresses.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {checkCode} from './check-code.mjs'
import {mkdirSync} from 'node:fs'
const base=new URL(process.argv[2])
assert.equal(base.href,base.origin+'/')
const local=base.protocol==='http:'&&['localhost','127.0.0.1'].includes(base.hostname)
assert.ok(local||base.protocol==='https:')
const save=process.argv.includes('--cards')&&!local
const root=save?'':'qa/stills/'
if(!save)mkdirSync(root,{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
const health=async()=>{
 const h=await (await fetch(base.href+'health',{signal:AbortSignal.timeout(20000)})).json()
 assert.ok(h.ok&&h.edition===125)
 return h.online
}
const errors=[]
const player=async small=>{
 const p=await browser.newPage(small?{viewport:{width:390,height:844},hasTouch:true,isMobile:true}:{viewport:{width:1420,height:810}})
 p.setDefaultTimeout(36000)
 p.on('pageerror',e=>errors.push(e.name))
 return p
}
const act=(p,k)=>p.locator('#liveModal [data-do="'+k+'"]:visible').first().click()
const ready=(p,k)=>p.waitForSelector('#liveModal[data-page="'+k+'"]:visible',{timeout:165000})
const model=p=>p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/\.bin\?/.test(r.name)).length)
const card=async(p,hash,name)=>{
 const f=root+'125_'+name+'.png'
 const saveBtn=p.locator('#sendCard [data-card=save]:enabled')
 await saveBtn.waitFor()
 const got=p.waitForEvent('download')
 await saveBtn.click()
 await (await got).saveAs(f)
 checkCode(f,base.href+hash)
 await p.click('#sendCard [data-card=close]')
}
try{
 const a=await player(false),b=await player(true)
 await a.goto(base.href+'#play',{timeout:60000})
 await a.waitForSelector('#recess[open]')
 await a.click('[data-choice=card]');await card(a,'#play','课间活动单')
 assert.equal(await model(a),0)
 await a.click('[data-choice=radio]')
 await a.waitForSelector('#findGame.onAir[open]')
 await a.click('[data-find=card]')
 await card(a,'#radio','课间广播')
 assert.equal(await model(a),0)
 assert.equal(await a.evaluate(()=>performance.getEntriesByType('resource').some(x=>x.name.endsWith('.mp3'))),false)
 console.log('✓ 课间广播邀请卡，无自动播放，无音频预载')
 await a.goto(base.href+'#route=15.83.74',{timeout:60000})
 await a.waitForSelector('#sgRoute[open] [data-route=share]')
 await a.click('#sgRoute [data-route=share]')
 await a.click('#sgRoute [data-route=card]')
 await card(a,'#route=15.83.74','回校路线')
 assert.equal(await model(a),0)
 await a.click('#sgRoute [data-route=close]')
 console.log('✓ 回校路线邀请卡，不含同行房间')
 await a.goto(base.href+'#note=83',{timeout:60000})
 await a.waitForFunction(()=>document.querySelector('#photoNote[open] .notePicture img')?.naturalWidth>0)
 assert.equal(await a.inputValue('#noteBody'),'')
 assert.match(await a.textContent('#notePlace'),/窗台/)
 await a.click('[data-note=card]')
 await card(a,'#note=83','窗台手记邀请')
 assert.equal(await model(a),0)
 await a.click('[data-note=close]')
 await a.goto(base.href+'#play',{timeout:60000})
 await a.waitForSelector('#recess[open]')
 console.log('✓ 窗台手记可直接打开，邀请卡解码为无个人内容的地点链接')
 await b.goto(base.href+'#play=2-3-4',{timeout:60000})
 await b.waitForSelector('#recess[open]')
 for(const [name,ending] of [['room',''],['chalk','&board=1'],['group','&photo=1']]){
  assert.equal(await b.getAttribute('#recess [data-choice='+name+']','href'),'#room=2-3-4'+ending)
 }
 await b.tap('#recess [data-choice=place]')
 await b.tap('#classPicker [data-pick=cancel]')
 assert.equal(await model(b),0)
 console.log('✓ 可选择集合教室，指定地点在三项活动中保持一致')
 await b.goto(base.href+'#quiz=today',{timeout:60000})
 await b.waitForFunction(()=>document.querySelector('#findImage')?.naturalWidth&&document.querySelector('#findPlan')?.naturalWidth)
 assert.equal(await model(b),0)
 console.log('✓ 不加载校园模型即可选活动、看图找校园')
 if(await health())console.log('SKIP 3D check, campus in use')
 else{
  await a.fill('#recessNick','回班体验')
  await a.click('[data-choice=room]')
  await ready(a,'homeroom')
  assert.match(await a.textContent('#accounts'),/回班体验/)
  await a.click('#liveModal [data-do=classInvite][data-arg=""]')
  await ready(a,'classInvite')
  assert.equal(await a.inputValue('#classURL'),base.href+'#room=3-1-2')
  await act(a,'postcard');await card(a,'#room=3-1-2','三号楼回班邀请')
  await act(a,'homeroom');await ready(a,'homeroom')
  await act(a,'classGroup');await ready(a,'yearbook')
  const url=await a.inputValue('#classURL')
  assert.equal(url,base.href+'#room=3-1-2&photo=1')
  await act(a,'postcard');await card(a,'#room=3-1-2&photo=1','毕业合影邀请')
  console.log('✓ 三号楼教室与合影卡均可扫码')
  if(await health()===1){
   await b.goto(url,{timeout:60000});await b.reload({timeout:60000})
   if(await b.getAttribute('#coverGraphics','aria-pressed')!=='true')await b.tap('#coverGraphics')
   await b.tap('#start')
   await ready(b,'yearbook')
   assert.equal(await b.inputValue('#classURL'),url)
   if(await health()===2){
    await act(a,'year-join');await b.waitForSelector('.yearRoster span')
    await act(b,'year-join');await a.waitForSelector('.yearRoster span:nth-child(2)')
    await act(b,'year-out')
    await a.waitForFunction(()=>document.querySelectorAll('.yearRoster span').length===1)
    await act(a,'year-out')
    console.log('✓ 电脑与触屏访客回到同班，双方主动入镜和退出状态同步')
   }
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
