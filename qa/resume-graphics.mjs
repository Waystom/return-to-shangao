// Force a browser-level context eviction, not a network disconnect. A clean
// canvas should restore without a navigation or a second guest admission.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const baseline=process.argv.includes('--baseline')
const mobile=process.argv.includes('--mobile')
const detail=process.argv.includes('--detail')
const writing=process.argv.includes('--writing')
const first=process.argv.includes('--first')
const rotate=process.argv.includes('--rotate')
await run(async A=>{
 const stats={welcome:0,world:0}
 A.on('websocket',ws=>ws.on('framereceived',f=>{
  if(typeof f.payload==='string'&&JSON.parse(f.payload).t==='welcome')stats.welcome++
 }))
 A.on('request',r=>{if(r.url().includes('/assets/world125.bin'))stats.world++})
 if((await A.getAttribute('#coverGraphics','aria-pressed')==='true')===detail)await A.click('#coverGraphics')
 await A.fill('#guestNick','青树')
 await A.click('#start')
 await A.play()
 if(first)await A.key('v')
 await A.waitForTimeout(1700)
 await A.evaluate(()=>{
  const canvas=document.querySelector('#render'),gl=canvas.getContext('webgl2')
  const ext=gl?.getExtension('WEBGL_lose_context')
  const control=window.gpuTest={lost:0,back:0,gl,unavailable:!ext,tries:0,frames:0}
  canvas.addEventListener('webglcontextlost',()=>control.lost++)
  canvas.addEventListener('webglcontextrestored',()=>control.back++)
  for(const name of ['drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced']){
   const orig=gl[name]
   gl[name]=function(...args){
    if(gl.isContextLost())control.tries++
    else control.frames++
    return orig.apply(this,args)
   }
  }
  control.lose=()=>{control.frames=0;control.e=gl.getExtension('WEBGL_lose_context');control.e.loseContext()}
  control.restore=()=>control.e.restoreContext()
 })
 assert.ok(!(await A.evaluate(()=>gpuTest.unavailable)))
 const baselineState={...stats}
 const measure=()=>A.evaluate(()=>{
  const {lost,back,frames,tries,gl}=gpuTest
  return {lost,back,frames,tries,err:gl.getError(),noGL:gl.isContextLost(),visible:!!document.querySelector('#renderAlert:not([hidden])'),size:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
 })
 const label=(mobile?'Mobile':detail?'Detail':'Desk')+(writing?'Draft':first?'First':'')
 await A.shot('restored'+label+'Before')
 if(writing){
  await A.key('y')
  await A.do('compose')
  await A.waitForSelector('#postStory textarea')
  await A.fill('#postStory textarea','在桥上把刚才那段写完。')
 }
 await A.evaluate(()=>gpuTest.lose())
 await A.waitForFunction(()=>gpuTest.lost===1)
 if(writing){
  await A.keyboard.type(' 2025')
  assert.equal(await A.inputValue('#postStory textarea'),'在桥上把刚才那段写完。 2025')
 }else{
  await A.keyboard.down('KeyW')
  await A.waitForTimeout(320)
 }
 if(rotate)await A.setViewportSize({width:844,height:390})
 await A.waitForTimeout(1100)
 const during=await measure()
 console.log({during})
 await A.shot('restored'+label+'Lost')
 await A.evaluate(()=>gpuTest.restore())
 await A.waitForFunction(()=>gpuTest.back===1)
 await A.waitForTimeout(2100)
 if(!writing)await A.keyboard.up('KeyW')
 const after=await measure()
 console.log({after})
 await A.shot('restored'+label+'Still')
 if(writing){
  assert.equal(await A.inputValue('#postStory textarea'),'在桥上把刚才那段写完。 2025')
  await A.closePage()
 }
 await A.keyboard.down('ArrowRight');await A.waitForTimeout(320);await A.keyboard.up('ArrowRight')
 await A.waitForTimeout(850)
 await A.shot('restored'+label+'After')
 const moved=await measure()
 console.log({moved,stats})
 assert.equal(moved.err,0)
 assert(!moved.noGL&&moved.frames>10&&moved.size[0]>8&&moved.size[1]>8)
 assert.equal(stats.welcome,1)
 assert.deepEqual(stats,baselineState)
 if(!baseline){
  assert(during.visible)
  assert(!after.visible&&!after.noGL&&after.frames>5)
  assert.equal(after.err,0)
  if(rotate)assert.deepEqual(after.size,[844,390])
  assert.equal(moved.tries,0)
 }
 console.log('✓ Did not reload world assets or reconnect the guest')
},mobile)
