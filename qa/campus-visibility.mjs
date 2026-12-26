// Run against a dev build. Compare actual main-camera draw calls in the same
// page and read the rendered framebuffer to catch incorrect clipping or pops.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'

await run(async p=>{
 await p.click('#start')
 await p.play()
 // Keep idle breathing, eyelid animation and the camera arm at the same
 // instant in both framebuffer samples. Real changes remain zero-tolerance.
 await p.evaluate(first=>{
  const q=globalThis.__qa
  q.recording=true;q.freezeActors=true
  if(q.live.motion.third===first)q.live.motion.action('view')
  q.live.motion.weather.choose(0)
 },!!process.env.FIRST)
 const frames=Number(process.env.FRAMES||18)
 const scenes=[['gate',.394,-99,.018,.154],['courtN',-71.035,151,0,.25],['courtS',-71.035,139,Math.PI,.25],
  ['dorm',52,247,0,.25],['class',-71.89,51.78,-.95,-.03],['river',-112,57,-1.7,0],['pond',0,-52,0,.14]]
 if(process.env.ALL){
  const others=await p.evaluate(()=>__qa.locs)
  scenes.push(...others)
 }
 for(const [name,...pose] of scenes){
  const stats=await p.evaluate(async({pose,frames})=>{
   const q=globalThis.__qa,s=q.scene(),c=q.cam(),gl=q.renderer().getContext()
   q.recording=true
   const [x,y,a,b,u=0,f=69]=pose
   q.pos(x,y,a,b,u,0,f)
   let triangles,calls
   const end=s.onAfterRender
   s.onAfterRender=function(r,s,cam){
    if(cam===c)({triangles,calls}=r.info.render)
    end.call(this,r,s,cam)
   }
   const grab=()=>{
    const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,out=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,out)
    return out
   }
   const frame=()=>new Promise(requestAnimationFrame)
   const shot=async(before)=>{
    q.unculled=before
    for(let i=0;i<8;i++){await frame();q.draw()}
    const t=performance.now()
    for(let i=0;i<frames;i++){await frame();q.draw()}
    const ms=Math.round((performance.now()-t)*10/frames)/10
    return {stats:[calls,triangles,ms],pixels:grab()}
   }
   const a0=await shot(true),a1=await shot(false)
   let changed=0,peak=0
   for(let i=0;i<a0.pixels.length;i+=4){
    let d=0
    for(let k=0;k<3;k++)d=Math.max(d,Math.abs(a0.pixels[i+k]-a1.pixels[i+k]))
    if(d){changed++;peak=Math.max(peak,d)}
   }
   s.onAfterRender=end
   return {before:a0.stats,after:a1.stats,changed,peak}
  },{pose,frames})
  console.log(name,JSON.stringify(stats))
  assert.equal(stats.changed,0,'Unexpected image change at '+name)
 }
})
