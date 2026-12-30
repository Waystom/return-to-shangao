// Run locally on random loopback ports. The two versions run sequentially.
// No private game server, live account or production database is used.
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdirSync,mkdtempSync,copyFileSync,cpSync,rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { WebSocket } from 'ws'
import {PoseStream,poseVersion} from '../shared/pose-stream.mjs'

const base=fileURLToPath(new URL('../',import.meta.url))
const versions=process.argv[2]?[Number(process.argv[2])]:[120,125]
const seconds=Number(process.argv[3]||12)
assert.ok(versions.every(v=>v===120||v===125)&&Number.isInteger(seconds)&&seconds>=5&&seconds<=60,
  'Usage: node qa/load.mjs [120|125] [seconds, 5..60]')
const now=()=>performance.now()
const until=t=>sleep(Math.max(0,t-now()))
const percentile=(xs,k)=>Number(xs.sort((a,b)=>a-b)[Math.max(0,Math.ceil(xs.length*k)-1)]?.toFixed(1))
const round=n=>Math.round(n*10)/10
const ns=seconds*10
async function server(v,temp){
  // Frozen 120 copies are from the unmodified 121 starter tree, checked in
  // before editing. Shared parser, database and auth files were unchanged.
  let module=join(base,'server/start.mjs')
  if(v===120){
    cpSync(join(base,'server'),join(temp,'server'),{recursive:true,filter:s=>!s.endsWith('hoops.mjs')})
    for(const file of ['start','http','campus']){
      copyFileSync(join(base,'qa/base120',file+'.mjs'),join(temp,'server',file+'.mjs'))
    }
    cpSync(join(base,'shared'),join(temp,'shared'),{recursive:true})
    mkdirSync(join(temp,'docs'))
    module=join(temp,'server/start.mjs')
  }
  const child=spawn(process.execPath,[module],{
    cwd:base,stdio:['ignore','pipe','inherit'],
    env:{...process.env,HOST:'127.0.0.1',PORT:'0',DATA_DIR:join(temp,'save'),MAX_PLAYERS:'64',
      PUBLIC_ORIGIN:'',WEATHER:'off'}
  })
  const exited=once(child,'exit')
  try{
    const url=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(Error('No loopback address')),10000)
      child.stdout.on('data',d=>{
        const address=/http:\/\/127\.0\.0\.1:[0-9]+/.exec(d.toString())
        if(address){clearTimeout(timeout);resolve(address[0])}
      })
      exited.then(()=>{clearTimeout(timeout);reject(Error('Server exited before becoming ready'))})
    })
    return {url,async close(){child.kill('SIGTERM');assert.equal((await exited)[0],0)}}
  }catch(e){child.kill('SIGTERM');throw e}
}

function pose(i,dense,k,angle,action){
  // Each spread cluster has three players. In both patterns the same player
  // has the same displacement at every tick, and the same two close peers.
  const g=Math.floor(i/3),radius=dense?1.82:1.35
  const x=dense?-5+(g%5)*4.3:-205+(g%4)*83
  const y=dense?105+Math.floor(g/5)*4.3:-67+Math.floor(g/4)*83
  const a=k*.154,b=i%3*Math.PI*2/3
  return {x:x+radius*Math.cos(b)+1.7*Math.cos(a),y:y+radius*Math.sin(b)+1.7*Math.sin(a),
    z:.11,u:0,yaw:angle,pitch:.063+Math.sin(a)*.021,action,place:'北校区',zone:'campus'}
}

