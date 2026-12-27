import assert from 'node:assert/strict'
import {points} from '../shared/find-spots.mjs'
import {atStation,levelAt} from '../shared/snapshot.mjs'
import {Snapshots} from '../server/snapshot.mjs'
let time=0
const snaps=new Snapshots(()=>time)
const guest=(id,n=83,dx=0,dy=0)=>{
 const [x,y]=points[n],data=[]
 return {id,blocked:new Map(),pose:{x:x+dx,y:y+dy,z:6,yaw:0,zone:'campus',u:levelAt(n),action:'idle'},
  channel:{send:m=>data.push(m)},data,get last(){return data.at(-1)}}
}
const send=(p,op,n=83,rev)=>snaps.handle(p,{t:'snap',op,n,rev})
const a=guest('01'),b=guest('02',83,.9),c=guest('03',83,-.9),d=guest('04',83,.93)
for(const n of [83,15,94,51,38,81,82])assert.ok(atStation(n,guest('x',n).pose))
for(const wrong of [{u:1},{zone:'street'},{x:30},{action:'sit'},{action:'jump'}]){
 const stranger=guest('x');Object.assign(stranger.pose,wrong)
 assert.throws(()=>send(stranger,'join'))
}
assert.throws(()=>send(a,'join',1))
assert.throws(()=>send(a,'join','83'))
for(const gesture of [-1,4,1.5,null,'1'])assert.throws(()=>snaps.handle(a,{t:'snap',op:'join',n:83,gesture}))
snaps.handle(a,{t:'snap',op:'join',n:83,gesture:2})
assert.throws(()=>send(a,'shoot',83,a.last.rev))
send(b,'join');assert.throws(()=>send(d,'join'))
const before=a.last.rev
send(c,'join');send(c,'out')
assert.throws(()=>send(a,'shoot',83,before))
assert.throws(()=>send(d,'shoot',83,a.last.rev))
assert.equal(d.data.length,0)
send(b,'shoot',83,a.last.rev)
assert.equal(b.last.op,'take')
assert.deepEqual(a.last,b.last)
assert.deepEqual(a.last.party.map(p=>p.id),['01','02'])
assert.deepEqual(Object.keys(a.last.party[0]).sort(),['gesture','id','x','y','yaw','z'])
assert.deepEqual(a.last.party.map(p=>p.gesture),[2,0])
assert.ok(!c.data.some(m=>m.op==='take'))
assert.equal(snaps.groups.size,0);assert.throws(()=>send(b,'shoot'))
send(a,'join');send(b,'join')
b.pose.u=1;snaps.move(b)
assert.equal(b.last.op,'left');assert.equal(a.last.ids.length,1);b.pose.u=2
send(b,'join')
a.blocked.set(b.id,true);snaps.privacy(a,b);assert.ok(!a.snapshot)
assert.throws(()=>send(a,'join'))
time+=90001;snaps.tick()
assert.equal(b.last.op,'left');assert.equal(snaps.groups.size,0)
const group=[]
for(let i=0;i<8;i++){
 const r=Math.PI*i/4
 group.push(guest(String(i),15,Math.cos(r),Math.sin(r)))
 send(group.at(-1),'join',15)
}
assert.throws(()=>send(guest('09',15),'join',15))
snaps.leave(group.pop())
assert.equal(group[0].last.ids.length,7)
send(group[0],'shoot',15,group[0].last.rev)
assert.ok(group.every(p=>!p.snapshot&&p.last.party.length===7))
console.log('✓ One-shot consent, floor, spacing, blocked player, dropout, stale shutter, 90s timeout and no bystanders')
