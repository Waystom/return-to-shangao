// Local only. One real touch-screen browser, seven synthetic peers, a
// nonparticipant and an isolated temporary server. No user data or accounts.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {run} from './basic.mjs'
import {points} from '../shared/find-spots.mjs'
import {meetingSpots} from '../src/live/meeting-spots.mjs'
import {writeFileSync} from 'node:fs'
await run(async A=>{
 const origin=new URL(A.url()).origin
 assert.ok(origin.startsWith('http://127.0.0.1:'))
 const peers=[]
 let pose
 const wait=async test=>{
  const until=Date.now()+17000
  while(!test()){
   if(Date.now()>until)throw Error('Timeout waiting on local visitors')
   await A.waitForTimeout(75)
  }
 }
 try{
  A.on('websocket',socket=>socket.on('framesent',e=>{
   const m=JSON.parse(e.payload)
   if(m.t==='move'&&Math.hypot(m.pose.x-points[15][0],m.pose.y-points[15][1])<.08)pose=m.pose
  }))
  await A.fill('#guestNick','剪影')
  await A.goto(origin+'/#route=15.83.74')
  await A.tap('[data-route=enter]')
  await A.waitForSelector('#routeLens',{timeout:120000})
  await wait(()=>pose)
  await A.tap('#routeLens')
  await A.tap('[data-pose="3"]')
  await A.waitForSelector('.snapFrame[data-people="1"] canvas')
  await A.tap('[data-lens=group]')
  await A.waitForSelector('.snapLobby time')
  const spots=meetingSpots(pose,()=>pose.z)
  for(let i=1;i<=8;i++){
   const ws=new WebSocket(origin.replace('http','ws')+'/live',{origin})
   const peer={ws,received:[],send:m=>ws.send(JSON.stringify(m))}
   peers.push(peer)
   ws.on('message',msg=>peer.received.push(JSON.parse(msg)))
   await once(ws,'open')
   peer.send({t:'guest',nick:'拍照练习'+i+'号',look:{stature:i%7,trim:i%6,uniform:i%4,hair:i%9}})
   await wait(()=>peer.received.some(m=>m.t==='welcome'))
   const at=spots[i]||{x:pose.x,y:pose.y-1.03}
   peer.send({t:'move',pose:{...pose,...at}})
   peer.send({t:'snap',op:'join',n:15,gesture:(i+3)%4})
   await wait(()=>peer.received.some(m=>m.t==='snap'||m.t==='error'))
  }
  const outsider=peers.at(-1)
  assert.ok(outsider.received.some(m=>m.t==='error'&&m.request==='snap'&&m.message.includes('8')))
  await A.waitForFunction(()=>document.querySelector('.snapLobby b')?.textContent.includes('8 / 8'))
  assert.equal(await A.locator('.snapLobby small span').count(),8)
  assert.ok(!(await A.innerText('.snapLobby small')).includes('练习8号'))
  for(const [width,height] of [[320,568],[568,320],[844,390],[390,844]]){
   await A.setViewportSize({width,height})
   const ok=await A.locator('#sgLens').evaluate(box=>box.scrollWidth<=box.clientWidth+1&&box.scrollHeight<=box.clientHeight+1&&box.querySelector('[data-lens=shoot]').clientWidth>=42)
   assert.ok(ok,'camera overflow at '+width)
   await A.shot('lineup'+width)
  }
  await A.tap('[data-lens=shoot]')
  await wait(()=>peers[0].received.some(m=>m.op==='take'))
  await A.waitForSelector('.snapFrame[data-people="8"] canvas')
  const url=await A.locator('.snapFrame canvas').evaluate(c=>c.toDataURL('image/jpeg',.95))
  writeFileSync('qa/stills/lineupGroup.jpg',Buffer.from(url.split(',')[1],'base64'))
  await A.shot('lineupResult')
  const first=peers[0].received.find(m=>m.op==='take')
  const ids=new Set(first.party.map(p=>p.id))
  assert.equal(ids.size,8)
  assert.deepEqual(first.party.map(p=>p.gesture),[3,0,1,2,3,0,1,2])
  for(const p of peers.slice(0,7)){
   assert.ok(ids.has(p.received.find(m=>m.t==='welcome').id))
   assert.deepEqual(p.received.filter(m=>m.op==='take'),[first])
  }
  assert.ok(!outsider.received.some(m=>m.t==='snap'))
  assert.ok(!ids.has(outsider.received.find(m=>m.t==='welcome').id))
  assert.ok(await A.isHidden('.snapLobby'))
  await A.tap('[data-lens=put]')
  await A.waitForSelector('.routeScene.taken')
  for(let i=0;i<3;i++){
   await A.tap('[data-route=stamp]')
   if(i<2)await A.tap('[data-route=next]')
  }
  await A.tap('[data-route=ticket]')
  const ticket=A.waitForEvent('download')
  await A.tap('#keepPic [data-keep=download]')
  await (await ticket).saveAs('qa/stills/lineupTicket.png')
  console.log('✓ One touch browser + seven protocol guests received the same eight poses, independent gestures, no ninth visitor, no overflow')
 }finally{
  for(const {ws}of peers)ws.close()
 }
},true)
