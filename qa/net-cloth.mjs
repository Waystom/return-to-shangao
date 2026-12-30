import {simulate,rounds} from '../shared/shot.mjs'
import {courts} from '../shared/courts.mjs'
import {knotMesh,hooks} from '../src/grounds/netting.mjs'
import {netSolver,netAt} from '../src/live/net-physics.mjs'
import assert from 'node:assert/strict'
const {abs,min,max,hypot}=Math
const made=new Set(),all=new Set()
let worst=null
let n=0,goals=0,count=0,peak=0,weakest=3,overlap=0,kink=0
for(const c of courts){
 const {nodes,cords}=knotMesh(c.radius)
 nodes.forEach((v,j)=>assert.equal(netAt(...v),j))
 for(const [i,r] of rounds.entries()){
  const offsets=['c20','c1','c11'].includes(c.id)?[-1.3,-.97,-.42,0,.35,1.1,1.8,2.2,3.5]:[0]
  if(!i&&offsets.length>1)offsets.push((.906-r.target)/r.width)
  for(const off of offsets){
   const shot=simulate(c,i,r.target+r.width*off)
   all.add(shot.label)
   const wave=netSolver(c,shot)
   if(!wave){assert.equal(shot.points,0);continue}
   n++
   if(shot.points)made.add(shot.label)
   const {flat,firstFrame,end}=wave
   assert.equal(wave.at(0),null)
   const t=Math.floor((firstFrame+min(end-1,firstFrame+20))*.5)
   let snap=null,movement=0
   for(let k=firstFrame;k<end;k++){
    const a=wave.advance(k),b=shot.path[k]
    if(k===t)snap=a.slice()
    for(let j=0;j<3*hooks;j++)assert.equal(a[j],flat[j])
    for(let j=hooks*3;j<a.length;j+=3){
     const u=a[j],v=a[j+1],w=a[j+2]
     movement=max(movement,hypot(u-flat[j],v-flat[j+1],w-flat[j+2]))
     if(b)overlap=max(overlap,.12-hypot(b.x-c.x-u,b.y-c.y-v,b.z-c.z-w))
    }
    for(const [u,v,rest] of cords){
     const d=hypot(a[u*3]-a[v*3],a[u*3+1]-a[v*3+1],a[u*3+2]-a[v*3+2])
     if(d/rest>kink){
      worst=[c.id,i,off,shot.label,k,u,v,b?[b.x-c.x,b.y-c.y,b.z-c.z]:null]
      kink=d/rest
     }
    }
    count++
   }
   peak=max(peak,movement)
   if(shot.points){weakest=min(weakest,movement);goals++}
   assert.equal(wave.advance(end),null)
   assert.deepEqual(wave.at(t/120),snap,'same geometry when rewinding')
  }
 }
}
console.log({n,goals,worst,count,peak,weakest,overlap,kink,made:[...made],labels:[...all]})
assert.ok(made.has('打板命中'))
assert.ok(goals>=69&&weakest>.023,'Every make must pull the strings')
assert.ok(peak<.455&&overlap<.003&&kink<1.32,'Finite contact, limited dynamic stretch')
