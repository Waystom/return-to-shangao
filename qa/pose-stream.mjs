import {strict as assert} from 'node:assert'
import {Campus} from '../server/campus.mjs'
import {Store} from '../server/store.mjs'
import {Weather} from '../server/weather.mjs'
import {spawn,location} from '../server/validate.mjs'
import {PoseStream,poseVersion,poseBatch,poseRecord} from '../shared/pose-stream.mjs'

const round=n=>Math.round(n*1000)/1000||0
const snapshot=(id,p)=>({...p,id,x:round(p.x),y:round(p.y),z:round(p.z),yaw:round(p.yaw),pitch:round(p.pitch)})
const states=['idle','walk','run','jump','crouch','wave','sit']
const reader=new PoseStream()
const make=id=>'guest-'+id
const fixtures=Array.from({length:128},(_,i)=>[i,make(i)])
const placeA='🏀'.repeat(48)
const placeB='三号教学楼 · 西侧楼梯间'
reader.event({t:'welcome',poseStream:{version:poseVersion,slots:fixtures}})
let bytes=0
for(let f=0;f<320;f++){
 const expect=[],records=fixtures.map(([slot,id])=>{
  const n=f*128+slot,sg=n%2?1:-1
  const p=location({x:n%23===1?-1100:Math.sin(n)*649.99,y:n%41===2?2100:400-Math.sin(n*.37)*719,
   z:Math.sin(n*.26)*40+28,u:n%8===0?(n%11):n%3?0:(n%61)*.12645172294,
   yaw:n%19===0?sg*100000.0:Math.cos(n)*87,pitch:n%29===0?sg*Math.PI:Math.sin(n*.24)*2.4,zone:'street',
   action:states[n%7],place:[placeA,placeB,'','风雨球场','🏀 篮球场'][Math.floor(f/64)]})
  expect.push(snapshot(id,p))
  return poseRecord(slot,p)(f%64===0)
 })
 const packet=poseBatch(records);bytes+=packet.length
 assert.deepEqual(reader.read(packet).poses,expect)
}
assert.throws(()=>reader.read(new Uint8Array(4)))
const one=poseRecord(13,spawn())(false)
reader.event({t:'leave',id:make(13)})
assert.throws(()=>reader.read(poseBatch([one])))
reader.event({t:'player',slot:13,player:{id:'replaced'}})
assert.throws(()=>reader.read(poseBatch([one])))
const p=poseRecord(13,spawn())(true)
assert.throws(()=>reader.read(poseBatch([p]).slice(0,-1)))
assert.deepEqual(reader.read(poseBatch([p])).poses,[snapshot('replaced',spawn())])
console.log('✓ 40,960 movement records equal to the legacy precision, 128 slots, stairs, label changes, max-length UTF-8 and replacement',bytes)
const db=new Store(':memory:')
try{
 const school=new Campus(db,new Weather(db,false,()=>{}))
 const join=(id,format=0)=>{
  const input=[],stream=new PoseStream()
  let busy=false
  const apply=m=>{stream.event(m);input.push(m)}
  const p=school.enter({id,guest:true,name:id,pose:spawn(),look:{},expires:Infinity},{
   raw:x=>apply(typeof x==='string'?JSON.parse(x):stream.read(x)),
   busy:()=>busy,send:apply,close(){}
  },false,format)
  assert.equal(input[0].poseStream?.version,format===1?1:undefined)
  return {p,input,latest:()=>input.filter(m=>m.t==='poses').at(-1)?.poses?.[0],stall:mode=>busy=mode}
 }
 const packed=join('g-new',poseVersion),legacy=join('g-old',100)
 let host=join('g-host')
 const tick=(n=11)=>{for(let i=0;i<n;i++)school.tick()}
 const move=(pose)=>{school.move(host.p,{pose:{...spawn(),...pose}});tick()}
 move({x:6.112392,place:'司令台'})
 move({x:6.14592,place:'司令台'})
 assert.deepEqual(packed.latest(),legacy.latest())
 packed.stall(true);move({x:110,place:'第一处'});move({x:107,place:'最后停在这里'})
 packed.stall(false);tick()
 assert.deepEqual(packed.latest(),legacy.latest())
 assert.equal(packed.latest().place,'最后停在这里')
 school.handle(packed.p,{t:'block',id:host.p.id,on:true})
 move({place:'不可见'})
 assert.equal(packed.latest().place,'最后停在这里')
 school.handle(packed.p,{t:'block',id:host.p.id,on:false});tick()
 assert.deepEqual(packed.latest(),legacy.latest())
 const first=host.p.slot
 school.leave(host.p)
 host=join('g-again')
 assert.equal(host.p.slot,first)
 move({x:-.01049})
 assert.deepEqual(packed.latest(),legacy.latest())
 assert.equal(packed.latest().id,host.p.id)
 console.log('✓ Legacy and packed receivers, busy reader catches up, mute, new member occupies released slot')
}finally{db.close()}
