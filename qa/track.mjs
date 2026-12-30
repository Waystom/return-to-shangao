import assert from 'node:assert/strict'
import {course,point,offset,entrance,venue,limit,straight,turn,tape,ground,
 heat,advance,position,gesture,power,running,incoming,passesBaton,ranking,runningTime} from '../shared/track.mjs'
import {walkGrid} from '../tools/walk-grid.mjs'

const g=walkGrid(),failures=new Map(),delta=new Set()
let run=0,big=0
const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
function drop(p,label){
 g.pos(p.x,p.y,0)
 if(!g.walk(p.x,p.y)){
  if(!failures.has(label))failures.set(label,[p.x,p.y])
 }else{
  const gap=g.height(p.x,p.y)-ground
  if(Math.abs(gap)>.03)delta.add(Math.round(gap*1000))
 }
 run++
}
for(const d of [100,400]){
 const n=limit(d)
 drop(entrance(d),'gate'+d)
 for(let lane=0;lane<(d===400?1:8);lane++){
  let last=course(d,0,lane)
  for(let j=0;j<=(d+8)*10;j++){
   const p=course(d,j*.1,lane)
   const gap=distance(p,last)
   big=Math.max(big,gap)
   if(j>0)assert.ok(gap>.0999&&gap<.1001,'course continuity '+j)
   if(j<=d*10)assert.ok(venue(p),'venue '+j)
   for(const s of d===100?[0,-.35,.35]:[-.023,0,.727])drop(offset(p,s),d+':'+lane+':'+s)
   last=p
  }
 }
}
console.log('physical path',run,big,delta,failures)
assert.equal(failures.size,0)
assert.equal(delta.size,0)
assert.ok(distance(course(400,0),course(400,400))<1e-6)
assert.ok(distance(course(400,turn),course(400,200))>84)
assert.ok(distance(course(100,100,0),course(400,0))<.34)
assert.ok(venue(entrance(100))&&venue(entrance(400)))
function drive(n,d,style,lean=true){
 const h=heat(d,n)
 const seen=[]
 for(let i=0;i<n;i++){
  const r=h.rows[i]
  assert.equal(r.lane,i)
  if(style==='early')power(h,i,true,-249)
 }
 let j=0
 while(h.end===null&&h.time<123900){
  for(const r of h.rows){
   if(r.finish!=null)continue
   const left=r.length-r.d,before=incoming(h,r.lane)
   const a=r.d%100
   const ideal=!(a>21&&a<34||a>58&&a<71||r.length>100&&a>91)
   if(style==='smart')power(h,r.lane,r.started==null?before<7:ideal)
   if(style==='floor')power(h,r.lane,true)
   if(style==='spam')power(h,r.lane,j%2===0)
   if(lean&&left<(passesBaton(h,r.lane)?6:1.35))gesture(h,r.lane)
   assert.ok(r.fuel>=0&&r.fuel<=100&&r.v<10.3&&r.d<=r.length)
   const p=position(h,r.lane)
   assert.ok(venue(p)&&Number.isFinite(p.x+p.y+p.run.velocity))
  }
  advance(h,h.time+20);j++
  if(d===400&&h.end==null){
   const active=running(h)
   if(seen.at(-1)!==active)seen.push(active)
   assert.equal(h.rows.filter((_,j)=>position(h,j).run.baton).length,1)
  }
 }
 assert.ok(h.end)
 if(d===400)assert.equal(seen.length,n)
 for(const r of h.rows){
  assert.ok(r.finish>r.started&&r.marks.every(t=>t>0))
  assert.equal(r.marks.length,r.length/25)
  assert.ok(r.marks.every((t,j)=>!j||r.marks[j-1]<t))
 }
 if(style==='smart'&&lean&&d===400&&n>1)assert.ok(h.rows.every(r=>r.exchange===2))
 return runningTime(h)
}
for(const d of [100,400]){
 for(let n=1;n<=limit(d);n++){
  const result={}
  for(const style of ['coast','floor','early','spam','smart'])result[style]=drive(n,d,style)
  result.upright=drive(n,d,'smart',false)
  console.log(d,n,result)
  assert.ok(result.smart<result.upright&&result.smart<result.early&&result.smart<result.coast&&result.smart<result.spam&&result.smart<result.floor)
 }
}