async function run(v){
  const temp=mkdtempSync(join(base,'qa/.load-'))
  let service,errors=[],clients=[],ids=new Map(),stats=null
  try{
    service=await server(v,temp)
    const began=now(),url=service.url
    async function add(i) {
      // V120 has 40 logins/minute from one source. Make room for replenishment.
      if(i>=38)await until(began+(i-37)*1550)
      const ws=new WebSocket(url+'/live',{origin:url})
      const peer={ws,id:'',i}
      clients.push(peer)
      await once(ws,'open',{signal:AbortSignal.timeout(5000)})
      const stream=new PoseStream(),packed=v===125&&!process.argv.includes('--legacy')
      ws.send(JSON.stringify({t:'guest',poseFormat:packed?poseVersion:0,look:{hair:2}}))
      const hello=JSON.parse(String((await once(ws,'message',{signal:AbortSignal.timeout(5000)}))[0]))
      assert.equal(hello.t,'welcome',hello.message)
      stream.event(hello);assert.equal(!!hello.poseStream,packed)
      peer.id=hello.id;ids.set(peer.id,i)
      ws.on('error',err=>errors.push(err.message))
      ws.on('message',(buf,binary)=>{
        const at=now(),m=binary?stream.read(buf):JSON.parse(String(buf))
        if(!binary)stream.event(m)
        if(m.t==='error'||m.t==='bye')errors.push(m.message)
        if(m.t!=='poses'||!stats)return
        const s=stats
        if(!s.stopping){
          s.bytes+=buf.length;s.batches++;s.records+=m.poses.length
        }
        for(const p of m.poses){
          const sender=ids.get(p.id)
          if(sender===i)continue
          if(s.stopping){
            if(p.action==='idle'&&Math.abs(p.yaw-3)<.0001 && !s.final[i].has(sender)){
              s.final[i].add(sender)
              s.stopLags.push(at-s.stopping)
            }
            continue
          }
          // A unique yaw per input links each non-self pose to its send time.
          const tick=Math.round(p.yaw*1000)-100
          if(tick<0||tick>=ns||s.sent[tick]?.[sender]==null)continue
          const lag=at-s.sent[tick][sender]
          if(Math.floor(i/3)===Math.floor(sender/3))s.lags.push(lag)
        }
      })
    }
    async function pattern(n,dense){
      const send=(k,angle,action)=>{
        const stamps=[]
        for(const c of clients){
          const data=JSON.stringify({t:'move',pose:pose(c.i,dense,k,angle,action)})
          stamps[c.i]=now()
          c.ws.send(data)
        }
        return stamps
      }
      const start=now()+1250
      for(let k=-12;k<0;k++){
        await until(start+k*100)
        send(k,-1,'run')
      }
      await until(start)
      const s=stats={bytes:0,batches:0,records:0,lags:[],sent:[],stopping:0,
        final:clients.map(()=>new Set()),stopLags:[]}
      for(let k=0;k<ns;k++){
        if(k) await until(start+k*100)
        s.sent[k]=send(k,(100+k)/1000,'run')
      }
      await until(start+ns*100)
      s.stopping=now()
      send(ns,3,'idle')
      const expected=n*(n-1)
      for(let k=0;k<120&&s.stopLags.length<expected;k++)await sleep(20)
      stats=null
      assert.deepEqual(errors,[])
      assert.equal(s.stopLags.length,expected,'Not all terminal poses were delivered')
      const count=(await fetch(url+'/health').then(r=>r.json())).online
      assert.equal(count,n)
      const elapsed=(s.stopping-start)/1000
      const out={v,n,format:v===125&&!process.argv.includes('--legacy')?'SG1':'JSON',pattern:dense?'dense':'spread',seconds:round(elapsed),inputs:n*ns,
        bytes:s.bytes,KiBps:round(s.bytes/1024/elapsed),batches:s.batches,records:s.records,
        closeHz:round(s.lags.length/n/2/elapsed),p50ms:percentile(s.lags,.5),p95ms:percentile(s.lags,.95),
        stopSeen:s.stopLags.length,stopMaxMs:percentile(s.stopLags,1)}
      assert.ok(out.closeHz>0)
      console.log(JSON.stringify(out))
    }
    for (const n of [30,60]){
      for(let i=clients.length;i<n;i++)await add(i)
      await pattern(n,false)
      await pattern(n,true)
    }
  }finally{
    for(const c of clients)c.ws.terminate()
    try {await service?.close()}finally{rmSync(temp,{recursive:true,force:true})}
  }
}
for(const v of versions)await run(v)
