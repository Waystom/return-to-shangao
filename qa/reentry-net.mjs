import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {localPlayers,look} from './lan-test.mjs'
import {GuestPasses} from '../server/guest-pass.mjs'

let clock=2400
const passes=new GuestPasses(()=>clock)
const stub={guest:true,id:'g',name:'天',balance:50,safe:{x:4}}
const ticket=passes.issue(stub)
passes.drop(stub)
clock+=25000
assert.equal(passes.claim(ticket,new Map()),undefined)
for(let i=0;i<131;i++){passes.issue(stub);passes.drop(stub)}
assert.equal(passes.waiting.size,128)
clock+=25001;passes.expire()
assert.equal(passes.waiting.size,0)
assert.equal(passes.issue({guest:false}),undefined)

const guest={t:'guest',nick:'以澄',look,continuity:1}
const tryAgain=(old)=>({...guest,pass:old.welcome.pass})
await localPlayers(async({connect,port})=>{
 const state=async()=>await (await fetch('http://127.0.0.1:'+port+'/health')).json()
 const a=await connect(guest),peer=await connect()
 assert.equal(peer.welcome.probe,undefined)
 assert.equal(a.welcome.probe,1)
 assert.match(a.welcome.pass,/^[\w-]{32}$/)
 assert(!JSON.stringify(peer.messages).includes(a.welcome.pass))
 assert(!JSON.stringify(a.welcome.players).includes(a.welcome.pass))
 a.send({t:'probe',n:8.1})
 a.send({t:'probe',n:65536})
 a.send({t:'probe',n:205,nonsense:{pass:'ignore'}})
 assert.deepEqual(await a.take('probe'),{t:'probe',n:205})
 a.send({t:'buy',item:'tea'})
 const data=(await a.take('account')).account
 a.send({t:'block',id:peer.id,on:true})
 const blocked=(await a.take('account')).account.blocked
 assert.equal(blocked[0].id,peer.id)
 const blockedLogin=async msg=>{
  const other=await connect(null)
  other.send(msg)
  const err=await other.take('error')
  assert(err.retryable)
  await other.close()
 }
 await blockedLogin({...guest,pass:randomUUID()})
 await blockedLogin({...guest,pass:'-'.repeat(32)})
 await blockedLogin({...guest,continuity:0,pass:a.welcome.pass})
 const b=await connect(tryAgain(a))
 await a.take('bye')
 assert.equal(b.id,a.id)
 assert.notEqual(b.welcome.pass,a.welcome.pass)
 assert.deepEqual(b.welcome.account.blocked,blocked)
 assert.deepEqual(b.welcome.account.bag,data.bag)
 assert.equal(b.welcome.account.balance,data.balance)
 assert.equal(b.me.name,a.me.name)
 assert.equal((await state()).online,2)
 await blockedLogin(tryAgain(a))
 await b.close()
 const c=await connect(tryAgain(b))
 assert.equal(c.id,b.id);assert.notEqual(c.welcome.pass,b.welcome.pass)
 assert.equal((await state()).online,2)
 await peer.close()
 const replay=await connect(tryAgain(b))
 assert.notEqual(replay.id,b.id)
 assert.deepEqual(replay.welcome.account.blocked,[])
 assert(!JSON.stringify(replay.messages).includes(c.welcome.pass))
 c.send({t:'logout'})
 await c.take('bye')
 await c.close()
 const loggedOut=await connect(tryAgain(c))
 assert.notEqual(loggedOut.id,c.id)
 console.log('✓ Guest re-entry, same ID after silent loss or explicit drop, full room, expiry, 128 bound, logout, new key, isolation and replay')
},{capacity:2})
await localPlayers(async({connect})=>{
 const user=await connect({t:'register',name:'小舟',password:randomUUID(),look,continuity:1})
 assert.equal(user.welcome.pass,undefined)
 const resumed=await connect({t:'resume',token:user.welcome.token,continuity:1})
 assert.equal(resumed.id,user.id)
 assert.equal(resumed.welcome.probe,1)
 assert.equal(resumed.welcome.pass,undefined)
 const extra=await connect({...guest,pass:user.welcome.token})
 assert.notEqual(extra.id,user.id)
 assert(extra.me.guest)
 assert(!JSON.stringify(extra.messages).includes(user.welcome.token))
 console.log('✓ Registered profile continuity remains separate')
})
