import {pickupBoard} from './pickup-games.mjs'
import {pageOrder} from '../shared/pages.mjs'
import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { WebSocketServer, WebSocket } from 'ws'
import { Store, dbPath } from './store.mjs'
import {FindTables} from './find.mjs'
import { Campus } from './campus.mjs'
import { Weather } from './weather.mjs'
import { authenticate } from './auth.mjs'
import { RequestError,isObject,requireThat,name,identifier } from './validate.mjs'
import { guards, Fault, json, limiter, serve } from './http.mjs'

function reportError(error){
  console.error('服务器异常', error?.code || error?.name || 'InternalError')
}

function connect(ws,campus,limits,capacity,addr,closing) {
  const messages=limiter(68,1000),probes=limiter(8,10000)
  const waiting=setTimeout(()=>ws.close(1008,'login timeout'),22000)
  let person=null,finder=null,authenticating=false,dead=false,congested=0
  ws.alive=true
  const close=()=>{dead=true;ws.close(1000)}
  // Never queue an unlimited series of obsolete positions. Full state can
  // be reconstructed with resume; do not silently lose reliable transactions.
  function busy() {
    if(dead || ws.readyState!==WebSocket.OPEN)return true
    if(ws.bufferedAmount>96*1024){
      if (!congested) congested=Date.now()
      if (ws.bufferedAmount>2*1024*1024 || Date.now()-congested>8000) {
        dead=true
        ws.terminate()
      }
      return true
    }
    congested=0
    return false
  }
  function raw(data) {
    if(dead || ws.readyState!==WebSocket.OPEN) return
    if(busy()&&dead) return
    ws.send(data)
  }
  const send=m=>raw(JSON.stringify(m))
  function retry(request,message,seconds=5) {
    send({t:'error',request,message,retryable:true,retryAfter:seconds})
  }
  function leave() {
    clearTimeout(waiting)
    dead=true
    if(!closing()) {
      try {if(finder)campus.find.leave(finder);campus.leave(person)} catch(err){reportError(err)}
    }
  }
  ws.on('pong',()=>{ws.alive=true})
  ws.on('error',()=>ws.terminate())
  ws.on('close',leave)
  ws.on('message',async(data,binary)=>{
    if(dead || closing()) return
    if(binary || !messages('all')){
      dead=true;ws.close(1008,'invalid stream');return
    }
    let request='',readId=''
    try {
      let message
      try {message=JSON.parse(data.toString())} catch {}
      requireThat(isObject(message) && typeof message.t==='string' && /^[a-z]{1,20}$/.test(message.t),'提交格式有误')
      request=message.t
      if((request==='read'||request==='thread') && typeof message.id==='string' && message.id.length<=64)readId=message.id
      if(person) {
        if(request==='probe'){
          const n=message.n
          if(Number.isInteger(n)&&n>=0&&n<=65535&&probes('peer'))send({t:'probe',n})
          return
        }
        campus.handle(person,message)
        return
      }
      requireThat(!authenticating,'正在登录，请稍候')
      if(finder?.table.stops&&request==='find'&&message.op==='depart'){
        campus.find.leave(finder,true);finder=null;close();return
      }
      if(finder)return campus.find.handle(finder,message)
      if(request==='find'){
        finder=campus.find.join(message,send,addr)
        clearTimeout(waiting)
        return
      }
      if(request==='preview'){
        // A shared story can be read before loading the 3-D world. Never
        // admit this connection as a student or disclose ids or coordinates.
        if(!limits.preview(addr))return retry(request,'查看次数较多，稍等一下')
        authenticating=true
        try{
          const pages=message.pages
          const id=pages===undefined?identifier(message.id):null
          if(pages!==undefined)requireThat(message.id===undefined&&pageOrder(pages),'请检查故事目录')
          const auth=message.token===undefined?{t:'guest'}:{t:'resume',token:message.token}
          const finish=await authenticate(campus.db,auth)
          if(dead||closing())return
          const student=finish()
          const preview=key=>{
            const [story]=campus.db.stories(student.id,'',false,key)
            if(story?.visibility!=='public')return null
            const {at,title,text,name,pose}=story
            return {at,title,text,name,place:pose.place}
          }
          if(pages)send({t:'preview',pages:pages.map(preview)})
          else{
            const article=preview(id)
            send(article?{t:'preview',article}:{t:'preview',gone:true})
          }
        }catch(err){
          if(!(err instanceof RequestError))reportError(err)
          send({t:'error',request:'preview',message:'暂时无法打开来信'})
        }finally{clearTimeout(waiting);authenticating=false;close()}
        return
      }
      // A rush of resumed sessions must not consume the password verification budget.
      const full=()=>retry(request,'校园已满员（'+capacity+' 人），请稍后再来',8)
      const guestKey=request==='guest'&&message.continuity===1?message.pass:undefined
      const replacing=()=>!!campus.passes.active(guestKey,campus.people)
      if(campus.people.size>=capacity && (request==='register'||request==='guest'&&!replacing()))return full()
      // Classmates on one Wi-Fi network share an address. Give only a
      // known, unexpired tab its own reconnect budget after a full arrival.
      const guestBack=!!guestKey&&(replacing()||campus.passes.retained(guestKey))
      const check=request==='resume'?limits.resume:guestBack?limits.reentry:request==='guest'?limits.guest:limits.auth
      if(!check(addr)) return retry(request,'当前登录尝试次数较多，请稍后再试')
      authenticating=true
      try {
        const finish=await authenticate(campus.db,message)
        if (dead || closing() || ws.readyState!==WebSocket.OPEN) return
        // A seat may have been taken while scrypt yielded. Never create a
        // new account on a full server; existing members can still reconnect.
        if (campus.people.size>=capacity && request!=='resume'&&!replacing()){
          if(request!=='login') return full()
          const row=campus.db.q('SELECT id FROM students WHERE alias=?').get(name(message.name).key)
          if(!campus.people.has(row?.id)) return full()
        }
        const restored=campus.passes.claim(guestKey,campus.people)
        if(guestBack&&!restored)return retry(request,'正在恢复访客身份，请稍候',1)
        const student=restored||finish()
        if(campus.people.size>=capacity && !campus.people.has(student.id)) return full()
        person=campus.enter(student,{send,raw,close,busy},message.storyIndex===true,message.poseFormat,message.mailbox===true,message.continuity===1)
        clearTimeout(waiting)
      } finally {
        authenticating=false
      }
    } catch(err){
      if(!(err instanceof RequestError)) reportError(err)
      if (!person && err instanceof RequestError && err.message.includes('稍后重试')) return retry(request,err.message)
      send({t:'error',request,...(readId?{id:readId}:{}),message:err instanceof RequestError ? err.message : '服务繁忙，请稍后再试'})
    }
  })
}

