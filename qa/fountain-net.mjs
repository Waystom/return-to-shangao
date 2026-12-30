import {localPlayers} from './lan-test.mjs'
import assert from 'node:assert/strict'
import {soloMS,duoMS,answerMS,fountainBank} from '../shared/fountain.mjs'
import {Fountain} from '../server/fountain.mjs'
import {pressure,heads} from '../src/grounds/fountain.mjs'
const west={x:-7.121,y:-21,z:.068,yaw:1.57,pitch:0,action:'wave',place:'泮池',zone:'campus',u:0}
const east={...west,x:8.1,y:-42,yaw:-1.6}
const wave={t:'fountain'}
let n=0,now=0
for(const p of [west,east])for(const patch of [{u:1},{x:2},{x:-9.5},{y:-50.47},{y:0},{action:'sit'},{action:'jump'},{zone:'street'},{bike:true},{z:1}])assert.equal(fountainBank({...p,...patch}),0)
const a={id:'a',pose:west,blocked:new Set()},b={id:'b',pose:east,blocked:new Set()}
const f=new Fountain({broadcast(){},people:new Map([['a',a],['b',b]])},()=>now)
for(const gap of [0,519,10321,answerMS-1,answerMS,soloMS-1]){
 const t=now
 f.wave(a)
 now=t+gap
 if(gap>=answerMS)assert.throws(()=>f.wave(b))
 else{
  a.blocked.add(b.id);assert.throws(()=>f.wave(b));a.blocked.clear()
  b.blocked.add(a.id);assert.throws(()=>f.wave(b));b.blocked.clear()
  f.wave(b)
  assert.equal(f.state().answer,gap)
 }
 const end=t+(gap<answerMS?gap+duoMS:soloMS)
 for(now=t;now<=end;now+=8){
  const state=f.state()
  if(!state)continue
  for(const [i,[x,y,s,k]] of heads.entries()){
   const [dx,dz,h,v]=pressure(i,now*.001,state)
   assert.ok(h>=0&&h<=4.24)
   assert.ok(v>=0&&v<=1)
   assert.ok(Math.abs(x+dx)<5.99&&y-dz>=-50.188&&y-dz<=-16.255)
   if(k>=0&&gap>=answerMS&&s===1)assert.equal(v,0)
   n++
  }
 }
 now=end
 assert.deepEqual(f.greeting(),{})
}
await localPlayers(async({connect})=>{
 const a=await connect(),b=await connect(),c=await connect()
 await a.denied({...wave,pose:west})
 a.move({...west,action:'idle'})
 await a.denied(wave)
 a.move(west);a.send({...wave,age:-1,answer:0,side:1,id:'anonymous'})
 const m=await a.take('fountain')
 assert.equal(m.answer,-1);assert.equal(m.side,-1)
 b.move(west);await b.denied(wave)
 a.move(east);await a.denied(wave)
 c.move(east);c.send(wave)
 const pair=await b.take('fountain',p=>p.answer>=0)
 assert.deepEqual(Object.keys(pair).sort(),['age','answer','side','t'])
 assert.ok(pair.age>=pair.answer)
 const joiner=await connect()
 assert.equal(joiner.welcome.fountain.answer,pair.answer)
 await c.denied(wave)
 await a.close()
 const late=await connect()
 assert.equal(late.welcome.fountain.answer,pair.answer)
})
console.log('✓ 5 guests, both banks, independent poses, blocked partners, stale arrivals and '+n+' in-basin samples')
