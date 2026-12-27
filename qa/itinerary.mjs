import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {FindTables} from '../server/find.mjs'
import {parseRoute,routeHash,isRoute,tripCode} from '../shared/itinerary.mjs'
import {levelAt} from '../shared/snapshot.mjs'
import {points} from '../shared/find-spots.mjs'
import {inChart} from '../shared/find.mjs'

const src=readFileSync('src/main.js','utf8')
const locs=Function(src.slice(src.indexOf('const locs=['),src.indexOf('];',src.indexOf('const locs=['))+1)+';return locs')()
const album=JSON.parse(readFileSync('src/album.json','utf8'))
const ids=album.map(a=>a[2])
assert.equal(ids.length,61)
assert.deepEqual(ids.sort((a,b)=>a-b),Object.keys(points).map(Number))
for(const n of ids){
 assert.deepEqual(points[n],locs[n-1].slice(1,3))
 assert.ok(inChart(...points[n]))
 assert.equal(levelAt(n),locs[n-1][5]||0)
}
const stops=[15,83,74],key='cafebabec0ded001',code='trip'+key
assert.ok(tripCode(code))
for(const id of [code,''])for(const row of [stops,[15,83],ids.slice(-8)]){
 assert.deepEqual(parseRoute(routeHash(row,id)),{stops:row,code:id})
}
for(const row of [null,{},1,[1],[1,3],[2.4,2],[111,112],[15,15],ids.slice(-9),['1',2],[[],2],[1,2,null]]){
 assert.ok(!isRoute(row))
 assert.throws(()=>routeHash(row))
}
for(const hash of ['#route=1.2&secret=abc','#route=2.1.2','#route=1.2&trip='+key+'0','#route=2.01','#route=0.1','#route=1..2','#route=1.3','#route=2.1&trip=abc','#route=2.1&trip='+key+'&text=hello']){
 assert.equal(parseRoute(hash),null)
}
console.log('✓ 61 station coordinates, URL parsing, 2–8 distinct known numbers, no extra fields')
let now=0
const tables=new FindTables(12,()=>now)
const open=(extra={},room=code)=>{
 const sent=[]
 const s=tables.join({t:'find',op:'join',code:room,stops,...extra},m=>sent.push(m),'::1')
 return {s,sent,get last(){return sent.at(-1)},push:(op,at,extra)=>tables.handle(s,{t:'find',op,at,...extra})}
}
const a=open(),b=open({at:1}),secret=a.sent[0].key
assert.equal(a.sent[0].me,0);assert.equal(b.sent[0].me,1)
assert.deepEqual(a.last.people,[{i:0,at:0,marks:0},{i:1,at:1,marks:0}])
assert.ok(!JSON.stringify(b.sent).includes(secret))
assert.throws(()=>open({key:secret}))
assert.throws(()=>open({stops:[...stops].reverse()}))
assert.throws(()=>open({},key))
assert.throws(()=>open({stops:[1,3]}))
assert.throws(()=>a.push('stamp',-1))
assert.throws(()=>a.push('stamp',3))
assert.throws(()=>a.push('page','2'))
assert.throws(()=>a.push('gather',1))
b.push('stamp',1,{i:0,marks:7,text:'private'})
b.push('stamp',1)
a.push('page',2)
a.push('stamp',2)
assert.deepEqual(b.last.people,[{i:0,at:2,marks:4},{i:1,at:1,marks:2}])
assert.ok(!JSON.stringify(a.sent).includes('private'))
assert.equal(a.last.paired|b.last.paired,0)
b.push('remember',2,{paired:7})
assert.equal(a.last.paired|b.last.paired,0)
b.push('page',2)
assert.equal(a.last.paired,4);assert.equal(b.last.paired,4)
b.push('page',1)
assert.equal(a.last.paired,4)
const other=open({},code.slice(0,-1)+'2')
assert.equal(other.last.people.length,1)
const six=Array.from({length:6},()=>open())
assert.throws(()=>open(),/已满/)
tables.leave(a.s)
assert.equal(b.last.people.length,7)
const c=open({key:secret,at:0})
assert.equal(c.last.me,0);assert.equal(c.last.paired,4)
assert.equal(c.last.people.find(p=>p.i===0).marks,4)
assert.throws(()=>a.push('page',0))
tables.leave(c.s,true)
const d=open()
assert.equal(d.last.me,0);assert.equal(d.last.paired,0);assert.notEqual(d.last.key,secret)
assert.equal(d.last.people.find(p=>p.i===0).marks,0)
for(const who of [...six,other,d,b])tables.leave(who.s)
assert.equal(tables.count,0)
now+=120001;tables.tick();assert.equal(tables.tables.size,0)
console.log('✓ opt-in companion colours, immutable stop order, isolated marks, capacity, disconnect/retry, depart frees slot, expiry')
