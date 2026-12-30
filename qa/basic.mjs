import {chromium} from 'playwright-core'
import {mkdirSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {start} from '../server/start.mjs'
import assert from 'node:assert/strict'

const desktop={viewport:{width:+process.env.W||1420,height:+process.env.H||810}}
const mobile={viewport:{width:390,height:844},isMobile:true,hasTouch:true}
export async function run(fn,mob=!!process.env.MOBILE||process.argv.includes('--mobile')){
 const scratch=mkdtempSync(join(tmpdir(),'sg125-browser-'))
 const server=await start({host:'127.0.0.1',port:0,path:join(scratch,'game.sqlite'),origin:'',weatherEnabled:!!process.env.QA_WEATHER})
 const origin='http://127.0.0.1:'+server.port
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--enable-webgl',...(process.env.QA_CPU?['--use-angle=swiftshader','--enable-unsafe-swiftshader']:['--enable-gpu','--use-angle=gl']),'--disable-dev-shm-usage','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']})
 const errors=[];let page
 async function newplayer(hash='',small=mob){
  const p=await browser.newPage(small?mobile:desktop)
  p.setDefaultTimeout(24000*(+process.env.QA_WAIT||1))
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.stack?.slice(0,700))})
  p.on('console',m=>{if(['warning','error'].includes(m.type())){if(m.type()==='error')errors.push(m.text());console.log(m.type(),m.text().slice(0,1500))}})
  p.on('response',r=>{if(r.status()>=400)console.log('http',r.status(),r.url())})
  if(process.env.QA_SMOOTH)await p.addInitScript(()=>localStorage.setItem('sg120.graphics',JSON.stringify('smooth')))
  await p.goto(origin+'/'+hash)
  p.do=async k=>(await p.locator('#liveModal').isVisible()?p.locator('#liveModal'):p).locator('[data-do="'+k+'"]:visible').first().click()
  p.shot=async(label,ms=270)=>{
   await p.waitForTimeout(ms);let file='qa/stills/'+(process.env.PREFIX||'')+label+'.jpg'
   mkdirSync('qa/stills',{recursive:true})
   await p.screenshot({type:'jpeg',quality:90,path:file})
  }
  // A direct court invite may replace the HUD before the first-visible poll.
  p.play=async()=>{
   await p.locator('#ui:visible, #bbGame .bbTurn:visible, #meet:visible, #airfield:visible').first().waitFor({state:'visible',timeout:60000*(+process.env.QA_WAIT||1)})
   assert.ok(await p.locator('#cover').isHidden(),'still on cover')
   await p.waitForTimeout(400)
  }
  p.key=k=>p.keyboard.press(k)
  p.label=()=>p.locator('#loc').textContent()
  p.closePage=async()=>{if(await p.locator('#liveModal').isVisible())await p.locator('#liveModal [data-do=close]').first().click()}
  return p
 }
 try{page=await newplayer();await fn(page,newplayer,join(scratch,'game.sqlite'));assert.deepEqual(errors,[]);console.log('BROWSER PASS')}
 catch(err){console.log('FAILED',err);process.exitCode=1;if(page)await page.shot('failure',50).catch(()=>{})}
 finally{await browser.close();await server.stop();rmSync(scratch,{recursive:true,force:true})}
}
