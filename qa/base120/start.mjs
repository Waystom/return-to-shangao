import { createServer } from 'node:http'
import { pathToFileURL } from 'node:url'
import { WebSocketServer, WebSocket } from 'ws'
import { Store, dbPath } from './store.mjs'
import { Campus } from './campus.mjs'
import { Weather } from './weather.mjs'
import { authenticate } from './auth.mjs'
import { RequestError,isObject,requireThat } from './validate.mjs'
import { guards, Fault, json, limiter, serve } from './http.mjs'

function reportError(error){
  console.error('服务器异常', error?.code || error?.name || 'InternalError')
}

function connect(ws,campus,authLimit,addr,closing) {
  const messages=limiter(68,1000)
  const waiting=setTimeout(()=>ws.close(1008,'login timeout'),22000)
  let person=null,authenticating=false,dead=false
  ws.alive=true
  const close=()=>{dead=true;ws.close(1000)}
  function raw(data) {
    if(dead || ws.readyState!==WebSocket.OPEN) return
    if(ws.bufferedAmount>2*1024*1024){
      dead=true
      ws.terminate()
      return
    }
    ws.send(data)
  }
  const send=m=>raw(JSON.stringify(m))
  function leave() {
    clearTimeout(waiting)
    dead=true
    if(!closing()) {
      try {campus.leave(person)} catch(err){reportError(err)}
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
    let request=''
    try {
      let message
      try {message=JSON.parse(data.toString())} catch {}
      requireThat(isObject(message) && typeof message.t==='string' && /^[a-z]{1,20}$/.test(message.t),'提交格式有误')
      request=message.t
      if(person) {
        campus.handle(person,message)
        return
      }
      requireThat(!authenticating,'正在登录，请稍候')
      requireThat(authLimit(addr),'当前登录尝试次数较多，请稍后再试')
      authenticating=true
      try {
        const finish=await authenticate(campus.db,message)
        if (dead || closing() || ws.readyState!==WebSocket.OPEN) return
        const student=finish()
        person=campus.enter(student,{send,raw,close})
        clearTimeout(waiting)
      } finally {
        authenticating=false
      }
    } catch(err){
      if(!(err instanceof RequestError)) reportError(err)
      send({t:'error',request,message:err instanceof RequestError ? err.message : '服务繁忙，请稍后再试'})
    }
  })
}

export async function start({
  host=process.env.HOST || '127.0.0.1',port=Number(process.env.PORT ?? '3120'),
  path=dbPath(),origin=process.env.PUBLIC_ORIGIN||'',weatherEnabled=process.env.WEATHER!=='off'
}={}) {
  const db=new Store(path)
  const weather=new Weather(db,weatherEnabled,w=>campus.broadcast({t:'weather',weather:w}))
  const campus=new Campus(db,weather)
  const authLimit=limiter(40,60000)
  const connectionLimit=limiter(80,15000)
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
        json(res,stopping?503:200,{ok:!stopping,online:campus.people.size,now:Date.now()})
        return
      }
      access.guard(req)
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
    if(stopping || wss.clients.size>=256) return reject('503 Service Unavailable')
    if(!connectionLimit(addr))return reject('429 Too Many Requests')
    wss.handleUpgrade(req,socket,head,ws=>connect(ws,campus,authLimit,addr,()=>stopping))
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
    interval(()=>campus.maintain(),5000),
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
    console.log('重返善高 120 · 多人校园已就绪')
    for(const address of live.addresses) console.log(address)
    if(process.env.PUBLIC_ORIGIN)console.log(process.env.PUBLIC_ORIGIN)
    process.once('SIGTERM',live.stop)
    process.once('SIGINT',live.stop)
  } catch(err) {
    console.error(err.code==='EADDRINUSE'?'此端口已在使用，请改用其他 PORT。':err.message)
    process.exitCode=1
  }
}
