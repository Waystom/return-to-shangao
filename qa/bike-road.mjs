import assert from 'node:assert/strict'
import {Rides} from '../server/rides.mjs'
import {stops,length,onRoad,cyclePose,closestRoad,advance,gears,stage,reserve,deltaAngle} from '../shared/bike.mjs'
import {exteriorAllowed as ok,exteriorFloorHeight as height} from '../src/vendor/district117.mjs'
const {abs,max,min,hypot,sin,cos}=Math
let worst=0,slope=0,tested=0,yaw=0
for(const d of [1,-1])for(const lane of [0,1]){
 let prev
 for(let i=0;i<=length*20;i++){
  const s=i*.05,p=cyclePose(s,lane,d,5.29,s)
  assert.equal(p.zone,'street')
  assert.ok(p.bike&&abs(p.bike.steer)<=.58&&abs(p.bike.lean)<=.24)
  if(prev)yaw=max(yaw,abs(deltaAngle(p.yaw,prev.yaw)))
  prev=p
  if(i%120===0){
   const q=closestRoad(p.x,p.y)
   assert.ok(abs(q.at-s)<.6&&q.d<1)
  }
  for(const travel of [-.49,.56]){
   const x=p.x+travel*sin(p.yaw),y=p.y+travel*cos(p.yaw)
   if(!ok(x,y))throw Error([d,lane,s,x,y,travel].join(' '))
   const rise=height(x,y)
   worst=max(worst,abs(rise-p.z-travel*sin(p.bike.grade)))
   tested++
  }
  slope=max(slope,abs(p.bike.grade))
 }
}
console.log({tested,worst,slope,yaw})
assert.ok(worst<.023&&yaw<.038&&slope<.068)
for(const dir of [1,-1])for(const gear of ['slow','ride','rush']){
 const run=dt=>{
  const st={s:dir===1?0:length,d:dir,v:0,meters:0,gear}
  let t=0,last=0
  const passed=new Set()
  for(;st.gear!=='stop';t+=dt){
   assert.ok(t<660)
   passed.add(stage(st.s,dir)[0])
   advance(st,dt)
   assert.ok(st.v>=0&&st.v<=gears[gear]&&st.meters>=last&&st.s<=length&&st.s>=0)
   last=st.meters
  }
  assert.equal(passed.size,stops.length-1)
  assert.equal(st.v,0);assert.equal(st.s,dir===1?length:0)
  assert.ok(abs(st.meters-length)<.001)
  return t
 }
 const time=run(.1)
 assert.ok(abs(run(.0167)-time)<.35)
 console.log(gear,dir,time.toFixed(1)+' s')
}
// Expiring an off-line leader must free the partner without turning the
// server into an authority for any new coordinates.
let now=400
const passthrough={leave(){}}
const campus={hoops:{active:()=>null},gestures:passthrough,calls:passthrough,snap:passthrough,board:passthrough,photo:passthrough,changed:new Set(),rest(){}}
const trip=new Rides(campus,()=>now)
const peer=id=>({id,guest:true,blocked:new Map(),channel:{send(){}}})
const a=peer('a'),b=peer('b')
trip.begin(a,{op:'start',from:'bus',d:1})
const g=a.cycle.g
trip.begin(b,{op:'join',code:g.code})
trip.handle(a,{op:'pace',gear:'ride'})
for(let i=0;i<21;i++){now+=100;trip.tick()}
const end=g.s
trip.disconnect(a)
now+=reserve-1;trip.tick()
assert.equal(g.s,end);assert.equal(g.people.length,2);assert.equal(g.v,0)
now+=2;trip.tick()
assert.equal(g.people.length,1);assert.equal(g.lead,1);assert.ok(g.code)
trip.handle(b,{op:'turn'})
assert.equal(g.d,-1);assert.equal(g.s,end)
trip.disconnect(b)
now+=reserve+1;trip.tick()
assert.ok(!trip.trips.size&&!trip.tickets.size&&!trip.invitations.size)
console.log('✓ 2 wheel contacts on both lanes in both directions, gear limits, elapsed times, expiry')
