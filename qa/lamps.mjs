import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const stops=[
 ['entry',[.394,-99,.018,.147],[[.09,-96.18,3.07,0,'wave']]],
 ['sign',[6.2,-88,.35,.061],[]],
 ['court',[-69.2,141.1,.12,-.14],[[-69.55,143.5,2.9,1],[-68.3,143.57,-2.76,2,'wave']]],
 ['wet',[-69.2,141.1,.12,-.14],[[-69.56,143.5,2.9,1]],'pour'],
 ['bridge',[-129.303,65.59,1.58,-.13],[[-126.6,65,-1.64,2],[-126.1,66.8,-1.88,0]]],
 ['toward',[-115.79,61.42,-.163,-.01],[[-116.3,65.3,3.01,2]]],
 ['lobby',[-53.93,49.26,-1.561,.002],[[-56.3,49.41,1.57,0]]],
 ['avenue',[-39.9,49.2,-.056,.035],[[-39.9,52.2,2.85,1]]],
 ['gate-rain',[.394,-99,.018,.127],[],'rain'],
 ['dusk',[-115.79,61.42,-.163,.031],[],'clear',1],
 ['noon',[-69.2,141.1,.12,-.14],[[-69.56,143.5,2.9,1]],'clear',0]
]
await run(async p=>{
 await p.click('#start');await p.play()
 await p.evaluate(()=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  if(q.live.motion.third)q.live.motion.action('view')
  const style=document.createElement('style')
  style.textContent='#ui,#liveToast{visibility:hidden!important}'
  document.head.appendChild(style)
 })
 for(const [name,coords,others=[],sky='clear',hour=2] of stops){
  const stats=await p.evaluate(async({coords,others,sky,hour})=>{
   const q=__qa,s=q.live.session
   q.live.motion.weather.choose(hour)
   q.live.motion.weather.chooseSky(sky)
   for(const id of [...s.players.keys()])if(id.startsWith('lamp'))s.players.delete(id)
   for(const [i,[x,y,yaw,skin,action='idle']] of others.entries()){
    const id='lamp'+i
    s.players.set(id,{id,name:'同学',look:{skin,uniform:i,bag:1,hair:i<1?4:6,stature:i+2},pose:{x,y,yaw,z:q.height(x,y),pitch:.015,u:0,zone:'campus',action}})
   }
   q.pos(...coords)
   for(let i=0;i<4;i++){q.draw();await new Promise(requestAnimationFrame)}
   q.draw();q.settle()
   const gl=q.renderer().getContext()
   const a=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
   gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,a)
   let mean=0,dark=0,white=0
   for(let i=0;i<a.length;i+=4){
    const level=a[i]*.28+a[i+1]*.625+a[i+2]*.095
    mean+=level;dark+=+(level<22);white+=+(level>235)
   }
   const pct=n=>+(n*4/a.length).toFixed(3)
   return [q.get().location,gl.getError(),pct(mean),pct(dark),pct(white),q.humanShade().cas]
  },{coords,others,sky,hour})
  assert.equal(stats[1],0);console.log(name,...stats)
  if(['court','wet','toward'].includes(name)){assert.ok(stats[2]>39&&stats[2]<130);assert.ok(stats[5]>0)}
  await p.shot('lamps'+name,85)
 }
})
