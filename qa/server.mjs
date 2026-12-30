// node qa/server.mjs — tests a real loopback HTTP and WebSocket server on random ports.
import assert from 'node:assert/strict'
import {chunkBytes} from '../shared/chunk.mjs'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { once } from 'node:events'
import { setTimeout as wait } from 'node:timers/promises'
import { execFileSync } from 'node:child_process'
import { DatabaseSync } from 'node:sqlite'
import { WebSocket } from 'ws'
import { Campus } from '../server/campus.mjs'
import { start } from '../server/start.mjs'
import { byId,fixtures } from '../shared/fixtures.mjs'
import { chinaDay,spawn } from '../server/validate.mjs'
import { Weather,readReport } from '../server/weather.mjs'
import { Store } from '../server/store.mjs'

const directory=mkdtempSync(join(tmpdir(),'sg125-check-'))
const path=join(directory,'campus.sqlite')
const password='测试账户 8a7x'
const look={skin:1,hair:2,uniform:3}
let app,url
async function boot(capacity=64) {
  app=await start({host:'127.0.0.1',port:0,capacity,path,origin:'',weatherEnabled:false})
  url='http://127.0.0.1:'+app.port
}
const admin=(...args)=>execFileSync(process.execPath,['server/admin.mjs',...args],{
  env:{...process.env,DATA_DIR:directory,NODE_NO_WARNINGS:'1'},encoding:'utf8'
})
async function peer() {
  const ws=new WebSocket(url+'/live',{origin:url})
  const messages=[]
  ws.on('message',buf=>messages.push(JSON.parse(buf.toString())))
  await once(ws,'open')
  const send=m=>ws.send(JSON.stringify(m))
  async function take(type,test=()=>true,timeout=3500) {
    const until=Date.now()+timeout
    do{
      const found=messages.findIndex(m=>m.t===type && test(m))
      if(found!==-1)return messages.splice(found,1)[0]
      await wait(10)
    }while(Date.now()<until)
    throw Error('Expected '+type+', queued '+messages.map(m=>m.t==='error'?m.message:m.t).join(', '))
  }
  async function denied(m) {
    send(m)
    const error=await take('error',r=>r.request===m.t)
    assert.ok(error.message)
  }
  async function sign(m){send(m);return take('welcome')}
  async function close() {
    if(ws.readyState===WebSocket.CLOSED)return
    const closed=once(ws,'close')
    ws.close()
    await closed
  }
  function move(p){send({t:'move',pose:p})}
  return {ws,messages,send,take,denied,sign,close,move}
}

async function foundation() {
  const site=await fetch(url)
  assert.ok(site.ok)
  assert.match(site.headers.get('content-security-policy'),/sha256-/)
  assert.match(await site.text(),/重返善高/)
  for (const file of ['/server/start.mjs','/data/campus.sqlite','/assets/%2e%2e/server/start.mjs','/assets/not-found.bin','/package.json']){
    assert.equal((await fetch(url+file)).status,404)
  }
  const cached=await fetch(url,{headers:{'If-None-Match':site.headers.get('etag')}})
  assert.equal(cached.status,304)
  assert.equal(cached.headers.get('content-security-policy'),site.headers.get('content-security-policy'))
  for(const model of ['world121.bin','world124.bin','world125.bin','first125.bin','ink125.webp','leaves125.bin','shade125.bin','shade125s.bin']){
  const path=url+'/assets/'+model
  const version=path+'?v=8a79b74c4973ae9f'
  const tagged=await fetch(version,{method:'HEAD'})
  assert.match(tagged.headers.get('cache-control'),/immutable/)
  const old=await fetch(path,{method:'HEAD'})
  assert.equal(old.headers.get('cache-control'),'public, no-cache')
  const asset=version
  const n=Math.ceil(Number(tagged.headers.get('content-length'))/chunkBytes)
  assert.ok(n>=(['world121.bin','world124.bin'].includes(model)?2:1))
  const parts=await Promise.all(Array.from({length:n},async(_,i)=>{
   const r=await fetch(asset+'&part='+i)
   assert.equal(r.headers.get('x-asset-part'),String(i))
   return Buffer.from(await r.arrayBuffer())
  }))
  assert.ok(Buffer.concat(parts).equals(Buffer.from(await (await fetch(asset)).arrayBuffer())))
  assert.equal((await fetch(asset+'&part=999')).status,404)
  }
  const pic=await fetch(url+'/assets/photos/31.jpg')
  assert.equal(pic.headers.get('content-type'),'image/jpeg')
  assert.ok((await pic.arrayBuffer()).byteLength>3000)
  assert.equal((await fetch(url+'/assets/photos/31.jpg',{headers:{'If-None-Match':pic.headers.get('etag')}})).status,304)
  const bad=new WebSocket(url+'/live',{origin:'http://other.invalid'})
  await once(bad,'error').then(([err])=>assert.match(err.message,/403/))
  const health=await fetch(url+'/health').then(r=>r.json())
  assert.ok(health.ok && !health.online)
  assert.equal(health.capacity,64)
  const now=Date.now()
  const tomorrowMidnight=(chinaDay(now)+1)*86400000-28800000
  assert.equal(chinaDay(tomorrowMidnight-1),chinaDay(now))
  assert.equal(chinaDay(tomorrowMidnight),chinaDay(now)+1)
  const sample={current:{time:Math.floor(now/1000),temperature_2m:8,weather_code:63,wind_speed_10m:11},
    daily:{sunrise:[(tomorrowMidnight-64800000)/1000],sunset:[(tomorrowMidnight-21600000)/1000]}}
  assert.throws(()=>readReport(sample,now+9000000))
  const db=new Store(':memory:'), weather=new Weather(db,false,()=>{})
  assert.equal(weather.snapshot().code,null)
  weather.saved=readReport(sample,now)
  assert.equal(weather.snapshot(now).code,63)
  assert.equal(weather.snapshot(now).sunrise,sample.daily.sunrise[0]*1000)
  assert.equal(weather.snapshot(now+5400001).code,null)
  db.close()
  console.log('✓ Shell, asset validators, /health, origin checks, Beijing date, fallback weather')
}

