// No remote targets. Sixteen real clients and one spectator in a temporary game.
import {localPlayers,look} from './lan-test.mjs'
import {yard} from '../shared/yard.mjs'
import {setTimeout as wait} from 'node:timers/promises'
import assert from 'node:assert/strict'
const hunt=(op,args={})=>({t:'hunt',op,...args})
const play=(p,op,args)=>p.send(hunt(op,args))
const see=(p,op,test,ms)=>p.where('hunt',op,test,ms)
const roster=(p,size,phase='lobby')=>see(p,'state',m=>m.group.length===size&&m.phase===phase)
const staysHome=p=>{
 for(const m of p.messages){
  if(m.t==='welcome'||m.t==='player'||m.t==='poses'){
   for(const q of m.players||m.poses||[m.player]){
    const r=q.pose||q
    assert.ok(!String(r.place).includes('图书馆')&&r.u!==1)
   }
  }
 }
}
await localPlayers(async ({connect})=>{
 const peers=await Promise.all(Array.from({length:16},()=>connect()))
 const host=peers[0],other=await connect()
 play(host,'create',{arena:'shelf'})
 const {code,key}=await see(host,'joined')
 const {own}=await roster(host,1)
 assert.equal(own,undefined)
 play(other,'list')
 assert.deepEqual((await see(other,'directory')).entries,[])
 play(host,'public',{open:true})
 await see(host,'state',m=>m.open)
 play(other,'list')
 assert.deepEqual((await see(other,'directory')).entries,[{code,arena:'shelf',size:1}])
 play(other,'list')
 await see(other,'directory')
 other.send({t:'block',id:host.id,on:true})
 await other.take('account')
 play(other,'list')
 assert.equal((await see(other,'directory')).entries.length,0)
 await other.denied(hunt('join',{code}))
 other.send({t:'block',id:host.id,on:false})
 await other.take('account')
 for(const p of peers.slice(1))play(p,'join',{code})
 const initial=await Promise.all(peers.map(p=>roster(p,16)))
 const keys=new Map([[host,key]])
 for(const p of peers.slice(1))keys.set(p,(await see(p,'joined')).key)
 assert.equal(new Set(keys.values()).size,16)
 await other.denied(hunt('join',{code}))
 await peers[1].denied(hunt('begin'))
 assert.ok(initial.every(r=>r.code===code&&r.group.every(q=>q.score==null)))
 console.log('✓ Unlisted rooms, listing visibility, block, 16 seats, host only')
 other.reset()
 play(host,'begin')
 const hide=await Promise.all(peers.map(p=>roster(p,16,'hide')))
 const f=yard('shelf')
 const starts=hide.map(m=>m.own)
 const search=peers[hide.findIndex(m=>m.me===m.first)]
 assert.ok(search)
 await Promise.all(peers.map(async (p,i)=>{
  const r=hide[i]
  assert.deepEqual(starts[i],f.spawns[r.me])
  assert.equal(r.group.some(q=>q.x||q.pos||q.key),false)
  assert.equal(p.messages.some(a=>Array.from(keys).some(([b,k])=>p!==b&&JSON.stringify(a).includes(k))),false)
  await p.denied({t:'chat',text:'隔离的消息'})
  // A stale public position packet must never teleport someone out of the game.
  p.move(r.own)
 }))
 const observer=await connect()
 assert.ok(observer.welcome.players.filter(p=>p.away).length===16)
 const walkers=peers.filter(p=>p!==search)
 const forced=walkers[0],n=peers.indexOf(forced)
 play(forced,'walk',{round:1,x:122,y:0,yaw:1.6,pitch:0,low:false})
 assert.deepEqual((await see(forced,'reset')).pos,starts[n])
 for(let i=0;i<12;i++){
  peers.forEach((p,j)=>play(p,'walk',{...starts[j],yaw:i*.35,pitch:.011,low:false,round:1}))
  await wait(100)
 }
 assert.ok(walkers.every(p=>p.messages.some(m=>m.op==='frame'&&m.near.length>0)))
 assert.ok(!search.messages.some(m=>m.op==='frame'))
 assert.ok(!other.messages.some(m=>m.t==='hunt'||m.t==='chat'))
 assert.ok(!observer.messages.some(m=>m.t==='hunt'||m.t==='chat'))
 for(const p of [other,observer,...peers])staysHome(p)
 // Reclaiming a disconnected seat needs the client-specific, non-shared key.
 const drop=walkers[1],before=hide[peers.indexOf(drop)]
 await drop.close()
 await see(search,'state',m=>m.group.find(q=>q.n===before.me)?.away)
 await observer.denied(hunt('resume',{code,key:keys.get(search)}))
 const fresh=await connect({t:'guest',nick:'复到',look})
 play(fresh,'resume',{code,key:keys.get(drop)})
 const re=await roster(fresh,16,'hide')
 assert.equal(re.me,before.me)
 assert.equal(re.own.x,before.own.x)
 assert.equal(re.own.y,before.own.y)
 assert.ok(re.group.every(q=>!q.away))
 console.log('✓ Sixteen game streams, no blindfold leak, no public poses, resume')
 await see(search,'state',m=>m.phase==='seek',19200)
 await see(search,'frame',m=>m.near.length>=1)
 play(search,'hint',{round:1})
 const clue=await see(search,'clue')
 assert.ok(Number.isInteger(clue.sector)&&clue.x==null&&clue.y==null&&clue.band<3)
 fresh.send({t:'block',id:search.id,on:true})
 await see(fresh,'left')
 await see(search,'state',m=>m.phase==='seek'&&m.group.length===15)
 for(const p of [observer,other,fresh])staysHome(p)
 const again=await connect()
 assert.equal(again.welcome.players.filter(p=>p.away).length,15)
 assert.ok(!observer.messages.some(m=>m.t==='hunt'))
 for(const p of peers)if(p!==drop)play(p,'leave')
 await Promise.all(peers.filter(p=>p!==drop).map(p=>see(p,'left')))
 const after=await connect()
 assert.ok(!after.welcome.players.some(p=>p.away))
 console.log('✓ Real clock, clues without coordinates, leave on block, no ghosts')
})
