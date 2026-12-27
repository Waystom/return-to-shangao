import {once} from 'node:events'
import {readFileSync,existsSync} from 'node:fs'
import {randomBytes} from 'node:crypto'
import {WebSocket} from 'ws'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {FindTables} from '../server/find.mjs'
import {start} from '../server/start.mjs'
import {isRoom,clues,findDeck,dailyCode,inChart,limit,evaluatePin} from '../shared/find.mjs'
import {cues,evaluatePick} from '../shared/listen.mjs'
import {points} from '../shared/find-spots.mjs'
const read=name=>readFileSync(new URL('../src/'+name,import.meta.url),'utf8')
const src=read('main.js')
const locs=Function(src.slice(src.indexOf('const locs=['),src.indexOf('];',src.indexOf('const locs=['))+1)+';return locs')()
const pics=new Map(JSON.parse(read('album.json')).map(a=>[a[2],a]))
const distinct=new Set()
for(const [i] of clues.flat()){
 assert.deepEqual(locs[i-1].slice(1,3),points[i])
 assert.ok(inChart(...points[i]))
 assert.ok(!distinct.has(i));distinct.add(i)
 assert.ok(existsSync(new URL('../docs/'+pics.get(i)[1],import.meta.url)))
}
assert.equal(distinct.size,50)
assert.equal(dailyCode(0),'19700101')
assert.equal(dailyCode(16*3600000),'19700102')
assert.ok(!isRoom(null)&&!isRoom(''))
const code=randomBytes(8).toString('hex'),deck=findDeck(code)
for(let i=0;i<1000;i++){
 const cards=findDeck(String(i))
 assert.equal(new Set(cards.map(c=>c.spot)).size,limit)
 for(const c of cards){
  assert.equal(evaluatePin(c,...c.point).points,100)
  assert.equal(evaluatePin(c,...c.point,true).points,80)
 }
}
console.log('✓ 50 camera positions with real images, 1000 unique-within-round decks')
{
 let time=0
 const tables=new FindTables(9,()=>time)
 const table=()=>tables.tables.get(code)
 const people=[]
 for(let i=0;i<8;i++)people.push(tables.join({op:'join',code},()=>{},'local'))
 assert.throws(()=>tables.join({op:'join',code},()=>{},'local'))
 tables.handle(people[2],{t:'find',op:'pin',round:0,x:-100,y:-60})
 const key=people[2].seat.key
 for(const p of people){tables.leave(p);tables.leave(p)}
 assert.equal(tables.count,0)
 time=120001;tables.tick()
 assert.equal(table().seats.size,1)
 const back=tables.join({op:'join',code,key},()=>{},'local')
 assert.equal(back.seat.rows.length,1)
 time=130*60000;tables.tick()
 assert.ok(table());tables.leave(back)
 time+=7200000;tables.tick()
 assert.equal(tables.tables.size,0)
 console.log('✓ 8-player cap, retry and idle expiration')
}
{
 const sound='snd'+code
 assert.ok(isRoom(sound)&&!isRoom('snd')&&!isRoom('snd'+dailyCode()))
 for(const cue of cues){
  assert.ok(distinct.has(cue.spot))
  assert.ok(existsSync(new URL('../docs/assets/radio/'+cue.sound+'.mp3',import.meta.url)))
 }
 const seen=new Set()
 for(let i=0;i<1000;i++){
  const cards=findDeck('snd'+i)
  assert.equal(new Set(cards.map(c=>c.spot)).size,limit)
  for(const card of cards){
   seen.add(card.sound)
   assert.equal(new Set(card.options.map(o=>o.spot)).size,3)
   assert.ok(!card.options.some(other=>card.avoid?.includes(other.sound)))
   assert.equal(card.options[card.answer].spot,card.spot)
   assert.equal(evaluatePick(card,card.answer,true).points,80)
   assert.equal(evaluatePick(card,card.answer).points,100)
   assert.equal(evaluatePick(card,(card.answer+1)%3).points,0)
  }
 }
 assert.equal(seen.size,cues.length)
 const games=new FindTables(36)
 let latest
 const player=games.join({op:'join',code:sound},m=>{latest=m},'a')
 const other=games.join({op:'join',code},()=>{},'b')
 const act=(p,m)=>games.handle(p,{t:'find',op:'pick',round:0,...m})
 assert.equal(games.tables.size,2)
 assert.throws(()=>act(other,{pick:0}))
 for(const pick of [null,1.5,false,'0',3,-1])assert.throws(()=>act(player,{pick}))
 assert.throws(()=>act(player,{op:'pin',x:0,y:0}))
 act(player,{op:'hint'})
 act(player,{pick:findDeck(sound)[0].answer,hint:false,points:500})
 assert.equal(latest.rows[0].points,80)
 assert.throws(()=>act(player,{pick:2}))
 console.log('✓ 8 campus sounds / 1000 five-sound decks / isolated tables, validated hints and answers')
}
const app=await start({host:'127.0.0.1',port:0,capacity:6,origin:'',path:':memory:',weatherEnabled:false})
const url='http://127.0.0.1:'+app.port,peers=[]
async function player(code,key){
 const ws=new WebSocket(url+'/live',{origin:url}),queue=[]
 peers.push(ws)
 ws.on('message',data=>queue.push(JSON.parse(data)))
 await once(ws,'open')
 const send=data=>ws.send(JSON.stringify({t:'find',...data}))
 async function get(op){
  for(let i=0;i<400;i++){
   const j=queue.findIndex(m=>m.t==='error'||m.op===op)
   if(j!==-1){
    const m=queue.splice(j,1)[0]
    assert.equal(m.t==='error'?'error':m.op,op,m.message)
    return m
   }
   await delay(8)
  }
  throw Error('no '+op)
 }
 send({op:'join',code,key})
 return {ws,queue,get,send}
}
try{
 const a=await player(code)
 const self=await a.get('welcome')
 const b=await player(code)
 const second=await b.get('welcome')
 assert.notEqual(self.key,second.key)
 assert.equal(second.people.length,2)
 await a.get('peers')
 const c=await player('f'.repeat(16))
 assert.equal((await c.get('welcome')).people.length,1)
 const double=await player(code,self.key)
 await double.get('error')
 const health=await (await fetch(url+'/health')).json()
 assert.equal(health.online,0);assert.equal(health.quiz,3);assert.equal(health.edition,124)
 for(const invalid of [{op:'pin',round:2,x:0,y:0},{op:'pin',round:0,x:-242,y:24},{op:'pin',round:0,x:'x',y:4},{op:'pin',round:0,x:0,y:null},{t:'guest'}]){
  a.send(invalid);await a.get('error')
 }
 a.send({op:'hint',round:0})
 assert.equal((await a.get('hint')).hint,true)
 await b.get('peers')
 a.send({op:'pin',round:0,x:deck[0].point[0],y:deck[0].point[1],points:8000})
 assert.equal((await a.get('pin')).rows[0].points,80)
 const other=await b.get('peers')
 assert.deepEqual(Object.keys(other).sort(),['code','op','people','t'])
 assert.deepEqual(other.people[0],{i:0,n:1,score:80,online:true})
 a.send({op:'pin',round:0,x:0,y:0});await a.get('error')
 const closed=once(a.ws,'close');a.ws.close();await closed
 assert.ok(!(await b.get('peers')).people[0].online)
 const back=await player(code,self.key)
 assert.equal((await back.get('welcome')).rows[0].points,80)
 await b.get('peers')
 for(let round=1;round<limit;round++){
  const [x,y]=deck[round].point
  back.send({op:'pin',round,x,y})
  const me=await back.get('pin'),they=await b.get('peers')
  assert.deepEqual(me.people,they.people)
  assert.equal(me.people[0].score,round*100+80)
 }
 back.send({op:'pin',round:5,x:0,y:0});await back.get('error')
 // The class belongs to a completed table, not to a user's account or global chat.
 b.send({op:'gather',round:5,room:'3-1-2'})
 await b.get('error')
 back.send({op:'gather',round:5,room:'1-1-1'})
 await back.get('error')
 back.send({op:'gather',round:5,room:'2-3-4'})
 const gather={room:'2-3-4',i:0}
 assert.deepEqual((await back.get('gather')).gather,gather)
 assert.equal((await b.get('peers')).gather,undefined)
 for(let round=0;round<limit;round++){
  const [x,y]=deck[round].point
  b.send({op:'pin',round,x,y})
  assert.deepEqual((await b.get('pin')).gather,round===limit-1?gather:undefined)
  await back.get('peers')
 }
 b.send({op:'gather',round:5,room:'3-1-2'})
 assert.deepEqual((await b.get('gather')).gather,gather)
 console.log('✓ Finishers can meet up, first valid room fixed, unpublished until complete')
 assert.equal(c.queue.length,0)
 console.log('✓ Live room isolation, hint cost, replay protection, reconnect, hidden markers and server scoring')
}finally{for(const p of peers)p.terminate();await app.stop()}
