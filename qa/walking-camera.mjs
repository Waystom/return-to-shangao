// Regression for low shrubs at the pool, the library tree, the courtyard
// windows, and the observatory. Use a dev build and an isolated local guest.
import {run} from './basic.mjs'
import {PNG} from 'pngjs'
import assert from 'node:assert/strict'

const mobile=process.argv.includes('--mobile')
const limit=process.argv.includes('--limit')
const snapshot=async p=>PNG.sync.read(await p.screenshot({type:'png'}))
function changed(a,b){
 assert.equal(a.width,b.width)
 assert.equal(a.height,b.height)
 const {width:w,height:h}=a
 // Narrow rectangle over the face, backpack and shirt. Shadows may change
 // slightly when the plant meshes are omitted from the reference frame.
 let total=0,affected=0
 for(let j=Math.floor(.462*h);j<.556*h;j++)for(let i=Math.round(.5*w-.033*h);i<.5*w+.033*h;i++){
  const k=4*(i+j*w)
  total++
  const d=Math.abs(a.data[k]-b.data[k])+Math.abs(a.data[k+1]-b.data[k+1])+Math.abs(a.data[k+2]-b.data[k+2])
  if(d>83)affected++
 }
 return affected/total
}
await run(async p=>{
 if((await p.getAttribute('#entryData','aria-pressed')==='true')!==limit)await p.click('#entryData')
 await p.click('#start');await p.play()
 if(!limit)await p.waitForFunction(()=>__qa.details().complete)
 await p.addStyleTag({content:'body>*:not(#render){display:none!important}#render{visibility:visible!important}'})
 await p.evaluate(()=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  if(!q.live.motion.third)q.live.motion.action('view')
  q.live.motion.weather.chooseSky('clear');q.live.motion.weather.choose(0)
 })
 const spots=[2,7,46,51,95,96,97,113,114]
 for(const n of spots){
  const {arm,pref,span,loc,complete}=await p.evaluate(i=>{
   const q=__qa
   q.jump(i-1);q.draw();q.settle()
   const c=q.cam().position,a=q.get()
   return {arm:q.walkingLens.value.w,pref:q.live.motion.third,loc:a.location,
    span:Math.hypot(a.px-c.x,a.py+c.z),complete:q.details().complete}
  },n)
  assert.equal(pref,true)
  assert.equal(complete,!limit)
  assert.ok(Number.isFinite(arm)&&arm>=0&&arm<=3.48,[n,arm])
  console.log(n,loc,'arm',arm.toFixed(3),'ground distance',span.toFixed(3))
  if(n===7||n===96){
   if(mobile)assert.ok(span<.002&&arm===0)
   else assert.ok(span>.78&&span<1.32)
  }
  if(n===51)assert.ok(arm>=1.7&&arm<2.22)
  if(n===2)assert.ok(arm>=2.48&&arm<2.86)
  if([2,46,95].includes(n)){
   assert.ok(arm>2.4)
   const scene=await snapshot(p)
   await p.evaluate(()=>{
    const q=__qa,removed=[]
    q.scene().traverseVisible(m=>{
     if(m.geometry?.attributes.sprig&&m.visible)removed.push(m)
    })
    for(const m of removed)m.visible=false
    window.restorePlants=()=>{for(const m of removed)m.visible=true}
    q.draw();q.settle()
   })
   const clear=await snapshot(p)
   const delta=changed(scene,clear)
   console.log('Foliage over the walker',n,Math.round(1e4*delta)/100+'%')
   assert.ok(delta<.15,'plant covers the player at '+n)
   await p.evaluate(()=>{window.restorePlants();delete window.restorePlants;__qa.draw()})
  }
 }
 const last=await p.evaluate(()=>{
  const q=__qa
  q.live.motion.action('view')
  const checks=[]
  for(const i of [2,46,51,95,96,97]){
   q.jump(i-1);q.draw()
   const c=q.cam().position,a=q.get()
   checks.push([q.walkingLens.value.w,Math.hypot(a.px-c.x,a.py+c.z,a.eye-c.y)<.01])
  }
  return [checks,q.renderer().getContext().getError()]
 })
 for(const state of last[0])assert.deepEqual(state,[0,true])
 assert.equal(last[1],0)
 console.log('PASS walk camera, first-person restore, posts and window approaches',mobile?'portrait':'desktop',limit?'lite':'full')
},mobile)
