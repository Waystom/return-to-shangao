import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {pickupGames} from '../shared/pickup-games.mjs'
const lobby=(o,sport)=>o.waitForSelector((sport==='bird'?'#sgBird':'#sgHunt')+'[open][data-mode=lobby]',{timeout:91000})
const lite=p=>p.evaluate(()=>performance.getEntriesByType('resource').every(e=>!e.name.includes('/assets/world')))
const choose=(p,g,host=false)=>p.click('[data-public-'+(host?'new':'join')+'="'+g+'"]')
async function host(p,g){
 await choose(p,g,true)
 await p.click('[data-public-yes="'+g+'"]')
}
const waiting=g=>g.waitForSelector('#recess[open][data-tab=live]')
const leave=async(p,sport)=>{
 const field=sport==='bird'?'#sgBird':'#sgHunt'
 await p.locator(field+' [data-'+sport+'="leave"]').last().click()
 await p.play()
}
const two=()=>__qa.live.hunt.view?.group?.length===2
const get=p=>p.evaluate(()=>__qa.live.hunt.view)
const board=p=>p.waitForSelector('#pickupRows:not([hidden]) h4')
const check=async(p,tag)=>{
 const sizes=[[320,568],[360,640],[375,667],[390,844],[430,932],[540,720],[568,320],[667,375],[770,396],[844,390],[896,414],[1024,768],[1366,768]]
 for(const [width,height] of sizes){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(170)
  const issues=await p.evaluate(()=>{
   const bad=[]
   for(const e of document.querySelectorAll('#recess,#pickupBoard,#recess .recessTabs,#recess .recessTabs button,#recess footer,#recess footer button,#pickupBoard article,#pickupBoard button,#offerPublic')){
    if(!e.offsetWidth||e.hidden)continue
    if(e.scrollWidth>e.clientWidth+2)bad.push([e.id||e.textContent.slice(0,12),e.scrollWidth-e.clientWidth])
    const t=e.getBoundingClientRect()
    if(t.left<-.1||t.right>innerWidth+.1)bad.push('offscreen '+e.tagName)
   }
   return bad
  })
  if([320,390,568,1024].includes(width)||issues.length)await p.shot('pickup'+tag+width,20)
  assert.deepEqual(issues,[],[width,height,tag,JSON.stringify(issues)].join(' '))
 }
}
await run(async(a,next)=>{
 await a.goto(new URL('#play=open',a.url()).href)
 await waiting(a);await board(a)
 await a.shot('pickupEmpty')
 const offered=await a.locator('#pickupBoard article').evaluateAll(nodes=>nodes.map(o=>o.dataset.pickupRow))
 assert.equal(offered.length,11)
 assert.deepEqual(offered.slice().sort(),pickupGames.map(o=>o.id).sort())
 for(const k of ['fly','sprint','relay'])assert.ok(offered.includes(k))
 assert.equal(await a.locator('[data-public-join]').count(),0)
 assert.ok(await lite(a))
 if(process.argv.includes('--fit')){
  const m=await next('#play=open',true)
  await waiting(m);await board(m)
  await check(m,'Board')
  await choose(m,'planes-wing',true)
  await check(m,'Offer');await m.key('Escape');await waiting(m)
  await m.waitForSelector('#pickupRows:not([hidden])')
  assert.ok(await lite(m)&&await lite(a))
  await m.click('#recess [data-choice=back]')
  assert.equal(new URL(m.url()).hash,'')
  console.log('✓ 13 viewports, modes and host confirmation, Escape and no world download')
  return
 }
 await a.fill('#recessNick','北窗')
 await choose(a,'planes-wing',true)
 await a.shot('pickupHost')
 await a.click('[data-public-yes="planes-wing"]')
 await lobby(a,'hunt')
 const g=await get(a)
 assert.ok(g.open&&g.team&&g.arena==='wing')
 const b=await next('',true)
 await b.waitForSelector('#lobbyLead:visible')
 await b.shot('pickupDoor')
 await b.tap('#lobbyLead')
 await waiting(b)
 await b.waitForSelector('[data-public-join="planes-wing"]')
 await b.fill('#recessNick','纸翼')
 await b.shot('pickupWaiting')
 assert.ok(await lite(b))
 await b.tap('#recess [data-choice=card]')
 await b.waitForSelector('#sendCard [data-card=save]:enabled')
 assert.equal(await b.innerText('#sendCard h2'),'课间公开局')
 await b.tap('[data-card=close]')
 await choose(b,'planes-wing')
 await lobby(b,'hunt');await a.waitForFunction(two)
 const duo=await get(b)
 assert.equal(duo.code,g.code);assert.ok(duo.group[1].name.includes('纸翼'))
 await leave(b,'hunt');await leave(a,'hunt')
 await a.click('#recessNow');await a.click('[data-picks=live]');await waiting(a)
 await host(a,'duel');await lobby(a,'bird')
 await b.click('#recessNow');await b.click('[data-picks=live]');await waiting(b)
 await choose(b,'duel');await lobby(b,'bird');await a.waitForFunction(two)
 const paired=await get(b);assert.ok(paired.open&&paired.style==='duel')
 assert.equal((await get(a)).code,paired.code)
 await leave(b,'bird');await leave(a,'bird')
 console.log('✓ anonymous cover → public co-op, no world before consent, share card, in-campus WS board → duel')
})
