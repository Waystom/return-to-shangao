import {walkGrid} from '../tools/walk-grid.mjs'
import {fountainBank} from '../shared/fountain.mjs'
import {angleAt,towerFaces} from '../src/grounds/clock-tower.mjs'
import {atSteps} from '../src/grounds/forecourt.mjs'
import {wingTrees} from '../src/grounds/grove.mjs'
import assert from 'node:assert/strict'
const g=walkGrid()
let checked=0
function walk(points,bank=false){
 let [x,y]=points[0]
 g.pos(x,y,0)
 for(const [X,Y] of points){
  const n=Math.max(2,Math.ceil(Math.hypot(X-x,Y-y)*25))
  for(let j=1;j<=n;j++){
   const a=x+(X-x)*j/n,b=y+(Y-y)*j/n
   const p={x:a,y:b,u:0,z:g.height(a,b),zone:'campus'}
   assert.ok(g.walk(a,b),JSON.stringify(p))
   if(bank)assert.equal(fountainBank(p),Math.sign(a))
   checked++;g.pos(a,b,0)
  }
  x=X;y=Y
 }
}
for(const side of [-1,1]){
 for(let dx=0;dx<=2;dx+=.25)walk([[side*(6.82+dx),-49.233],[side*(6.82+dx),-17.453]],true)
 walk([[side*8.388,-52.373],[side*8.388,-11.888],[0,-11.888],[0,2.71]])
 walk([[side*23.781,-10.505],[0,-10.505]])
}
for(const [,x,y] of wingTrees){g.pos(x,y,0);assert.ok(!g.walk(x,y),'missing planted border at '+x)}
let n=0
for(const [id,{rows}] of Object.entries(g.meta.kits))for(const r of rows)if(atSteps(id,r))n++
assert.equal(n,2)
const t=Date.UTC(2025,5,2,16)
for(const h of [0,3,6,9,12,15,18,21,23])for(const m of [0,15,30,45,59]){
 const q=t+(60*h+m)*60000
 assert.ok(Math.abs(angleAt(q,43200)-(h%12+m/60)*Math.PI/6)<1e-7)
 assert.ok(Math.abs(angleAt(q,3600)-m*Math.PI/30)<1e-7)
}
assert.equal(towerFaces.length,4)
console.log({checked,n,dialChecks:90})
