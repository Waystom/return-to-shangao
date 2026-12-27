// Isolated fixtures: same XY in two zones, 2 lanes, 10 stops, overflow and blocked stories.
import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {Store} from '../server/store.mjs'
import {randomUUID} from 'node:crypto'
import {stops,roadPose} from '../shared/bike.mjs'
import {station,stopPose,streetIndex} from '../src/live/street-stories.mjs'
import {spawn} from '../server/validate.mjs'

const probes=[]
for(const [id,,s] of stops){
 assert.equal(station(stopPose(id))[0],id)
 for(const lane of [0,1])for(const d of [-1,1]){
  const p=roadPose(s,lane,d,0)
  assert.equal(station(p)[0],id)
  probes.push({pose:p})
  assert.equal(station({...p,zone:'campus'}),null)
 }
}
const p=stopPose('west')
assert.equal(station(p)[0],'west')
Object.assign(p,stopPose('shop'))
assert.equal(station(p)[0],'shop')
assert.equal(stopPose('anywhere'),null)
const other={...roadPose(150,0,1,0),x:807,y:-1788}
const test=streetIndex([...probes,{pose:spawn()},{pose:other}])
assert.equal(test.side.length,1);assert.equal(test.street.length,41)
for(const line of test.lines.values())assert.equal(line.length,4)
console.log('✓ Two lanes, both directions, 10 landmarks, campus and off-route locations separated')
if(process.argv.includes('--pure'))process.exit(0)

await run(async(a,next,path)=>{
 const db=new Store(path),u=randomUUID(),v=randomUUID()
 const post=(owner,title,pose,visibility='public')=>db.addStory({owner,pose,at:Date.now()+count++,title,id:randomUUID(),visibility,text:'拐角处，听见了一声车铃。'})
 let count=0
 try{
  for(const [id,name] of [[u,'南风'],[v,'予澄']])db.register({id,name,alias:name,salt:Buffer.alloc(16),verifier:Buffer.alloc(32),look:{}})
  post(u,'遥远的路口',other)
  for(const [id,name] of stops)post(u,name+'的风',stopPose(id))
  post(u,'去学校的车票',roadPose(54,1,1,0))
  post(v,'放学后去等你',roadPose(135,1,-1,0))
  post(u,'只有我看得到的秘密',stopPose('river'),'private')
  post(u,'隔着屏幕的校门',{...stopPose('gate'),zone:'campus'})
 }finally{db.close()}
 const k=(op,value)=>a.locator('[data-do="'+op+'"]'+(value?'[data-arg="'+value+'"]':'')+':visible').first().click()
 const lines=a.locator('#journalResults .entry')
 await a.click('#start');await a.play()
 await a.key('y');await k('storyMap')
 await a.waitForSelector('#memoryPlate')
 await k('storyArea','road')
 await a.waitForSelector('#milePlate .mileRead')
 assert.equal(await lines.count(),13)
 assert.doesNotMatch(await lines.allTextContents().then(t=>t.join('')),/屏幕|秘密/)
 assert(await a.locator('#findFloor').isHidden())
 for(const [width,height] of [[1216,800],[768,900],[844,390],[640,360],[390,844],[360,640],[320,565],[568,320]]){
  await a.setViewportSize({width,height})
  await a.waitForTimeout(130)
  const overflow=await a.evaluate(()=>[...document.querySelectorAll('.phoneBody,#milePlate,.mileRead,.mileHead,.memoryMap,.mileGo,.mileRead span,#plateSwitch button')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>[e.className,e.clientWidth,e.scrollWidth]))
  assert.deepEqual(overflow,[],width+' x '+height+': '+JSON.stringify(overflow))
  if([390,1216,320,844].includes(width))await a.shot('storyStops'+width)
 }
 await a.setViewportSize({width:390,height:844})
 await a.fill('#findStory','公交站');assert.equal(await lines.count(),2)
 await a.fill('#findStory','')
 await k('roadRead','other');assert.equal(await lines.count(),1)
 await k('roadRead','river');assert.equal(await lines.count(),2)
 await a.shot('storyRiver')
 await lines.first().click()
 await a.waitForSelector('#liveModal[data-page=read] .storySheet')
 await a.waitForFunction(()=>document.querySelector('.storySheet')?.textContent.includes('车铃'))
 await k('back')
 await a.waitForSelector('#milePlate')
 assert.equal(await lines.count(),2)
 await k('roadGo','river')
 await a.play()
 const pose=await a.evaluate(()=>__qa.live.motion.getPose()),start=stopPose('river')
 assert.equal(pose.zone,'street')
 assert.ok(Math.hypot(start.x-pose.x,start.y-pose.y)<2)
 await a.evaluate(id=>{__qa.live.session.send({t:'block',id,on:true})},v)
 await a.waitForFunction(id=>__qa.live.session.blocked(id),v)
 await a.key('y');await k('storyMap')
 await a.waitForSelector('#milePlate')
 assert.equal(await lines.count(),12)
 await k('roadRead','river')
 assert.equal(await lines.count(),1)
 await a.shot('storyReduced')
 await k('storyArea','inside')
 await a.waitForSelector('#memoryPlate')
 await a.closePage()
 await a.click('#moreWalk');await a.click('#walkCycle')
 const tap=k=>a.click('[data-cycle="'+k+'"]:visible')
 await tap('start')
 await a.waitForSelector('#cycleHUD:visible')
 await tap('park')
 await a.shot('storyRide')
 await tap('read')
 await a.waitForSelector('#milePlate .mileHere.mileOn')
 assert.equal(await lines.count(),1)
 if(await a.evaluate(()=>innerWidth<761)){
  assert(await a.locator('.storySummary').evaluate(e=>e.getBoundingClientRect().bottom<=innerHeight))
  await k('roadBack')
  await a.waitForTimeout(460)
 }
 await a.shot('storyPark')
 await k('roadGo','shop');await a.play()
 assert.equal(station(await a.evaluate(()=>__qa.live.motion.getPose()))?.[0],'shop')
 console.log('✓ 8 layouts, map switching, searches, street only, article, author block, on-foot & by bike, two accurate arrivals')
})
