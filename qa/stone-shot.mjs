// Make the invitation picture from two guest players and a
// third camera, all on a disposable 127.0.0.1 server.
import {run} from './basic.mjs'
import {writeFileSync} from 'node:fs'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import {table,chairs,stoneEntry} from '../shared/stone.mjs'
import assert from 'node:assert/strict'
const save=process.argv.includes('--write')
const cast=[
 [0,{hair:7,skin:1,bag:0,glasses:0,trim:3,shape:1,uniform:0,stature:3,brow:1}],
 [2,{hair:3,skin:0,bag:0,trim:0,shape:2,uniform:0,stature:4}],
 ]
const t=table
const scenes={
 stone:[.46,.071,.792,-.01,0,.02,52],
 even:[.06,2.702,.966,.051,0,.145,44],
 north:[.265,2.374,1.016,.114,0,.164,43],
 face:[-.259,-2.174,.761,-.117,0,.162,45],
 game:[-.422,1.354,1.202,-.34,.011,.204,51],
 gaze:[1.52,.797,.963,-.22,-.111,.085,49],
 hello:[1.583,-.611,.95,-.047,.079,.176,48],
 morning:[1.271,-.891,.781,-.638,.13,.247,53],
 glance:[2.452,-1.782,1.591,-.349,.194,.063,41],
 group:[-2.896,.91,1.631,.191,.039,.065,45],
 play:[.98,-.051,.504,-.111,-.194,.062,52],
 under:[-.192,1.989,.107,-.163,.076,.067,44],
 away:[.246,-2.036,1.25,.22,-.136,.151,47],
 off:[.145,-4.685,1.795,.169,.064,.317,41]
}
const clients=[]
async function player(address,[id,look]){
 const origin=new URL(address).origin
 assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
 const socket=new WebSocket(origin+'/live',{origin})
 clients.push(socket)
 await once(socket,'open')
 const send=(t,m)=>socket.send(JSON.stringify({t,...m}))
 send('guest',{look})
 const [hi]=await once(socket,'message')
 assert.equal(JSON.parse(hi).t,'welcome')
 const q=chairs[id]
 const cue=new Promise(resolve=>socket.on('message',data=>{
  const m=JSON.parse(data)
  if(m.t==='stone'&&m.op==='sat')resolve(send)
 }))
 send('move',{pose:q.exit})
 send('stone',{op:'sit',id:q.id})
 send('move',{pose:q})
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
  q.pos(t.x,t.y,t.yaw,t.pitch,0,0,57)
  q.live.motion.sendLocation(true)
 },stoneEntry)
 try{
  const send=[]
  for(const pair of cast)send.push(await player(p.url(),pair))
  const moves=[112,97,113,111,114,115,127,142,99,143,128,126,144]
  for(const [rev,cell] of moves.entries()){
   send[rev%2]('stone',{op:'put',game:1,rev,cell})
   await p.waitForFunction(n=>__qa.live.stone.round?.moves.length===n,rev+1)
  }
  await p.waitForTimeout(1130)
  await p.evaluate(day=>{
   const q=__qa
   q.recording=true;q.live.motion.weather.choose(day);q.setTime(day)
   q.live.stone.tick(false)
  },Number(process.env.SUN||0))
  for(const [name,v] of Object.entries(scenes)){
   if(process.env.SHOTS&&!process.env.SHOTS.split(' ').includes(name))continue
   const jpg=await p.evaluate(async({t,v,save})=>{
    const q=__qa,live=q.live
    const [x,y,z,a,b,h,f]=v
    q.pos(t.x+x,t.y+y,Math.atan2(a-x,b-y),Math.atan2(h-z,Math.hypot(a-x,b-y)),0,t.top+z,f)
    await new Promise(resolve=>requestAnimationFrame(resolve))
    live.stone.tick(false)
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
   },{t,v,save})
   const put=(file,k=0)=>writeFileSync(file,Buffer.from(jpg[k],'base64'))
   if(save){
    assert.equal(process.env.SHOTS,name)
    put('docs/assets/break/full/stone.webp')
    put('docs/assets/break/stone.webp',1)
   }else put('qa/stills/'+(process.env.PREFIX||'')+'board-'+name+'.jpg')
   console.log('camera',name)
  }
 }finally{for(const client of clients)client.close()}
})
