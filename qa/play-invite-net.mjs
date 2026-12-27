import assert from 'node:assert/strict'
import {localPlayers} from './lan-test.mjs'
const ask=(host,peer)=>({t:'call',op:'offer',kind:'play',to:peer.id,game:'not-used',code:'not-used'})
async function offer(host,peer,game){
 host.send(ask(host,peer))
 const h=await host.where('call','offer',s=>s.to===peer.id)
 const v=await peer.where('call','offer',s=>s.id===h.id)
 assert.deepEqual(Object.keys(v).sort(),['from','game','id','kind','op','t','ttl'])
 assert.equal(v.game,game)
 assert.equal(v.kind,'play')
 assert.equal(v.from,host.id)
 assert.equal(v.ttl,120000)
 return v.id
}
async function cleared(host,peer,id){
 for(const p of [host,peer])await p.where('call','clear',m=>m.id===id)
}
for(const [t,game,cmd,capacity] of [
 ['ride','bike',{op:'start',from:'gate',d:1},2],
 ['bird','duel',{op:'create',style:'duel'},2],
 ['bird','rally',{op:'create',style:'rally'},2],
 ['hunt','hide-wing',{op:'create',arena:'wing'},16],
 ['hunt','planes-meal',{op:'team',arena:'meal'},6]
]){
 await localPlayers(async({connect})=>{
  const [a,b,c,d,e,f,g,h]=await Promise.all(Array.from({length:8},()=>connect()))
  await a.denied(ask(a,b))
  a.send({t,...cmd});const key=await a.where(t,'joined')
  b.send({t:'call',op:'mode',quiet:true});await b.where('call','mode')
  await a.denied(ask(a,b));await a.denied({t:'call',op:'offer',kind:'meet',to:c.id})
  await a.denied(ask(a,a))
  const cancelled=await offer(a,c,game)
  c.send({t:'call',op:'clear',id:cancelled});await cleared(a,c,cancelled)
  await c.denied({t,op:'visit',id:cancelled})
  const blocked=await offer(a,d,game)
  d.send({t:'block',on:true,id:a.id});await cleared(a,d,blocked)
  await d.denied({t,op:'visit',id:blocked})
  const id=await offer(a,e,game)
  assert.equal(f.messages.filter(m=>m.t==='call').length,0)
  const visit={t,op:'visit',id,game:'rally',code:'not-used'}
  await f.denied(visit)
  await e.denied({...visit,t:t==='ride'?'hunt':'ride'})
  await e.denied({t:'call',op:'accept',id})
  if(t==='ride'){
   a.send({t,op:'reset'})
   await cleared(a,e,id)
   await e.denied(visit)
   visit.id=await offer(a,g,game)
  }
  const who=t==='ride'?g:e
  const other=await offer(a,h,game)
  who.send(visit)
  const joined=await who.where(t,'joined')
  assert.notEqual(key.key,joined.key)
  if(t!=='ride')assert.equal(joined.code,key.code)
  await cleared(a,who,visit.id)
  await who.denied(visit)
  if(capacity===2){
   await cleared(a,h,other)
   await h.denied({t,op:'visit',id:other})
  }else{
   const joinedID=await offer(who,f,game)
   f.send({t,op:'visit',id:joinedID})
   assert.equal((await f.where(t,'joined')).code,key.code)
   a.send({t,op:'begin'})
   await cleared(a,h,other)
   await h.denied({t,op:'visit',id:other})
   await f.denied(ask(f,c))
  }
  console.log('✓',game,'invitation only once, quiet/withdraw/block/other player/different activity, reset or start')
 })
}
