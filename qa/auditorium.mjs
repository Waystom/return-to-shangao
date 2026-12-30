import assert from 'node:assert/strict'
import {walkGrid} from '../tools/walk-grid.mjs'
import {playhouse,boxSeat,pickSeat,audience,hallEntry,seatDistance,hallSeat} from '../shared/auditorium.mjs'
import {constellation,total,duration,grade,openMs,closeMs,cueAt,skyBoard,catchLight,status,cues} from '../shared/starlight.mjs'
const g=walkGrid(),origins=new Set()
let max=0
for(const [n,o] of Object.entries(g.meta.kits).filter(([n])=>n.startsWith('阶梯排椅'))){
 for(const m of o.rows){
  const s=boxSeat(m[3],m[7])
  assert.ok(s&&!origins.has(s.id),'unique kit '+n)
  origins.add(s.id)
 }
}
assert.equal(origins.size,800)
assert.equal(origins.size,audience.size)
for(const s of playhouse){
 const {x,y,u,z}=s.exit
 g.pos(x,y,u)
 assert.ok(g.walk(x,y)&&Math.abs(g.height(x,y)-z)<.005,'reachable exit '+s.id)
 max=Math.max(max,seatDistance(s.exit,s))
 assert.equal(hallSeat(s.link),s)
 const next=pickSeat(new Set([s.id]),s,s)
 assert.equal(next.block,s.block)
 assert.equal(next.row,s.row)
 assert.equal(Math.abs(next.number-s.number),1)
}
assert.equal(pickSeat(origins,hallEntry),null)
assert.ok(max<4)
for(let seed=0;seed<180;seed++){
 const sky=constellation(seed),solo=skyBoard(),pair=skyBoard()
 let last=0
 for(const q of sky){
  const {t,i,first,other}=q
  assert.equal(grade(q,t),2)
  assert.ok(t-openMs>last+closeMs)
  assert.equal(grade(q,t-openMs-1),0)
  assert.equal(grade(q,t+closeMs+1),0)
  assert.equal(grade(q,t-openMs),1)
  assert.equal(cueAt(sky,t+closeMs),q)
  last=t
  for(const l of [first,other])if(l!==-1){
   assert.equal(catchLight(solo,q,l,'one',2),1)
   assert.equal(catchLight(pair,q,l,(i+(l===first?0:1))%2,2),1)
   assert.equal(catchLight(pair,q,l,'dup',2),0)
  }
 }
 assert.equal(cueAt(sky,duration),null)
 assert.equal(status(solo).points,125*total)
 assert.equal(status(pair).points,125*total+35*(cues-1)+60*(total-cues))
 assert.equal(status(pair).best,cues)
}
console.log('Hall seats',origins.size,'min. exit clearance met. Max distance',max.toFixed(3),'m. Tested 180 solo and duet charts.')
