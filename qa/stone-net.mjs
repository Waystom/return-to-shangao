import {strict as assert} from 'node:assert'
import {localPlayers,look} from './lan-test.mjs'
import {stoneEntry as bank,chairs} from '../shared/stone.mjs'
const msg=(op,extra)=>({t:'stone',op,...extra})
const sit=i=>msg('sit',{id:chairs[i].id})
const ack=(p,f)=>p.take('stone',f)
const send=(p,data,op,test)=>{p.send(data);return ack(p,m=>m.op===op&&(!test||test(m)))}
const seat=async(p,i)=>{
 p.move(bank)
 const m=await send(p,sit(i),'sat')
 assert.equal(m.mine,i);assert.equal(m.spots[i].id,p.id)
 p.move(chairs[i])
 return m
}
const turn=(op,r,d={})=>msg(op,{game:r.id,rev:r.rev,...d})
await localPlayers(async({connect})=>{
 const join={t:'guest',continuity:1,nick:'过河',look}
 const a=await connect(join),b=await connect(),c=await connect(),d=await connect(),e=await connect(),far=await connect()
 await far.denied(msg('watch'))
 await far.denied(sit(0))
 c.move({...bank,u:1});await c.denied(sit(1))
 c.move({...bank,x:-121.083,y:52.64});await c.denied(sit(0))
 c.move(bank)
 const first=await seat(a,0)
 assert.equal(first.round,null)
 await c.denied(sit(0));await a.denied(sit(1))
 await a.denied(msg('put',{cell:24}))
 await seat(c,1)
 let r=(await seat(b,2)).round
 assert.equal(r.black,0)
 const opened=r
 const state=(p,why,check)=>ack(p,m=>m.op==='state'&&m.why===why&&m.round?.id===r.id&&(!check||check(m.round)))
 const place=async(p,cell)=>{
  const m=await send(p,turn('put',r,{cell,winner:1,ready:true,left:1,name:'不采用'}),'state',
   m=>m.why==='put'&&m.round.id===r.id&&m.round.rev>r.rev)
  assert.deepEqual(m.round.moves,[...r.moves,cell]);r=m.round
 }
 await c.denied(turn('put',r,{cell:112}))
 await b.denied(turn('put',r,{cell:112}))
 for(const q of [null,1.121,225,-1,[],{},'114'])await a.denied(turn('put',r,{cell:q}))
 await place(a,108)
 await b.denied(turn('put',r,{cell:108}))
 await b.denied(turn('put',opened,{cell:12}))
 await place(b,94)
 const before=r
 let q=await send(a,turn('undo',r),'state',m=>m.why==='undo')
 assert.equal(q.round.offer.by,0);assert.equal(q.round.offer.take,2)
 await a.denied(turn('accept',r))
 r=(await send(b,turn('accept',r),'state',m=>m.why==='accept')).round
 assert.deepEqual(r.moves,[])
 await a.denied(turn('put',before,{cell:24}))
 await place(a,108)
 await a.denied(turn('undo',r))
 await place(b,94)
 await send(b,turn('undo',r),'state',m=>m.round?.offer?.by===1)
 r=(await send(a,turn('decline',r),'state',m=>m.why==='decline')).round
 assert.equal(r.offer,null)
 await a.close()
 const pause=await state(b,'pause')
 assert.equal(pause.round.paused,true)
 assert.deepEqual(pause.round.moves,[108,94])
 assert.ok(pause.spots[0].away)
 await b.denied(turn('put',r,{cell:110}))
 d.move(bank);await d.denied(sit(0))
 const f=await connect({...join,pass:a.welcome.pass})
 assert.equal(f.id,a.id)
 assert.equal((await ack(f,m=>m.op==='watch')).mine,0)
 await f.denied(sit(3))
 r=(await seat(f,0)).round
 assert.ok(!r.paused)
 assert.ok(Math.abs(r.left-pause.round.left)<900)
 await seat(d,3)
 const snapshot=await send(c,msg('watch'),'watch',m=>m.spots.every(Boolean))
 assert.deepEqual(snapshot.spots.map(s=>s.id),[f.id,c.id,b.id,d.id])
 assert.ok(!JSON.stringify(snapshot).includes(a.welcome.pass))
 e.move(bank)
 const late=await ack(e,m=>m.op==='watch')
 assert.deepEqual(late.round.moves,[108,94])
 for(const [p,i] of [[f,109],[b,95],[f,110],[b,96],[f,111],[b,97],[f,112]])await place(p,i)
 assert.deepEqual(r.end,{reason:'line',winner:0,line:[108,109,110,111,112]})
 const spectator=await state(d,'put',r=>r.end)
 assert.deepEqual(spectator.round.end,r.end)
 await d.denied(turn('again',r))
 await b.denied(turn('put',r,{cell:98}))
 const old=r
 await send(b,turn('again',r),'state',m=>m.round?.ready===2)
 r=(await send(f,turn('again',r),'state',m=>m.round?.id!==old.id)).round
 assert.equal(r.black,2);assert.equal(r.moves.length,0)
 await b.denied(turn('put',old,{cell:109}))
 await place(b,112);await place(f,104)
 const resignation=await send(b,turn('resign',r),'state',m=>m.why==='resign')
 assert.equal(resignation.round.end.winner,1)
 e.move(e.me.pose);await ack(e,m=>m.op==='out');e.reset()
 f.send({t:'block',id:b.id,on:true})
 const mask=await ack(b,m=>m.op==='state'&&m.spots[0]===null)
 assert.equal(mask.spots[2].id,b.id)
 await f.denied(sit(0))
 c.send({t:'block',id:b.id,on:true})
 const hidden=await ack(b,m=>m.op==='state'&&m.spots[1]?.id==='')
 assert.ok(!JSON.stringify(hidden).includes(c.id))
 await send(b,msg('rise',{id:chairs[2].id}),'state',m=>m.mine===-1)
 assert.ok(far.messages.every(m=>m.t!=='stone')&&e.messages.every(m=>m.t!=='stone'))
 console.log('✓ 6 real sockets, seating and late watch, both undo outcomes, stale input, 25s hold, win, swap, resign, block and distance')
})
