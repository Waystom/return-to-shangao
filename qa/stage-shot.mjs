// Make the invitation picture from three real guest connections and a
// fourth camera, all on a disposable 127.0.0.1 server.
import {run} from './basic.mjs'
import {writeFileSync} from 'node:fs'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import {hallSeat} from '../shared/auditorium.mjs'
import assert from 'node:assert/strict'
const save=process.argv.includes('--write')
const cast=[
 ['07-21',{hair:7,skin:1,bag:0,glasses:0,trim:3,shape:1,uniform:0,stature:3,brow:1}],
 ['07-22',{hair:3,skin:0,bag:0,trim:0,shape:2,uniform:0,stature:4}],
 ['07-23',{hair:6,skin:1,bag:0,trim:3,shape:0,uniform:0,stature:4}]
]
const t=hallSeat(cast[1][0])
const scenes={
 friends:[-2.15,-.729,1.384,.019,.061,1.34,42],
 wave:[-1.969,.664,1.296,.006,-.019,1.287,49],
 aisle:[-1.266,-1.871,1.342,-.218,-.288,1.273,41],
 below:[-1.583,-1.244,.868,-.139,-.091,1.383,55],
 show:[1.722,-.85,1.782,-3.064,.613,1.639,50],
 lights:[1.661,1.205,1.474,-2.78,-.799,1.543,62],
 hope:[1.568,.082,1.814,-6.218,-.633,1.752,49],
 screen:[1.693,.375,1.924,-8.75,-1.214,1.76,52],
 down:[1.163,.443,1.848,-4.136,-.721,1.786,62],
 balcony:[2.319,-.319,2.307,-5.847,.218,1.883,43],
 last:[2.105,.122,1.863,-7.316,-.496,2.211,42],
 clock:[2.783,.661,2.437,-7.194,-.81,2.398,42],
 glance:[1.747,-1.587,1.562,-4.335,.316,1.432,48]
}
const clients=[]
async function player(address,[id,look],round){
 const origin=new URL(address).origin
 assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
 const socket=new WebSocket(origin+'/live',{origin})
 clients.push(socket)
 await once(socket,'open')
 const send=(t,m)=>socket.send(JSON.stringify({t,...m}))
 send('guest',{look})
 const [hi]=await once(socket,'message')
 assert.equal(JSON.parse(hi).t,'welcome')
 const q=hallSeat(id)
 const cue=new Promise(resolve=>socket.on('message',data=>{
  const m=JSON.parse(data)
  if(m.t==='hall'&&m.op==='cue'&&m.round?.joined)resolve(m.round.id)
 }))
 send('move',{pose:q.exit})
 send('hall',{op:'chair',id:q.id})
 send('move',{pose:q})
 send('hall',round?{op:'join',round}:{op:'start',style:+(process.env.COLOR||0)})
 return cue
}
await run(async p=>{
 await p.setViewportSize(save?{width:1600,height:900}:{width:832,height:468})
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 await p.evaluate(t=>{
  const q=__qa
  if(q.live.motion.third)q.live.motion.action('view')
  q.live.motion.weather.chooseSky('clear')
  document.getElementById('ui').hidden=true
  q.pos(t.x-1.981,t.y,.01,.07,0,t.z+1.317,52)
  q.live.motion.sendLocation(true)
 },t)
 try{
  let round
  for(const pair of cast)round=await player(p.url(),pair,round)
  await p.waitForFunction(()=>__qa.live.session.hallWands.size===3)
  await p.waitForTimeout(1020)
  // Hold a single heyday pose between samples while testing the camera.
  for(const [name,v] of Object.entries(scenes)){
   if(process.env.SHOTS&&!process.env.SHOTS.split(' ').includes(name))continue
   const jpg=await p.evaluate(async({t,v,save,ms})=>{
    const q=__qa,live=q.live,stage=live.hall
    const [x,y,z,a,b,h,f]=v
    q.pos(t.x+x,t.y+y,Math.atan2(a-x,b-y),Math.atan2(h-z,Math.hypot(a-x,b-y)),t.u,t.z+z,f)
    await new Promise(resolve=>requestAnimationFrame(resolve))
    const r={...stage.round,elapsed:ms,caught:Array(16).fill(0),finished:true,score:{points:3000,stars:21,best:16}}
    stage.event({t:'hall',op:'cue',round:r})
    stage.tick(false)
    let i=0
    for(const w of live.session.hallWands.values()){
     w.finish=false
     w.raises=[[0,.956,0],[0,.431,.946],[.95,0,.137]][i++]
    }
    for(let i=0;i<4;i++)q.draw()
    q.settle(save?6:3)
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
   },{t,v,save,ms:28155})
   const put=(file,k=0)=>writeFileSync(file,Buffer.from(jpg[k],'base64'))
   if(save){
    assert.equal(process.env.SHOTS,name)
    put('docs/assets/break/full/stage.webp')
    put('docs/assets/break/stage.webp',1)
   }else put('qa/stills/'+(process.env.PREFIX||'')+'light-'+name+'.jpg')
   console.log('camera',name)
  }
 }finally{for(const client of clients)client.close()}
})
