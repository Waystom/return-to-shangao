import assert from 'node:assert/strict'
import {movementControls,walkingStick,outsideRun} from '../src/touch-move.mjs'
const saved=new Map(),store={get:k=>saved.get(k),set:(k,v)=>!!saved.set(k,v)}
saved.set('walkControls',{step:{},vertical:-2,turn:null,run:4})
const reduce={matches:false},check=movementControls(store,reduce)
assert(check.bob&&check.run&&check.turn===1&&check.vertical===1)
assert.equal(check.set('turn.8'),false)
assert.equal(check.set('constructor.1'),false)
reduce.matches=true
assert.equal(check.bob,false)
for(const key of ['run.1','turn.2','vertical.1','step.1'])assert(check.set(key))
const inverted=movementControls(store,reduce)
assert(inverted.bob&&!inverted.run&&inverted.vertical===-1&&inverted.turn>1)
assert(inverted.set('default'))
assert(!inverted.bob&&inverted.run&&inverted.vertical===1&&inverted.turn===1)
for(let w=68;w<=192;w++){
 for(let d=0;d<360;d++){
  const a=d*Math.PI/180,x=Math.sin(a),y=Math.cos(a)
  let sprint=false
  for(const [r,expected] of [[0,false],[.32,false],[.54,false],[.63,false],[.7,true],[1.2,true],[.61,true],[.52,true],[.41,false],[.25,false]]){
   const [dx,dy]=walkingStick(r*w*x,r*w*y,w*.35)
   assert(Math.hypot(dx,dy)<=1.000001)
   sprint=outsideRun(r*w*x,r*w*y,w,sprint)
   assert.equal(sprint,expected)
  }
 }
}
console.log('✓ Walk, run, hysteresis, stop, 45,000 directions and sizes, reduced motion and local settings')
if(!process.argv.includes('--pure')){
 const {run}=await import('./basic.mjs')
 await run(async p=>{
  const step=async()=>{await p.click('#start');await p.play()}
  const menu=async()=>{await p.key('Tab');await p.do('settings');await p.do('comfort');await p.waitForSelector('#tuneState')}
  const choose=k=>p.locator('[data-do=tune][data-arg="'+k+'"]')
  const tap=k=>choose(k).tap()
  await step()
  await p.evaluate(()=>__qa.pos(32,151,0,-.11))
  const cdp=await p.context().newCDPSession(p)
  const touch=async(type,points=[])=>{
   await cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:points.map(([x,y,id=0])=>({x,y,id}))})
   await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))))
  }
  const ring=await p.locator('#touchWalk').boundingBox()
  assert.ok(ring&&ring.width>75)
  const thumb=r=>[ring.x+ring.width/2,ring.y+ring.height/2-r*ring.width]
  const press=()=>touch('Start',[thumb(0)])
  const roll=r=>touch('Move',[thumb(r)])
  const running=()=>p.evaluate(()=>document.getElementById('touchWalk').classList.contains('running'))
  const y=()=>p.evaluate(()=>__qa.get().py)
  const velocity=async()=>{
   const a=await y(),t=performance.now()
   await p.waitForTimeout(580)
   const b=await y(),u=performance.now()
   return (b-a)*1000/(u-t)
  }
  await press();await roll(.37);assert(!await running())
  const walk=await velocity()
  await roll(.81)
  assert(await running())
  const run=await velocity()
  await p.shot('sprint')
  console.log('touch speeds',walk,run)
  assert(run>walk*1.23&&walk>1)
  await roll(.566);assert(await running())
  await roll(.405);assert(!await running())
  await touch('End')
  const end=await y()
  await p.waitForTimeout(240)
  assert(Math.abs((await y())-end)<.08)
  console.log('✓ Actual touch m/s',walk.toFixed(2),run.toFixed(2),'release',end.toFixed(3))
  await menu()
  for(const name of ['turn.2','vertical.1','step.2','run.1'])await tap(name)
  for(const [width,height] of [[320,568],[390,844],[568,320],[844,390],[1024,768]]){
   await p.setViewportSize({width,height})
   const errors=await p.evaluate(()=>{
    const r=document.querySelector('#liveModal .phoneSheet'),root=document.querySelector('#liveModal .phoneBody')
    const box=r.getBoundingClientRect()
    return [root.scrollWidth-root.clientWidth,box.right-innerWidth,box.bottom-innerHeight,...[...r.querySelectorAll('.segments button')].map(b=>b.scrollWidth-b.clientWidth)]
   })
   assert(Math.max(...errors)<=1,'layout '+width+' '+JSON.stringify(errors))
   if(width===320||width===390||width===568||width===844)await p.shot('touchTune'+width)
  }
  await p.setViewportSize({width:390,height:844})
  await p.do('back');await p.waitForSelector('#liveModal[data-page=settings]')
  await p.closePage()
  await p.reload();await step();await menu()
  for(const name of ['turn.2','vertical.1','step.2','run.1'])assert.equal(await choose(name).getAttribute('aria-pressed'),'true')
  await p.closePage()
  await p.evaluate(()=>__qa.pos(32,151,0,-.11))
  await press();await roll(.94);assert(!await running())
  await touch('End')
  const look=async()=>{
   const state=()=>p.evaluate(()=>{const {yaw,pitch}=__qa.get();return {yaw,pitch}})
   const a=await state()
   await touch('Start',[[240,357]])
   await touch('Move',[[330,397]])
   await touch('End')
   const b=await state()
   return {yaw:b.yaw-a.yaw,pitch:b.pitch-a.pitch}
  }
  const inverted=await look()
  assert(inverted.pitch>0&&inverted.yaw>.52)
  await menu();await tap('default')
  await p.closePage()
  const normal=await look()
  assert(normal.pitch<0&&Math.abs(inverted.yaw/normal.yaw-1.55)<.025)
  await press();await roll(.92);assert(await running())
  await p.setViewportSize({width:844,height:390})
  await p.waitForFunction(()=>!document.querySelector('#touchWalk.active'))
  await touch('End')
  console.log('✓ Camera settings persist, reset, inversion, five screen sizes, orientation release')
 },true)
}
