// node qa/invites.mjs — simulated clock, then three real loopback WebSockets.
import assert from 'node:assert/strict'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {WebSocket} from 'ws'
import {start} from '../server/start.mjs'
import {Hoops} from '../server/hoops.mjs'
import {spawn,RequestError} from '../server/validate.mjs'
import {byCourt,rounds} from '../shared/shot.mjs'

const lifetime=8*60*1000
const spot=(c,i=0)=>({...spawn(),...c.spots[i],u:c.u,place:c.name})
const target=i=>Math.round(rounds[i].target*rounds[i].cycle)
function checkKey(msg,g){
  assert.equal(msg.t,'courtkey')
  assert.equal(msg.serial,g.serial)
  assert.equal(msg.id,g.id)
  assert.match(msg.key,/^[A-Za-z0-9_-]{32}$/)
  return msg.key
}
function checkDuel(g,host,other){
  assert.equal(g.kind,'duel')
  assert.equal(g.private,undefined)
  assert.deepEqual(g.ids,[host,other])
  assert.deepEqual(g.scores,[0,0])
  assert.deepEqual(g.results,[[],[]])
  assert.deepEqual(g.votes,[])
  assert.deepEqual([g.i,g.turn,g.seq,g.charge,g.shot],[0,0,0,0,null])
}
function clockTest(c){
  let now=1800000000000
  const log=[],people=new Map()
  const db=new Hoops({people,broadcast:m=>log.push(JSON.stringify(m))},()=>now)
  for(const id of ['a','b','c']){
    const direct=[]
    people.set(id,{id,pose:spot(c),blocked:new Map(),direct,channel:{send:m=>direct.push(m)}})
  }
  const a=people.get('a'),b=people.get('b'),other=people.get('c')
  const game=()=>db.snapshot().find(g=>g.id===c.id)
  function send(p,op,more={}){
    const g=game()
    db.handle(p,{t:'hoop',id:c.id,op,serial:g?.serial,seq:g?.seq,...more})
  }
  function reject(...args){
    const before=structuredClone(db.snapshot()),n=log.length
    assert.throws(()=>send(...args),RequestError)
    assert.deepEqual(db.snapshot(),before)
    assert.equal(log.length,n)
  }
  function advance(t){assert.ok(now<=t);now=t;db.tick()}
  function invite(){
    const count=a.direct.length
    send(a,'invite')
    const g=game()
    assert.equal(g.kind,'open')
    assert.equal(g.private,true)
    assert.equal(g.until,now+lifetime)
    assert.equal(a.direct.length,count+1)
    const key=checkKey(a.direct.at(-1),g)
    assert.ok(!JSON.stringify(db.snapshot()).includes(key))
    return {key,serial:g.serial}
  }
  function shoot(){
    const i=game().i
    a.pose=spot(c,i)
    send(a,'charge')
    advance(now+target(i))
    send(a,'shoot',{ms:target(i),points:100,until:Infinity})
    assert.equal(game().shot.points,rounds[i].points)
  }
  a.pose=spawn()
  reject(a,'invite')
  a.pose=spot(c)
  const first=invite()
  const expires=game().until
  reject(b,'join')
  reject(b,'join',{key:first.key.slice(1)})
  reject(b,'join',{key:[first.key]})
  reject(b,'join',{key:first.key.slice(1)+'界'})
  reject(b,'join',{key:first.key,serial:first.serial+1})
  reject(b,'invite')
  // Another valid invitation at a different basket must not unlock this one.
  const alternate=[...byCourt.values()].find(q=>q.id!==c.id)
  other.pose=spot(alternate)
  db.handle(other,{t:'hoop',id:alternate.id,op:'invite'})
  const alternateKey=checkKey(other.direct.pop(),db.active(other.id))
  reject(b,'join',{key:alternateKey})
  assert.ok(!JSON.stringify(db.snapshot()).includes(alternateKey))
  db.leave(other)
  other.pose=spot(c)
  reject(a,'join',first)
  reject(b,'charge')
  reject(b,'practice')
  a.blocked.set(b.id,true)
  reject(b,'join',first)
  a.blocked.clear()
  b.blocked.set(a.id,true)
  reject(b,'join',first)
  b.blocked.clear()
  b.pose=spawn()
  reject(b,'join',first)
  b.pose=spot(c)
  send(a,'charge')
  send(a,'cancel')
  assert.equal(game().charge,0)
  send(a,'charge')
  advance(now+6501)
  assert.equal(game().charge,0)
  for(let i=0;i<13;i++){
    shoot()
    assert.equal(game().until,expires)
    advance(now+4000)
    assert.equal(game().seq,i+1)
    assert.equal(game().i,(i+1)%3)
    assert.equal(game().until,expires)
  }
  assert.deepEqual(game().scores,[30])
  assert.equal(game().results[0].length,12)
  shoot()
  advance(now+800) // A second player arrives while the warm-up ball is airborne.
  assert.ok(game().shot)
  send(b,'join',first)
  checkDuel(game(),a.id,b.id)
  assert.notEqual(game().serial,first.serial)
  assert.equal(game().until,now+25000)
  reject(a,'shoot',{...first,seq:0})
  reject(a,'cancel',{...first,seq:0})
  reject(a,'charge',{...first,seq:0})
  reject(a,'leave',first)
  reject(a,'practice',first)
  reject(other,'join',first)
  advance(now+4000)
  checkDuel(game(),a.id,b.id)
  // Either player's block interrupts a live duel, even before the next shot.
  b.blocked.set(a.id,true)
  reject(a,'charge')
  db.tick()
  assert.equal(game(),undefined)
  b.blocked.clear()
  a.pose=spot(c)
  send(a,'solo')
  reject(a,'invite',{serial:game().serial+1})
  const second=invite()
  assert.notEqual(first.key,second.key)
  reject(b,'join',{key:first.key})
  shoot()
  send(a,'practice')
  assert.equal(game().kind,'solo')
  assert.equal(game().private,undefined)
  assert.equal(game().shot,null)
  reject(b,'join',second)
  send(a,'challenge')
  assert.equal(game().kind,'open')
  assert.equal(game().private,undefined)
  reject(b,'join',{key:second.key})
  send(b,'join')
  checkDuel(game(),a.id,b.id)
  db.leave(b)
  db.leave(a)
  assert.equal(game(),undefined)
  const late=invite(),end=game().until
  advance(end-950)
  shoot()
  now=end // A join after expiry must fail even if tick() has not run yet.
  reject(b,'join',late)
  reject(a,'practice')
  db.tick()
  assert.equal(game(),undefined)
  reject(a,'invite',late)
  const next=invite()
  reject(b,'join',{key:late.key})
  send(a,'charge')
  send(b,'join',next)
  checkDuel(game(),a.id,b.id)
  db.leave(b);db.leave(a)
  invite()
  db.leave(a)
  assert.equal(game(),undefined)
  assert.deepEqual(b.direct,[])
  assert.deepEqual(other.direct,[])
  assert.equal(new Set(a.direct.map(m=>m.key)).size,a.direct.length)
  for(const key of [alternateKey,...a.direct.map(m=>m.key)])assert.ok(log.every(payload=>!payload.includes(key)))
  console.log('✓',c.name,'专属链接、双向屏蔽、热身计分、飞行与蓄力中入场、独立过期、模式切换、拒绝旧消息')
}