export async function start({
  host=process.env.HOST || '127.0.0.1',port=Number(process.env.PORT ?? '3125'),
  capacity=Number(process.env.MAX_PLAYERS || '64'),
  path=dbPath(),origin=process.env.PUBLIC_ORIGIN||'',weatherEnabled=process.env.WEATHER!=='off'
}={}) {
  if(!Number.isSafeInteger(capacity)||capacity<1||capacity>128) throw Error('MAX_PLAYERS 必须为 1 至 128 之间的整数')
  const db=new Store(path)
  const weather=new Weather(db,weatherEnabled,w=>campus.broadcast({t:'weather',weather:w}))
  const campus=new Campus(db,weather)
  campus.find=new FindTables(capacity)
  const limits={
    preview:limiter(Math.max(60,capacity*2),60000),
    auth:limiter(40,60000),
    guest:limiter(Math.max(40,capacity),60000),
    reentry:limiter(Math.max(64,2*capacity),30000),
    resume:limiter(Math.max(64,2*capacity),30000)
  }
  const connectionLimit=limiter(Math.max(80,2*capacity+16),15000)
  let access,stopping=false
  const server=createServer({requestTimeout:15000,headersTimeout:9000},(req,res)=>{
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Referrer-Policy','no-referrer')
    res.setHeader('Cross-Origin-Resource-Policy','same-origin')
    res.setHeader('Permissions-Policy','geolocation=(), camera=(), microphone=()')
    try {
      const route=req.url.split('?')[0]
      if(route==='/health' && (req.method==='GET' || req.method==='HEAD')) {
        json(res,stopping?503:200,{ok:!stopping,online:campus.people.size,capacity,quiz:campus.find.count,edition:125,now:Date.now()})
        return
      }
      access.guard(req)
      if(route==='/play' && (req.method==='GET'||req.method==='HEAD')){
        json(res,stopping?503:200,{ok:!stopping,online:campus.people.size,capacity,games:pickupBoard(campus)})
        return
      }
      serve(req,res,route)
    } catch(err) {
      if(!(err instanceof Fault)) reportError(err)
      if(res.headersSent){res.destroy();return}
      json(res,err instanceof Fault?err.status:500,{ok:false,message:err instanceof Fault?err.message:'网页暂不可用，请先构建客户端'})
    }
  })
  const wss=new WebSocketServer({noServer:true,maxPayload:16384,perMessageDeflate:false})
  server.on('upgrade',(req,socket,head)=>{
    const reject=status=>socket.end('HTTP/1.1 '+status+'\r\nConnection: close\r\nContent-Length: 0\r\n\r\n')
    if(req.url!=='/live')return reject('404 Not Found')
    try {access.guard(req)} catch {return reject('403 Forbidden')}
    const addr=req.socket.remoteAddress
    if(stopping || wss.clients.size>=capacity+Math.max(32,capacity)) return reject('503 Service Unavailable')
    if(!connectionLimit(addr))return reject('429 Too Many Requests')
    wss.handleUpgrade(req,socket,head,ws=>connect(ws,campus,limits,capacity,addr,()=>stopping))
  })
  try {
    await new Promise((resolve,reject)=>{
      server.once('error',reject)
      server.listen(port,host,()=>{
        server.off('error',reject)
        resolve()
      })
    })
    access=guards(host,server.address().port,origin)
  } catch(err) {
    server.close()
    db.close()
    throw err
  }

  function interval(fn,ms) {
    return setInterval(()=>{
      try {fn()} catch(err){reportError(err)}
    },ms)
  }
  const timers=[
    interval(()=>campus.tick(),100),
    interval(()=>{campus.maintain();campus.find.tick()},5000),
    interval(()=>{
      for(const ws of wss.clients){
        if(ws.readyState!==WebSocket.OPEN || !ws.alive) ws.terminate()
        else {ws.alive=false;ws.ping()}
      }
    },25000),
    interval(()=>{db.expire();campus.broadcast({t:'weather',weather:weather.snapshot()})},60000)
  ]
  weather.start()
  async function stop(){
    if(stopping)return
    stopping=true
    timers.forEach(clearInterval)
    weather.stop()
    for(const person of campus.people.values()) {
      try {db.savePoint(person)} catch(err) {reportError(err)}
    }
    for(const ws of wss.clients) ws.terminate()
    wss.close()
    const closed=new Promise(done=>server.close(done))
    server.closeAllConnections()
    await closed
    db.close()
  }
  return {port:server.address().port,addresses:access.local,stop}
}

if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try {
    const live=await start()
    console.log('重返善高 125 · 放学别走 · 多人校园已就绪')
    for(const address of live.addresses) console.log(address)
    if(process.env.PUBLIC_ORIGIN)console.log(process.env.PUBLIC_ORIGIN)
    process.once('SIGTERM',live.stop)
    process.once('SIGINT',live.stop)
  } catch(err) {
    console.error(err.code==='EADDRINUSE'?'此端口已在使用，请改用其他 PORT。':err.message)
    process.exitCode=1
  }
}
