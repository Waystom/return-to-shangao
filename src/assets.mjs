// One queue covers all boot assets, including response bodies and retries.
import {chunkBytes} from '../shared/chunk.mjs'
const manifest=typeof __SG_PACK__==='undefined'?{}:__SG_PACK__
const connection=globalThis.navigator?.connection
const limit=connection?.saveData||connection?.effectiveType?.endsWith('2g')?2:4
const pending=[]
let active=0,files,tracking=null
async function slot(fn){
 if(active>=limit)await new Promise(resolve=>pending.push(resolve))
 else active++
 try{return await fn()}
 finally{if(pending.length)pending.shift()();else active--}
}
function report(s){
 if(!s||s!==tracking||!s.total)return
 const {bytes,total,retrying}=s
 const pct=Math.min(retrying?99:100,Math.floor(bytes*100/total))
 if(pct===s.last&&retrying===s.lastRetries)return
 s.last=pct;s.lastRetries=retrying
 s.progress(pct,{bytes,total,retrying})
}
let warm=null
function group(progress,selected){
 const include=key=>!selected||selected.includes(key.slice(7))
 return {progress,bytes:0,last:-1,retrying:0,assets:new Map(),include,selected,
  total:Object.keys(manifest).reduce((n,k)=>n+(include(k)?manifest[k].bytes:0),0)}
}
// Only after the player has requested entry and WebGL is available.
// Start the three public files while the WebSocket joins. No identity, API
// responses or private stories pass through this cache.
export function warmEntry(selected){
 if(warm||tracking||files&&Object.keys(files).length)return
 const state=warm=group(()=>{},selected)
 for(const name of selected){
  const key='assets/'+name
  if(!manifest[key])continue
  const pending=download(key,'./'+key,manifest[key],state)
  state.assets.set(key,pending)
  pending.catch(()=>{if(warm===state)warm=null})
 }
 setTimeout(()=>{if(warm===state)warm=null},30000)
}
export function loading(progress,selected){
 if(!progress){tracking=null;return}
 if(warm&&selected===warm.selected){
  tracking=warm;warm=null
  tracking.progress=progress;tracking.last=-1
 }else tracking=group(progress,selected)
 report(tracking)
}
const pause=ms=>new Promise(resolve=>setTimeout(resolve,ms))
class Permanent extends Error {}
function backoff(attempt,after){
 const delay=450*2**attempt+Math.random()*250
 if(!after)return delay
 const requested=Number.isFinite(+after)?+after*1000:Date.parse(after)-Date.now()
 return Math.max(delay,Math.min(15000,requested||0))
}
async function download(key,path,meta,s){
 const url=path+'?v='+meta.hash
 const type=key.endsWith('.png')?'image/png':key.endsWith('.webp')?'image/webp':'application/octet-stream'
 const controllers=new Set()
 let failed=false
 async function part(i){
  // Keep the high water mark per part. A repeated prefix after a disconnect
  // is neither new progress nor a reason to wind the meter backwards.
  let seen=0,retrying=false,whole=false
  function advance(n){
   if(!s||n<=seen)return
   s.bytes+=n-seen;seen=n;report(s)
  }
  async function receive(){
   if(failed)throw new Permanent('校园资源下载已停止')
   const controller=new AbortController(),signal=controller.signal
   controllers.add(controller)
   let timer
   function watchdog(){
    clearTimeout(timer)
    timer=setTimeout(()=>controller.abort(),18000)
   }
   watchdog()
   try{
    const options={signal}
    if(retrying)options.cache='reload' // Replace a cached short or damaged response.
    const res=await fetch(whole?url:url+'&part='+i,options)
    // A static host may reject part queries, or ignore them and return the
    // complete file. Consume that first successful response without refetching.
    if(!i&&!whole&&[400,404,405,416].includes(res.status)){
     controller.abort() // discard rejected response before retrying the plain URL
     whole=true
     return null
    }
    if(!res.ok){
     if(res.status===408||res.status===429||res.status>=500){
      const error=Error('校园资源服务暂时不可用')
      error.after=res.headers.get('Retry-After')
      throw error
     }
     throw new Permanent('校园资源下载失败（HTTP '+res.status+'）')
    }
    const label=res.headers.get('X-Asset-Part')
    const full=whole||!i&&label===null
    if(!full&&label!==String(i))throw Error('分段编号不符')
    const expected=full?meta.bytes:Math.min(chunkBytes,meta.bytes-i*chunkBytes)
    if(!res.body)throw Error('分段内容为空')
    let received=0
    watchdog()
    const stream=res.body.pipeThrough(new TransformStream({
     transform(chunk,out){
      received+=chunk.byteLength
      if(received>expected)throw Error('分段超出预期大小')
      watchdog()
      // Reserve the last byte until the body stream ends successfully.
      advance(Math.min(received,expected-1))
      out.enqueue(chunk)
     }
    }),{signal})
    const blob=await new Response(stream).blob()
    // Some proxies keep the part query but remove the origin's custom header.
    // A full first chunk in that case is a probe, not a complete static file.
    if(!whole&&full&&blob.size===chunkBytes&&expected>chunkBytes){
     whole=true
     return null
    }
    if(blob.size!==expected)throw Error('分段数据接收不完整')
    advance(expected)
    return {blob,full}
   }catch(error){controller.abort();throw error}
   finally{clearTimeout(timer);controllers.delete(controller)}
  }
  try{
   for(let attempt=0;;){
    try{
     const result=await slot(receive)
     if(result)return result
    }catch(error){
     if(error instanceof Permanent||failed)throw error
     if(attempt>=2)throw Error('校园资源接收不完整，请检查网络后重试。')
     if(s&&!retrying){s.retrying++;report(s)}
     retrying=true
     await pause(backoff(attempt++,error.after))
    }
   }
  }finally{if(s&&retrying){s.retrying--;report(s)}}
 }
 try{
  const first=await part(0)
  if(first.full)return first.blob.slice(0,meta.bytes,type)
  const count=Math.ceil(meta.bytes/chunkBytes)
  const rest=await Promise.all(Array.from({length:count-1},(_,j)=>part(j+1)))
  return new Blob([first.blob,...rest.map(p=>p.blob)],{type})
 }catch(error){
  failed=true
  for(const controller of controllers)controller.abort()
  throw error
 }
}
async function online(key,path){
 const meta=manifest[key]
 if(!meta)return fetch(path)
 const status=tracking?.include(key)?tracking:null
 let promise=status?.assets.get(key)
 if(!promise){
  promise=download(key,path,meta,status)
  status?.assets.set(key,promise)
 }
 return new Response(await promise)
}

export async function getAsset(path){
 if(!files){
  const el=document.getElementById('files');
  files=el?JSON.parse(el.textContent):{};
  el?.remove();
 }
 const key=path.replace(/^\.\//,'')
 if(!Object.hasOwn(files,key))return online(key,path)
 const encoded=files[key]
 let data
 if(Uint8Array.fromBase64)data=Uint8Array.fromBase64(encoded)
 else {
  const bytes=atob(encoded)
  data=new Uint8Array(bytes.length)
  for(let i=0;i<data.length;i++)data[i]=bytes.charCodeAt(i)
 }
 return new Response(data)
}
