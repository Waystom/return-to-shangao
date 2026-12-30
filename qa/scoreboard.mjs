import assert from 'node:assert/strict'
import {displayInfo,gymGame} from '../src/live/scoreboard.mjs'
const court=(id,kind,ids=['a','b'])=>({id,kind,ids,scores:ids.map(()=>0),seq:0,turn:0})
const one=court('c18','solo',['alone']),two=court('c20','duel'),three=court('c21','open',['c'])
const s={courts:new Map(),blocked:id=>id==='hidden'}
const add=g=>s.courts.set(g.id,g)
for(const g of [one,two,three,court('c11','duel')])add(g)
assert.equal(gymGame(s),two)
assert.equal(gymGame(s,one.id),one)
add(court('c19','duel',['a','hidden']))
assert.equal(gymGame(s,'c19'),two)
three.private=true
assert.equal(gymGame(s,'c21'),two)
const at=1700
two.shot={at,made:1.24,points:2}
for(const now of [0,1690,2939])assert.equal(displayInfo(two,now).home,0)
for(const now of [2940,4400])assert.equal(displayInfo(two,now).home,2)
two.scores[0]=2;two.turn=1;two.shot=null;two.seq=1
const turn=displayInfo(two,4510)
assert.deepEqual([turn.home,turn.away,turn.turn],[2,0,1])
two.shot={at,made:1.681,points:3}
assert.equal(displayInfo(two,4500).away,3)
two.shot=null;two.scores[1]=3;two.kind='done'
assert.equal(displayInfo(two,4700).main,'客队胜')
two.reason='left'
assert.equal(gymGame(s),one)
one.scores[0]=96;one.seq=47
for(const made of [0,1.3]){
 one.shot={at,made,points:made?3:0}
 const a=displayInfo(one,3750)
 assert.equal(a.home,made?99:96)
 assert.equal(a.away,made?48:47)
}
s.courts.clear()
assert.equal(gymGame(s),null)
assert.equal(displayInfo(null,3000).home,0)
console.log('GYM scoreboard: priority, block, invitation privacy, delayed points, turn, disconnect and practice counter OK')
