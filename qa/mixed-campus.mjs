// A single address, a private temporary database and a loopback-only server.
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {localPlayers,look} from './lan-test.mjs'
import {startSpot} from '../shared/football.mjs'

const cmd=(p,t,op,args)=>p.send({t,op,...args})
async function playball(team){
 for(const [i,p] of team.entries()){
  const s=startSpot()
  p.move({...s,x:s.x+(i===0?0:i-8.5)})
  cmd(p,'pitch','join')
 }
 await Promise.all(team.map(p=>p.where('pitch','state',m=>m.active&&m.n===16)))
 const [a]=team
 cmd(a,'pitch','prepare')
 await wait(550)
 cmd(a,'pitch','shoot')
 await Promise.all(team.map(p=>p.where('pitch','state',m=>m.hit?.kind==='shoot'&&m.hit.who===a.id)))
}
async function search(team,arena,coop){
 const [host,...rest]=team
 cmd(host,'hunt',coop?'team':'create',{arena})
 const {code}=await host.where('hunt','joined')
 for(const p of rest)cmd(p,'hunt','join',{code})
 await host.where('hunt','state',g=>g.phase==='lobby'&&g.group.length===team.length)
 cmd(host,'hunt','begin')
 const phase=coop?'planes':'hide'
 for(const p of team){
  const g=await p.where('hunt','state',m=>m.phase===phase&&m.group.length===team.length)
  assert.ok(g.arena===arena&&g.own&&g.group.every(m=>!m.pos&&!m.key))
 }
}
async function rally([a,b]){
 cmd(a,'bird','create',{style:'rally'})
 const {code}=await a.where('bird','joined')
 cmd(b,'bird','join',{style:'rally',code})
 await b.where('bird','joined')
 cmd(a,'bird','begin')
 const [first,second]=await Promise.all([a,b].map(p=>p.where('bird','state',m=>m.phase==='play'&&m.group.length===2)))
 assert.deepEqual(first.flight,second.flight)
}
async function ride([a,b]){
 cmd(a,'ride','start',{from:'gate',d:1})
 const {code}=await a.where('ride','state')
 cmd(b,'ride','join',{code})
 await b.where('ride','state',v=>v.people.length===2)
 cmd(a,'ride','pace',{gear:'ride'})
 await b.where('ride','state',m=>m.s>0&&m.gear==='ride')
}
async function walk(team){
 for(let i=0;i<25;i++){
  for(const p of team)p.move({...p.me.pose,x:p.me.pose.x+i*.15,action:'walk'})
  await wait(100)
 }
 for(const p of team)p.move({...p.me.pose,x:p.me.pose.x+3.6,action:'idle'})
}
await localPlayers(async({connect,port})=>{
 const status=async(path='/health')=>fetch('http://127.0.0.1:'+port+path).then(r=>r.json())
 const guest={t:'guest',continuity:1,look}
 const all=await Promise.all(Array.from({length:64},(_,i)=>connect({...guest,nick:'校园'+i})))
 assert.equal((await status()).online,64)
 const extra=await connect(null)
 assert.match(await extra.denied(guest),/满员/)
 await extra.close()
 const old=all.splice(-10)
 await Promise.all(old.map(p=>p.close()))
 const back=await Promise.all(old.map(p=>connect({...guest,pass:p.welcome.pass})))
 for(const [i,p] of back.entries()){
  assert.equal(p.id,old[i].id)
  assert.ok(p.welcome.pass&&p.welcome.pass!==old[i].welcome.pass)
 }
 all.push(...back)
 assert.equal(new Set(all.map(p=>p.id)).size,64)
 console.log('✓ One network, 64 guests, capacity enforced, 10/10 immediate returns with same identities and rotated passes')
 const pairs=(offset,activity)=>Array.from({length:4},(_,i)=>activity(all.slice(offset+i*2,offset+i*2+2)))
 await Promise.all([
  playball(all.slice(0,16)),search(all.slice(16,32),'wing',false),search(all.slice(32,38),'meal',true),
  ...pairs(38,rally),...pairs(46,ride),walk(all.slice(54))
 ])
 console.log('✓ Concurrent football 16, hide and seek 16, paper planes 6, badminton 4×2, bicycle 4×2, walking 10')
 all.forEach((p,n)=>p.send({t:'probe',n}))
 await Promise.all(all.map((p,n)=>p.take('probe',m=>m.n===n)))
 for(const p of all)assert.ok(!p.messages.some(m=>m.t==='error'))
 for(const p of back)assert.ok(!p.messages.some(m=>['bird','hunt','ride'].includes(m.t)))
 const board=await status('/play')
 assert.equal(board.online,64)
 assert.ok(!JSON.stringify(board.games).includes('"code"'))
 await Promise.all(all.map(p=>p.close()))
 await wait(70)
 const h=await status()
 assert.equal(h.online,0)
 assert.equal(h.quiz,0)
 console.log('✓ 64/64 heartbeat replies, no activity messages to walkers, empty after exit')
})
