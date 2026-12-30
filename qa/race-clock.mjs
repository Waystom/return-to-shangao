import {Races} from '../server/races.mjs'
import {course,pauseTime,lobbyTime,resultsTime} from '../shared/track.mjs'
import assert from 'node:assert/strict'
let t=0
const people=new Map()
const shell={people,changed:new Set(),rest(){},hoops:{active:()=>null},restaurant:{move(){}},
 ...Object.fromEntries(['pitch','strolls','gestures','board','photo','snap','calls'].map(k=>[k,{leave(){}}]))}
const club=new Races(shell,()=>t,()=>3500)
const join=id=>{
 const p={id,name:id,blocked:new Map(),pose:course(100,0,3),channel:{send:m=>{
  p.packet=m
  if(m.op==='state')p.state=m
  if(m.op==='probe')p.probe=m.n
 }}}
 people.set(id,p)
 club.onEnter(p)
 return p
}
function tick(ms){t+=ms;club.tick()}
const op=(p,o,data={})=>club.handle(p,{op:o,game:p.state?.game,...data})
function lost(p){
 people.delete(p.id);club.disconnect(p)
}
let a=join('a'),b=join('b'),c=join('c')
op(a,'match',{mode:400,host:true})
op(b,'join',{code:a.state.code})
op(c,'match',{mode:400,host:true})
assert.equal(c.state.me,2)
op(a,'leave')
assert.equal(b.state.me,0);assert.equal(c.state.me,1)
assert.equal(b.state.group.length,2)
op(a,'match',{mode:400,host:false})
op(b,'gun')
const g=b.runner.g
assert.deepEqual(g.h.rows.map(s=>s.length),[100,100,200])
tick(264);op(a,'echo',{n:a.probe})
assert.equal(a.runner.delay,132)
tick(3200);op(b,'hold',{seq:1,down:true})
tick(180);op(b,'hold',{seq:1,down:false})
assert.equal(g.h.rows[0].early,false)
assert.equal(g.h.rows[0].push,true)
tick(862);lost(c);tick(170)
const paused=g.h.time
lost(a);tick(14050)
assert.equal(g.h.time,paused)
c=join('c');const m=c.packet
assert.equal(m.op,'resume')
op(c,'resume',{game:m.game})
a=join('a');op(a,'resume',{game:a.packet.game})
assert.equal(a.state.paused,false)
assert.equal(g.h.time,paused)
tick(1000);lost(c)
assert.equal(club.heats.size,0)
assert.equal(club.reserve.size,0)
assert.equal(b.packet.op,'out')
op(a,'match',{mode:100,host:true});const code=a.state.code
tick(lobbyTime)
assert.ok(!a.runner&&!club.codes.has(code))
op(a,'practice',{mode:400})
tick(112000);assert.equal(a.state.phase,'done')
assert.ok(a.state.h.rows[0].finish<112000)
tick(resultsTime)
assert.ok(!a.runner&&!club.heats.size)
op(a,'match',{mode:100,host:true});op(b,'match',{mode:100,host:false})
op(b,'echo',{n:b.probe})
op(a,'gun');tick(3800)
lost(a);tick(pauseTime)
assert.equal(b.state.h.rows[0].cut,true)
assert.ok(!b.state.paused)
tick(22000);assert.equal(b.state.phase,'done')
op(b,'again')
assert.equal(b.state.phase,'run');assert.equal(b.state.me,0)
op(b,'leave')
assert.equal(club.heats.size+club.reserve.size+club.codes.size,0)
console.log('PASS host and lane reassignment, bounded delay, pause, disconnect twice, timeouts, DNF, clean-up')
