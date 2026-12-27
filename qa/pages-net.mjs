import {randomUUID} from 'node:crypto'
import {once} from 'node:events'
import {WebSocket} from 'ws'
import assert from 'node:assert/strict'
import {localPlayers,look} from './lan-test.mjs'
import {parsePages,pageHash,pageOrder} from '../shared/pages.mjs'

const ids=Array.from({length:9},()=>randomUUID())
assert.ok(pageOrder(ids.slice(0,2)))
for(const count of [2,3,4,5,6,7,8]){
 const row=ids.slice(0,count)
 assert.deepEqual(parsePages(pageHash(row)),row)
}
for(const a of [null,ids,[],{},[ids[0]],[ids[1],ids[1]],[ids[1],{}],[ids[1],8],[ids[1],'a:2']])assert.ok(!pageOrder(a))
for(const h of ['#pages=','#pages='+ids.join('.'),pageHash(ids.slice(0,2))+'&room=2-3-1',pageHash(ids.slice(0,2))+'/','pages=abc'])assert.equal(parsePages(h),null)
const login=name=>({t:'register',look,name,password:randomUUID(),storyIndex:true})
await localPlayers(async({connect,port})=>{
 const a=await connect(login('河边')),b=await connect(login('钟楼')),c=await connect(login('海棠'))
 const story=async(p,title,visibility='public')=>{
  p.send({t:'story',title,text:'同一天的日记，'+title,visibility})
  return (await p.take('story',m=>m.story.title===title)).story.id
 }
 const hidden=await story(a,'私人日记','private'),one=await story(a,'校门口'),two=await story(b,'钟楼下'),three=await story(a,'到窗台')
 const go=async obj=>{
  const origin='http://127.0.0.1:'+port
  const ws=new WebSocket(origin+'/live',{origin})
  await once(ws,'open')
  const message=once(ws,'message'),closed=once(ws,'close')
  ws.send(JSON.stringify({t:'preview',...obj}))
  const [data]=await message
  await closed
  return JSON.parse(data.toString())
 }
 const pages=[one,two,three,hidden,ids[0]]
 const clean=async (token,names)=>{
  const data=await go({pages,token})
  assert.equal(data.t,'preview')
  assert.deepEqual(data.pages.map(q=>q?.title||null),names)
  for(const a of data.pages.filter(Boolean))assert.deepEqual(Object.keys(a).sort(),['at','name','place','text','title'])
 }
 for(const token of [undefined,a.welcome.token,c.welcome.token])await clean(token,['校门口','钟楼下','到窗台',null,null])
 for(const input of [{pages:[one]},{pages:ids},{pages:[two,two]},{pages,id:one},{pages:null}])assert.equal((await go(input)).t,'error')
 assert.equal((await go({id:one})).article.title,'校门口')
 c.send({t:'block',id:a.id,on:true})
 await c.take('account',m=>m.account.blocked.some(o=>o.id===a.id))
 await clean(c.welcome.token,[null,'钟楼下',null,null,null])
 b.send({t:'delete',id:two});await b.take('delete')
 await clean(c.welcome.token,[null,null,null,null,null])
 await clean(undefined,['校门口',null,'到窗台',null,null])
 assert.equal((await (await fetch('http://127.0.0.1:'+port+'/health')).json()).online,3)
 console.log('✓ 2–8 public stories, missing/private slots, author-private excluded, reader block, delete, token and guest, no player slot used')
})
