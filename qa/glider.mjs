import assert from 'node:assert/strict'
import {X,Y,hz,baseAim,task,launch,parseAim,atDeck,launchSite,receiverAt,sideAt,catchPoint,summarize,inviteFor,validTicket,
 circuits,sample,maxTurn,lowTilt,highTilt,sideReach,terrain,speed} from '../shared/glider.mjs'
import {walkGrid} from '../tools/walk-grid.mjs'
const g=walkGrid()
const r=launchSite()
g.pos(X,Y,0)
assert.ok(g.walk(X,Y))
assert.equal(g.height(X,Y),r.z)
assert.ok(atDeck(r))
assert.ok(!atDeck({...r,z:.1}))
assert.ok(!atDeck({...r,x:-34}))
for(const b of [null,{},{...baseAim,angle:NaN},{...baseAim,tilt:lowTilt-1},{...baseAim,fold:2},
 {...baseAim,power:101},{...baseAim,style:'1'},{...baseAim,angle:maxTurn+1}])assert.equal(parseAim(b),undefined)
assert.deepEqual(parseAim({...baseAim,score:100}),baseAim)
assert.ok(!validTicket('1')&&!inviteFor('#fly=foo'))
assert.deepEqual(inviteFor('#fly=1'),{code:''})
const p=[{t:.654,to:-20},{t:1.77,to:13},{t:2.08,to:3.12}]
assert.equal(sideAt(p,.454),0)
assert.ok(Math.abs(sideAt(p,6)-3.12)<1e-10)
let n=0,hit=0,maxH=0,lowerEdge=0,latest=0,earliest=1e6,wrong=0
const sampleStep=process.env.QUICK?10:4
for(const [i,[fold,angle,tilt,power]] of [[0,0,5,54],[0,14,-1,40],[1,-11,12,70],[0,-21,17,70],[1,16,17,50],[0,6,12,90]].entries()){
 const p={...baseAim,fold,angle,tilt,power},w=task(i),f=launch(p,w),r=summarize(f)
 assert.ok(r.pass&&r.goal&&r.points===100)
 const repeat=launch(parseAim(JSON.parse(JSON.stringify(p))),w)
 assert.deepEqual(f.points,repeat.points)
 const t=f.grabAt,commands=[{t:0,to:f.goal.y-Y}]
 assert.equal(catchPoint(f,commands,t-.542),'caught')
 assert.equal(catchPoint(f,commands,t+.3),'late')
 assert.equal(catchPoint(f,commands,t-1.1),'early')
 assert.equal(catchPoint(f,commands,null),'miss')
 assert.equal(catchPoint(f,[{t:0,to:f.goal.y-Y+sideReach*1.2}],t),'wide')
 for(let form=0;form<2;form++)for(let a=-maxTurn;a<=maxTurn;a+=sampleStep)for(let b of [lowTilt,-1,4,11,highTilt])for(let k=0;k<=100;k+=10){
  const v=launch({...baseAim,fold:form,tilt:b,angle:a,power:k},w)
  n++
  hit+=v.hit&&v.landed?1:0
  earliest=Math.min(earliest,v.grabAt)
  latest=Math.max(latest,v.t)
  maxH=Math.max(maxH,v.high)
  for(let j=0;j<v.points.length;j++){
   const q=v.points[j]
   if(j&&q.x<=v.points[j-1].x)wrong++
   if(q.x< -17.45)lowerEdge=Math.max(lowerEdge,q.z)
   assert.ok(q.x>=X&&q.x<61&&q.y>103&&q.y<182&&q.z>0&&q.z<10)
   if(q.x< -21.716)assert.ok(q.z>5.78)
   else if(q.x< -17.494)assert.ok(q.z<8.844&&q.z>3.23)
  }
  for(const point of [v.stop,v.goal,receiverAt(v,[],v.grabAt),receiverAt(v,commands,v.grabAt)]){
   g.pos(point.x,point.y,0)
   assert.ok(g.walk(point.x,point.y),JSON.stringify(point))
   assert.ok(Math.abs(g.height(point.x,point.y)-terrain(point.x,point.y))<.064)
  }
  assert.ok(Math.abs(v.goal.y-Y)<(v.grabAt-.8)*speed+sideReach)
  assert.ok(v.t<11&&v.grabAt>2.783)
  assert.ok(Math.abs(sample(v,v.grabAt).z-1.416)<1e-6)
 }
}
console.log({n,hit,maxH,lowerEdge,earliest,latest,wrong})
assert.equal(wrong,0)
console.log('✓ Six 100 point paths, reachable catches, valid landings, clear of canopy & rail')
