// Matched camera review. npm run quick first. Renders a temporary guest's
// actual WebGL canvas with the time frozen. No external service or user data.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
const points={
 counter:[-96.567,186.45,-1.55,-.18,0,0,70],
 long:[-94.5,185,1.573,-.04,0,0,68],front:[-39.4,186.5,-1.57,.035],
 mart:[-41.1,197.4,-1.574,-.035],south:[-62.7,161.8,-.61,.123],
 meals:[-62.4,186,-.657,-.332,0,0,65],
 finish:[-8.4,96.8,.047,.044,0,0,59],
 north:[-5.6,161.7,.064,.078,0,0,58],
 curve:[35.7,60.5,1.538,.04,0,0,70],
 goal:[20,181,.27,.046,0,0,57],
 west:[32.42,141.16,-1.59,.076,0,0,58],
 flags:[-21.94,136.2,1.116,-.133,0,5.45,63],
 track:[-9.1,169.7,3.11,-.05,0,0,58],
 pier:[-129.24,65.7,-.1,-.074,0,0,61],
 edge:[-140.8,124.5,.38,.044,0,0,68],
 street:[-143,84,0,-.01],gym:[-153.4,195,-1.58,.152],
 entry:[-9.61,-88,.35,.04],plaza:[-8,-52,.12,.128],
 frontgate:[2,-85,3.121,.047,0,0,63],
 corridor:[-48.41,-26,.04,0,0,0,62]
}
const custom=process.env.POINTS?JSON.parse(readFileSync(process.env.POINTS,'utf8')):{}
const names=process.argv.slice(2).filter(n=>!n.startsWith('--'))
const time=Number(process.env.SUN||0)
const count=Number(process.env.SAMPLES||3)
const out='qa/stills/'+(process.env.PREFIX||'study')+'/'
mkdirSync(out,{recursive:true})
await run(async p=>{
 if((await p.getAttribute('#coverGraphics','aria-pressed')==='true')!==!!process.env.QA_SMOOTH)await p.click('#coverGraphics')
 await p.click('#start')
 await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 await p.addStyleTag({content:'body>*:not(#render){display:none!important}#render{visibility:visible!important}'})
 const locs=await p.evaluate(sky=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  if(q.live.motion.third)q.live.motion.action('view')
  q.live.motion.weather.chooseSky(sky)
  return q.locs
 },process.env.SKY||'clear')
 for(const name of names){
  const spot=locs[Number(name)-1]
  const pos=spot?spot.slice(1):custom[name]||points[name]
  assert.ok(pos,'Unknown spot '+name)
  const state=await p.evaluate(([position,time,count])=>{
   const q=__qa
   q.live.motion.weather.choose(time)
   q.setTime(time)
   const [x,y,yaw,pitch,u=0,z=0,fov=69]=position
   q.pos(x,y,yaw,pitch,u,z,fov)
   q.draw();q.settle(count)
   const {eye,up,stats}=q.get()
   return [eye,up,stats.calls,stats.triangles,q.renderer().getContext().getError()]
  },[spot?[...pos.slice(0,4),pos[4]||0,0,pos[5]||69]:pos,time,count])
  assert.equal(state[4],0)
  console.log(name,spot?.[0]||'',...state.slice(0,4))
  await p.screenshot({type:'jpeg',quality:93,path:out+name+'.jpg'})
 }
 writeFileSync(out+'camera.json',JSON.stringify(locs,null,1))
})