async function test() {
  await boot()
  await foundation()
  const a=await peer(), b=await peer(), c=await peer()
  await a.denied({t:'register',name:'同学',password:'123'})
  await a.denied({t:'register',name:' ',password})
  await a.denied({t:'chat',text:'未登录'})
  const A=await a.sign({t:'register',name:'  同学A  ',password,look})
  assert.equal(A.account.balance,50)
  assert.equal(A.account.favorite,'')
  assert.ok(A.token && A.players.length===1)
  assert.equal(A.players[0].name,'同学A')
  assert.deepEqual(A.players[0].look,look)
  assert.equal(A.weather.source,'fallback')
  assert.equal(A.weather.temp,null)
  await b.denied({t:'register',name:'同学a',password})
  const B=await b.sign({t:'register',name:'朋友',password,look})
  await c.denied({t:'guest',nick:'123456789'})
  await c.denied({t:'guest',nick:'\u202eHello'})
  await c.denied({t:'register',name:'访客·小池',password})
  const C=await c.sign({t:'guest',look,nick:'小池'})
  assert.equal(C.players.find(p=>p.id===C.id).name,'访客·小池')
  assert.equal(C.token,'')
  assert.equal(C.players.length,3)
  for(const p of C.players)assert.deepEqual(Object.keys(p).sort(),['guest','held','id','look','name','pose'])
  assert.equal((await fetch(url+'/health').then(r=>r.json())).online,3)
  await a.take('player',m=>m.player.id===B.id)
  await a.take('player',m=>m.player.id===C.id)
  await a.denied({t:'look',look:{'wrong key':5}})
  a.send({t:'look',look:{hair:4}})
  await b.take('player',m=>m.player.id===A.id && m.player.look.hair===4)
  const far={...spawn(),x:-750,y:1300,zone:'street',place:'校外'}
  c.move(far)
  await a.take('poses',m=>m.poses.some(p=>p.id===C.id&&p.x===-750))
  await b.denied({t:'move',pose:{...far,y:50000}})
  a.send({t:'chat',text:'课间去哪里？',id:B.id,name:'无效伪装'})
  await b.take('chat',m=>m.id===A.id&&m.name==='同学A')
  await a.take('chat')
  assert.ok(!c.messages.some(m=>m.t==='chat'))
  await a.denied({t:'chat',text:'好'.repeat(181)})
  await c.denied({t:'story',title:'标题',text:'内容',visibility:'public'})
  await c.denied({t:'friend',op:'add',id:A.id})
  a.send({t:'friend',op:'add',id:B.id})
  await a.take('account',m=>m.account.friends[0]?.status==='out')
  await b.take('account',m=>m.account.friends[0]?.status==='in')
  await a.denied({t:'friend',op:'accept',id:B.id})
  b.send({t:'friend',op:'accept',id:A.id})
  for(const peer of [a,b])await peer.take('account',m=>m.account.friends[0]?.status==='friend')
  a.send({t:'story',title:'忘带伞',text:'那次下雨\n大家走了长廊',pose:far,visibility:'public'})
  const {story}=await a.take('story')
  assert.deepEqual(story.pose,spawn())
  assert.equal((await b.take('story')).story.id,story.id)
  assert.equal((await c.take('story')).story.id,story.id)
  a.send({t:'story',title:'秘密',text:'下雨天',visibility:'private'})
  const hidden=(await a.take('story')).story
  await b.denied({t:'delete',id:hidden.id})
  await b.denied({t:'delete',id:story.id})
  assert.ok(!b.messages.some(m=>m.t==='story'))
  b.send({t:'block',id:A.id,on:true})
  const muted=(await b.take('account')).account
  assert.deepEqual(muted.friends,[])
  assert.deepEqual(muted.blocked,[{id:A.id,name:'同学A'}])
  await a.take('account',m=>m.account.friends.length===0)
  await a.denied({t:'friend',op:'add',id:B.id})
  a.send({t:'chat',text:'这句被屏蔽'})
  await a.take('chat')
  assert.ok(!b.messages.some(m=>m.t==='chat'))
  b.send({t:'block',id:A.id,on:false})
  await b.take('account',m=>m.account.blocked.length===0)
  await b.take('story',m=>m.story.id===story.id)
  b.send({t:'report',id:A.id,reason:'测试举报记录'})
  await b.take('reported')
  assert.match(admin('reports'),/测试举报记录/)
  admin('resolve','1')
  assert.match(admin('reports'),/0 条/)
  console.log('✓ Auth, guests, nearby chat, friendships, profiles, stories, privacy, blocking, reports')
  const front=byId.get('3-1-2:front')
  const atDoor={...spawn(),x:front.x,y:front.y,z:front.z,place:'三号楼'}
  const seat=fixtures.find(f=>f.room===front.room&&f.kind==='seat')
  const chair={...atDoor,x:seat.exitX,y:seat.exitY}
  a.move({...atDoor,y:atDoor.y-.4})
  const light={t:'use',id:'3-1-2:light',on:true}
  const use={t:'use',id:seat.id,on:true}
  const favorite={t:'favorite',id:seat.id}
  await c.denied({t:'favorite',id:''})
  await a.denied(favorite)
  await a.denied(light)
  await b.denied(use)
  a.send({t:'use',id:front.id,on:true})
  await b.take('fixture',m=>m.id===front.id&&m.value===true)
  a.move({...atDoor,y:atDoor.y+.5})
  a.send(light)
  await b.take('fixture',m=>m.id===light.id&&m.value===true)
  a.send({t:'use',id:'3-1-2:fan',on:true})
  await b.take('fixture',m=>m.id==='3-1-2:fan'&&m.value===true)
  a.move(chair)
  b.move(chair)
  a.send(use)
  a.move(chair) // Last pre-ack motion must not instantly relinquish a reserved seat.
  await b.take('fixture',m=>m.id===seat.id&&m.value===A.id)
  await b.denied(use)
  await b.denied({...use,on:false})
  await b.denied(favorite)
  await a.denied({...favorite,id:front.id})
  a.send(favorite)
  await a.take('account',m=>m.account.favorite===seat.id)
  await a.denied({...favorite,id:null})
  a.move(atDoor)
  await b.take('fixture',m=>m.id===seat.id&&m.value===false)
  a.move(chair)
  a.send(use)
  await b.take('fixture',m=>m.id===seat.id&&m.value===A.id)
  await a.close()
  await b.take('fixture',m=>m.id===seat.id&&m.value===false)
  const aa=await peer()
  const resumed=await aa.sign({t:'resume',token:A.token})
  assert.equal(resumed.id,A.id)
  assert.equal(resumed.account.favorite,seat.id)
  assert.equal(resumed.fixtures[front.id],true)
  assert.ok(!resumed.fixtures[seat.id])
  assert.deepEqual(resumed.players.find(p=>p.id===A.id).pose,chair)
  assert.equal(resumed.stories.length,2)
  console.log('✓ Shared doors, lights, fans, seat ownership and release, reconnect to aisle')
  for(const item of ['water','tea','bread','book']) {
    aa.send({t:'buy',item,price:-50,quantity:9000})
    await aa.take('account',m=>m.account.bag[item]===1)
  }
  aa.send({t:'hold',item:'water'})
  await b.take('player',m=>m.player.held==='water')
  assert.equal((await aa.take('account')).account.balance,33)
  await aa.denied({t:'buy',item:'constructor'})
  await aa.denied({t:'consume',item:'book'})
  await aa.denied({t:'give',item:'water',id:C.id})
  aa.send({t:'give',item:'water',id:B.id})
  await b.take('account',m=>m.account.bag.water===1)
  await aa.take('account',m=>m.account.bag.water===0&&!m.account.held)
  await aa.denied({t:'give',item:'water',id:B.id})
  b.send({t:'consume',item:'water'})
  await b.take('account',m=>!m.account.bag.water)
  await c.denied({t:'drop',item:'tea'})
  await c.denied({t:'give',item:'tea',id:B.id})
  aa.send({t:'drop',item:'book'})
  const {drop}=await b.take('drop')
  await c.denied({t:'pickup',id:drop.id})
  b.send({t:'pickup',id:drop.id})
  await b.take('account',m=>m.account.bag.book===1)
  await aa.denied({t:'pickup',id:drop.id})
  aa.send({t:'drop',item:'tea'})
  await b.take('drop',m=>m.drop.item==='tea')
  await aa.take('account',m=>m.account.bag.tea===0)
  console.log('✓ Card prices, gifts, consume, held items, shared pickups, duplicate pickup rejection')
  const replacement=await peer()
  await replacement.denied({t:'login',name:'同学A',password:'其他人的测试密码1'})
  const active=await replacement.sign({t:'login',name:'同学Ａ',password})
  assert.notEqual(active.token,A.token)
  assert.equal(active.account.favorite,seat.id)
  await aa.take('bye')
  const expired=await peer()
  await expired.denied({t:'resume',token:A.token})
  await app.stop()
  const db=new DatabaseSync(path)
  db.prepare('UPDATE students SET day=? WHERE id=?').run(chinaDay()-1,A.id)
  const rows=db.prepare('SELECT * FROM students').all()
  assert.equal(rows.length,2)
  assert.ok(!Object.values(rows[0]).includes(password))
  db.close()
  await boot()
  const anew=await peer(),bnew=await peer()
  const reloaded=await anew.sign({t:'resume',token:active.token})
  const other=await bnew.sign({t:'resume',token:B.token})
  assert.equal(reloaded.account.balance,83)
  assert.equal(reloaded.account.favorite,seat.id)
  assert.equal(other.account.favorite,'')
  assert.ok(!reloaded.fixtures[seat.id])
  anew.send({t:'favorite',id:''})
  await anew.take('account',m=>m.account.favorite==='')
  console.log('✓ Private favorite seat, identity and occupancy checks, saved across login and restart')
  assert.equal(reloaded.account.bag.bread,1)
  assert.deepEqual(reloaded.players[0].look,{hair:4})
  assert.equal(other.stories.length,1)
  assert.equal(other.drops.length,1)
  assert.equal(other.fixtures[light.id],true)
  assert.equal(other.account.bag.book,1)
  assert.equal(other.account.balance,50)
  anew.send({t:'delete',id:hidden.id})
  await anew.take('delete',m=>m.id===hidden.id)
  assert.match(admin('posts',A.id),/忘带伞/)
  admin('backup',join(directory,'safe.sqlite'))
  admin('delete',story.id)
  admin('ban',A.id)
  await anew.take('bye',()=>true,7100)
  await bnew.take('delete',m=>m.id===story.id)
  const blocked=await peer()
  await blocked.denied({t:'login',name:'同学A',password})
  admin('unban',A.id)
  const restored=await blocked.sign({t:'login',name:'同学A',password})
  assert.equal(restored.account.balance,83)
  assert.equal(restored.account.favorite,'')
  assert.equal(restored.stories.length,0)
  blocked.send({t:'logout'})
  await blocked.take('bye')
  const loggedOut=await peer()
  await loggedOut.denied({t:'resume',token:restored.token})
  console.log('✓ Restart, revocation, Beijing stipend, backup, story removal, ban/unban and logout')
}

