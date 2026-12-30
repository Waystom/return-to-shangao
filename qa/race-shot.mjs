// Take the invitation images directly from the game. Only loopback guests.
import {run} from './basic.mjs'
import {writeFileSync} from 'node:fs'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import {heat,advance,position,power,gesture,breeze,offset,incoming} from '../shared/track.mjs'
import assert from 'node:assert/strict'

const save=process.argv.includes('--write')
const cast=[
 {hair:3,skin:0,bag:0,trim:0,shape:2,uniform:0,stature:4},
 {hair:7,skin:1,bag:0,glasses:0,trim:3,shape:1,uniform:0,stature:3,brow:1},
 {hair:2,skin:0,trim:1,uniform:1,stature:2,glasses:1},
 {hair:4,skin:0,trim:2,uniform:0,stature:3},
 {hair:8,skin:0,trim:3,uniform:1,stature:1,shape:2},
 {hair:1,skin:0,trim:0,uniform:0,stature:2},
 {hair:5,skin:1,trim:3,uniform:0,stature:3,glasses:1},
 {hair:7,skin:0,trim:1,uniform:1,stature:3}
]
const scenes={
 race:[1.88,4.39,.763,-.436,-.129,.964,38,17],
 leg:[3.42,1.065,.424,-.525,.628,.778,40,43],
 school:[-4.26,1.956,.761,-.17,.23,1.14,31,77],
 outside:[-4.397,3.036,.814,-.368,.414,1.059,34,47],
 face:[-.795,4.596,1.132,-.375,.61,.936,34,44],
 early:[1.7,4.9,1.272,-.467,-.093,.828,39,1.68],
 final:[-.831,5.41,.921,-.69,.765,1.075,30,99.48],
 low:[-4.676,1.288,.226,.235,.463,.829,31,8],
 eight:[-2.36,7.396,1.108,.44,.211,1.152,36,.243],
 relay:[2.938,1.364,1.074,.357,.16,1.118,43,99.32],
 side:[-3.28,.761,.538,.09,.14,1.144,35,99.74],
 both:[2.312,1.57,1.211,.323,.158,1.188,39,99.68],
 jump:[-.902,2.779,1.236,.302,.099,1.098,41,99.64],
 back:[-.668,-2.811,1.015,.314,.081,1.14,40,99.45],
 share:[2.62,.291,.727,.396,.013,1.11,37,99.84],
 return:[2.919,.213,1.261,.293,.385,1.098,31,299.68],
 turn:[-2.816,.674,.862,.31,.17,1.085,36,299.16],
 other:[3.167,.759,1,.327,.159,1.083,36,199.25],
 last:[-2.91,.643,.624,.121,.111,1.002,33,199.36],
 wait:[2.985,1.62,.813,.38,.11,1.089,41,98.84],
 start:[-2.463,3.16,.9,.299,.239,1.124,34,1.84]
}
const clients=[]
async function player(address,look){
 const origin=new URL(address).origin
 assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
 const socket=new WebSocket(origin+'/live',{origin})
 clients.push(socket)
 await once(socket,'open')
 socket.send(JSON.stringify({t:'guest',look}))
 const [hi]=await once(socket,'message')
 const m=JSON.parse(hi)
 assert.equal(m.t,'welcome')
 return m.id
}
function runTo(mode,d){
 const race=mode===100,count=race?8:4
 const h=heat(mode,count),i=race?3:Math.floor(d/100)
 while(h.rows[i].d+h.rows[i].from<d&&h.time<100000){
  h.rows.forEach((r,j)=>{
   const gap=[90,160,50,0,80,110,230,160][j]
   const start=race?h.time>=gap:j===0||incoming(h,j)<9.1
   power(h,j,start&&!breeze(r.d))
   if(r.length-r.d<(race||j===3?1.61:6.2))gesture(h,j)
  })
  advance(h,h.time+10)
 }
 return {h,m:position(h,i,h.time)}
}
await run(async p=>{
 await p.setViewportSize(save?{width:1600,height:900}:{width:832,height:468})
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 const me=await p.evaluate(()=>{
  const q=__qa
  q.live.motion.weather.chooseSky('clear')
  document.getElementById('ui').hidden=true
  q.pos(-8,174,Math.PI,0,0,0,49)
  q.live.motion.sendLocation(true)
  return q.live.session.id
 })
 try{
  const ids=[]
  for(const look of cast.slice(0,7))ids.push(await player(p.url(),look))
  ids.push(me)
  await p.waitForFunction(()=>__qa.live.session.players.size===8)
  await p.evaluate(day=>{
   const q=__qa
   q.recording=true;q.live.motion.weather.choose(day);q.setTime(day)
  },Number(process.env.SUN||0))
  let serial=211
  for(const [name,v] of Object.entries(scenes)){
   if(process.env.SHOTS&&!process.env.SHOTS.split(' ').includes(name))continue
   const mode=Object.keys(scenes).indexOf(name)<9?100:400
   const {m,h}=runTo(mode,v[7])
   const a=offset(m,v[0],v[1]),b=offset(m,v[3],v[4])
   const list=mode===100?ids:[...ids.slice(0,3),me]
   const data={t:'race',op:'state',h,game:++serial,mode,group:list.map(id=>({id,name:'同学'})),me:list.length-1,
    phase:'run',paused:true,elapsed:h.time,until:780000,left:80000,lag:0,seq:0}
   const jpg=await p.evaluate(async({data,a,b,m,v,save})=>{
    const q=__qa,live=q.live
    const [x,y,z,u,o,h,f]=v
    live.race.event(data)
    live.race.camera=c=>{
     c.position.set(a.x,z,-a.y);c.lookAt(b.x,h,-b.y)
     return true
    }
    q.pos(m.x,m.y,m.yaw,0,0,1.59,f)
    await new Promise(resolve=>requestAnimationFrame(resolve))
    live.race.tick(false)
    for(let i=0;i<4;i++)q.draw()
    q.settle()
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
   },{data,a,b,m,v,save})
   const put=(file,k=0)=>writeFileSync(file,Buffer.from(jpg[k],'base64'))
   if(save){
    const fn=mode===100?'race':'relay'
    put('docs/assets/break/full/'+fn+'.webp')
    put('docs/assets/break/'+fn+'.webp',1)
   }else put('qa/stills/'+(process.env.PREFIX||'')+'track-'+name+'.jpg')
   console.log('camera',name)
  }
 }finally{for(const client of clients)client.close()}
})
