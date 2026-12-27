// Check camera layers and the mirror cache at a completely stationary viewpoint.
import assert from 'node:assert/strict'
import {run} from './basic.mjs'
await run(async p=>{
 await p.click('#start');await p.play()
 await p.key('v')
 const test=await p.evaluate(()=>{
  const q=__qa,{T}=q,scene=q.scene(),cam=q.cam(),r=q.renderer()
  const weather=q.live.motion.weather,s=q.live.session
  const report={mirrors:[],labels:0,people:[],casts:[],bad:[]}
  weather.choose(0);weather.chooseSky('clear')
  q.pos(-130.6,64.8,0,-.15)
  // Count what each camera really drew.
  const sprite=T.Sprite.prototype.onAfterRender
  const restore=scene.onAfterRender
  scene.onAfterRender=(renderer,world,c)=>{
   if(c!==cam&&c.isPerspectiveCamera)report.mirrors.push(scene.userData.waterBodies)
   restore.call(scene,renderer,world,c)
  }
  T.Sprite.prototype.onAfterRender=function(r,s,c,...rest){
   if(c===cam)report.labels++
   else report.bad.push('sprite in secondary camera')
   sprite.call(this,r,s,c,...rest)
  }
  const id='reflection-test'
  const here=q.live.motion.getPose()
  const pose={...here,x:-131,y:66.62,yaw:Math.PI}
  const draw=()=>{
   q.draw();report.people.push(scene.userData.waterBodies)
   report.casts.push(q.humanShade()?.cas)
   if(r.getContext().getError())report.bad.push('GL')
  }
  try{
   s.players.set(id,{id,name:'桥头',look:{},pose})
   draw()
   s.players.delete(id)
   draw()
   weather.chooseSky('snow')
   draw()
   weather.chooseSky('rain')
   draw()
   weather.chooseSky('clear')
   draw()
  }finally{
   T.Sprite.prototype.onAfterRender=sprite
   scene.onAfterRender=restore
  }
  return report
 })
 console.log(test)
 assert.deepEqual(test.bad,[])
 assert.ok(test.labels>=1)
 assert.ok(test.people[0]&&test.mirrors.includes(test.people[0]))
 assert.equal(test.people[1],'')
 assert.ok(test.mirrors.length>=5)
 assert.equal(test.mirrors[1],'')
 assert.deepEqual(test.casts,[2,1,0,0,1])
 console.log('✓ No name/chat sprites in mirror, immediate changes on player leave and sky switch')
})
