import assert from 'node:assert/strict'
import {Stone} from '../server/stone.mjs'
import {chairs,stoneEntry,turnTime,seatTime,askTime,rematchTime,graceTime} from '../shared/stone.mjs'
let now=2000
const people=new Map()
const s=new Stone({people,changed:new Set(),hoops:{active:()=>null},gestures:{leave(){}},
 release(p){
  if(p.seat)s.release(p,chairs.find(f=>p.seat===f.id))
  p.seat='';p.pose={...stoneEntry}
 }
},()=>now)
const advance=n=>{now+=n;s.tick()}
function join(id){
 const p={id,pose:{...stoneEntry},blocked:new Set(),channel:{send:m=>{p.last=m}}}
 people.set(id,p)
 s.watch(p)
 return p
}
function leave(p){
 s.forget(p,true);s.school.release(p);people.delete(p.id)
}
const sit=(p,i)=>s.handle(p,{op:'sit',id:chairs[i].id})
const tx=(p,op,cell)=>s.handle(p,{op,cell,game:s.round.id,rev:s.round.rev})
const play=(p,cell)=>tx(p,'put',cell)
let a=join('a'),b=join('b'),c=join('c')
sit(a,2)
advance(seatTime-1)
assert.equal(s.seat(a),2)
advance(1)
assert.equal(s.seat(a),-1)
sit(a,0);sit(b,2);sit(c,1)
assert.equal(s.round.black,0)
advance(turnTime-1)
play(a,112);advance(22131);play(b,111)
tx(a,'undo')
assert.equal(b.last.round.offer.left,askTime)
advance(askTime)
assert.equal(s.round.offer,null);assert.equal(s.round.spent,1)
assert.throws(()=>tx(b,'accept'))
const thinking=s.view(b).round.left
leave(a)
advance(10042)
leave(b)
advance(graceTime-10043)
assert.equal(c.last.why,'pause')
assert.equal(s.view(c).round.left,thinking)
a=join('a');sit(a,0)
assert.ok(s.view(a).round.paused)
advance(10042)
b=join('b');sit(b,2)
assert.equal(s.view(a).round.left,thinking)
assert.equal(s.view(a).round.paused,false)
advance(thinking)
assert.deepEqual(s.round.end,{winner:1,reason:'clock',line:[]})
assert.equal(s.seat(c),1)
tx(a,'again');advance(rematchTime-1);tx(b,'again')
assert.equal(s.round.black,2)
assert.equal(s.round.spent,0)
play(b,22);leave(b)
advance(graceTime)
assert.equal(s.round.end.reason,'lost')
assert.equal(s.round.end.winner,1)
assert.equal(s.seat(b),-1)
advance(rematchTime)
assert.ok(!s.round&&!a.seat)
advance(seatTime)
assert.equal(s.seat(c),-1)
b=join('b')
sit(b,2);sit(c,0)
leave(b);leave(c)
advance(graceTime+10)
assert.equal(s.round,null)
assert.equal(s.slots.filter(Boolean).length,0)
assert.equal(s.listeners.size,1)
console.log('PASS waiting, no double hold, refusal, frozen clock, both offline & resume, true timeout, loss, restart, clean chairs')
