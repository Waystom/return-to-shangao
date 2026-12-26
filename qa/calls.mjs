import {strict as assert} from 'node:assert'
import {RequestError} from '../server/validate.mjs'
import {Rendezvous} from '../server/rendezvous.mjs'
import {Hoops} from '../server/hoops.mjs'
import {roomStart} from '../shared/rooms.mjs'
import {byCourt} from '../shared/shot.mjs'
function peers(){
 let now=1880000000000
 const school={people:new Map(),states:new Map(),broadcast:()=>{}}
 school.hoops=new Hoops(school,()=>now)
 const calls=new Rendezvous(school,()=>now)
 const list=Array.from({length:9},(_,i)=>{
  const messages=[],id='p'+i
  const p={id,pose:roomStart('3-1-2'),blocked:new Set(),channel:{send:m=>messages.push(m)},get last(){return messages.at(-1)},messages}
  school.people.set(id,p);return p
 })
 const send=(p,op,m)=>calls.handle(p,{op,...m})
 const offer=(p,q,kind)=>{send(p,'offer',{to:q.id,kind,room:'3-2-2',seat:'3-2-2:s12',text:'unused'});return q.last.id}
 return {school,advance:n=>{now+=n;calls.tick()},calls,list,offer,send}
}
{
 const {school,advance,calls,list:[a,b,c,d,e,f,g],offer,send}=peers()
 assert.throws(()=>offer(a,a,'meet'),RequestError)
 assert.throws(()=>offer(a,b,'pair'),RequestError)
 assert.throws(()=>offer(a,b,'photo'),RequestError)
 assert.throws(()=>offer(a,b,'court'),RequestError)
 assert.throws(()=>offer(a,b,'new'),RequestError)
 a.seat='3-1-2:s19'
 const id=offer(a,b,'pair')
 assert.equal(b.last.room,'3-1-2')
 assert.equal(b.last.seat,'3-1-2:s20')
 assert.deepEqual(Object.keys(b.last).sort(),['from','id','kind','op','room','seat','t','ttl'])
 assert.equal(c.messages.length,0)
 assert.throws(()=>send(c,'accept',{id}),RequestError)
 assert.throws(()=>send(a,'accept',{id}),RequestError)
 assert.throws(()=>send(c,'clear',{id}),RequestError)
 school.states.set(b.last.seat,c.id)
 advance(900)
 assert.equal(calls.live.size,0)
 assert.throws(()=>send(b,'accept',{id}),RequestError)
 assert.throws(()=>offer(a,b,'meet'),RequestError)
 const board=offer(a,c,'board')
 send(c,'accept',{id:board})
 assert.equal(c.messages.at(-2).op,'accepted')
 assert.equal(c.messages.at(-2).room,'3-1-2')
 assert.throws(()=>send(c,'accept',{id:board}),RequestError)
 offer(d,c,'meet')
 d.blocked.add(c.id);calls.tick()
 assert.equal(calls.live.size,0)
 assert.throws(()=>offer(c,d,'meet'),RequestError)
 send(b,'mode',{quiet:true})
 assert.throws(()=>offer(d,b,'meet'),RequestError)
 send(b,'mode',{quiet:false})
 offer(d,b,'room');d.pose=roomStart('3-2-2');calls.tick()
 assert.equal(calls.live.size,0)
 offer(a,d,'meet');advance(120001)
 assert.equal(calls.live.size,0)
 a.photo={id:'3-1-2',line:new Map([[a,0]])}
 offer(e,c,'meet');offer(a,e,'photo')
 assert.equal(calls.live.size,2)
 a.photo.line.clear();calls.tick()
 assert.equal(calls.live.size,1)
 calls.leave(e)
 assert.equal(calls.live.size,0)
 offer(f,g,'meet');send(g,'mode',{quiet:true})
 assert.equal(calls.live.size,0)
}
for(const test of ['ok','clock','serial','block']){
 const {school,advance,list:[a,b,c],offer,send}=peers()
 const court=byCourt.get('c1'),hoops=school.hoops
 for(const p of [a,b,c])p.pose={...court.spots[0],zone:'campus',u:court.u}
 const start=()=>hoops.handle(a,{op:'invite',id:court.id})
 const enter=p=>hoops.handle(p,{op:'join',id:court.id,serial:hoops.active(a.id).serial})
 start()
 const key=a.last.key
 assert.ok(key)
 const id=offer(a,b,'court')
 assert.throws(()=>enter(b),RequestError)
 send(b,'accept',{id})
 assert.equal(JSON.stringify(b.messages).includes(key),false)
 assert.throws(()=>enter(c),RequestError)
 assert.equal(c.messages.length,0)
 if(test==='ok'){enter(b);assert.equal(hoops.active(a.id).kind,'duel')}
 else{
  if(test==='clock')advance(10001)
  if(test==='serial'){hoops.leave(a);start()}
  if(test==='block')a.blocked.add(b.id)
  assert.throws(()=>enter(b),RequestError)
 }
}
console.log('✓ Two-endpoint opt-in, no client-supplied target or text, occupied seats, withdrawal, mute, expiry and block')
console.log('✓ Direct court invitation passes to one accepted peer for one current match without disclosing the host key')
