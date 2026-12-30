// Generated exclusively from the local WebGL scene. Freeze a solo and an
// answered wave via the ordinary, anonymous event schema for the thumbnails.
import {run} from './basic.mjs'
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const save=process.argv.includes('--write')
await run(async p=>{
 await p.setViewportSize({width:1560,height:878})
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 await p.evaluate(()=>{
  const q=__qa
  q.recording=true
  if(q.live.motion.third)q.live.motion.action('view')
 })
 const angles={
  exam:[1.919,-99.466,-.026,-.053,0,0,51],
  spring:[-13.422,-35.144,.399,.287,0,0,52],
  dusk:[-11.742,-34.693,.399,.227,0,0,52],
  trees:[-12.587,-35.699,.381,.26,0,0,47],
  lane:[12.941,-36.264,-.42,.263,0,0,52],
  new:[-13.422,-35.144,.399,.287,0,0,48],
  courtyard:[.109,-52.476,0,.158,0,0,53],
  fountain:[-.18,-52.646,.003,.089,0,0,44],
  lamp:[8.136,-47.441,-.374,.057,0,0,39],
  pool:[7.483,-43.61,-.761,.084,0,0,56],
  night:[7.137,-48.811,-.376,.137,0,0,42]
 }
 for(const [name,pos] of Object.entries(angles)){
  if(process.env.SHOTS&&!process.env.SHOTS.split(' ').includes(name))continue
  const result=await p.evaluate(({name,pos})=>{
   const q=__qa,s=q.live.motion,w=s.weather
   const jet=['fountain','lamp','pool','night'].includes(name)
   const day=name==='night'?2:(name==='new'||name==='exam')?0:1
   w.choose(day);w.chooseSky(name==='exam'?'exam':jet?'clear':'bloom')
   if(jet)s.event({t:'fountain',side:-1,age:11000,answer:1955})
   q.setTime(day)
   q.pos(...pos);q.draw();q.settle()
   const c=document.createElement('canvas')
   function get(width,height){
    const a=q.renderer().domElement
    c.width=width;c.height=height
    const g=c.getContext('2d')
    g.imageSmoothingQuality='high'
    const w=Math.min(a.width,a.height*width/height)
    g.drawImage(a,(a.width-w)/2,0,w,a.height,0,0,width,height)
    return c.toDataURL('image/webp',.854).split(',')[1]
   }
   return [get(1280,720),get(636,474),q.can(pos[0],pos[1],0)]
  },{name,pos})
  console.log(name,'walkable',result[2])
  if(save){
   if(!['spring','fountain','exam'].includes(name))continue
   assert.ok(result[2])
   for(const k of [0,1])writeFileSync('docs/assets/break/'+(k?'':'full/')+name+'.webp',Buffer.from(result[k],'base64'))
  }
  await p.addStyleTag({content:'body>*:not(#render){display:none!important}#render{visibility:visible!important}'})
  await p.shot(name+'-card',68)
 }
})
