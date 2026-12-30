// node qa/hoops.mjs — all court geometries, then accelerated matches and
// two independent WebSocket clients using the production server on localhost.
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
import {byCourt,rounds,power,simulate,hand,yawTo,releasePoint} from '../shared/shot.mjs'

const first=byCourt.values().next().value
const point=(c,i=0)=>({...spawn(),...c.spots[i],u:c.u,place:c.name,yaw:yawTo(c.spots[i],c)})
const ideal=i=>Math.round(rounds[i].target*rounds[i].cycle)
const forged={score:42,points:42,scores:[42,42],k:1,made:true,shot:{points:42},results:[[42],[42]]}
function physics(){
  assert.ok(byCourt.size && [...byCourt.values()].some(c=>c.u===1))
  assert.deepEqual(rounds.map(r=>r.points),[2,2,3])
  for(const c of byCourt.values())for(const [i,r] of rounds.entries()){
    const k=power(ideal(i),i),spot=point(c,i)
    const replay=simulate(c,i,k),server=simulate(c,i,k,false)
    assert.deepEqual(replay.path[0],hand(spot,spot.yaw,releasePoint))
    assert.ok(replay.path.every(p=>Number.isFinite(p.x+p.y+p.z)))
    assert.equal(replay.points,r.points,c.name+' '+r.name)
    assert.deepEqual(replay.events.filter(e=>e.kind==='net').map(e=>e.t),[server.made])
    assert.deepEqual({...replay,path:[],events:[]},server)
    assert.equal(simulate(c,i,power(30,i),false).points,0)
    assert.ok(Math.abs(power(2*r.cycle-ideal(i),i)-k)<1e-10)
  }
  console.log('✓',byCourt.size,'架 ×',rounds.length,'点，出手坐标、轨迹回放、入网与服务端判分一致')
}

function matches(c){
  let now=1700000000000
  const people=new Map(['a','b','c'].map(id=>[id,{id,pose:point(c),blocked:new Map()}]))
  const db=new Hoops({people,broadcast(){}},()=>now)
  const game=()=>db.snapshot()[0]
  function command(id,op,extra={}){
    const g=game()
    db.handle(people.get(id),{id:c.id,t:'hoop',op,seq:g?.seq,serial:g?.serial,...extra})
  }
  function reject(...args){
    const before=structuredClone(db.snapshot())
    assert.throws(()=>command(...args),RequestError)
    assert.deepEqual(db.snapshot(),before)
  }
  function advance(at){assert.ok(at>=now);now=at;db.tick()}
  function pair(){
    for(const p of people.values())p.pose=point(c)
    command('a','open')
    reject('b','join',{serial:game().serial-1})
    people.get('a').blocked.set('b',true)
    reject('b','join')
    people.get('a').blocked.clear()
    command('b','join')
    reject('c','join')
    assert.equal(game().kind,'duel')
    assert.deepEqual(game().ids,['a','b'])
  }
  function attempt(who,expected,ms=ideal(game().i),claim=ms){
    const {turn,seq,scores,i}=game(),prev=[...scores]
    assert.equal(game().ids[turn],who)
    assert.equal(i,Math.min(2,Math.floor(seq/2)))
    people.get(who).pose=point(c,i)
    command(who,'charge')
    reject(who,'charge')
    advance(now+ms)
    command(who,'shoot',{ms:claim,...forged})
    const {shot,until}=game()
    assert.deepEqual(game().scores,prev)
    assert.equal(shot.points,expected)
    assert.equal(simulate(c,i,shot.k,false).points,expected)
    assert.equal(shot.at,now+140+Math.max(0,320-ms))
    assert.ok(shot.at+shot.made*1000<until)
    reject(who,'shoot',{ms})
    advance(until-1)
    assert.equal(game().seq,seq)
    advance(until)
    prev[turn]+=expected
    assert.deepEqual(game().scores,prev)
    assert.equal(game().results[turn].at(-1),expected)
    assert.equal(game().seq,seq+1)
    assert.equal(game().shot,null)
    if(game().kind==='duel')assert.equal(game().turn,1-turn)
  }
  people.get('a').pose=spawn()
  reject('a','open')
  pair()
  reject('b','charge');reject('a','shoot')
  people.get('a').pose={...point(c),x:point(c).x+1}
  reject('a','charge')
  people.get('a').pose=point(c)
  command('a','charge');command('a','cancel')
  reject('a','shoot')
  command('a','charge')
  advance(now+6501)
  assert.equal(game().charge,0)
  attempt('a',0,30,ideal(0)) // Forged hold duration cannot rescue a premature shot.
  attempt('b',2)
  reject('a','charge',{seq:0})
  advance(game().until)
  assert.deepEqual(game().results,[[0,-1],[2]])
  assert.equal(game().turn,1)
  attempt('b',2);attempt('a',3);attempt('b',3)
  assert.equal(game().kind,'done')
  assert.deepEqual(game().scores,[3,7])
  const serial=game().serial
  command('a','again');command('a','again')
  assert.deepEqual(game().votes,['a'])
  command('b','again')
  assert.notEqual(game().serial,serial)
  assert.deepEqual(game().ids,['b','a'])
  assert.deepEqual(game().scores,[0,0])
  assert.deepEqual(game().results,[[],[]])
  assert.equal(game().seq,0)
  reject('b','charge',{serial})
  for(const n of [2,2,3]){attempt('b',n);attempt('a',n)}
  assert.equal(game().kind,'duel')
  attempt('b',3)
  assert.equal(game().kind,'duel') // Overtime is a pair, even when its first shot scores.
  attempt('a',0,30)
  assert.equal(game().kind,'done')
  assert.deepEqual(game().scores,[10,7])
  advance(game().until)
  assert.equal(game(),undefined)
  pair()
  for(let j=0;j<10;j++){
    assert.equal(game().kind,'duel')
    advance(game().until)
  }
  assert.equal(game().kind,'done')
  assert.deepEqual(game().scores,[0,0])
  assert.deepEqual(game().results,[Array(5).fill(-1),Array(5).fill(-1)])
  advance(game().until)
  pair()
  command('a','charge');command('a','leave')
  assert.equal(game().kind,'done')
  assert.equal(game().reason,'left')
  assert.deepEqual(game().ids,['b'])
  assert.equal(game().charge,0)
  command('b','practice')
  assert.equal(game().kind,'solo')
  command('b','challenge')
  assert.equal(game().kind,'open')
  advance(game().until)
  assert.deepEqual(db.snapshot(),[])
  command('b','solo')
  for(let j=0;j<13;j++){
    const i=j%3
    assert.equal(game().i,i)
    people.get('b').pose=point(c,i)
    command('b','charge')
    advance(now+ideal(i))
    command('b','shoot')
    reject('b','challenge')
    advance(game().until)
  }
  assert.deepEqual(game().scores,[30])
  assert.deepEqual(game().results[0],[2,3,2,2,3,2,2,3,2,2,3,2])
  advance(game().until)
  assert.deepEqual(db.snapshot(),[])
  console.log('✓',c.name,'提前出手、拒绝伪造、交替得分、超时、重赛、加投与离场')
}


