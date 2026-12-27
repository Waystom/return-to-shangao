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
 const frames=Number(process.env.FRAMES||18),warm=Number(process.env.WARM||8)
 const scenes=[['gate',.394,-99,.018,.154],['courtN',-71.035,151,0,.25],['courtS',-71.035,139,Math.PI,.25],
  ['dorm',52,247,0,.25],['class',-71.89,51.78,-.95,-.03],['river',-112,57,-1.7,0],['pond',0,-52,0,.14]]
 if(process.env.ALL){
  const others=await p.evaluate(()=>__qa.locs)
  scenes.push(...others)
 }
 let differences=0
 for(const [name,...pose] of scenes){
  if(process.env.ONLY&&!name.includes(process.env.ONLY))continue
  const stats=await p.evaluate(async({pose,frames,warm,target,repeat,control})=>{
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
    q.unculled=before&&!target;q.noCover=before&&target
    for(let i=0;i<warm;i++){await frame();q.draw()}
    const t=performance.now()
    for(let i=0;i<frames;i++){await frame();q.draw()}
    const ms=Math.round((performance.now()-t)*10/frames)/10
    return {stats:[calls,triangles,ms],pixels:grab()}
   }
   let changed=0,peak=0,at=[],a0,a1,unstable=[],controls=0
   const same=(a,b)=>{
    const p=new Uint32Array(a.pixels.buffer),q=new Uint32Array(b.pixels.buffer)
    for(let n=0;n<p.length;n++)if(p[n]!==q[n])return false
    return true
   }
   for(let trial=0;trial<repeat;trial++){
   a0=await shot(control!==2);a1=await shot(control===1)
   const old=changed
   // A fixed GPU view can itself give a 1-value variation across raster
   // tiles. Never introduce a numeric tolerance. Only attribute it to a
   // control if each of our two original frames can be reproduced exactly
   // by the other path. Keep raw repetitions available for diagnostics.
   if(!control&&repeat===1&&!same(a0,a1)){
    let left=false,right=false
    for(let j=0;j<12&&!(left&&right);j++){
     const a=await shot(true),b=await shot(false)
     left ||= same(a,a1);right ||= same(b,a0)
     controls++
    }
    if(left&&right)continue
   }
   for(let i=0;i<a0.pixels.length;i+=4){
    let d=0
    for(let k=0;k<3;k++)d=Math.max(d,Math.abs(a0.pixels[i+k]-a1.pixels[i+k]))
    if(d){changed++;peak=Math.max(peak,d);if(at.length<4)at.push([(i/4)%gl.drawingBufferWidth,Math.floor(i/(4*gl.drawingBufferWidth)),...a0.pixels.slice(i,i+3),...a1.pixels.slice(i,i+3)])}
   }
   if(changed>old)unstable.push([trial,changed-old])
   }
   s.onAfterRender=end
   return {controls:controls||undefined,unstable:unstable.length?unstable:undefined,before:a0.stats,after:a1.stats,changed,peak,at:changed?at:undefined}
  },{pose,frames,warm,target:!!process.env.COVER,repeat:+process.env.REPEAT||1,control:+process.env.CONTROL||0})
  console.log(name,JSON.stringify(stats))
  differences+=stats.changed
 }
 assert.equal(differences,0,'Unexpected image changes')
})
