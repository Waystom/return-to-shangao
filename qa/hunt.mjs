import {nearestPlane} from '../shared/plane-path.mjs'
import {Hunts} from '../server/hunt.mjs'
import {routeDistance} from '../server/hunt-path.mjs'
import {groundByID} from '../shared/playgrounds.mjs'
import {yard,heading,separation} from '../shared/yard.mjs'
import {pathTo,turnPoints} from './trail.mjs'
import assert from 'node:assert/strict'
for(const g of groundByID.values()){
 const f=yard(g.id)
 const points=f.spawns.concat(f.planes(0),f.planes(21))
 assert.equal(f.spawns.length,16)
 for(const [i,p] of points.entries()){
  for(const other of points.slice(0,i))assert.ok(separation(p,other)>.8)
  const path=pathTo(f,f.spawns[0],p)
  for(const pos of path)assert.ok(f.walk(pos.x,pos.y))
 }
 let biggest=0,all=0
 for(let day=0;day<32;day++){
  for(const p of f.spawns.slice(0,5)){
   const candidates=f.planes(day)
   const q=nearestPlane(f,p,candidates)
   assert.equal(q.steps,Math.min(...candidates.map(item=>pathTo(f,p,item).length)))
   assert.ok(q.way.length>1)
   assert.equal(q.way.at(-1).x,q.item.x)
   for(let i=1;i<q.way.length;i++)assert.ok(f.straight(q.way[i-1],q.way[i]))
   biggest=Math.max(biggest,q.way.length)
   all++
  }
 }
 console.log('✓',g.name,all,'hints follow walkable grid, at most',biggest,'waypoints')
 let max=0
 const costs=new Map()
 for(let day=0;day<64;day++){
  let p=f.spawns[0],metres=0
  const ps=f.planes(day)
  while(ps.length){
   const visits=ps.map(q=>{
    const k=[p.x,p.y,q.x,q.y].join('/')
    if(!costs.has(k))costs.set(k,pathTo(f,p,q).length*.1)
    return costs.get(k)
   })
   const nearest=Math.min(...visits)
   metres+=nearest;p=ps.splice(visits.indexOf(nearest),1)[0]
  }
  max=Math.max(metres,max)
 }
 assert.ok(max/3<111)
 console.log('✓',g.name,'16 starts, all daily plane combinations reachable, longest nearest-first path',max.toFixed(1),'m')
}
let now=502380000,count=0
const game=new Hunts({rest(p,on){p.rest=on},account(){}},()=>now)
const step=ms=>{now+=ms;game.tick()}
function player(){
 const messages=[]
 const p={guest:true,blocked:new Map(),id:'g-'+(++count),name:'测试'+count,channel:{send(m){messages.push(structuredClone(m))}},
 last:op=>messages.findLast(m=>m.op===op),messages}
 return p
}
game.school.hoops={active:()=>null}
const act=(p,op,data={})=>game.handle(p,{op,round:p.hunt?.g.round,...data})
function launch(id,n=2){
 const ps=Array.from({length:n},player)
 const h=ps[0]
 act(h,'create',{arena:id})
 const g=h.hunt.g,code=g.code
 for(const p of ps.slice(1))act(p,'join',{code})
 return {g,ps,h,code}
}
const seek=g=>{
 step(g.field.g.hide*1000+50);assert.equal(g.phase,'seek')
}
{
 const {h,g,ps,code}=launch('shelf',16)
 const extra=player()
 assert.throws(()=>act(extra,'join',{code}))
 assert.deepEqual(game.directory(extra),[])
 assert.throws(()=>act(ps[1],'begin'))
 assert.ok(!ps[1].messages.some(e=>JSON.stringify(e).includes(h.hunt.key)))
 act(h,'begin');assert.throws(()=>act(extra,'join',{code}))
 step(250)
 const a=g.group.find(m=>m.seeker)
 assert.equal(a.p.last('frame'),undefined)
 assert.equal(a.p.last('state').group.some(m=>m.pos||m.key),false)
 const st={...a.pos}
 act(a.p,'walk',{x:st.x+.5,y:st.y,yaw:0,pitch:0,low:false})
 assert.deepEqual(a.pos,st)
 seek(g)
 for(const p of ps)act(p,'leave')
 assert.ok(!game.rooms.has(code))
 console.log('✓ 16 ready, overflow, host, key isolation and no data during blindfold')
}
{
 const {g,h,ps,code}=launch('wing')
 act(h,'public',{open:true})
 const friend=player()
 assert.deepEqual(game.directory(friend),[{code,arena:'wing',size:2}])
 friend.blocked.set(h.id,h.name)
 assert.deepEqual(game.directory(friend),[])
 assert.throws(()=>act(friend,'join',{code}))
 act(h,'begin')
 const a=g.group.find(m=>m.seeker),b=g.group.find(m=>!m.seeker),f=g.field
 // Adjacent rooms separated by the wall at x = -79.956 m.
 const p={x:-80.57,y:52.2,yaw:Math.PI/2},q={x:-79.34,y:52.2}
 assert.ok(f.walk(p.x,p.y)&&f.walk(q.x,q.y))
 Object.assign(a.pos,p);Object.assign(b.pos,q)
 assert.equal(routeDistance(f,p,q,2.5),Infinity)
 assert.equal(f.sees(p,q),false)
 seek(g)
 assert.deepEqual(a.p.last('frame').near,[])
 act(a.p,'catch',{id:b.profile.id})
 assert.equal(b.seeker,false)
 act(a.p,'walk',{x:q.x,y:q.y,yaw:0,pitch:0,low:false})
 assert.equal(a.p.last('reset').pos.x,p.x)
 act(b.p,'hint')
 assert.ok(b.p.last('clue').echo)
 Object.assign(b.pos,{x:-93,y:49.1})
 act(a.p,'hint')
 const clue=a.p.last('clue')
 assert.equal(clue.sector,2);assert.equal(clue.band,0)
 assert.ok(!clue.item&&!clue.x)
 act(a.p,'hint');assert.ok(a.p.last('wait').ms>0)
 step(g.until-now-11000)
 assert.equal(a.p.last('clue').final,true)
 assert.ok(a.p.last('clue').sector>=4)
 step(11001)
 assert.equal(g.reason,'time')
 act(a.p,'again');act(b.p,'again')
 assert.ok(b.seeker&&!a.seeker)
 seek(g)
 Object.assign(b.pos,{x:-83,y:49.3,yaw:0})
 Object.assign(a.pos,{x:-81.6,y:49.3})
 act(b.p,'catch');assert.equal(a.seeker,false)
 step(500)
 b.pos.yaw=1.57;act(b.p,'catch')
 assert.equal(g.reason,'caught')
 assert.equal(b.score,1);assert.equal(a.by,b.n)
 for(const p of ps)act(p,'leave')
 console.log('✓ Public lobby, block, solid wall, rejected move, front-facing tag, decoy, final clue, rematch role rotation')
}
{
 const {h,g,ps,code}=launch('meal',4)
 act(h,'begin');seek(g)
 const a=g.group.find(m=>m.seeker),b=g.group.find(m=>!m.seeker)
 const before=b.p,key=b.key
 game.leave(before)
 assert.equal(b.p,null)
 const peer=player()
 assert.throws(()=>act(peer,'resume',{code,key:'invalid'}))
 act(peer,'resume',{code,key})
 assert.equal(peer.hunt,b);assert.equal(b.p,peer)
 assert.deepEqual(peer.last('reset').pos,b.pos)
 step(350)
 Object.assign(b.pos,{x:a.pos.x+.85,y:a.pos.y})
 a.pos.yaw=Math.PI/2
 for(const m of g.group)if(m!==b&&m!==a)Object.assign(m.pos,{x:-95,y:185})
 act(a.p,'catch')
 assert.ok(b.seeker&&b.by===a.n&&g.phase==='seek')
 game.leave(a.p);step(20001)
 assert.equal(g.group.length,3);assert.ok(g.group.includes(b))
 game.privacy(peer,g.group.find(m=>m!==b).profile.id)
 assert.equal(peer.hunt,null);assert.equal(g.group.length,2)
 assert.ok(g.group.some(q=>q.seeker))
 act(g.group[0].p,'leave');assert.equal(g.reason,'left')
 step(181000)
 assert.ok(!game.rooms.has(code))
 console.log('✓ Grace, private reconnect, chain tag, disconnect, block, succession, expiration')
}
{
 const playerA=player()
 act(playerA,'planes',{arena:'shelf'})
 const {g}=playerA.hunt
 act(playerA,'hint')
 assert.equal(playerA.last('clue').bonus,5000)
 assert.equal(playerA.hunt.score,0)
 act(playerA,'catch')
 assert.equal(playerA.hunt.score,0)
 game.steps=()=>true
 for(const p of [...g.planes]){
  const route=turnPoints(g.field,playerA.hunt.pos,p)
  for(const pos of route){
   step(95)
   act(playerA,'walk',{...pos,yaw:heading(pos,p),pitch:0,low:false})
  }
  assert.ok(separation(playerA.hunt.pos,p)<.01)
  act(playerA,'catch')
 }
 assert.equal(playerA.hunt.score,5)
 assert.equal(g.reason,'planes')
 assert.ok(!playerA.last('reset'))
 act(playerA,'leave')
 console.log('✓ Walked a timed full route via valid 10Hz samples, five planes, hint cost, rejected distant pickup')
}
assert.equal(game.rooms.size,0)

