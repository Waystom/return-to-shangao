import assert from 'node:assert/strict'
import * as F from '../shared/football.mjs'
const {cx,cy,goalY,penalty,bar,radius,halfGoal}=F
let runs=0,goals=0,posts=0,outs=0
function strike(dir,power,offset=0,pitch=-.234,dt=.1,x=cx){
 const yaw=Math.atan2(offset,dir*(goalY-penalty))
 const b={...F.ground(x,cy+dir*penalty),...F.aim(yaw,pitch,power)}
 let post=false,kind='stop',shot
 runs++
 for(let i=0;i<13/dt&&F.activeBall(b);i++){
  const v=F.travel(b,dt)
  assert(b.h>=radius&&Number.isFinite(F.speed(b)))
  if(v.post){posts++;post=true}
  if(v.event){
   shot=v.event;kind=shot.kind
   if(kind==='out')outs++
   if(kind==='goal'){
    goals++
    assert.equal(shot.dir,dir);assert(Math.abs(shot.x-cx)<halfGoal)
    assert(shot.h<=bar-F.tube-radius)
    for(let i=0;i<24;i++){
     F.travel(b,.1,dir)
     assert((b.y-cy)*dir>=goalY+radius-1e-5&&Math.abs(b.x-cx)<halfGoal)
    }
   }
   break
  }
 }
 return {kind,post,shot}
}
for(const dir of [-1,1]){
 for(const dt of [1/30,1/144,.067,.1,.18,.25]){
  for(const power of [0,.3,.62,.79,.8])assert.equal(strike(dir,power,0,-.234,dt).kind,'goal')
  assert.equal(strike(dir,.96,0,-.234,dt).kind,'out')
  for(const x of [-1,1]){
   assert(strike(dir,.65,0,-.234,dt,cx+x*halfGoal).post)
   assert.equal(strike(dir,.65,x*(halfGoal+.54),-.234,dt).kind,'out')
  }
  const b={...F.ground(cx,cy+dir*(goalY-.35)),h:bar+.01,vy:dir*27,vh:.04}
  const result=F.travel(b,dt)
  assert(result.post&&b.vy*dir<0&&!result.event)
 }
 for(let p=0;p<=100;p++)for(let i=-10;i<=10;i++)strike(dir,p*.01,i*.47,i%2===0?-.3:-.19,.09)
 for(let round=0;round<5;round++){
  const aim=F.target(dir,round)
  const {kind,shot}=strike(dir,.71,aim.x-cx)
  assert.equal(kind,'goal');assert(Math.hypot(shot.x-aim.x,shot.h-aim.h)<aim.r)
 }
 const p=F.startSpot(dir),b=F.ground(p.x,cy+dir*penalty)
 assert(F.closeEnough(p,b)&&F.playingArea(p))
}
const p=F.startSpot(1),b=F.ground(cx,cy)
for(const d of [3,7,15,26]){
 const q={x:cx+.28,y:b.y+d}
 const c={...b,...F.shortPass(p,b,[q])}
 let gap=1e3
 for(let i=0;i<120;i++){F.travel(c,.04);gap=Math.min(gap,F.range(q,c))}
 assert(gap<.25)
}
let saved=0
for(const dir of [-1,1])for(const step of [1/144,.025,.09,.18,.24]){
 const home=F.backLine(dir)
 const defender={...F.startSpot(dir),...home}
 assert(F.goalArea(defender))
 assert(F.netBetween(defender,defender.x+1.65,defender.y+dir*3.18))
 assert(!F.netBetween(defender,defender.x,defender.y-dir*3.18))
 for(const offset of [-2,-.1,0,.2,2]){
  const b={...F.ground(cx+offset,cy+dir*penalty),...F.aim(dir>0?0:Math.PI,-.234,.71)}
  let hit='',goal
  for(let i=0;!hit&&!goal&&i<600;i++){
   goal=F.travel(b,step,0,q=>!!(hit=F.intercept(q,defender))).event
  }
  if(Math.abs(offset)<1){assert.equal(hit,'save');assert(!F.activeBall(b));saved++}
  else assert.equal(goal?.kind,'goal')
 }
}
assert.equal(saved,30)
console.log('PASS goalkeeper: 30 blocks, 20 misses')
console.log('PASS ball / frame / target / teammate', {runs,goals,posts,outs})
