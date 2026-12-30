import assert from 'node:assert/strict'
import {Blackboard} from '../server/blackboard.mjs'
import {RequestError} from '../server/validate.mjs'
import {rooms,deskExit,pairOf,roomOf,roomStart} from '../shared/rooms.mjs'
import {fixtures,byId} from '../shared/fixtures.mjs'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import {start} from '../server/start.mjs'
import {mkdtempSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {setTimeout as delay} from 'node:timers/promises'
for(const [key,r] of rooms){
 assert.equal(roomOf(roomStart(key)),key)
 const seats=fixtures.filter(f=>f.room===r.id&&f.kind==='seat')
 assert.equal(seats.length,48)
 for(const f of seats){
  assert.equal(roomOf(deskExit(f)),key)
  assert.equal(pairOf(pairOf(f)),f)
  assert.equal(pairOf(f).row,f.row)
  assert.equal(Math.abs(pairOf(f).col-f.col),1)
 }
}
console.log('✓ 52 classrooms, 2496 desks, exits and pairs')
function fake(){
 let t=3000
 const school={people:new Map()},board=new Blackboard(school,()=>t)
 const room='3-1-2'
 const wait=ms=>{t+=ms;board.tick()}
 function peer(id,where=room){
  const inbox=[]
  const p={id,pose:roomStart(where),blocked:new Map(),channel:{send:m=>inbox.push(structuredClone(m)),raw:d=>inbox.push(JSON.parse(d))}}
  school.people.set(id,p)
  const send=(op,obj={})=>board.handle(p,{t:'chalk',room:where,op,...obj})
  const latest=()=>inbox.at(-1)
  send('watch')
  return {id,inbox,p,send,latest}
 }
 const r=()=>board.live.get(room),game=()=>r().game
 return {school,board,room,wait,peer,r,game}
}
{
 const {peer,r,board,room,wait}=fake()
 const a=peer('a'),b=peer('b'),c=peer('c','1-2-2')
 const v=a.latest().v
 const line={v,n:1,xy:[50,60,80,100],size:1,c:2}
 for(const bad of [{xy:[1,2,3]},{xy:[0,-3]},{xy:[1001,330]},{c:7},{n:0},{more:true},{v:v+1000}]){
  assert.throws(()=>a.send('line',{...line,...bad}),RequestError)
 }
 assert.throws(()=>c.send('line',{...line,room}),RequestError)
 a.send('line',line)
 assert.equal(b.latest().op,'ink')
 assert.equal(c.inbox.length,1)
 const id=b.latest().line.id
 a.send('line',{...line,more:true,xy:[20,21]})
 assert.equal(b.latest().op,'more')
 assert.equal(b.latest().id,id)
 assert.throws(()=>b.send('line',{...line,more:true,xy:[20,21]}),RequestError)
 b.send('undo',{v})
 assert.equal(r().free.lines.length,1)
 b.send('label',{...line,xy:[320,210],label:'同学，欢迎回来'})
 const d=peer('d')
 assert.equal(d.latest().lines.length,2)
 assert.equal(d.latest().lines[0].xy.length,6)
 d.p.blocked.set('a','a');board.privacy(d.p,a.p)
 assert.equal(d.latest().lines.length,1)
 a.send('erase',{v})
 assert.equal(r().free.lines[0].owner,'b')
 for(let i=0;i<260;i++)a.send('line',{...line,n:300+i})
 assert.equal(r().free.lines.length,170)
 assert.equal(r().free.points,340)
 for(const user of [a,b,d])board.leave(user.p)
 wait(299999)
 assert.ok(r())
 wait(1)
 assert.equal(r(),undefined)
 console.log('✓ pen range, personal undo, room isolation, blocking, limits and empty-room cleanup')
}
{
 const {room,peer,board,r,school}=fake()
 const a=peer('a'),b=peer('b'),c=peer('c')
 const line={v:a.latest().v,n:1,xy:[12,23],size:0,c:0}
 a.send('line',line)
 b.send('line',line)
 a.p.blocked.set('b','b');board.privacy(a.p,b.p)
 assert.equal(b.latest().lines.length,1)
 assert.equal(b.latest().lines[0].owner,'b')
 const n=b.inbox.length
 a.send('line',{...line,n:2})
 assert.equal(n,b.inbox.length)
 board.leave(a.p);school.people.delete('a')
 b.send('watch')
 assert.equal(b.latest().lines.length,1)
 c.send('watch')
 assert.equal(c.latest().lines.length,3)
 b.send('erase',{v:line.v})
 assert.equal(r().free.muted.size,1)
 console.log('✓ Mutual visibility of blackboard strokes including after logout')
}
{
 const {room,peer,r,board,wait,game}=fake()
 const a=peer('a'),b=peer('b'),c=peer('c')
 a.send('label',{v:a.latest().v,xy:[300,170],c:1,size:2,label:'归来',n:1})
 a.send('new')
 const no=game().no
 assert.throws(()=>a.send('play',{no}),RequestError)
 b.send('join',{no})
 assert.throws(()=>b.send('play',{no}),RequestError)
 a.send('play',{no})
 const choices=a.latest().game.choices
 assert.equal(choices.length,3)
 assert.ok(!b.latest().game.choices&&!c.latest().game.choices)
 assert.throws(()=>b.send('pick',{no:game().no,k:0}),RequestError)
 a.send('pick',{no:game().no,k:1})
 const answer=choices[1]
 const d=peer('d')
 assert.equal(answer,a.latest().game.answer)
 for(const q of [b,c,d]){
  assert.equal(q.latest().game.answer,undefined)
  assert.equal(q.latest().game.initial,undefined)
 }
 wait(40001)
 assert.equal(b.latest().game.initial,answer[0])
 const line={v:a.latest().v,n:1,xy:[10,10],size:2,c:0}
 assert.throws(()=>b.send('line',line),RequestError)
 assert.throws(()=>a.send('label',{...line,label:answer}),RequestError)
 a.send('line',line)
 const guess=(q,text)=>q.send('guess',{no:game().no,text})
 assert.throws(()=>guess(a,answer),RequestError)
 assert.throws(()=>guess(d,answer),RequestError)
 guess(b,'不确定')
 assert.equal(a.latest().game.feed[0].text,'不确定')
 guess(b,answer)
 assert.equal(c.latest().game.answer,answer)
 assert.deepEqual(b.latest().game.scores,[2,3])
 assert.throws(()=>guess(b,answer),RequestError)
 wait(6501)
 assert.equal(game().turn,1)
 assert.equal(a.latest().game.choices,undefined)
 assert.equal(b.latest().game.choices.length,3)
 assert.equal(a.latest().lines.length,0)
 wait(14001)
 assert.equal(game().phase,'draw')
 wait(65001)
 assert.equal(game().phase,'reveal')
 wait(6501)
 assert.equal(game().phase,'done')
 wait(45001)
 assert.equal(game(),null)
 assert.equal(d.latest().lines[0].label,'归来')
 console.log('✓ Private prompts, watching, timeouts, hint, rotate, scores and restoration')
}
{
 const {room,peer,board,game}=fake()
 const [a,b,c]=['a','b','c'].map(id=>peer(id))
 a.send('new');for(const q of [b,c])q.send('join',{no:game().no})
 a.send('play',{no:game().no})
 board.leave(a.p)
 assert.equal(b.latest().game.artist,'b')
 assert.ok(b.latest().game.choices)
 b.p.blocked.set('c','c')
 board.privacy(b.p,c.p)
 assert.equal(game(),null)
 console.log('✓ student leaving during choice, 3-way rotation and block')
}
const tmp=mkdtempSync(join(tmpdir(),'sg125-chalk-'))
const app=await start({host:'127.0.0.1',port:0,path:join(tmp,'temp.sqlite'),origin:'',weatherEnabled:false})
const peers=[]
try{
 const url='http://127.0.0.1:'+app.port,room='2-2-2'
 async function enter(nick,where=room){
  const ws=new WebSocket(url.replace('http','ws')+'/live',{origin:url}),messages=[]
  peers.push(ws);ws.on('message',d=>messages.push(JSON.parse(d)))
  await once(ws,'open')
  const send=data=>ws.send(JSON.stringify(data))
  const wait=async pred=>{
   for(let i=0;i<200;i++){
    const k=messages.findIndex(pred)
    if(k>=0)return messages.splice(k,1)[0]
    await delay(9)
   }
   throw Error('Missing game packet for '+nick+' '+messages.map(m=>m.t+'.'+m.op).join(','))
  }
  const op=(op,data={})=>send({t:'chalk',room:where,op,...data})
  send({t:'guest',nick,storyIndex:true})
  const {id}=await wait(m=>m.t==='welcome')
  send({t:'move',pose:{...roomStart(where),action:'idle'}})
  op('watch')
  const {v}=await wait(m=>m.op==='sync')
  return {messages,op,wait,send,id,ws,v}
 }
 const a=await enter('新月'),b=await enter('凌波'),c=await enter('长风','2-3-2')
 a.op('line',{v:a.v,n:1,c:1,size:0,xy:[213,454,244,412]})
 await b.wait(m=>m.op==='ink')
 const d=await enter('小鱼')
 a.op('new')
 const {game}=await b.wait(m=>m.game?.phase==='lobby')
 b.op('join',{no:game.no})
 await a.wait(m=>m.game?.players?.length===2)
 a.op('play',{no:game.no})
 const ask=await a.wait(m=>m.game?.choices)
 a.op('pick',{no:ask.game.no,k:0})
 const q=await b.wait(m=>m.game?.phase==='draw')
 assert.ok(!q.game.answer&&!q.game.choices)
 b.op('guess',{no:q.game.no,text:ask.game.choices[0]})
 const res=await d.wait(m=>m.game?.phase==='reveal')
 assert.deepEqual(res.game.scores,[2,3])
 assert.ok(!c.messages.find(m=>m.t==='chalk'))
 b.ws.close()
 const cleared=await a.wait(m=>m.op==='sync'&&!m.game)
 assert.equal(cleared.lines.length,1)
 a.send({t:'move',pose:{...roomStart('3-3-1'),action:'idle'}})
 a.op('undo',{v:a.v})
 await a.wait(m=>m.request==='chalk'&&m.t==='error')
 console.log('✓ 4 actual WebSockets, two floors, late spectator, score sync, disconnect and walk out')
}finally{
 for(const ws of peers)ws.close()
 await app.stop();rmSync(tmp,{recursive:true,force:true})
}
