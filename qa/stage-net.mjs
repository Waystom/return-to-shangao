import assert from 'node:assert/strict'
import {localPlayers} from './lan-test.mjs'
import {setTimeout as wait} from 'node:timers/promises'
import {hallSeat,hallEntry} from '../shared/auditorium.mjs'
import {constellation,total} from '../shared/starlight.mjs'
const msg=(op,d)=>({t:'hall',op,...d})
const recv=(p,op,check,ms)=>p.where('hall',op,check,ms)
const sit=async(p,id)=>{
 const seat=hallSeat(id)
 p.move(seat.exit)
 p.send(msg('chair',{id:seat.id}))
 await recv(p,'seat',m=>m.id===p.id&&m.seat===seat.id)
 p.move(seat)
 return seat
}
await localPlayers(async({connect})=>{
 const a=await connect(),b=await connect(),c=await connect(),d=await connect()
 await b.denied(msg('watch'))
 const p=await sit(a,'08-22')
 b.move(hallEntry)
 await b.denied(msg('chair',{id:p.id}))
 b.move(p.exit)
 await b.denied(msg('chair',{id:p.id}))
 await b.denied(msg('start',{style:0}))
 const q=await sit(b,'08-23')
 await a.denied(msg('start',{style:9}))
 a.send(msg('start',{style:2}))
 const {round:r}=await recv(a,'cue')
 const start=performance.now()-r.elapsed
 const round=r.id,sky=constellation(r.seed)
 assert.equal(r.joined,true)
 assert.equal((await recv(b,'cue')).round.joined,false)
 await b.denied(msg('start',{style:1}))
 c.move(p.exit)
 const watch=await recv(c,'watch')
 assert.equal(watch.round.ready,1)
 assert.equal(watch.seats.length,2)
 await c.denied(msg('join',{round}))
 b.send(msg('join',{round}))
 await recv(a,'cue',m=>m.round.ready===2)
 const hit=(player,q,lane=q.first)=>player.send(msg('catch',{round,cue:q.i,lane,grade:2,elapsed:q.t,points:100000}))
 hit(b,sky[0])
 assert.equal((await recv(b,'miss')).early,true)
 const e=await connect()
 await sit(e,'08-24')
 e.send(msg('join',{round}))
 await recv(a,'cue',m=>m.round.ready===3)
 e.send(msg('out',{round}))
 await recv(a,'cue',m=>m.round.ready===2)
 await e.close()
 await recv(a,'rise',m=>m.id===e.id)
 c.move(c.me.pose)
 await recv(c,'out')
 c.reset()
 // Both sides of a double cue can arrive in either order. Trigger the
 // alternate side a few milliseconds later for deterministic link counts.
 for(const cue of sky){
  await wait(Math.max(0,start+cue.t-performance.now()))
  const [one,two]=cue.i%2?[b,a]:[a,b]
  hit(one,cue)
  const got=await recv(one,'got')
  assert.equal(got.earned,1)
  hit(one,cue)
  if(cue.other!==-1){
   hit(two,cue,cue.other)
   assert.equal((await recv(two,'got')).earned,1)
  }else if(cue.i===0){
   hit(two,cue,(cue.first+1)%3)
   await recv(two,'wrong')
   hit(two,cue)
  }else if(cue.i===1){
   hit(two,cue)
   assert.equal((await recv(two,'got')).earned,0)
  }
 }
 const {round:last}=await recv(a,'finish')
 assert.equal(last.score.stars,total)
 assert.equal(last.score.links,15)
 assert.equal(last.score.doubles,5)
 assert.equal(last.score.best,16)
 assert.equal(last.you.mine+(await recv(b,'finish')).round.you.mine,total+1)
 assert.equal(d.messages.filter(m=>m.t==='hall').length,0)
 assert.equal(c.messages.filter(m=>m.t==='hall').length,0)
 assert.equal(a.messages.filter(m=>m.t==='hall'&&m.op==='got').length,last.you.mine)
 await a.close()
 await recv(b,'rise',m=>m.id===a.id)
 await sit(c,'08-22')
 b.send(msg('rise',{id:q.id}))
 await recv(c,'rise',m=>m.id===b.id)
 await wait(2500)
 c.send(msg('start',{style:0}))
 await recv(c,'cue',m=>m.round?.style===0)
 c.send(msg('rise',{id:p.id}))
 await recv(b,'cue',m=>m.round===null)
 console.log('Held/released seats, late join, private input, wrong and duplicate input, complete live round, restart after curtain and clean abort OK',JSON.stringify(last.score))
})
