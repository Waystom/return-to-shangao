// Disposable local server and peers. Independent of running services and user data.
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {once} from 'node:events'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {WebSocket} from 'ws'
import {start} from '../server/start.mjs'
export const look={skin:1,hair:2,uniform:3}
export async function localPlayers(fn,{port=0,capacity=64}={}){
 const path=mkdtempSync(join(tmpdir(),'shangao-local-'))
 const db=join(path,'game.sqlite')
 let app=await start({host:'127.0.0.1',port,capacity,path:db,origin:'',weatherEnabled:false})
 const guests=new Set()
 let number=0
 async function connect(auth={t:'guest',nick:'玩伴'+(++number),look}){
  const origin='http://127.0.0.1:'+app.port
  const socket=new WebSocket(origin+'/live',{origin})
  const messages=[],inbox=[]
  socket.on('error',()=>{})
  socket.on('message',(buf,binary)=>{
   if(binary)throw Error('These peers requested the uncompressed stream')
   const m=JSON.parse(buf)
   messages.push(m);inbox.push(m)
  })
  guests.add(socket)
  socket.once('close',()=>guests.delete(socket))
  await once(socket,'open')
  const send=obj=>socket.send(JSON.stringify(obj))
  async function take(t,p=()=>true,ms=3600){
   const until=performance.now()+ms
   while(true){
    const i=inbox.findIndex(m=>m.t===t&&p(m))
    if(i>=0)return inbox.splice(i,1)[0]
    if(socket.readyState===WebSocket.CLOSED||performance.now()>until){
     const errors=inbox.filter(m=>m.t==='error').map(m=>m.message)
     throw Error('Waiting for '+t+' timed out. '+errors.join(' / ')+' ('+inbox.slice(-8).map(m=>m.t+'/'+(m.op||m.request||'')).join(', ')+')')
    }
    await wait(6)
   }
  }
  const close=async()=>{
   if(socket.readyState===WebSocket.CLOSED)return
   const end=once(socket,'close')
   socket.close();await end
  }
  async function denied(obj){
   send(obj);return (await take('error',m=>m.request===obj.t)).message
  }
  const move=pose=>send({t:'move',pose})
  const where=(t,op,p,ms)=>take(t,m=>m.op===op&&(!p||p(m)),ms)
  const reset=()=>{inbox.length=0;messages.length=0}
  const login=async auth=>{send(auth);return take('welcome')}
  const welcome=auth&&await login(auth)
  const me=welcome?.players.find(p=>p.id===welcome.id)
  return {socket,messages,inbox,take,where,login,reset,denied,send,move,close,welcome,me,id:me?.id}
 }
 async function restart(){
  await app.stop()
  app=await start({host:'127.0.0.1',port,capacity,path:db,origin:'',weatherEnabled:false})
 }
 try{await fn({connect,db,restart,port:app.port})}
 finally{
  for(const c of guests)c.terminate()
  await app.stop()
  rmSync(path,{recursive:true,force:true})
 }
}
