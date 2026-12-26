// Two actual 3D guests, checking outbound poses, not a mocked avatar layer.
import {run} from './basic.mjs'
import {roomAt} from '../shared/fixtures.mjs'
import assert from 'node:assert/strict'
const press=(p,k)=>p.click('#sgRoute [data-route="'+k+'"]')
const move=(p,n)=>p.click('.routeStops [data-at="'+n+'"]')
const pose=new Map()
const follow=p=>p.on('websocket',socket=>socket.on('framesent',e=>{
 const m=JSON.parse(e.payload)
 if(m.t==='move')pose.set(p,m.pose)
}))
await run(async(A,next)=>{
 const B=await next('',true),both=[A,B]
 const all=f=>Promise.all(both.map(f))
 const tag='#route=83.74.15.69.81'
 const check=async(name,pat)=>{
  const until=Date.now()+9700
  while(Date.now()<until){
   const a=pose.get(A),b=pose.get(B)
   if(a&&b&&pat.test(a.place)&&pat.test(b.place)&&Math.hypot(a.x-b.x,a.y-b.y)>.63)break
   await A.waitForTimeout(140)
  }
  const a=pose.get(A),b=pose.get(B)
  assert.match(a.place,pat);assert.match(b.place,pat)
  const gap=Math.hypot(a.x-b.x,a.y-b.y)
  assert.ok(gap>.62&&gap<3.0,JSON.stringify([a,b]))
  assert.equal(a.u,b.u);assert.ok(Math.abs(a.z-b.z)<=.211)
  assert.equal(a.yaw,b.yaw)
  assert.equal(roomAt(a.x,a.y,a.u),roomAt(b.x,b.y,b.u))
  console.log('✓',name,'separation',gap.toFixed(2),'level',a.u+1)
 }
 for(const [i,p] of both.entries()){
  follow(p)
  await p.fill('#guestNick',i?'小荷':'何川')
  await p.goto(new URL(p.url()).origin+'/'+tag)
 }
 await press(A,'ask');await press(A,'start')
 const url=await A.inputValue('#routeURL')
 await press(A,'back')
 await B.goto(url)
 await press(B,'join')
 await all(p=>p.waitForSelector('.tripRow button:nth-child(2)'))
 await all(p=>press(p,'stamp'))
 await all(p=>p.waitForSelector('.routeSign.together span'))
 for(const p of both){await press(p,'enter');await p.play()}
 await check('window',/窗台/)
 await A.shot('alumniWindow',900)
 await B.shot('alumniWindowPhone')
 for(const j of [1,2,3,4]){
  await all(p=>p.click('#routeQuick'))
  await all(p=>move(p,j))
  if(j===3)await all(p=>press(p,'leave'))
  await all(p=>press(p,'enter'))
  await check('stop '+j,[null,/蒙子桥/,/篮球场/,/三号楼.*第 2 间/,/楼梯口/][j])
  if(j===1)await A.shot('alumniBridge')
 }
 await all(p=>p.click('#routeQuick'))
 await all(p=>press(p,'close'))
 await all(p=>p.waitForSelector('#routeQuick',{state:'detached'}))
 console.log('✓ Seat-free and correctly spaced on simultaneous grouped and plain visits')
})
