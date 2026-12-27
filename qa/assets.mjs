// node qa/assets.mjs — simulated Fetch, no HTTP server or external network.
import assert from 'node:assert/strict'
import {statSync} from 'node:fs'
import {chunkBytes} from '../shared/chunk.mjs'

const keys=['contact.bin','world124.bin','daylight.bin','paper.png'].map(s=>'assets/'+s)
const names=Object.fromEntries(keys.map((key,i)=>[key,{
 bytes:statSync(new URL('../docs/'+key,import.meta.url)).size,hash:String(i+1).padStart(16,'0')
}]))
const parts=Object.values(names).reduce((n,m)=>n+Math.ceil(m.bytes/chunkBytes),0)
const total=Object.values(names).reduce((sum,m)=>sum+m.bytes,0)
const original={setTimeout,fetch}
globalThis.__SG_PACK__=names
globalThis.document={getElementById:()=>null}
const immediate=()=>new Promise(resolve=>setImmediate(resolve))
const value=(key,i)=>keys.indexOf(key)*10+i+21
let revision=0

async function scenario(title,{staticHost=false,errors={},save=false,fail=false}={}){
 const seen=new Map(),events=[],retries=[],delays=[]
 let active=0,peak=0
 Object.defineProperty(navigator,'connection',{configurable:true,value:{saveData:save}})
 // Keep genuine timers, compress only the downloader's watchdog and backoff.
 globalThis.setTimeout=(fn,ms,...args)=>{
  if(ms===18000)return original.setTimeout(fn,title==='timeout'?250:3000,...args)
  if(ms>=450){delays.push(ms);return original.setTimeout(fn,2,...args)}
  return original.setTimeout(fn,ms,...args)
 }
 globalThis.fetch=async(path,{signal,cache}={})=>{
  const u=new URL(path,'https://mock.invalid/')
  const key=u.pathname.slice(1),meta=names[key],index=u.searchParams.get('part')
  const id=keys.indexOf(key)+':'+index
  const count=(seen.get(id)||0)+1
  seen.set(id,count)
  assert.equal(u.searchParams.get('v'),meta.hash)
  if(count>1){assert.equal(cache,'reload');retries.push(id)}
  else assert.equal(cache,undefined)
  active++;peak=Math.max(peak,active)
  let open=true
  const finish=()=>{if(open)active--;open=false}
  signal.addEventListener('abort',finish,{once:true})
  await immediate()
  const error=errors[id]?.[count-1]
  if(error==='timeout')return new Promise((resolve,reject)=>{
   signal.addEventListener('abort',()=>reject(signal.reason),{once:true})
  })
  if(error==='disconnect'){finish();throw new TypeError('network')}
  if(typeof error==='number'){
   finish()
   return new Response(null,{status:error,headers:{'Retry-After':'2'}})
  }
  const full=staticHost||index===null
  const from=full?0:Number(index)*chunkBytes
  const remaining=Math.min(meta.bytes-from,full?Infinity:chunkBytes)
  const length=error==='short'?remaining-117:remaining
  let sent=0
  return new Response(new ReadableStream({
   async pull(controller){
    await immediate()
    if(!open)return
    if(sent&&error==='stream'){finish();controller.error(Error('disconnect'));return}
    if(sent&&error==='stall')return new Promise(resolve=>signal.addEventListener('abort',resolve,{once:true}))
    if(sent===length){finish();controller.close();return}
    const size=Math.min(128*1024,length-sent)
    const i=Math.floor((from+sent)/chunkBytes)
    controller.enqueue(new Uint8Array(size).fill(value(key,i)))
    sent+=size
   },
   cancel:finish
  }),{headers:full||error==='stripped'?{}:{'X-Asset-Part':error==='wrong'?'52':index}})
 }

 const {loading,getAsset}=await import('../src/assets.mjs?mock='+(++revision))
 loading((pct,s)=>events.push({pct,...s}))
 const results=await Promise.allSettled([...keys,keys[1]].map(async key=>{
  const response=await getAsset('./'+key)
  assert.equal(response.headers.get('content-type'),key.endsWith('.png')?'image/png':'application/octet-stream')
  const bytes=new Uint8Array(await response.arrayBuffer())
  assert.equal(bytes.length,names[key].bytes)
  for(let pos=0;pos<bytes.length;pos+=chunkBytes){
   const part=bytes.subarray(pos,pos+chunkBytes),n=value(key,pos/chunkBytes)
   assert.equal(part[0],n)
   assert.equal(part.at(-1),n)
  }
 }))
 loading(null)
 await immediate()
 assert.equal(active,0)
 assert.equal(peak,save?2:4)
 assert.equal(events.at(-1).retrying,0)
 for(const [i,v] of events.entries()){
  assert.equal(v.total,total)
  assert(v.bytes>=0&&v.bytes<=total&&v.retrying>=0&&v.retrying<=parts)
  assert.equal(v.pct,Math.min(v.retrying?99:100,Math.floor(v.bytes/total*100)))
  assert(i===0||events[i-1].bytes<=v.bytes)
 }
 if(fail){
  assert.equal(results.filter(r=>r.status==='rejected').length,1)
  assert(events.at(-1).pct<100)
 }else{
  for(const result of results)if(result.status==='rejected')throw result.reason
  assert.deepEqual(events.at(-1),{bytes:total,total,pct:100,retrying:0})
  assert.equal(events.filter(v=>v.pct===100).length,1)
 }
 console.log('✓',title,'requests',[...seen.values()].reduce((a,b)=>a+b,0),'peak',peak,'retrying',Math.max(...events.map(e=>e.retrying)))
 return {events,seen,retries,delays}
}

try{
 const warm=await scenario('versioned parts')
 assert.equal(warm.seen.size,parts)
 assert.equal(warm.retries.length,0)
 const plain=await scenario('static server',{staticHost:true,save:true})
 assert.deepEqual([...plain.seen.values()],[1,1,1,1])
 const unsupported=await scenario('unsupported part query',{errors:{'1:0':[404]}})
 assert.equal(unsupported.seen.get('1:null'),1)
 assert.equal(unsupported.seen.has('1:1'),false)
 const stripped=await scenario('part header removed',{errors:{'0:0':['stripped']}})
 assert.equal(stripped.seen.get('0:null'),1)
 assert.equal(stripped.seen.has('0:1'),false)
 const transient=await scenario('transient errors',{errors:{
  '0:1':['short'],'1:1':['stream',503],'2:2':[429],'2:1':['disconnect'],'3:1':['wrong']
 }})
 assert.deepEqual(transient.retries.sort(),['0:1','1:1','1:1','2:1','2:2','3:1'])
 assert.equal(transient.seen.size,parts)
 assert(transient.events.some(e=>e.retrying>=2))
 assert(transient.delays.includes(2000))
 const stalled=await scenario('timeout',{errors:{'0:1':['timeout'],'2:1':['stall']}})
 assert.deepEqual(stalled.retries.sort(),['0:1','2:1'])
 const exhausted=await scenario('bounded retries',{errors:{'0:1':[502,502,502]},fail:true})
 assert.equal(exhausted.seen.get('0:1'),3)
 const denied=await scenario('HTTP 403',{errors:{'0:0':[403]},fail:true})
 assert.equal(denied.seen.get('0:0'),1)
 assert.equal(denied.retries.length,0)
}finally{
 Object.assign(globalThis,original)
 delete globalThis.document
 delete globalThis.__SG_PACK__
 delete navigator.connection
}
