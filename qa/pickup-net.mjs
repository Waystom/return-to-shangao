import {localPlayers} from './lan-test.mjs'
import {pickupGames} from '../shared/pickup-games.mjs'
import assert from 'node:assert/strict'

const pick=(p,t,game,host=false)=>{
 p.send({t,op:'match',game,host})
 return p.where(t,'joined')
}
const board=p=>{p.send({t:'play'});return p.take('play')}
await localPlayers(async({connect,port})=>{
 const get=async()=>{
  const r=await fetch('http://127.0.0.1:'+port+'/play')
  assert.equal(r.status,200);assert.equal(r.headers.get('cache-control'),'no-store')
  const j=await r.json()
  assert.deepEqual(Object.keys(j).sort(),['capacity','games','ok','online'])
  for(const q of j.games)assert.deepEqual(Object.keys(q).sort(),['count','id','largest'])
  return j.games
 }
 const a=await connect(),b=await connect(),c=await connect(),d=await connect(),e=await connect()
 assert.deepEqual(await get(),[])
 await c.denied({t:'hunt',op:'match',game:'rally',host:true})
 await c.denied({t:'bird',op:'match',game:'rally',host:'true'})
 await c.denied({t:'bird',op:'match',game:'rally',host:false})
 await c.denied({t:'hunt',op:'match',game:'hide-wing',host:false})
 a.send({t:'hunt',op:'create',arena:'wing'})
 const invite=await a.where('hunt','joined')
 b.send({t:'bird',op:'create',style:'duel'})
 const key=await b.where('bird','joined')
 assert.deepEqual(await get(),[]);assert.deepEqual((await board(c)).games,[])
 a.send({t:'hunt',op:'public',open:true});b.send({t:'bird',op:'public',open:true})
 await a.where('hunt','state',g=>g.open);await b.where('bird','state',g=>g.open)
 const view=await get()
 assert.equal(view.length,2);assert.deepEqual((await board(c)).games,view)
 assert.ok(!JSON.stringify(view).includes(invite.code))
 c.send({t:'block',id:b.id,on:true})
 await c.take('account')
 assert.deepEqual((await board(c)).games.map(v=>v.id),['hide-wing'])
 assert.ok((await c.denied({t:'bird',op:'match',game:'duel',host:false})).includes('可加入'))
 assert.equal((await pick(d,'bird','duel')).code,key.code)
 assert.deepEqual((await get()).map(q=>q.id),['hide-wing'])
 a.send({t:'hunt',op:'public',open:false})
 await a.where('hunt','state',g=>!g.open)
 await e.denied({t:'hunt',op:'match',game:'hide-wing',host:false})
 const newGame=await pick(c,'hunt','hide-wing',true)
 assert.notEqual(newGame.code,invite.code)
 assert.equal((await pick(e,'hunt','hide-wing',true)).code,newGame.code)
 assert.deepEqual(await get(),[{id:'hide-wing',count:1,largest:2}])
 c.send({t:'hunt',op:'begin'})
 await c.where('hunt','state',g=>g.phase==='hide')
 assert.deepEqual(await get(),[])
 console.log('✓ board with no names, keys or private games, block, filled duel, host consent, close and join race')
})
await localPlayers(async({connect})=>{
 for(const {sport,id,mode} of pickupGames){
  const a=await connect(),b=await connect()
  if(sport==='fly'){
   a.send({t:sport,op:'match',host:true})
   const v=await a.where(sport,'state')
   b.send({t:sport,op:'match',host:false})
   const r=await b.where(sport,'state')
   assert.ok(v.open&&!r.open&&r.group.length===2&&v.game===r.game&&!r.code)
   continue
  }
  if(sport==='race'){
   a.send({t:sport,op:'match',mode,host:true})
   const v=await a.where(sport,'state')
   b.send({t:sport,op:'match',mode,host:false})
   const r=await b.where(sport,'state')
   assert.ok(r.open&&v.open&&r.mode===mode&&r.code===v.code&&r.group.length===2)
   continue
  }
  const q=await pick(a,sport,id,true)
  assert.equal((await pick(b,sport,id)).code,q.code)
  const v=await b.where(sport,'state')
  assert.equal(v.group.length,2);assert.ok(v.open)
  if(sport==='bird')assert.equal(v.style,id)
  else{assert.ok(id.endsWith(v.arena));assert.equal(v.team,id.startsWith('planes'))}
 }
 console.log('✓ all configured public options share a room with the right mode and venue')
})
