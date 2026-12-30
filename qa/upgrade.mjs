// Run with the unpacked 124 project as the only argument. This creates synthetic
// players in a NEW temporary database. Never point it at a saved game directory.
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import {WebSocket} from 'ws'
import {DatabaseSync} from 'node:sqlite'
import {start} from '../server/start.mjs'
import {byId} from '../shared/fixtures.mjs'
import {spawn} from '../server/validate.mjs'
const before=resolve(process.argv[2]||'../重返善高_124_下课了')
assert.equal(JSON.parse(readFileSync(join(before,'package.json'))).version,'0.124.0')
const legacy=(await import(pathToFileURL(join(before,'server/start.mjs')))).start
const scratch=mkdtempSync(join(tmpdir(),'sg125-upgrade-'))
const path=join(scratch,'simulation.sqlite')
async function play(launch,fn){
 const app=await launch({host:'127.0.0.1',port:0,capacity:4,path,origin:'',weatherEnabled:false})
 const url='http://127.0.0.1:'+app.port,players=[]
 const student=async auth=>{
  const ws=new WebSocket(url+'/live',{origin:url})
  players.push(ws)
  const q=[]
  ws.on('message',(data,binary)=>{if(!binary)q.push(JSON.parse(data))})
  await once(ws,'open')
  const send=m=>ws.send(JSON.stringify(m))
  const take=async t=>{
   for(let i=0;i<400;i++){
    const index=q.findIndex(m=>m.t===t||m.t==='error')
    if(index>=0){
     const [v]=q.splice(index,1)
     if(v.t==='error')throw Error(v.message)
     return v
    }
    await delay(10)
   }
   throw Error('缺少 '+t)
  }
  send(auth)
  return {send,take,entry:await take('welcome')}
 }
 try{await fn(student)}
 finally{
  for(const p of players)if(p.readyState===1){const closed=once(p,'close');p.close();await closed}
  await app.stop()
 }
}
const profile={t:'register',name:'升级测试',password:randomUUID(),look:{skin:1,hair:2,uniform:3}}
const id='3-1-2:s19',seat=byId.get(id)
let token,author,publicId,ownId,account
const check=(amount)=>{
 const db=new DatabaseSync(path,{readOnly:true})
 try{
  assert.equal(db.prepare('pragma integrity_check').get().integrity_check,'ok')
  assert.equal(db.prepare('pragma foreign_key_check').all().length,0)
  assert.equal(db.prepare('select count(*) as n from students').get().n,1)
  assert.equal(db.prepare('select count(*) as n from responses').get().n,amount)
 }finally{db.close()}
}
try{
 await play(legacy,async join=>{
  const p=await join(profile)
  token=p.entry.token;author=p.entry.id
  p.send({t:'move',pose:{...spawn(),x:seat.exitX,y:seat.exitY,z:seat.z,u:seat.u,place:'三号楼'}})
  p.send({t:'use',id,on:true})
  assert.equal((await p.take('fixture')).value,author)
  p.send({t:'favorite',id})
  account=(await p.take('account')).account
  assert.equal(account.favorite,id)
  for(const visibility of ['public','private']){
   p.send({t:'story',visibility,title:visibility,text:'旧版的窗台'})
   const m=await p.take('story')
   if(visibility==='public')publicId=m.story.id;else ownId=m.story.id
  }
 })
 check(0)
 console.log('✓ Isolated 124 server, registration, seat, two posts, legacy database integrity')
 await play(start,async join=>{
  const p=await join({t:'resume',token,storyIndex:true,poseFormat:1})
  assert.equal(p.entry.id,author)
  assert.equal(p.entry.poseStream.version,1)
  assert.deepEqual(p.entry.account,account)
  assert.deepEqual(p.entry.players[0].look,profile.look)
  assert.equal(p.entry.stories.length,2)
  assert.ok(p.entry.stories.some(m=>m.id===ownId))
  assert.ok(p.entry.stories.every(m=>!m.text))
  const g=await join({t:'guest'})
  assert.equal(g.entry.stories.length,1)
  assert.equal(g.entry.stories[0].id,publicId)
  assert.equal(g.entry.stories[0].text,'旧版的窗台')
  p.send({t:'thread',op:'open',id:publicId})
  assert.equal((await p.take('thread')).items.length,0)
  p.send({t:'thread',op:'reply',id:publicId,text:'还记得。'})
  assert.equal((await p.take('thread')).items.length,1)
 })
 check(1)
 console.log('✓ 124 → 125 resume, profile, bag, seat, privacy, legacy guest, first reply')
 await play(legacy,async join=>{
  const p=await join({t:'resume',token})
  assert.equal(p.entry.stories.length,2)
  assert.equal(p.entry.account.favorite,id)
 })
 check(1)
 await play(start,async join=>{
  const p=await join({t:'login',name:profile.name,password:profile.password})
  token=p.entry.token
  assert.equal(p.entry.id,author)
  p.send({t:'thread',op:'open',id:publicId})
  assert.equal((await p.take('thread')).items[0].text,'还记得。')
 })
 check(1)
 console.log('✓ 125 → 124 → 125 maintenance rollback and re-upgrade preserves replies')
 let other,letterId
 await play(start,async join=>{
  const p=await join({t:'resume',token,mailbox:true})
  const r=await join({...profile,name:'旧版朋友',mailbox:true})
  other=r.entry.token
  p.send({t:'friend',op:'add',id:r.entry.id});await p.take('account')
  r.send({t:'friend',op:'accept',id:p.entry.id});await r.take('account');await p.take('account')
  p.send({t:'mail',op:'send',id:r.entry.id,title:'风吹过',text:'手写信'})
  const response=await p.take('mail')
  assert.equal(response.op,'sent')
  letterId=response.story.id
  assert.equal((await r.take('mail')).box.inbox[0].id,letterId)
 })
 await play(legacy,async join=>{
  const p=await join({t:'resume',token})
  const r=await join({t:'resume',token:other})
  assert.equal(r.entry.stories.length,1)
  assert.equal(r.entry.stories[0].id,publicId)
  assert.equal(p.entry.stories.find(x=>x.id===letterId).visibility,'private')
  r.send({t:'friend',op:'remove',id:p.entry.id})
  await r.take('account');await p.take('account')
  p.send({t:'friend',op:'add',id:r.entry.id});await p.take('account')
  r.send({t:'friend',op:'accept',id:p.entry.id});await r.take('account');await p.take('account')
 })
 await play(start,async join=>{
  const p=await join({t:'resume',token,mailbox:true})
  const r=await join({t:'resume',token:other,mailbox:true})
  assert.equal(p.entry.mailbox.outbox.length,0);assert.equal(r.entry.mailbox.inbox.length,0)
  assert.equal(p.entry.stories.find(x=>x.id===letterId).text,'手写信')
  assert.equal(p.entry.account.friends[0].status,'friend')
 })
 console.log('✓ Private original stays private in 124, removing and readding the friend in 124 also revokes the 125 letter')
}finally{rmSync(scratch,{recursive:true,force:true})}