async function network(c){
  const directory=mkdtempSync(join(tmpdir(),'sg123-invites-'))
  const clients=[]
  let app
  async function connect(){
    const host='127.0.0.1:'+app.port
    const ws=new WebSocket('ws://'+host+'/live',{origin:'http://'+host})
    const inbox=[],all=[]
    const peer={ws,all}
    clients.push(peer)
    ws.on('message',buf=>{
      const m=JSON.parse(buf.toString())
      all.push(m)
      if(['welcome','hoop','courtkey','error','account','bye'].includes(m.t))inbox.push(m)
    })
    await once(ws,'open')
    async function take(type){
      const end=Date.now()+4500
      while(!inbox.length&&Date.now()<end&&ws.readyState===WebSocket.OPEN)await delay(5)
      const m=inbox.shift()
      assert.equal(m?.t,type,m?.message||'Expected '+type)
      return m
    }
    const send=m=>ws.send(JSON.stringify(m))
    send({t:'guest',storyIndex:true})
    const {id,hoops}=await take('welcome')
    send({t:'move',pose:spot(c)})
    const cmd=(op,g,extra={})=>send({t:'hoop',op,id:c.id,serial:g?.serial,seq:g?.seq,...extra})
    async function deny(...args){
      cmd(...args)
      assert.equal((await take('error')).request,'hoop')
    }
    async function block(id,on){
      send({t:'block',id,on})
      await take('account')
    }
    return Object.assign(peer,{id,hoops,take,cmd,deny,block})
  }
  async function together(...peers){
    const [m,...rest]=await Promise.all(peers.map(p=>p.take('hoop')))
    for(const r of rest)assert.deepEqual(r,m)
    return m.game
  }
  try{
    app=await start({host:'127.0.0.1',port:0,capacity:5,path:join(directory,'check.sqlite'),weatherEnabled:false,origin:''})
    const host=await connect(),watcher=await connect()
    host.cmd('invite')
    const invitation=await together(host,watcher)
    assert.equal(invitation.private,true)
    const key=checkKey(await host.take('courtkey'),invitation)
    const friend=await connect()
    assert.deepEqual(friend.hoops,[invitation])
    await watcher.deny('join',invitation)
    await watcher.deny('join',invitation,{key:'0'.repeat(32)})
    await friend.block(host.id,true)
    await host.take('account')
    await friend.deny('join',invitation,{key})
    await friend.block(host.id,false)
    await host.take('account')
    host.cmd('charge',invitation)
    await together(host,friend,watcher)
    host.cmd('shoot',invitation)
    const flying=await together(host,friend,watcher)
    assert.ok(flying.shot)
    assert.equal(flying.until,invitation.until)
    friend.cmd('join',invitation,{key})
    const duel=await together(host,friend,watcher)
    checkDuel(duel,host.id,friend.id)
    await watcher.deny('join',invitation,{key})
    await host.deny('shoot',flying)
    friend.ws.terminate()
    const ended=await together(host,watcher)
    assert.equal(ended.reason,'left')
    host.cmd('practice',ended)
    const solo=await together(host,watcher)
    host.cmd('invite',solo)
    const second=await together(host,watcher)
    const fresh=checkKey(await host.take('courtkey'),second)
    assert.notEqual(fresh,key)
    await watcher.deny('join',second,{key})
    host.ws.terminate()
    assert.equal(await together(watcher),null)
    await watcher.deny('join',second,{key:fresh})
    for(const p of clients){
      assert.equal(p.all.filter(m=>m.t==='courtkey').length,p===host?2:0)
      for(const m of p.all)if(m.t!=='courtkey'){
        const raw=JSON.stringify(m)
        assert.ok(!raw.includes(key)&&!raw.includes(fresh)&&!raw.includes('"key":'))
      }
    }
    console.log('✓ 127.0.0.1:'+app.port,'三端真实 WebSocket，旁观者与晚到者无密钥，专属入场、断线清除与旧邀请失效')
  }finally{
    for(const {ws} of clients)ws.terminate()
    await app?.stop()
    rmSync(directory,{recursive:true,force:true})
  }
}

const first=byCourt.values().next().value
clockTest(first)
clockTest([...byCourt.values()].find(c=>c.u===1))
await network(first)
console.log('PASS · 123 专属约球')
