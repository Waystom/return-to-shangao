import {breathe} from './launch.mjs'
import {unpackField} from '../shared/fields.mjs'

// Decode two independent light maps while the main thread prepares geometry.
// Keep compressed data until transfer succeeds; fall back if a WebView denies
// worker creation, loses a worker or lacks stream support in workers.
function background(input,contact){
 return new Promise((resolve,reject)=>{
  const url=URL.createObjectURL(new Blob([__SG_FIELD_WORKER__],{type:'text/javascript'}))
  let worker,timeout,done=false
  function finish(result){
   if(done)return
   done=true
   clearTimeout(timeout)
   worker?.terminate()
   URL.revokeObjectURL(url)
   if(!result?.buffer)reject(Error('Light worker unavailable'))
   else resolve(result)
  }
  try{
   worker=new Worker(url,{name:contact?'campus-occlusion':'campus-daylight'})
   worker.onmessage=e=>finish(e.data instanceof Uint8Array?e.data:null)
   worker.onmessageerror=()=>finish()
   worker.onerror=e=>{e.preventDefault();finish()}
   timeout=setTimeout(()=>finish(),12000)
   worker.postMessage({input,contact})
  }catch{finish()}
 })
}
export async function readField(response,contact){
 const input=await response.blob()
 if(globalThis.Worker){
  try{return await background(input,contact)}catch{}
 }
 const stream=input.stream().pipeThrough(new DecompressionStream('gzip'))
 return unpackField(await new Response(stream).arrayBuffer(),contact,breathe)
}
