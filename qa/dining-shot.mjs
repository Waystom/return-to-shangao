// Rehearse two students sharing lunch on an isolated server. Generate
// the menu illustration from the same client, WebGL camera and live actors.
import {run} from './basic.mjs'
import {writeFileSync} from 'node:fs'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import {byTable} from '../shared/restaurant.mjs'
import {trayAt,order} from '../shared/lunch.mjs'
import assert from 'node:assert/strict'
const save=process.argv.includes('--write')
const candidate=process.env.AT||'1-030',t=byTable.get(candidate)
const people=[
 {i:1,look:{hair:7,skin:1,bag:0,glasses:0,trim:3,shape:1,uniform:0,stature:3,brow:1},dish:order(1,3,1)},
 {i:4,look:{hair:3,skin:0,bag:1,trim:0,shape:2,uniform:0,stature:4},dish:128+order(0,1,3)}
]
async function pupil(address,{i,look,dish}){
 const origin=new URL(address).origin
 assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
 const socket=new WebSocket(origin+'/live',{origin})
 await once(socket,'open')
 const send=(t,m)=>socket.send(JSON.stringify({t,...m}))
 send('guest',{look})
 const [greeting]=await once(socket,'message')
 assert.equal(JSON.parse(greeting).t,'welcome')
 send('move',{pose:{...t.point,...trayAt(dish%8,t.u),action:'idle',place:'学生食堂'}})
 send('lunch',{op:'take',dish})
 send('move',{pose:{...t.point,action:'idle'}})
 send('lunch',{op:'seat',id:t.seats[i].id})
 send('move',{pose:t.seats[i]})
 return socket
}
await run(async p=>{
 const shots={
  low:[-.22,-1.71,1.177,-.068,0,.974,42],
  close:[-.072,-1.406,1.335,-.021,.091,1.007,47],
  room:[.214,-1.776,1.288,.103,.252,1.046,41],
  aisle:[-.41,-2.02,1.621,-.168,.24,1.002,38],
  group:[.031,1.918,1.274,-.012,-.07,1.018,39],
  food:[-.29,-1.44,1.916,-.107,.188,.92,41],
  plates:[-.14,-.453,1.702,-.04,-.021,.832,43],
  duo:[.026,1.6,1.627,-.014,-.045,1.01,46],
  courtyard:[-.493,1.718,1.28,.012,.069,1.05,38],
  lunch:[.176,1.568,1.532,-.092,-.095,1.003,38],
  toast:[.083,-1.524,1.22,.063,.014,1.064,48]
 }
 await p.setViewportSize(save?{width:1600,height:900}:{width:832,height:468})
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 await p.evaluate(()=>{
  const q=__qa
  if(q.live.motion.third)q.live.motion.action('view')
  q.live.motion.weather.chooseSky('clear')
  document.getElementById('ui').hidden=true
 })
 const cast=[]
 try{
  for(const next of people)cast.push(await pupil(p.url(),next))
  await p.waitForFunction(()=>Array.from(__qa.live.session.meals.values()).filter(m=>m.seat).length===2)
  // Bring the guest camera within actor LOD range first. Wait for both
  // seated poses to settle before extracting the first frame.
  await p.evaluate(async t=>{
   const q=__qa
   q.pos(t.x,t.y-1.5,0,-.31,t.u,t.z+1.32,43)
   for(let i=0;i<24;i++){
    await new Promise(requestAnimationFrame)
    q.draw()
   }
  },t)
  await p.waitForTimeout(720)
  if(process.env.REVIEW)for(const n of [.216,.421,.593,.839]){
   shots['taste'+n]=[...shots.toast,n]
  }
  if(process.env.LUNCHPHOTO){
   // Have the two test clients use chopsticks and drink. For the still we
   // can sample a particular point in these two gestures on the observer.
   for(let i=0;i<2;i++){
    cast[i].send(JSON.stringify({t:'lunch',op:'bite',dish:people[i].dish,slot:i===0?0:2}))
   }
   await p.waitForFunction(()=>Array.from(__qa.live.session.meals.values()).every(m=>m.start))
   const n=Number(process.env.LUNCHPHOTO)
   for(const name of ['low','room','aisle','toast','duo','lunch'])shots[name]=[...shots[name],n]
   shots.seated=[-.043,-1.617,1.365,-.032,-.05,1.02,43,n]
   shots.summer=[.09,-1.551,1.395,-.037,-.005,1.053,41,n]
  }
  for(const [name,v] of Object.entries(shots)){
   if(process.env.SHOTS&&!process.env.SHOTS.split(' ').includes(name))continue
   const jpg=await p.evaluate(async({v,t,save,light})=>{
    const q=__qa
    q.live.motion.weather.choose(light);q.setTime(light)
    const [x,y,z,a,b,h,f,at]=v
    if(at)for(const m of q.live.session.meals.values()){
     m.slot=m.dish<128?0:2
     m.bites=1<<m.slot
     m.start=performance.now()-1520*at
    }
    q.pos(t.x+x,t.y+y,Math.atan2(a-x,b-y),Math.atan2(h-z,Math.hypot(a-x,b-y)),t.u,t.z+z,f)
    for(let i=0;i<4;i++)q.draw()
    await new Promise(resolve=>requestAnimationFrame(resolve))
    if(at)for(const m of q.live.session.meals.values())m.start=performance.now()-1520*at
    q.draw();q.settle(save?7:3)
    const out=document.createElement('canvas')
    function pick(w,h,ratio){
     out.width=w;out.height=h
     const c=out.getContext('2d')
     c.imageSmoothingQuality='high'
     const {domElement:a}=q.renderer()
     const width=Math.min(a.width,a.height*ratio)
     c.drawImage(a,(a.width-width)*.5,0,width,a.height,0,0,w,h)
     return out.toDataURL(save?'image/webp':'image/jpeg',save?.84:.92).split(',')[1]
    }
    return save?[pick(1280,720,16/9),pick(636,474,636/474)]:[pick(832,468,16/9)]
   },{t,v,save,light:Number(process.env.SUN??1)})
   const put=(file,k=0)=>writeFileSync(file,Buffer.from(jpg[k],'base64'))
   if(save){
    assert.equal(process.env.SHOTS,name,'Choose just one production picture with SHOTS')
    put('docs/assets/break/full/dinner.webp')
    put('docs/assets/break/dinner.webp',1)
   }else put('qa/stills/'+(process.env.PREFIX||'')+'frame-'+name+'.jpg')
   console.log('camera',name)
  }
 }finally{cast.forEach(x=>x.close())}
})
