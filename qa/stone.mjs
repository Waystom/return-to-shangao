import assert from 'node:assert/strict'
import {walkGrid} from '../tools/walk-grid.mjs'
import {table,chairs,stoneEntry,stools,atTable,foot,inside,at,side,mark,step,flat,
 coord,legal,fill,outcome,intersection} from '../shared/stone.mjs'
const g=walkGrid(),heights=[]
for(const f of [stoneEntry,...chairs.map(c=>c.exit)]){
 g.pos(f.x,f.y,0)
 assert.ok(g.walk(f.x,f.y)&&Math.abs(g.height(f.x,f.y)-table.z)<.003,JSON.stringify(f))
 assert.ok(atTable(f))
 heights.push(g.height(f.x,f.y))
}
for(const f of chairs){
 assert.equal(foot(f),f);assert.equal(stools.get(f.id),f)
 assert.ok(atTable(f)&&!atTable({...f,u:1})&&!atTable({...f,z:0}))
 assert.ok(Math.abs(Math.hypot(f.x-table.x,f.y-table.y)-1.042)<.001)
 assert.ok(Math.hypot(f.x+1.042*Math.sin(f.yaw)-table.x,f.y+1.042*Math.cos(f.yaw)-table.y)<.001)
}
const all=new Set()
const aux=(p,keep)=>{for(let j=0;j<225;j++)if(!p.includes(j)&&!keep.includes(j)&&j%3===0)return j}
let lines=0
for(let i=0;i<225;i++){
 const x=i%side,y=Math.floor(i/side)
 assert.ok(legal(i));all.add(coord(i))
 assert.equal(intersection((x+1)/16,(y+1)/16),i)
 const xy=mark(i)
 assert.ok(Math.hypot(xy.x,xy.y)+.019<table.radius&&Math.max(Math.abs(xy.x),Math.abs(xy.y))+.019<flat/2)
 for(const [u,v] of [[1,0],[1,-1],[0,1],[1,1]]){
  if(!inside(x+4*u,y+4*v))continue
  const line=Array.from({length:5},(_,j)=>at(x+j*u,y+j*v))
  for(const n of [0,1,2,3,4]){
   const order=line.filter((_,j)=>j!==n).concat(line[n]),moves=[]
   for(const m of order){
    if(moves.length)moves.push(aux(moves,line))
    moves.push(m)
   }
   assert.deepEqual(outcome(moves),{reason:'line',line,winner:0})
   assert.deepEqual(outcome([aux(moves,line),...moves]),{reason:'line',line,winner:1})
   lines+=2
  }
 }
}
assert.equal(all.size,225)
for(const i of [-1,225,NaN,Infinity,1.2,[],null,'4'])assert.ok(!legal(i))
for(const i of [-1,.02,.99,2,Infinity,NaN])assert.equal(intersection(i,.5),-1)
assert.equal(outcome([12,41,13,43,14,45,15,47,16]),null)
assert.equal(outcome([30,54,31,56,32,58,34,60,35,62,33]).line.length,6)
const tie=[[],[]]
for(let i=0;i<225;i++)tie[(((i%15)>>1)+Math.floor(i/15))%2].push(i)
const draw=[]
while(tie[0].length){draw.push(tie[0].pop());if(tie[1].length)draw.push(tie[1].pop())}
assert.equal(draw.length,225)
for(let i=1;i<225;i++)assert.equal(outcome(draw.slice(0,i)),null)
assert.equal(outcome(draw).winner,-1)
console.log('✓',lines,'legal wins with all last stones, edges, long lines, 225-point draw, all 4 seat exits, step',step)
