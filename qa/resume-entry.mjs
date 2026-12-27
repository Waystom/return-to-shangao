// Recovery in the middle of a model load, a texture upload or shader setup.
// Use production UI labels so this test can run on an unpacked release.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const phase=process.argv.find(arg=>arg.startsWith('--at='))?.slice(5)||'准备建筑阴影'
await run(async A=>{
 let entered=0
 A.on('websocket',s=>s.on('framereceived',msg=>{
  if(typeof msg.payload==='string'&&JSON.parse(msg.payload).t==='welcome')entered++
 }))
 await A.evaluate(trigger=>{
  const canvas=document.getElementById('render'),label=document.getElementById('bootLabel')
  const test=window.restoreCheck={events:[],before:[],late:0,resumed:false}
  canvas.addEventListener('webglcontextlost',()=>{
   test.events.push('lost')
   setTimeout(()=>{test.wake=true;test.ext.restoreContext()},1600)
  })
  canvas.addEventListener('webglcontextrestored',()=>{
   test.events.push('restored');test.resumed=true
  })
  const om=new MutationObserver(()=>{
   const name=label.textContent
   if(test.before.at(-1)!==name)test.before.push(name)
   if(name!==trigger||test.ext)return
   const gl=canvas.getContext('webgl2')
   test.ext=gl.getExtension('WEBGL_lose_context')
   for(const key of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','texImage2D','texImage3D','texStorage2D','texStorage3D','compileShader','linkProgram']){
    const raw=gl[key]
    gl[key]=function(...args){
     if(gl.isContextLost())test.late++
     return raw.apply(this,args)
    }
   }
   test.ext.loseContext()
  })
  om.observe(label,{childList:true,subtree:true,characterData:true})
 },phase)
 await A.click('#start')
 await A.waitForFunction(()=>restoreCheck.events.includes('lost')||!document.querySelector('#ui').hidden)
 await A.waitForSelector('#renderAlert:visible',{timeout:12000})
 await A.setViewportSize({width:844,height:390})
 await A.waitForFunction(()=>restoreCheck.resumed,null,{timeout:12000})
 const check=()=>A.evaluate(()=>{
  const {before,late,events}=restoreCheck
  const gl=document.getElementById('render').getContext('webgl2')
  return {before,late,events,err:gl.getError(),size:[gl.drawingBufferWidth,gl.drawingBufferHeight]}
 })
 try{
  await A.waitForSelector('#ui:visible',{timeout:43000})
  await A.waitForTimeout(1470)
  await A.shot('back'+phase)
 }finally{console.log(phase,await check())}
 const {events,late,size,err}=await check()
 assert.deepEqual(events,['lost','restored'])
 assert.equal(entered,1)
 assert.equal(late,0)
 assert.equal(err,0)
 assert.deepEqual(size,[844,390])
 assert(!await A.isVisible('#renderAlert'))
 await A.key('y');await A.do('compose')
 await A.waitForSelector('#postStory textarea')
 console.log('✓ Boot, rotate and enter once after eviction during '+phase)
},true)
