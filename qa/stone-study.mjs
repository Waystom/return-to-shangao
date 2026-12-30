import assert from 'node:assert/strict'
import {exercises,wins,attempt} from '../src/live/stone-study.mjs'
import {turn,fill,coord,legal,outcome} from '../shared/stone.mjs'
const seen=new Set()
const cells=Array.from({length:225},(_,i)=>i)
let wrong=0
for(const [i,ex] of exercises.entries()){
 const {moves,task}=ex
 const prev=fill(moves),c=turn(moves)
 const go=wins(prev,c),risk=wins(prev,1-c)
 const sol=cells.filter(n=>attempt(ex,n).ok)
 const early=moves.some((_,j)=>outcome(moves.slice(0,j+1)))
 const sequence=moves.every(legal)&&new Set(moves).size===moves.length&&!early
 const ok=sol.length===1&&sequence&&go.length===(task===0?1:0)&&risk.length===(task===1?1:0)
 console.log(ok?'OK':'!!',i,ex.title,c,'me',go.map(coord).join('|'),'other',risk.map(coord).join('|'),'solution',sol.map(coord).join('|'),sequence?'':'illegal')
 if(!ok)wrong++
 seen.add(ex.title)
}
assert.equal(seen.size,12)
assert.equal(wrong,0)