async function network(c){
  const dir=mkdtempSync(join(tmpdir(),'sg125-hoops-'))
  const sockets=[]
  let app
  async function connect(){
    const host='127.0.0.1:'+app.port
    const ws=new WebSocket('ws://'+host+'/live',{origin:'http://'+host})
    sockets.push(ws)
    const inbox=[]
    ws.on('message',buf=>{
      const m=JSON.parse(buf.toString())
      if(['welcome','hoop','error','bye'].includes(m.t))inbox.push(m)
    })
    await once(ws,'open')
    const send=m=>ws.send(JSON.stringify(m))
    async function next(type){
      const end=Date.now()+5500
      while(!inbox.length&&Date.now()<end&&ws.readyState===WebSocket.OPEN)await delay(5)
      const m=inbox.shift()
      assert.equal(m?.t,type,m?.message||'Expected '+type)
      return m
    }
    send({t:'guest'})
    const {id,hoops}=await next('welcome')
    const hoop=(op,g,extra={})=>send({t:'hoop',op,id:c.id,serial:g?.serial,seq:g?.seq,...extra})
    return {ws,id,send,hoop,hoops,next}
  }
  try{
    app=await start({host:'127.0.0.1',port:0,path:join(dir,'test.sqlite'),capacity:4,origin:'',weatherEnabled:false})
    const a=await connect()
    assert.deepEqual(a.hoops,[])
    a.hoop('open')
    assert.equal((await a.next('error')).request,'hoop')
    a.send({t:'move',pose:point(c)})
    a.hoop('open')
    const open=(await a.next('hoop')).game
    assert.equal(open.kind,'open')
    const b=await connect()
    assert.deepEqual(b.hoops,[open]) // Late joiner gets the current invitation in welcome.
    b.send({t:'move',pose:point(c)})
    b.hoop('join',open)
    async function both(){
      const [x,y]=await Promise.all([a.next('hoop'),b.next('hoop')])
      assert.deepEqual(x,y)
      return x.game
    }
    const duel=await both()
    assert.equal(duel.kind,'duel')
    assert.deepEqual(duel.ids,[a.id,b.id])
    b.hoop('charge',duel)
    assert.equal((await b.next('error')).request,'hoop')
    a.hoop('charge',duel)
    const startShot=await both()
    assert.ok(startShot.charge)
    const ms=ideal(0)
    await delay(ms)
    a.hoop('shoot',duel,{ms,...forged})
    const flying=await both()
    assert.equal(flying.shot.points,2)
    assert.deepEqual(flying.scores,[0,0])
    const second=await both()
    assert.deepEqual(second.scores,[2,0])
    assert.equal(second.turn,1)
    b.hoop('charge',second)
    assert.ok((await both()).charge)
    b.ws.terminate()
    const left=(await a.next('hoop')).game
    assert.deepEqual(left.ids,[a.id])
    assert.deepEqual(left.scores,[2])
    assert.equal(left.reason,'left')
    assert.equal(left.kind,'done')
    a.hoop('leave',left)
    assert.equal((await a.next('hoop')).game,null)
    console.log('✓ 127.0.0.1:'+app.port,'双人 WebSocket 进房、开局、同步入网得分、换手及断线清场')
  }finally{
    for(const ws of sockets)ws.terminate()
    await app?.stop()
    rmSync(dir,{recursive:true,force:true})
  }
}

physics()
matches(first)
matches([...byCourt.values()].find(c=>c.u===1))
await network(first)
console.log('PASS · 125 课间投篮')
