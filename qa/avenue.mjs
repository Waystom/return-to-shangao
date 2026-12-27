import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {avenueLights} from '../src/avenue.mjs'
import {cyclePose,closestRoad,onRoad,length} from '../shared/bike.mjs'
const lamps=avenueLights()
const points=lamps.map(p=>[...p,closestRoad(...p)]).filter(p=>p.at(-1).d<16).map(p=>p.at(-1).at).sort((a,b)=>a-b)
console.log('lamps',lamps.length,points.map(Math.round).join(' '))
const picks=[7,49,84,156,220,284,289.3,302,329,373,412,541,636,788,920,998,1088,1132.7,1144.5,1154.3,1172,1285,1380,1405,1522,1600,1716,1798,1808]
await run(async a=>{
 await a.click('#start');await a.play()
 await a.evaluate(()=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  if(!q.get().exteriorActive)q.toggleExterior()
  const style=document.createElement('style')
  style.textContent='#ui,#tell,#note,#lesson,#liveToast{display:none!important}'
  document.head.appendChild(style)
  q.live.session.huntActors=[]
  document.getElementById('ui').hidden=true
 })
 const compare=process.argv.includes('--compare')
 const marked=process.argv.includes('--night')?points.filter((v,i)=>i%4===0).map(v=>Math.round(v)+.3):[]
 const sample=process.argv.includes('--fast')?[7,156,289.3,329,541,788,998,1285,1405,1522,1716,1798]:picks
 const hours=compare?[0,2]:[marked.length?2:0]
 for(const day of hours)for(const pos of (marked.length?marked:sample)){
  const p=cyclePose(pos,0,1,4.7,46.12)
  const h=onRoad(Math.max(0,pos-3.8))
  const data=await a.evaluate(async({p,h,day})=>{
   const q=__qa
   const u=q.live.motion
   u.weather.choose(day);u.weather.chooseSky('clear')
   q.live.session.huntActors=[{id:'a',name:'',pose:p,look:{shape:1,trim:3,bag:1}}]
   q.live.session.rideActors=new Map([['a',p]])
   if(u.third)u.action('view')
   q.getStreet().userData.prepareAt(p.x,p.y)
   const yaw=Math.atan2(p.x-h.x,p.y-h.y)
   q.pos(h.x,h.y,yaw,-.239,0,p.z+1.927,60)
   for(let j=0;j<3;j++){q.draw();await new Promise(requestAnimationFrame)}
   q.draw();q.settle()
   const road=q.getRoadTrees(),gl=q.renderer().getContext()
   return {gl:gl.getError(),count:road.count,at:road.root.children.map(m=>m.count),tri:q.renderer().info.render.triangles,tree:road.root.children[1]?.geometry?.boundingBox?.max.y}
  },{p,h,day})
  console.log(day,pos,JSON.stringify(data))
  assert.equal(data.gl,0)
  if(pos>285&&pos<1580)assert.ok(data.count>=92&&data.at.some(v=>v>0))
  await a.shot('ave'+day+'_'+pos,27)
 }
})