// Deterministic transport double for 100 ms ticks. No real network timing
// assumptions, including the last point after a sender goes quiet.
function sync() {
  const db=new Store(':memory:')
  try {
    const school=new Campus(db,new Weather(db,false,()=>{}))
    function guest(id,channel={}){
      return school.enter({id,guest:true,pose:spawn(),look:{},expires:Infinity},
        {send(){},raw(){},close(){},...channel})
    }
    const packets=[]
    let blocked=false
    const viewer=guest('g-read',{busy:()=>blocked,raw:data=>{
      const m=JSON.parse(data)
      if(m.t==='poses')packets.push(...m.poses)
    }})
    const sender=guest('g-write')
    const send=(x,action='walk')=>{
      school.handle(sender,{t:'move',pose:{...spawn(),x,action}})
      school.tick()
    }
    send(103)
    assert.equal(packets.shift().x,103)
    send(104)
    assert.equal(packets.length,0)
    for(let i=0;i<9;i++)school.tick()
    assert.equal(packets.shift().x,104)
    send(105)
    send(106,'idle')
    assert.equal(packets.shift().action,'idle')
    send(105,'run')
    assert.equal(packets.length,0)
    send(2,'run')
    assert.equal(packets.shift().x,2)
    send(2,'wave')
    assert.equal(packets.shift().action,'wave')
    send(2,'wave')
    assert.equal(packets.length,0)
    blocked=true
    send(3)
    send(4)
    send(5,'idle')
    assert.equal(packets.length,0)
    blocked=false
    school.tick()
    assert.equal(packets.length,1)
    assert.equal(packets.shift().x,5)
    school.handle(viewer,{t:'block',id:sender.id,on:true})
    send(6)
    assert.equal(packets.length,0)
    school.handle(viewer,{t:'block',id:sender.id,on:false})
    school.tick()
    assert.equal(packets.shift().x,6)
    // 26 closer players must not permanently starve the 27th player.
    for(let i=0;i<26;i++)guest('g-crowd'+i)
    send(7)
    assert.equal(packets.length,0)
    for(let i=0;i<4;i++)school.tick()
    assert.equal(packets.shift().x,7)
    send(7,'wave')
    assert.equal(packets.shift().action,'wave')
    school.leave(sender)
    assert.ok(!viewer.seen.has(sender.id))
    console.log('✓ Deferred final pose, visibility crossing, near wave, deduplication, slow reader, unblock and crowd')
  } finally { db.close() }
}

