import {unpackField} from '../shared/fields.mjs'
self.onmessage=async({data:{input,contact}})=>{
 try{
  const raw=input.stream().pipeThrough(new DecompressionStream('gzip'))
  const result=await unpackField(await new Response(raw).arrayBuffer(),contact)
  self.postMessage(result,[result.buffer])
 }catch{self.postMessage(null)}
}
