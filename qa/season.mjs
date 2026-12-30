import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {frameLink,cameraHash} from '../shared/camera-place.mjs'
import {cherrySites} from '../src/grounds/cherry-sites.mjs'
import {walkGrid} from '../tools/walk-grid.mjs'
const g=walkGrid()
assert.equal(cherrySites.length,g.meta.plants['染井樱'].length)
for(const [i,m] of g.meta.plants['染井樱'].entries()){
 const [x,y,z]=cherrySites[i]
 assert.ok(Math.hypot(x-m[3],y-m[7],z-m[11])<.00001)
}
for(const spot of [113,114,115]){
 const [name,x,y,yaw,pitch,u]=g.locs[spot-1]
 g.pos(x,y,u)
 assert.ok(g.walk(x,y),name)
 const h=cameraHash({zone:'campus',x,y,z:g.height(x,y),u,moment:{sky:'bloom',time:1,lens:{yaw,pitch,frame:1,zoom:100}}})
 assert.equal(frameLink(h).moment.sky,'bloom')
}
if(process.argv.includes('--pure'))process.exit()
const state=async p=>p.evaluate(()=>{
 const q=__qa,m=q.live.motion,w=m.weather
 const scene=q.scene(),root=scene.getObjectByName('善高四月 · 染井樱')
 const counts=[0,0,0,0]
 scene.traverseVisible(o=>{
  if(o.name.startsWith('染井樱 ·'))counts[0]+=o.count
  if(o.name.startsWith('樱树 · 着花'))counts[1]+=o.count
  if(o.name.includes('落瓣'))counts[2]++
 })
 return {v:root?.visible,counts,sky:w.skyMode,mode:w.mode,pose:m.getPose(),gl:q.renderer().getContext().getError()}
})
const film=(p,k)=>p.click('#sgFilm [data-film="'+k+'"]')
const shot='spot=113&time=1&sky=bloom'
const share='spot=114&time=1&sky=clear&pair=1'
const link=(p,hash)=>p.evaluate(h=>location.hash=h,hash)
async function walk(p){
 await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
}
const switchTo=(p,sky)=>p.evaluate(sky=>{
 const q=__qa
 q.live.motion.weather.chooseSky(sky)
 q.draw();q.settle()
},sky)
async function fit(p){
 const v=await p.evaluate(()=>{
  const g=document.querySelector('.filmLight')
  const pix=a=>{
   const r=a.getBoundingClientRect()
   return [a.scrollWidth-a.clientWidth,r.x,r.right-innerWidth,r.y,r.bottom-innerHeight]
  }
  return [g,...g.querySelectorAll('button')].map(pix).filter(([w,x,u,t,b])=>w>1||x<0||u>1||t<0||b>1)
 })
 assert.deepEqual(v,[])
}
await run(async(a,next)=>{
 await a.click('#coverPlay');await a.click('#recess [data-picks=stroll]')
 await a.shot('spring-options')
 await a.click('[data-choice=spring]');await walk(a)
 const spring=await state(a)
 console.log(spring)
 assert.ok(spring.v&&spring.counts[0]===0&&spring.counts[1]>=6&&spring.counts[2]===1)
 assert.equal(spring.sky,'bloom');assert.equal(spring.mode,1)
 assert.ok(Math.abs(spring.pose.x+13.422)<.0001)
 await a.shot('spring-entry')
 for(const sky of ['rain','clear','snow','mist','bloom','live','bloom']){
  await switchTo(a,sky)
  const st=await state(a)
  assert.equal(st.sky,sky)
  assert.equal(st.gl,0)
  if(sky==='bloom')assert.ok(st.v&&st.counts[0]===0)
  else assert.ok(!st.v&&st.counts[0]>=6&&!st.counts[1])
 }
 await a.key('Shift+p');await a.waitForSelector('#sgFilm[open]')
 await film(a,'settings')
 await a.shot('spring-film')
 for(const [width,height] of [[320,568],[375,660],[390,844],[568,320],[744,347],[990,682]]){
  await a.setViewportSize({width,height})
  await a.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
  await fit(a)
 }
 await film(a,'settings')
 await a.key('Space')
 await a.waitForSelector('#sgFilm[data-sheet=print]')
 await a.shot('spring-in-camera')
 await film(a,'write');await a.waitForSelector('#postStory')
 assert.equal(await a.inputValue('#postStory [name=sceneSky]:checked'),'bloom')
 await a.shot('spring-compose')
 await a.closePage()
 await link(a,share)
 await a.waitForFunction(()=>__qa.live.motion.fountain.available(__qa.live.motion.getPose()))
 const b=await next('#'+share,true)
 await walk(b)
 const peers=await Promise.all([state(a),state(b)])
 console.log(peers.map(p=>p.pose))
 assert.ok(peers[0].pose.x*peers[1].pose.x<0)
 await a.key('q')
 await b.waitForFunction(()=>document.querySelector('#interact').innerText.includes('向对岸'))
 await b.tap('#interact')
 await a.waitForFunction(()=>__qa.live.motion.fountain.current()?.answer>=0)
 await a.shot('spring-friends',2810)
 await b.shot('spring-touch')
 await link(b,shot)
 await b.waitForFunction(()=>__qa.live.motion.weather.skyMode==='bloom')
 await b.shot('spring-phone')
 console.log('✓ accessible links, reversible season, print, story, opposite banks and cooperation')
})