async function capacity() {
  await assert.rejects(start({host:'127.0.0.1',port:0,capacity:0,path,weatherEnabled:false}),/MAX_PLAYERS/)
  await boot(2)
  const a=await peer(),b=await peer(),waiting=await peer(),replacement=await peer()
  const A=await a.sign({t:'register',name:'限额同学',password,look})
  assert.deepEqual(A.hoops,[])
  await b.sign({t:'guest'})
  for(const m of [{t:'guest'},{t:'register',name:'候补同学',password,look}]){
    waiting.send(m)
    const denied=await waiting.take('error',e=>e.request===m.t)
    assert.match(denied.message,/已满员/)
    assert.ok(denied.retryable&&denied.retryAfter>0)
  }
  const next=await replacement.sign({t:'resume',token:A.token})
  assert.equal(next.id,A.id)
  await a.take('bye')
  const health=await fetch(url+'/health').then(r=>r.json())
  assert.equal(health.online,2)
  assert.equal(health.capacity,2)
  await b.close()
  await replacement.take('leave')
  const admitted=await waiting.sign({t:'register',name:'候补同学',password,look})
  assert.equal(admitted.players.length,2)
  await replacement.close()
  await waiting.take('leave')
  const guest=await peer()
  await guest.sign({t:'guest'})
  const resume=await peer()
  resume.send({t:'resume',token:A.token})
  assert.equal((await resume.take('error')).retryable,true)
  await guest.close()
  await waiting.take('leave')
  assert.equal((await resume.sign({t:'resume',token:A.token})).id,A.id)
  console.log('✓ Capacity, retry advice, resumed seat at capacity and deferred account creation')
}
try {
  sync()
  await test()
  await app.stop()
  await capacity()
  console.log('PASS · 125 独立服务器')
} finally {
  await app?.stop()
  rmSync(directory,{recursive:true,force:true})
}