{
 for(const id of ['shelf','wing','meal']){
  const field=yard(id)
  for(let day=0;day<160;day++){
   const points=field.planes(day,true)
   assert.equal(points.length,8)
   assert.equal(new Set(points).size,8)
   assert.ok(points.every(p=>field.walk(p.x,p.y)))
  }
 }
 const a=player(),b=player(),others=Array.from({length:4},player),c=player()
 act(a,'team',{arena:'wing',open:true})
 const {g}=a.hunt,{code}=g
 assert.ok(game.directory(c).some(m=>m.team&&m.size===1&&m.code===code))
 assert.throws(()=>act(c,'join',{code,arena:'meal',team:true}))
 assert.throws(()=>act(c,'join',{code,arena:'wing',team:false}))
 for(const q of [b,...others])act(q,'join',{code,team:true})
 assert.throws(()=>act(c,'join',{code}))
 assert.equal(game.directory(c).length,0)
 act(a,'begin')
 const first={...g.planes[0]}
 act(a,'ping',{x:666,y:0})
 const rally=b.last('bell')
 assert.equal(rally.x,a.hunt.pos.x)
 assert.ok(!c.last('bell'))
 act(a,'ping')
 assert.equal(a.last('waitPing').ms,8000)
 act(others[1],'hint');assert.equal(g.bonus,0)
 step(1100)
 for(const q of [a,b])q.hunt.pos={...first,yaw:0}
 act(a,'catch');act(b,'catch')
 assert.equal(a.hunt.score,1)
 assert.equal(b.hunt.score,0)
 assert.equal(g.found.length,1)
 for(let i=1;i<8;i++){
  const q=others[i%others.length]
  step(1300)
  q.hunt.pos={...g.planes[i],yaw:0}
  act(q,'catch')
 }
 assert.equal(g.phase,'end')
 assert.equal(g.found.length,8)
 assert.equal(g.group.reduce((a,m)=>a+m.score,0),8)
 for(const q of [a,b,...others])act(q,'again')
 assert.equal(g.round,2)
 for(const q of [a,...others])act(q,'leave')
 assert.equal(g.phase,'planes')
 step(120040)
 assert.equal(g.phase,'end')
 act(b,'again')
 assert.equal(g.phase,'lobby')
 act(b,'leave')
 assert.equal(game.rooms.size,0)
 console.log('✓ 2–6 cooperative, daily map, invites, rally, shared score, simultaneous pickup, timeout and continue solo')
}
