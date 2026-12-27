import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {randomUUID} from 'node:crypto'
import {localPlayers,look} from './lan-test.mjs'
import {spawn} from '../server/validate.mjs'
import {atLetter} from '../shared/letters.mjs'

const register=name=>({t:'register',look,password:randomUUID(),name,storyIndex:true,mailbox:true})
const resume=token=>({t:'resume',token,storyIndex:true,mailbox:true})
const post=(op,id,extra)=>({t:'mail',op,id,...extra})
const letter={title:'在风雨连廊拾起黄叶',text:'夏天为证。\n你借我的那把伞，我一直记得。',moment:{time:1,sky:'rain'}}
const view=(agent,id,fn=()=>true)=>agent.where('mail','index',m=>fn(m.box))
const clean=m=>!JSON.stringify(m).includes(letter.title)&&!JSON.stringify(m).includes('夏天为证')
let count=0
const ok=t=>console.log('✓ '+(++count)+' '+t)
async function friend(a,b){
 a.send({t:'friend',op:'add',id:b.id})
 await b.take('account',m=>m.account.friends.find(v=>v.id===a.id)?.status==='in')
 b.send({t:'friend',op:'accept',id:a.id})
 await a.take('account',m=>m.account.friends.find(v=>v.id===b.id)?.status==='friend')
}
await localPlayers(async({connect,db,restart})=>{
 let a=await connect(register('晨曦')),b=await connect(register('暮色'))
 const peer=await connect(register('绿窗')),g=await connect()
 const send=(p,extra={})=>post('send',p.id,{...letter,...extra})
 const admin=new DatabaseSync(db)
 const empty=()=>assert.equal(admin.prepare('select count(*) n from envelopes').get().n,0)
 try{
  assert.deepEqual(a.welcome.mailbox,{paused:false,inbox:[],outbox:[]})
  assert.ok(!g.welcome.mailbox)
  assert.match(await g.denied(send(b)),/登录/)
  assert.match(await a.denied(send(b)),/好友/)
  assert.match(await a.denied(send(a)),/好友/)
  await friend(b,a)
  assert.match(await a.denied(send(b,{title:''})),/标题/)
  assert.match(await a.denied(send(b,{text:'明'.repeat(1501)})),/1500/)
  assert.match(await a.denied(send(b,{moment:{sky:'bad',time:-1}})),/天气/)
  empty()
  b.send(post('pause',null,{on:true}))
  assert.ok((await view(b)).box.paused)
  assert.match(await a.denied(send(b)),/收信/)
  const tokenA=a.welcome.token,tokenB=b.welcome.token,tokenC=peer.welcome.token
  await b.close();b=await connect(resume(tokenB))
  assert.ok(b.welcome.mailbox.paused)
  b.send(post('pause',null,{on:false}));await view(b)
  ok('Two-way friendship, guest restriction, input limits, pause persisted across login')
  const pose={...spawn(),x:25,y:40,z:4.2,u:1,place:'教学楼 · 二层'}
  a.move({...pose,action:'jump'})
  assert.match(await a.denied(send(b)),/落地/)
  a.move(pose)
  await b.close()
  a.send(send(b,{visibility:'public',pose:spawn(),owner:peer.id}))
  const {story,box}=await a.where('mail','sent')
  const {id}=story
  assert.equal(story.visibility,'private')
  assert.equal(story.owner,a.id)
  assert.equal(story.pose.x,pose.x)
  assert.deepEqual(story.pose.moment,{time:1,sky:'rain',seated:false})
  assert.deepEqual(box.outbox,[{id,peer:b.id,name:'暮色'}])
  assert.ok(clean(peer.messages)&&clean(g.messages))
  for(const x of [peer,g]){
   assert.match(await x.denied(post('open',id)),/登录|查看/)
   assert.match(await x.denied({t:'read',id}),/查看/)
   const preview=await connect(null)
   preview.send({t:'preview',id,...(x===peer?{token:tokenC}:{})})
   assert.ok((await preview.take('preview')).gone)
  }
  const old=await connect({t:'resume',token:tokenB})
  assert.ok(!old.welcome.mailbox&&clean(old.welcome)&&old.welcome.stories.length===0)
  await old.close()
  ok('Offline delivery with only server pose, private original, no guest, legacy or public preview exposure')
  await restart()
  a=await connect(resume(tokenA));b=await connect(resume(tokenB))
  const meta=b.welcome.mailbox.inbox[0]
  assert.ok(clean(b.welcome)&&!meta.opened&&!meta.pose.moment)
  assert.deepEqual(Object.keys(meta).sort(),['at','id','name','opened','peer','pose'])
  assert.equal(b.welcome.stories.length,0)
  assert.match(await b.denied({t:'read',id}),/查看/)
  const open=post('open',id,{pose})
  for(const bad of [spawn(),{...pose,u:2},{...pose,zone:'street'},{...pose,z:6},{...pose,x:28.61}]){
   assert.ok(!atLetter(bad,pose))
   b.move(bad)
   assert.match(await b.denied(open),/第一次/)
  }
  assert.ok(clean(b.messages))
  a.reset()
  b.move({...pose,x:28.4})
  b.send(open)
  assert.deepEqual((await b.where('mail','paper')).story,story)
  assert.match(await b.denied({t:'read',id}),/查看/)
  b.move(spawn());b.send(open)
  assert.deepEqual((await b.where('mail','paper')).story,story)
  assert.ok(!a.messages.some(m=>m.t==='mail'))
  a.send(post('index'))
  assert.deepEqual((await view(a)).box,box)
  ok('Restart, floor, height, range and zone checks, no body until first arrival, no receipt to sender')
  await b.close();b=await connect(resume(tokenB))
  assert.ok(clean(b.welcome)&&b.welcome.mailbox.inbox[0].opened)
  b.send(open)
  assert.equal((await b.where('mail','paper')).story.text,story.text)
  assert.match(await b.denied(post('recall',id)),/查看/)
  assert.match(await a.denied(post('discard',id)),/查看/)
  b.send(post('discard',id));assert.deepEqual((await view(b)).box.inbox,[])
  assert.match(await b.denied(open),/查看/)
  a.send(post('index'))
  assert.deepEqual((await view(a)).box,box)
  a.send(post('recall',id));assert.deepEqual((await view(a)).box.outbox,[])
  a.send({t:'read',id})
  assert.equal((await a.take('reading')).story.text,story.text)
  empty()
  ok('Discard and recall are separate, private original retained')
  for(const op of ['delete','remove','block']){
   b.reset();a.reset()
   // Check both orientations of the tie, including a letter in each direction.
   a.send(send(b))
   const id=(await a.where('mail','sent')).story.id
   assert.equal((await view(b)).box.inbox[0].id,id)
   if(op==='delete'){
    a.send({t:'delete',id})
    assert.equal((await a.take('delete')).id,id)
   }else{
    b.send(send(a))
    await b.where('mail','sent')
    assert.equal((await view(a)).box.inbox.length,1)
    b.send(op==='block'?{t:'block',id:a.id,on:true}:{t:'friend',op:'remove',id:a.id})
    await a.take('account')
   }
   assert.deepEqual((await view(b)).box.inbox,[])
   assert.deepEqual((await view(a)).box.outbox,[])
   assert.match(await b.denied(post('open',id)),/查看/)
   empty()
   if(op==='remove')await friend(a,b)
  }
  assert.match(await a.denied(send(b)),/好友/)
  assert.deepEqual(admin.prepare('pragma foreign_key_check').all(),[])
  ok('Delete, remove or block immediately revokes in both directions, friendship restoration does not reopen old letters')
 }finally{admin.close()}
})
console.log('MAIL NET PASS')
