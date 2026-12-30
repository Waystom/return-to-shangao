// node qa/reading.mjs — isolated WebSocket regression and welcome payload measurement.
import assert from 'node:assert/strict'
import {passages} from '../src/live/reading-view.mjs'
import {echoes} from './echoes.mjs'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { mkdtempSync,rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { WebSocket } from 'ws'
import { start } from '../server/start.mjs'
import { Store } from '../server/store.mjs'
import { spawn } from '../server/validate.mjs'

const directory=mkdtempSync(join(tmpdir(),'sg125-reading-'))
const password='临时读者账号-123'
const path=join(directory,'campus.sqlite')
let app,db,url
async function open(){
  app=await start({host:'127.0.0.1',port:0,path,capacity:16,weatherEnabled:false,origin:''})
  url='http://127.0.0.1:'+app.port
  db=new Store(path)
}
async function close(){
  await app?.stop()
  db?.close()
  app=db=null
}
async function login(auth){
  const ws=new WebSocket(url+'/live',{origin:url})
  const queue=[]
  let size
  ws.on('message',buf=>{
    const result=JSON.parse(buf.toString())
    if(result.t==='welcome')size=buf.length
    queue.push(result)
  })
  await once(ws,'open')
  async function receive(type){
    const end=Date.now()+5000
    while(Date.now()<end){
      const idx=queue.findIndex(m=>m.t===type||m.t==='error'||m.t==='reading')
      if(idx>=0){
        const m=queue.splice(idx,1)[0]
        assert.equal(m.t,type,m.message)
        return m
      }
      await wait(5)
    }
    throw Error('Expected '+type+' got '+queue.map(m=>m.t))
  }
  const send=m=>ws.send(JSON.stringify(m))
  send(auth)
  const hello=await receive('welcome')
  async function read(id){
    send({t:'read',id})
    const {story}=await receive('reading')
    assert.equal(story.id,id)
    return story
  }
  async function denied(id){
    send({t:'read',id})
    const m=await receive('error')
    assert.equal(m.request,'read')
    assert.equal(m.id,id)
    assert.ok(m.message&&!m.story&&!m.text)
    return m.message
  }
  async function block(id,on){
    send({t:'block',id,on})
    assert.equal((await receive('account')).account.blocked.some(b=>b.id===id),on)
  }
  async function disconnect(){
    const closed=once(ws,'close')
    ws.close()
    await closed
  }
  return {hello,size,send,read,receive,denied,block,disconnect}
}
function meta({text,...rest}){return rest}

async function preview(id,token){
  const ws=new WebSocket(url+'/live',{origin:url})
  await once(ws,'open')
  const packet=once(ws,'message'),closed=once(ws,'close')
  ws.send(JSON.stringify({t:'preview',id,token}))
  const [data]=await Promise.race([packet,closed.then(()=>{throw Error('Preview closed without response')})])
  await closed
  return JSON.parse(data)
}

async function privacy(){
  const a=await login({t:'register',name:'作者',password,storyIndex:true})
  async function post(visibility){
    a.send({t:'story',title:'题目'+visibility,text:'放学以后在这里。'+visibility,visibility,
      ...(visibility==='public'?{moment:{time:1,sky:'mist',seated:true,x:1,url:'外部地址',name:'other'}}:{})})
    return (await a.receive('story')).story
  }
  const phrase='我还记得最后一个傍晚，那片夕阳，落到我们桌上。👩‍🎓'
  const parts=passages(phrase.repeat(33))
  assert.equal(parts.join(''),phrase.repeat(33))
  assert(!parts.some(p=>p.startsWith('🎓')||p.endsWith('👩')))
  a.send({t:'story',visibility:'public',title:'无效选项',text:'test',moment:{sky:'none',time:3}})
  assert.equal((await a.receive('error')).request,'story')
  const pub=await post('public'),prv=await post('private')
  assert.deepEqual(pub.pose.moment,{time:1,sky:'mist',seated:false})
  assert.equal(prv.pose.moment,undefined)
  console.log('✓ Scene metadata validation, no injected seat or coordinates, emoji-safe reading pages')
  const opt={t:'guest',storyIndex:true}
  const guest=await login(opt)
  assert.deepEqual(guest.hello.stories,[meta(pub)])
  assert.deepEqual(await guest.read(pub.id),pub)
  const hidden=await guest.denied(prv.id)
  const health=async()=>(await (await fetch(url+'/health')).json()).online
  const online=await health(),expected={t:'preview',article:{at:pub.at,title:pub.title,name:pub.name,text:pub.text,place:pub.pose.place}}
  assert.deepEqual(await preview(pub.id),expected)
  assert.deepEqual(await preview(pub.id,a.hello.token),expected)
  const missing={t:'preview',gone:true}
  for(const [id,token]of [[prv.id,a.hello.token],[prv.id],[randomUUID()]])assert.deepEqual(await preview(id,token),missing)
  assert.equal((await preview(pub.id,'bad')).t,'error')
  assert.equal(await health(),online)
  console.log('✓ Letter preview · no seat, public only, no coordinates or ids, private and missing indistinguishable')
  assert.equal(await guest.denied(randomUUID()),hidden)
  const legacy=await login({t:'guest'})
  assert.deepEqual(legacy.hello.stories,[pub])
  const b=await login({t:'register',name:'读者',password,storyIndex:true})
  assert.deepEqual(b.hello.stories,[meta(pub)])
  assert.equal(await b.denied(prv.id),hidden)
  for(const p of [guest,b,legacy]){
    await p.block(pub.owner,true)
    assert.equal(await p.denied(pub.id),hidden)
  }
  await b.disconnect()
  const bb=await login({t:'login',name:'读者',password,storyIndex:true})
  assert.equal(bb.hello.stories.length,0)
  assert.deepEqual(await preview(pub.id,bb.hello.token),missing)
  assert.equal(await bb.denied(pub.id),hidden)
  for(const p of [guest,bb,legacy]){
    await p.block(pub.owner,false)
    assert.deepEqual((await p.receive('story')).story,p===legacy?pub:meta(pub))
    assert.deepEqual(await p.read(pub.id),pub)
  }
  const owner=await login({t:'resume',token:a.hello.token,storyIndex:true})
  assert.deepEqual(owner.hello.stories.find(s=>s.id===prv.id),meta(prv))
  assert.deepEqual(await owner.read(prv.id),prv)
  db.q('UPDATE students SET banned=1 WHERE id=?').run(pub.owner)
  assert.equal(await guest.denied(pub.id),hidden)
  assert.equal(await owner.denied(prv.id),hidden)
  assert.deepEqual(await preview(pub.id),missing)
  const fresh=await login(opt)
  assert.equal(fresh.hello.stories.length,0)
  db.q('UPDATE students SET banned=0 WHERE id=?').run(pub.owner)
  db.q('UPDATE students SET banned=1 WHERE id=?').run(bb.hello.id)
  assert.equal(await bb.denied(pub.id),hidden)
  assert.deepEqual(await guest.read(pub.id),pub)
  owner.send({t:'delete',id:pub.id})
  await guest.receive('delete')
  assert.deepEqual(await preview(pub.id),missing)
  assert.equal(await guest.denied(pub.id),hidden)
  console.log('✓ Story metadata, legacy compatibility, guest and registered blocks, unblock, private reads, disabled accounts and deletion')
}

async function sizeCheck(){
  // Seed synthetic authors and text in the isolated DB. The reader always uses
  // the real guest admission path, one client per measurement.
  const body='走'.repeat(1500)
  db.atomic(()=>{
    for(let i=0;i<20;i++){
      const id=randomUUID(),name='测试作者'+i
      db.register({id,name,alias:name,salt:Buffer.alloc(16),verifier:Buffer.alloc(32),look:{}})
      for(let j=0;j<100;j++){
        db.addStory({id:randomUUID(),owner:id,at:Date.now()+j,title:'走廊上的回忆'+j,text:body,
          visibility:'public',pose:spawn()})
      }
    }
  })
  const legacy=await login({t:'guest'})
  assert.equal(legacy.hello.stories.length,2000)
  assert.ok(legacy.hello.stories.every(s=>s.text===body))
  await legacy.disconnect()
  const current=await login({t:'guest',storyIndex:true})
  assert.deepEqual(current.hello.stories,legacy.hello.stories.map(meta))
  assert.equal(current.hello.players.length,1)
  assert.equal(legacy.hello.players.length,1)
  assert.equal((await current.read(current.hello.stories[1999].id)).text,body)
  assert.ok(current.size<legacy.size/5)
  console.log(JSON.stringify({stories:2000,charactersEach:1500,legacyWelcomeBytes:legacy.size,
    indexWelcomeBytes:current.size,reductionPercent:+(100*(1-current.size/legacy.size)).toFixed(2)}))
}
try{
  await open()
  await privacy()
  await close()
  await open()
  await echoes({login,open,close,db:()=>db})
  await close()
  await open()
  await sizeCheck()
  console.log('PASS · 125 故事按需读取')
}finally{
  await close()
  rmSync(directory,{recursive:true,force:true})
}
