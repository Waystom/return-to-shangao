// Usage: node qa/public-match.mjs https://<origin>
// Runs once, as two temporary guests. Never prints packet contents or URLs.
import {once} from 'node:events'
import {setTimeout as delay} from 'node:timers/promises'
import {isDeepStrictEqual as same} from 'node:util'
import {WebSocket} from 'ws'
import {chunkBytes} from '../shared/chunk.mjs'
import {byCourt,rounds,simulate,yawTo} from '../shared/shot.mjs'

class CheckError extends Error {}
function check(ok,description){
 if(!ok)throw new CheckError(description)
}
let stage='源地址'
const peers=[]
let court

function target(){
 const usage='请传入一个 HTTPS 网站源，或本机 HTTP 测试地址'
 check(process.argv.length===3,usage)
 const u=URL.parse(process.argv[2])
 check(u&&!u.username&&!u.password&&u.href===u.origin+'/'&&(
  u.protocol==='https:'||u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)),usage)
 return u.origin
}
async function website(origin){
 const request=(path,method='GET')=>fetch(origin+path,{
  method,redirect:'error',signal:AbortSignal.timeout(20000),headers:{'Accept-Encoding':method==='HEAD'?'identity':'gzip'}
 })
 stage='首页版本'
 const page=await request('/')
 check(page.status===200&&page.headers.get('content-type')?.includes('text/html'),'首页未正常返回')
 const html=await page.text()
 check(/<title>[^<]*重返善高[^<]*\b125\b[^<]*放学别走[^<]*<\/title>/i.test(html),'首页没有 125 放学别走标题')
 const entry=html.match(/["']assets\/world125\.bin["']\s*:\s*\{\s*["']?bytes["']?\s*:\s*(\d+)\s*,\s*["']?hash["']?\s*:\s*["']([a-f0-9]{16})["']/)
 check(entry,'首页缺少世界模型版本信息')
 const size=Number(entry[1]),part=Math.ceil(size/chunkBytes)-1
 check(Number.isSafeInteger(size)&&part>=0&&part<10000,'世界模型分段数量异常')
 stage='资源分段'
 const res=await request('/assets/world125.bin?v='+entry[2]+'&part='+part,'HEAD')
 const header=name=>res.headers.get(name)||''
 check(res.status===200,'分段 HEAD 请求失败')
 check(header('x-asset-part')===String(part),'缺少或错误的 X-Asset-Part')
 check(header('content-type').startsWith('application/octet-stream'),'分段 MIME 类型异常')
 check(Number(header('content-length'))===size-part*chunkBytes,'分段 Content-Length 不符')
 check(/\bimmutable\b/i.test(header('cache-control'))&&/\bmax-age=31536000\b/i.test(header('cache-control')),'版本化资源未设置长期缓存')
 console.log('✓ 125 放学别走首页及模型末段响应头')
 stage='健康检查'
 const health=await request('/health')
 check(health.status===200&&health.headers.get('content-type')?.includes('application/json'),'健康检查 HTTP 响应异常')
 const h=await health.json()
 check(h.ok===true&&Number.isSafeInteger(h.online)&&h.online>=0&&Number.isSafeInteger(h.capacity)&&h.capacity>=h.online&&Number.isFinite(h.now),'健康检查字段异常')
 check(h.capacity-h.online>=2,'剩余容量不足两人，跳过对战')
 console.log('✓ /health 正常')
}

async function guest(origin){
 const ws=new WebSocket(origin.replace(/^http/,'ws')+'/live',{origin,handshakeTimeout:12000,followRedirects:false,perMessageDeflate:false})
 const queue=[],busy=new Set(),positions=new Map()
 const peer={ws,busy,positions}
 peers.push(peer)
 let invalid=false
 ws.on('error',()=>{invalid=true})
 ws.on('message',data=>{
  try{
   const m=JSON.parse(data)
   if(m.t==='error'||m.t==='bye'){invalid=true;return}
   if(m.t==='welcome'){
    check(m.guest===true&&!m.token&&typeof m.id==='string'&&m.id,'访客状态错误')
    peer.id=m.id
    for(const p of m.players)positions.set(p.id,p.pose)
    for(const g of m.hoops)busy.add(g.id)
   }
   if(m.t==='courtkey')peer.key=m.key
   if(m.t==='leave')positions.delete(m.id)
   if(m.t==='player')positions.set(m.player.id,m.player.pose)
   if(m.t==='poses')for(const p of m.poses)positions.set(p.id,p)
   if(m.t==='hoop'){
    if(m.game)busy.add(m.id)
    else busy.delete(m.id)
    if(court&&m.id===court.id)queue.push(m.game)
   }
  }catch{invalid=true}
 })
 async function wait(test){
  const end=Date.now()+12000
  while(!invalid&&ws.readyState===WebSocket.OPEN){
   if(test())return
   check(Date.now()<end,'等待同步超时')
   await delay(20)
  }
  throw new CheckError('连接中断或服务器拒绝操作')
 }
 const send=m=>ws.send(JSON.stringify(m))
 peer.waitKey=()=>wait(()=>peer.key)
 peer.next=async()=>{await wait(()=>queue.length);return queue.shift()}
 peer.hoop=(op,g,extra)=>send({t:'hoop',id:court.id,op,serial:g?.serial,seq:g?.seq,...extra})
 peer.move=p=>send({t:'move',pose:{...p,u:court.u,zone:'campus',action:'idle',place:court.name,yaw:yawTo(p,court),pitch:0}})
 await once(ws,'open')
 send({t:'guest',storyIndex:true})
 await wait(()=>peer.id)
 return peer
}

async function both(){
 const [a,b]=await Promise.all(peers.map(p=>p.next()))
 check(same(a,b),'两端收到不同的球局状态')
 return a
}
async function match(origin){
 stage='访客连线'
 const a=await guest(origin),b=await guest(origin)
 check(a.id!==b.id&&b.positions.has(a.id),'两位访客未进入同一校园')
 stage='选择空场'
 court=[...byCourt.values()].reverse().find(c=>peers.every(peer=>
  !peer.busy.has(c.id)&&![...peer.positions.values()].some(p=>p.zone==='campus'&&
    Math.hypot(p.x-c.x,p.y-c.y,p.z-c.z)<13)))
 check(court,'没有空闲且周边无人的篮架，跳过对战')
 stage='双人开局'
 a.move(court.spots[0]);b.move(court.wait)
 a.hoop('invite')
 const open=await both()
 check(open?.kind==='open'&&same(open.ids,[a.id]),'场地状态已变，停止测试')
 await a.waitKey()
 check(open.private&&!open.key&&!b.key,'专属约球状态错误')
 b.hoop('join',open,{key:a.key})
 let g=await both()
 check(g?.kind==='duel'&&same(g.ids,[a.id,b.id])&&same(g.scores,[0,0]),'开局状态异常')
 console.log('✓ 两位临时访客在空闲篮架完成配对')
 for(let turn=0;turn<2;turn++){
  stage='第 '+(turn+1)+' 球'
  check(g.turn===turn&&g.seq===turn&&g.i===0,'出手顺序异常')
  const player=peers[turn]
  if(turn===1){a.move(court.wait);b.move(court.spots[0])}
  const ms=Math.round(rounds[0].target*rounds[0].cycle),start=performance.now()
  player.hoop('charge',g)
  const held=await both()
  check(held?.serial===g.serial&&held.seq===g.seq&&held.charge>0&&!held.shot,'蓄力未同步')
  await delay(Math.max(0,ms-(performance.now()-start)))
  player.hoop('shoot',held,{ms})
  const flying=await both(),shot=flying?.shot
  check(flying?.serial===g.serial&&flying.seq===turn&&shot&&shot.k>=0&&shot.k<=1&&same(flying.scores,g.scores),'出手未同步')
  const replay=simulate(court,g.i,shot.k,false)
  check(shot.points===replay.points&&shot.made===replay.made,'判分与本地轨迹不一致')
  const scores=g.scores.slice()
  scores[turn]+=shot.points
  const settled=await both()
  check(settled?.kind==='duel'&&settled.serial===g.serial&&settled.seq===turn+1&&settled.turn!==turn&&
   !settled.shot&&same(settled.scores,scores)&&settled.results[turn].at(-1)===shot.points,'结算或换手不同步')
  g=settled
  console.log('✓',stage,'蓄力、出手、判分与换手同步')
 }
 stage='清场'
 b.hoop('leave',g)
 const left=await both()
 check(left?.kind==='done'&&left.reason==='left'&&same(left.ids,[a.id]),'首位离场未同步')
 a.hoop('leave',left)
 check(await both()===null,'篮架未清空')
 console.log('✓ 双方离场，篮架已释放')
}
async function close(peer){
 const {ws}=peer
 if(ws.readyState===WebSocket.CLOSED)return
 if(ws.readyState===WebSocket.CONNECTING){ws.terminate();return}
 if(ws.readyState===WebSocket.OPEN){
  // An early failure only releases this socket's own position, never another game.
  if(court&&peer.busy.has(court.id))peer.hoop('leave')
  ws.close(1000)
 }
 const timer=setTimeout(()=>ws.terminate(),1800)
 try{await once(ws,'close')}finally{clearTimeout(timer)}
}
try{
 const origin=target()
 await website(origin)
 await match(origin)
}catch(err){
 console.error('未通过 · '+stage+' · '+(err instanceof CheckError?err.message:'请求失败或返回内容异常'))
 process.exitCode=1
}finally{
 await Promise.allSettled(peers.map(close))
}
