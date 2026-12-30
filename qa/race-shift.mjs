import {Races} from '../server/races.mjs'
import {heat,advance,power,incoming,course,breeze,gesture,passesBaton} from '../shared/track.mjs'
import {shift} from '../src/live/race-shift.mjs'
import assert from 'node:assert/strict'

let cases=0,verify=0,samples=0,failed=0
for(const [n,delay] of [[1,0],[2,17],[4,27],[8,110],[3,35],[8,158]]){
 for(const mode of n<=4?[100,400]:[100]){
  let t=0
  const people=new Map(),delivery=[]
  const school={people,changed:new Set(),rest(){},hoops:{active:()=>null},restaurant:{move(){}},
   ...Object.fromEntries(['pitch','strolls','gestures','board','photo','snap','calls'].map(k=>[k,{leave(){}}]))}
  const track=new Races(school,()=>t,()=>3981)
  const transmit=(after,f)=>delivery.push({at:t+after,f})
  const op=(p,m)=>transmit(p.latency,()=>track.handle(p,{...m,game:p.latest?.game}))
  const athletes=Array.from({length:n},(_,i)=>{
   const id='test-'+i,logic=shift(()=>t),latency=i%2?delay:Math.floor(delay*.62)
   const p={id,i,latency,logic,name:id,blocked:new Map(),pose:course(mode,0,i),channel:{send(data){
    const m=structuredClone(data)
    transmit(latency,()=>{
     if(m.op==='probe'){op(p,{op:'echo',n:m.n})}
     if(m.op==='state'){p.latest=m;logic.reset(m,latency*2,true)}
     if(m.op==='sync'||m.op==='clock')logic.reset(m,latency*2,false)
     if(m.op==='press')logic.edge(m)
    })
   }}}
   people.set(id,p)
   return p
  })
  const f=athletes[0]
  const flush=()=>{
   delivery.sort((a,b)=>a.at-b.at)
   while(delivery[0]?.at<=t)delivery.shift().f()
  }
  track.handle(f,{op:'create',mode})
  const g=f.runner.g
  for(const p of athletes.slice(1))track.handle(p,{op:'join',code:g.code})
  for(;t<1000;t+=2)flush()
  op(f,{op:'gun'});let start=t
  // Simulate independent monitors at 23, 31, 54, 74 Hz including jitter.
  for(;t<113000;t+=2){
   flush()
   if(t%20===0)track.tick()
   if(athletes.every(p=>p.latest?.phase==='done'))break
   for(const p of athletes){
    if(p.latest?.phase!=='run'||p.next>t)continue
    p.next=t+[43,31,18,13][p.i%4]+Math.floor(Math.sin(t*1.47)*3)
    const logic=p.logic,h=logic.predict(),r=h.rows[p.i],clock=logic.clock()
    if(r.finish!=null)continue
    const send=v=>{const m=logic.input(v);if(m)op(p,m)}
    const value=clock>p.i*28+51&&!breeze(r.d)&&(r.started!=null||incoming(h,p.i)<=9.21)
    if(r.push!==value)send(value)
    if(r.started!=null&&r.hand==null&&r.length-r.d<(passesBaton(h,p.i)?7:1.73))send(2)
    samples++
   }
  }
  assert.equal(f.latest.phase,'done')
  for(const p of athletes){
   assert.equal(p.latest.phase,'done')
   assert.deepEqual(p.logic.predict(),g.h)
   assert.ok(p.logic.verified,'Replay '+mode+' '+n+' lag '+delay+' lane '+p.i)
   const jump=p.logic.film(g.h.end)
   assert.deepEqual(jump,g.h)
   const filmAt=p.logic.film(Math.floor((t-start-5000)*.5))
   assert.ok(filmAt.rows.some(r=>r.finish==null))
   verify++
  }
  if(mode===400&&n>1){
   for(const r of g.h.rows.slice(0,-1))if(r.exchange<2)failed++
  }
  console.log(mode,n,delay,g.h.end,g.h.rows.map(r=>r.exchange),athletes[0].logic.events)
  cases++
 }
}
assert.ok(failed<=1)
console.log('PASS',cases,'heats',verify,'copies identical including each split in replay',samples,'frames')
