import assert from 'node:assert/strict'
import {localPlayers} from './lan-test.mjs'
import {setTimeout as wait} from 'node:timers/promises'
import {playhouse} from '../shared/auditorium.mjs'
import {constellation} from '../shared/starlight.mjs'
const count=64
const send=(p,op,m)=>p.send({t:'hall',op,...m})
const recv=(p,op,f)=>p.where('hall',op,f,6600)
const seat=i=>playhouse[240+i]
const measure=(list,topic)=>{
 const summary=list.map(p=>{
  const out=p.messages.filter(m=>m.t==='hall')
  const bytes=out.reduce((acc,m)=>acc+Buffer.byteLength(JSON.stringify(m)),0)
  return [out.length,bytes]
 })
 console.log(topic,'max messages',Math.max(...summary.map(([n])=>n)),'max bytes',Math.max(...summary.map(([,b])=>b)),
  'total bytes',summary.reduce((n,[,k])=>n+k,0))
}
await localPlayers(async({connect})=>{
 const list=await Promise.all(Array.from({length:count},()=>connect()))
 const [a,b,c]=list
 for(const p of list)p.reset()
 await Promise.all(list.map(async(p,i)=>{
  const s=seat(i)
  p.move(s.exit)
  send(p,'chair',{id:s.id})
  await recv(p,'seat',m=>m.id===p.id)
  p.move(s)
 }))
 await wait(210)
 measure(list,'arrival')
 for(const p of list)p.reset()
 send(a,'start',{style:0})
 const {round:r}=await recv(a,'cue')
 const round=r.id,start=performance.now()-r.elapsed
 for(const p of list.slice(1))send(p,'join',{round})
 await Promise.all(list.map(p=>recv(p,'cue',m=>m.round.ready===count)))
 measure(list,'start and 63 joins')
 // A burst of joins should not cause one full roster broadcast per join.
 assert.ok(Math.max(...list.map(p=>p.messages.filter(m=>m.t==='hall'&&m.op==='cue').length))<16)
 a.send({t:'block',id:b.id,on:true})
 for(const [first,other] of [[a,b],[b,a]]){
  const w=await recv(first,'watch')
  assert.equal(w.seats.filter(([,id])=>id===other.id).length,0)
  assert.equal(w.seats.filter(([,id])=>!id).length,1)
  assert.equal(w.round.actors.includes(other.id),false)
  assert.equal(w.round.actors.length,count-1)
 }
 for(const p of list)p.reset()
 const q=constellation(r.seed)[0]
 await wait(Math.max(0,start+q.t-performance.now()-36))
 for(const p of list)send(p,'catch',{round,cue:0,lane:q.first})
 const receipts=await Promise.all(list.map(p=>recv(p,'got')))
 assert.equal(receipts.filter(m=>m.earned).length,1)
 await wait(250)
 measure(list,'64 raises')
 for(const p of list){
  const events=p.messages.filter(m=>m.t==='hall'&&m.op==='pulse')
  const votes=events.flatMap(m=>m.lights)
  assert.ok(events.every(m=>m.score.stars===1))
  assert.equal(votes.length,p===a||p===b?count-1:count)
  if(p===a||p===b)assert.ok(!votes.some(([id])=>id===(p===a?b:a).id))
  assert.equal(p.socket.readyState,1)
  p.reset()
 }
 await Promise.all(list.slice(1).map(p=>p.close()))
 await recv(a,'cue',m=>m.round.ready===1)
 measure([a],'last player after 63 disconnects')
 send(a,'watch')
 assert.equal((await recv(a,'watch')).seats.length,1)
 send(a,'rise',{id:seat(0).id})
 await recv(a,'cue',m=>!m.round)
 console.log('Stage crowd, seats, privacy, cleanup PASS')
})
