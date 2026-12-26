import {Graduation} from '../server/graduation.mjs'
import {roomStart} from '../shared/rooms.mjs'
import {photoMax,shutterDelay} from '../shared/graduation.mjs'
import {RequestError} from '../server/validate.mjs'
import {strict as assert} from 'node:assert'
let now=88734
const booth=new Graduation(()=>now),room='3-1-2',other='3-2-2'
function visitor(i,id=room){
 const events=[],channel={send:m=>events.push(m)}
 return {id:'peer-'+i,name:'nick-'+i,pose:roomStart(id),look:{hair:i%5,trim:i%6},events,blocked:new Set(),channel}
}
const users=Array.from({length:photoMax},(_,i)=>visitor(i))
const [a,b,c]=users
const spectator=visitor(49),upstairs=visitor(50,other)
function send(p,op,x,where=room){return booth.handle(p,{room:where,op,pose:x,where:x})}
const invalid=(p,...x)=>assert.throws(()=>send(p,...x),RequestError)
const advance=n=>{now+=n;booth.tick()}
const last=p=>p.events.at(-1)
const shots=p=>p.events.filter(e=>e.op==='shot')
invalid(a,'join',1)
invalid(upstairs,'watch')
send(upstairs,'watch',0,other)
for(const p of [a,b,c,spectator])send(p,'watch')
invalid(a,'join',-1)
invalid(a,'join',8)
send(a,'join',1);send(b,'join',2);send(c,'join',0)
invalid(a,'join',1)
invalid(spectator,'snap');invalid(b,'snap');invalid(b,'scene',0);invalid(spectator,'pose',1)
invalid(a,'scene',3)
send(a,'scene',2);send(a,'snap');advance(shutterDelay-1)
invalid(c,'cancel');invalid(c,'pose',2);invalid(a,'scene',0);invalid(spectator,'join',1)
send(a,'cancel');advance(20)
assert.equal(shots(c).length,0)
send(a,'snap')
a.pose=roomStart(other)
booth.move(a)
assert.equal(last(b).until,0)
assert.equal(last(c).members[0][0],b.id)
advance(shutterDelay);assert.equal(shots(b).length,0)
send(b,'snap')
b.blocked.add(c.id);booth.privacy(b,c)
assert.ok(last(b).unavailable)
assert.deepEqual(last(c).members,[[c.id,0]])
invalid(b,'join',1)
b.blocked.clear();booth.privacy(b,c);send(b,'join',3)
send(c,'snap');advance(shutterDelay)
assert.deepEqual(shots(c),shots(b));assert.equal(shots(c).length,1)
const shot=shots(b)[0]
assert.deepEqual(shot.students,[{look:c.look,pose:0},{look:b.look,pose:3}])
assert.ok(!JSON.stringify(shot).includes('peer-')&&!JSON.stringify(shot).includes('nick-'))
for(const p of [a,upstairs,spectator])assert.deepEqual(shots(p),[])
assert.deepEqual(last(c).members,[])
assert.equal(last(upstairs).members.length,0)
invalid(c,'snap')
a.pose=roomStart(room)
users.forEach((p,i)=>{send(p,'watch');send(p,'join',i%4)})
assert.equal(last(b).members.length,48)
invalid(spectator,'join',2)
send(a,'snap');advance(shutterDelay)
assert.equal(shots(a)[0].students.length,48)
for(const p of users)assert.deepEqual(shots(p).at(-1),shots(a)[0])
assert.equal(shots(spectator).length,0)
send(a,'join',0);send(a,'snap')
send(a,'out');advance(7000)
assert.equal(shots(a).length,1)
send(a,'join',0);advance(900001)
assert.equal(last(b).members.length,0)
for(const p of [...users,spectator,upstairs])booth.leave(p)
assert.equal(booth.rooms.size,0)
console.log('✓ Class photograph: opt-in, 48 seats, host succession, withdrawal, floor and block isolation, one-time shutter, no identifiers, cleanup')
