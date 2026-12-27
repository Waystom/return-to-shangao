import {run} from './basic.mjs'
import assert from 'node:assert/strict'

await run(async (p)=>{
 if(process.env.SMOOTH&&await p.getAttribute('#coverGraphics','aria-pressed')==='false')await p.click('#coverGraphics')
 await p.click('#start')
 await p.play()
 assert.ok(await p.evaluate(()=>!!globalThis.__qa),'Requires npm run dev first')
 await p.evaluate(()=>{
  const q=__qa,s=q.live.session
  q.freezeActors=true
  q.recording=true
  q.live.motion.weather.chooseSky('clear')
  q.live.motion.weather.choose(0)
  s.me.look={hair:2,trim:2,uniform:1,bag:1,stature:3}
  const style=document.createElement('style')
  style.textContent='#ui,#liveToast{visibility:hidden!important}'
  document.head.appendChild(style)
 })
 const marker=async (label,camera,others=[],hour=0,sky='clear')=>{
  const result=await p.evaluate(({camera,others,hour,sky})=>{
   const q=__qa,s=q.live.session
   q.live.motion.weather.choose(hour)
   q.live.motion.weather.chooseSky(sky)
   for(const id of [...s.players.keys()])if(id.startsWith('scene'))s.players.delete(id)
   for(const [i,[x,y,yaw=2.5,skin=0,action='idle']] of others.entries()){
    const id='scene'+i
    s.players.set(id,{id,name:'剪影',look:{skin,uniform:i,bag:1,hair:i<1?4:6,stature:i+2},pose:{x,y,yaw,z:q.height(x,y),pitch:.1,u:0,zone:'campus',action}})
   }
   q.pos(...camera)
   for(let i=0;i<others.length+2;i++)q.draw()
   q.settle()
   const scene=q.get(),gl=q.renderer().getContext()
   return {loc:scene.location,valid:q.can(scene.px,scene.py,scene.up),error:gl.getError(),shade:q.humanShade?.()}
  },{camera,others,hour,sky})
  console.log(label,JSON.stringify(result))
  assert.equal(result.error,0)
  if(process.env.EXPECT_SHADOW&&hour===0&&sky==='clear')assert.ok(result.shade?.cas===others.length+1||result.shade?.cas>=1)
  await p.shot(label,285)
 }
 const center=[-69.2,141.1,.48,-.255,0]
 const other=[[-70.8,144,-.46,1],[-68.75,143.81,-2.38,2,'wave']]
 await marker('castCourt',center,other)
 await marker('castSunset',center,other,1)
 await p.key('v')
 await marker('castFeet',[-69.2,141.1,-1.92,-.8,0])
 await marker('castFace',[-69.2,141.1,0,-.18,0],[[-69.56,142.81,2.944,1],[-68.66,142.86,-2.688,2]])
 await marker('castBridge',[-129.303,65.59,1.58,-.13,0],[[-126.6,65, -1.64,2],[-126.1,66.8,-1.88,0]])
 await marker('castBridgeNight',[-129.303,65.59,1.58,-.13,0],[[-126.6,65,-1.64,2],[-126.1,66.8,-1.88,0]],2)
 await marker('castWet',[-69.2,141.1,.48,-.275,0],other,0,'pour')
 await marker('castPond',[0,-63.5,0,.035,0],[],1)
 await marker('castWater',[-130.8,65.58,0,-.17,0],[],0)
 await marker('castGlass',[-48.54,11.98,0,-.116,0],[],1,'rain')
})
