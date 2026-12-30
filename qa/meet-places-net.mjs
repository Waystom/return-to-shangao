import assert from 'node:assert/strict'
import {localPlayers} from './lan-test.mjs'
import {stoneEntry} from '../shared/stone.mjs'
import {byTable} from '../shared/restaurant.mjs'
import {hallEntry} from '../shared/auditorium.mjs'
import {meetingPlace} from '../shared/meet-places.mjs'

const ask=(peer,kind='play',game='',place='')=>({t:'call',op:'offer',kind,game,place,to:peer.id})
const end=id=>({t:'call',op:'clear',id})
const accept=id=>({t:'call',op:'accept',id})
const cleared=(a,b,id)=>Promise.all([a,b].map(q=>q.where('call','clear',m=>m.id===id)))
async function invite(a,b,...args){
 a.send(ask(b,...args))
 const offer=await b.where('call','offer')
 const reply=await a.where('call','offer',m=>m.id===offer.id)
 assert.equal(reply.to,b.id)
 assert.equal(offer.from,a.id)
 return offer
}
for(const [t,game,cmd] of [
 ['fly','fly',{op:'practice'}],
 ['race','sprint',{op:'create',mode:100}],
 ['race','relay',{op:'create',mode:400}]
]){
 await localPlayers(async({connect})=>{
  const [a,b,c,d,e,f]=await Promise.all(Array.from({length:6},()=>connect()))
  a.send({t,...cmd})
  const start=await a.where(t,'state')
  await a.denied(ask(a))
  b.send({t:'call',op:'mode',quiet:true});await b.where('call','mode')
  await a.denied(ask(b))
  const cancel=await invite(a,c)
  c.send(end(cancel.id));await cleared(a,c,cancel.id)
  await c.denied({t,op:'visit',id:cancel.id})
  const o=await invite(a,d)
  assert.deepEqual(Object.keys(o).sort(),['from','game','id','kind','op','t','ttl'])
  assert.equal(o.game,game);assert.equal(o.kind,'play')
  const join={t,op:'visit',id:o.id}
  await f.denied(join)
  await d.denied(accept(o.id))
  await d.denied({...join,t:t==='fly'?'race':'fly'})
  assert.equal(f.messages.filter(m=>m.t==='call').length,0)
  const blocked=await invite(a,e)
  e.send({t:'block',on:true,id:a.id})
  await cleared(a,e,blocked.id)
  await e.denied({t,op:'visit',id:blocked.id})
  d.send(join)
  const joined=await d.where(t,'state')
  assert.equal(joined.game,start.game);assert.equal(joined.me,1)
  await a.where(t,'state',m=>m.group.length===2)
  await cleared(a,d,o.id)
  if(t==='fly')await a.denied(ask(f))
  else{
   const fresh=await invite(a,f)
   a.send({t,op:'leave',game:start.game})
   await cleared(a,f,fresh.id)
   await f.denied({...join,id:fresh.id})
  }
  console.log('PASS',game,'private admission, decline, block, stale lobby, unrelated observer')
 })
}
for(const [game,place,point] of [
 ['dinner','1-077',byTable.get('1-077').point],
 ['hall','08-13',hallEntry],
 ['stone','1',stoneEntry]
]){
 assert.ok(meetingPlace(game,place))
 await localPlayers(async({connect})=>{
  const [a,b,c,d]=await Promise.all(Array.from({length:4},()=>connect()))
  await a.denied(ask(b,'gather',game,place))
  a.move({...a.me.pose,...point})
  await a.denied(ask(b,'gather',game,'url'))
  const o=await invite(a,b,'gather',game,place)
  assert.equal(o.place,place)
  assert.deepEqual(Object.keys(o).sort(),['from','game','id','kind','op','place','t','ttl'])
  b.send(accept(o.id))
  const ok=await b.where('call','accepted')
  assert.equal(ok.place,place);assert.equal(ok.game,game)
  await cleared(a,b,o.id)
  const fresh=await invite(a,c,'gather',game,place)
  a.move(a.me.pose)
  await cleared(a,c,fresh.id)
  await c.denied(accept(fresh.id))
  assert.equal(d.messages.filter(m=>m.t==='call').length,0)
  console.log('PASS',game,'location, invalid target, leaving, notice only after acceptance')
 })
}
