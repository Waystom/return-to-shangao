import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const mobile=!!process.env.MOBILE
await run(async a=>{
 await a.click('#start');await a.play()
 await a.waitForFunction(()=>__qa.details().complete)
 await a.closePage()
 const click=k=>a.locator('#sgFilm [data-film='+k+']:visible').first().click()
 for(const [n,x,y,u] of [['boat',-105.146,49.159,2],['slope',-106.522,-30.783,3],['trees',-106.898,10.237,1],['gallery',-48.42,-20.7,0],['bank',-120.228,51.98,0]]){
  await a.evaluate(([x,y,u])=>{
   const q=__qa
   q.pos(x,y,-1.523,-.027,u)
   q.live.motion.weather.choose(0);q.live.motion.weather.chooseSky('clear')
   q.draw()
  },[x,y,u])
  await a.waitForFunction(()=>__qa.live.motion.near()[0]?.t==='window'&&document.querySelector('#interact').textContent.includes('取景'))
  console.log('window',n,await a.label())
  await a.waitForTimeout(400)
  if(mobile)await a.tap('#interact')
  else await a.key('q')
  await a.waitForSelector('#sgFilm[open][data-sheet=take]',{timeout:7500})
  if(n==='boat'||n==='gallery'){
   await a.shot('sill-'+n)
   await click('shutter')
   await a.waitForSelector('#sgFilm[open][data-sheet=print]')
   await a.waitForFunction(n=>document.getElementById('filmPrint')?.naturalWidth===n,mobile?1200:1920)
   await a.waitForSelector('#sgFilm [data-film=write]')
   await a.shot(n==='boat'?'sill-printed':'sill-album')
  }else if(n==='bank')await a.shot('sill-bank')
  await click('close')
  await a.waitForSelector('#sgFilm[open]',{state:'hidden'})
  const p=await a.evaluate(()=>__qa.live.motion.getPose())
  assert.equal(p.u,u)
  assert.ok(Math.abs(p.x-(n==='bank'?-120.385:n==='gallery'?-48.42:-107.932))<.008)
 }
 console.log('✓ '+(mobile?'tap':'Q')+' to frame a local view on three landings and the heritage gallery and riverbank, correct floor and write action after exposure')
})
