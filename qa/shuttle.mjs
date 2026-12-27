import assert from 'node:assert/strict'
import {ShuttleGames} from '../server/shuttle.mjs'
import {judge,perfect,NET,netClearance,returnShot,sampleShot,service,stance,contact,validSpot} from '../shared/shuttle.mjs'
const near=(a,b,e=1e-5)=>assert.ok(Math.abs(a-b)<=e,String(a)+' vs '+String(b))
assert.equal(judge(990),'early')
assert.equal(judge(44),'late')
assert.equal(judge(216),'good')
assert.equal(judge(870),'edge')
assert.equal(judge(612),'good')
assert.equal(judge(510),'clean')
for(const k of [null,0.25,'0',NaN,5,{},[],Infinity])assert.equal(validSpot(k,2),false)
let n=0,lowest=100,height=0,long=0,short=Infinity
const t0=1798254321666
for(const side of [0,1])for(const lane of [-1,0,1])for(let feed=0;feed<2;feed++){
 let v=service(1,side,t0,lane,!!feed)
 for(let i=0;i<3240;i++){
  const grade=['clean','good','edge'][Math.floor(i/27)%3]
  const q=returnShot(v,(i*5+Math.trunc(i/143))%3-1,Math.trunc(i/4)%3,grade,i%2===0)
  const hit=sampleShot(v,v.hitAt)
  near(hit.x,q.x0);near(hit.y,q.y0);near(hit.z,q.z0)
  assert.ok(netClearance(v)>.12&&hit.vz<0&&Math.abs(hit.y)>.659&&Math.abs(hit.z-1.9)<.007)
  lowest=Math.min(lowest,netClearance(v));height=Math.max(height,sampleShot(v,v.at+v.ms*.42).z)
  long=Math.max(long,v.hitAt-v.at);short=Math.min(short,v.hitAt-v.at)
  const ground=sampleShot(v,v.at+v.ms)
  near(ground.x,v.x1);near(ground.y,v.y1);near(ground.z,.035)
  for(const who of [0,1]){
   const p=stance(who,v,q,v.hitAt),r=stance(who,q,null,q.at)
   near(p.x,r.x);near(p.y,r.y)
   assert.ok(Math.abs(p.x)<3.06&&Math.abs(p.y)<6.7)
   if(who===q.from){
    const s=who?-1:1
    near(p.x+s*contact.right,hit.x);near(p.y+s*contact.front,hit.y)
   }
  }
  v=q.kind==='out'?service(q.n+1,side,q.at+2300,lane,!!feed):q
  n++
 }
}
console.log('✓ Continuous contact and landing, rotating viewpoints, all 9 target cells',n,{lowest,height,long,short,net:NET.top})
let time=t0,c=0
const logic=new ShuttleGames({hoops:{active(){return null}},rest(p,on){p.away=on},account(){}},()=>time)
logic.presses=logic.throttle=()=>true // simulation drives entire matches in under 1s
const connect=()=>{
 const history=[]
 return {id:'player'+(++c),blocked:new Map(),guest:true,history,channel:{send(obj){history.push(structuredClone(obj))}}}
}
const jump=t=>{time=t;logic.tick()}
const fire=(p,op,x={})=>logic.handle(p,{op,round:p.bird?.g.round,...x})
function setup(style='rally'){
 const a=connect(),b=connect()
 fire(a,'create',{style})
 const g=a.bird.g,code=g.code
 if(style!=='solo'){
  assert.throws(()=>fire(a,'begin'))
  fire(b,'join',{style,code})
  assert.throws(()=>fire(b,'begin'))
  fire(a,'begin')
 }
 return {a,b,g,ps:[a,b]}
}
function hit(g,lead=perfect,miss=false){
 const v=g.flight,p=g.group.find(m=>m.n!==v.from).p
 jump(v.hitAt-lead)
 const data={n:v.n,lane:0,depth:1,...(miss?{}:g.goal),at:time+6499,score:[100,40]}
 fire(p,'hit',data)
 const scheduled=g.next
 assert.ok(scheduled)
 fire(p,'hit',{...data,lane:-1});assert.equal(g.next,scheduled)
 jump(v.hitAt);assert.equal(g.flight,scheduled)
}
function floor(g){jump(g.flight.at+g.flight.ms+20)}
{
 const {a,g}=setup('solo'),goals=new Set()
 for(let i=0;i<9;i++){
  goals.add(JSON.stringify(g.goal))
  assert.equal(g.turn,i+1)
  hit(g)
  assert.equal(g.total,(i+1)*50)
  floor(g)
 }
 assert.equal(goals.size,9)
 assert.equal(g.phase,'end');assert.equal(g.reason,'training');assert.equal(g.spots,9)
 fire(a,'again')
 assert.equal(g.round,2);assert.equal(g.total,0)
 for(let i=0;i<9;i++)floor(g)
 assert.equal(g.total,0);fire(a,'leave')
 console.log('✓ Training, 9 different goals, clean 450 and all misses. Replays reset counters.')
}
{
 const {g,a,b}=setup()
 const s=g.flight
 fire(a,'hit',{n:s.n,lane:1,depth:2})
 fire(b,'hit',{n:s.n,lane:1,depth:2})
 assert.equal(g.next,null)
 hit(g);hit(g);hit(g,285)
 assert.equal(g.total,14);assert.equal(g.chain,3)
 floor(g)
 hit(g,890)
 assert.equal(g.total,15);assert.equal(g.spots,3);assert.equal(g.lives,2)
 floor(g);floor(g)
 assert.equal(g.reason,'lives');assert.equal(g.best,3)
 const first=g.first
 fire(a,'again');fire(a,'ready');fire(b,'again')
 assert.equal(g.phase,'end');fire(a,'again')
 assert.notEqual(g.first,first);jump(g.until);assert.equal(g.reason,'time')
 fire(a,'leave');assert.throws(()=>fire(b,'again'))
 fire(b,'leave')
 console.log('✓ Co-op tally, misses, timed expiry, both must agree, alternating serve')
}
{
 const {g,a,b}=setup('duel')
 for(let i=0;i<12;i++){floor(g);assert.equal(g.phase,'play')}
 assert.deepEqual(g.score,[6,6])
 hit(g,880);assert.equal(g.flight.kind,'out')
 floor(g);assert.equal(g.reason,'won');assert.equal(g.score[g.first],7)
 fire(a,'again');fire(b,'again')
 for(let i=0;i<5;i++){
  if(g.flight.from===0)hit(g)
  floor(g)
 }
 assert.equal(g.reason,'won');assert.deepEqual(g.score,[0,5])
 fire(a,'leave');fire(b,'leave')
 console.log('✓ Head-to-head 5–0, 6–6 and cap 7, edge out, forged points ignored')
}
{
 const {g,a,b}=setup()
 const key=a.bird.key,code=g.code,lead=570
 jump(g.flight.hitAt-lead)
 logic.leave(a)
 jump(time+15400)
 assert.equal(g.lives,3)
 const c=connect()
 assert.throws(()=>fire(c,'resume',{code,key:'wrong'}))
 fire(c,'resume',{code,key});assert.equal(g.flight.hitAt-g.resumeAt,lead)
 assert.equal(g.freeze,0)
 hit(g)
 logic.leave(c);logic.leave(b)
 jump(time+20100);jump(time+200)
 assert.equal(logic.rooms.size,0)
 console.log('✓ Clock held on disconnect, no stolen seats or lost lives, stale rooms cleaned')
}
