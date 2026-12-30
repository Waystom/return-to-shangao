// 64 simultaneous, opt-in sprinters. All clients use the real packed
// movement stream, stopping on a bad place cache or missing participant.
import {localPlayers,look} from './lan-test.mjs'
import {poseVersion,PoseStream} from '../shared/pose-stream.mjs'
import {WebSocket} from 'ws'
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {monitorEventLoopDelay} from 'node:perf_hooks'
import assert from 'node:assert/strict'

const total=64,groupSize=8,clients=[],bench=monitorEventLoopDelay({resolution:11})
let measuring=false
async function until(pred,ms=5500){
 const t=performance.now()
 while(!pred()){
  assert.ok(performance.now()-t<ms,'timed out, '+clients.flatMap(p=>p.err).slice(0,4).join())
  await delay(7)
 }
}
const sizes={}
let raw=0,poses=0
function add(t,n){sizes[t]=(sizes[t]||0)+n;raw+=n}
async function peer(origin,i){
 const socket=new WebSocket(origin+'/live',{origin}),stream=new PoseStream()
 const p={i,socket,err:[],members:new Map(),heats:new Set(),cmds:0,state:null,bytes:0}
 const send=m=>socket.send(JSON.stringify(m))
 p.op=(op,other)=>send({t:'race',op,game:p.state?.game,...other})
 socket.on('message',(b,packed)=>{
  if(measuring)p.bytes+=b.byteLength
  if(packed){
   const data=stream.read(new Uint8Array(b).buffer)
   if(measuring){add('movement',b.byteLength);poses+=data.poses.length}
   for(const r of data.poses)p.members.set(r.id,{...p.members.get(r.id),pose:r})
   return
  }
  const m=JSON.parse(b);stream.event(m)
  if(measuring)add(m.op||m.t,b.byteLength)
  if(m.t==='error'||m.t==='bye'){p.err.push(m.message);return}
  if(m.t==='welcome'){
   p.id=m.id
   for(const r of m.players)p.members.set(r.id,r)
  }
  if(m.t==='player')p.members.set(m.player.id,m.player)
  if(m.t==='race'){
   if(m.op==='probe')p.op('echo',{n:m.n})
   if(m.op==='state'){
    p.state=m
    if(m.phase==='run')p.zero=performance.now()-m.elapsed
   }
   if(m.op==='sync')p.heats.add(m.game)
   if(m.op==='press'){assert.ok(m.ok);p.cmds++}
   if(m.op==='out')p.state=null
  }
 })
 await once(socket,'open')
 send({t:'guest',nick:'同场'+i,look,poseFormat:poseVersion})
 return p
}
await localPlayers(async({port})=>{
 for(let i=0;i<total;i+=16)
  clients.push(...await Promise.all(Array.from({length:16},(_,j)=>peer('http://127.0.0.1:'+port,i+j))))
 await until(()=>clients.every(p=>p.id&&p.members.size===total))
 const hosts=clients.filter(p=>p.i%groupSize===0)
 for(const p of hosts)p.op('create',{mode:100})
 await until(()=>hosts.every(p=>p.state?.code))
 for(const p of clients)if(p.i%groupSize)p.op('join',{code:hosts[Math.floor(p.i/groupSize)].state.code})
 await until(()=>clients.every(p=>p.state?.group.length===groupSize))
 for(const p of hosts)p.op('gun')
 await until(()=>clients.every(p=>p.state?.phase==='run'))
 assert.equal(new Set(clients.map(p=>p.state.game)).size,hosts.length)
 const zero=Math.max(...clients.map(p=>p.zero))
 const start=async t=>delay(Math.max(0,zero+t-performance.now()))
 await start(-155)
 measuring=true;bench.enable()
 const actions=[[102,true],[3020,false],[4300,true],[7230,false],[8460,true]]
 for(const [j,[at,down]] of actions.entries()){
  await start(at)
  for(const p of clients)p.op('hold',{seq:j+1,down})
 }
 await until(()=>clients.every(p=>p.state.phase==='done'),8800)
 measuring=false;bench.disable()
 console.log('duration',Math.round(performance.now()-zero),'ms, p99 event loop',Math.round(bench.percentile(99)/1e6),'ms',
  'bytes',raw,'max per client',Math.max(...clients.map(p=>p.bytes)),'pose count',poses,sizes)
 assert.equal(poses,0,'racing peers were sent duplicate movement samples')
 assert.ok(raw<1750000,'a clean 64-runner heat must stay under the transport budget')
 for(const p of clients){
  assert.deepEqual(p.err,[])
  assert.equal(p.socket.readyState,1)
  assert.equal(p.heats.size,1)
  assert.equal(p.cmds,groupSize*actions.length)
  assert.ok(p.heats.has(p.state.game))
  const first=hosts[Math.floor(p.i/groupSize)]
  assert.deepEqual(p.state.h,first.state.h)
  assert.ok(p.state.h.rows.every(r=>r.finish<17600))
 }
 // A sprint participant does not need duplicate public poses during a run.
 // On leaving, the outside world must be up to date even if it stopped.
 clients[0].op('leave')
 await until(()=>!clients[0].state)
 await until(()=>clients.slice(1).every(p=>clients[0].members.get(p.id)?.pose.y<99.1))
 for(const p of clients.slice(1))p.op('leave')
 await until(()=>clients.every(p=>!p.state))
 await until(()=>clients.every(p=>[...p.members.values()].every(r=>!r.racing)))
 await Promise.all(clients.map(async p=>{p.socket.close();await once(p.socket,'close')}))
 console.log('PASS eight independent sprint heats, 64 arrivals, identical results within groups, full visibility on exit')
})
