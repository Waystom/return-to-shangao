import geometry from '../tools/block-input.cjs'
// node qa/courts.mjs — check the shipped geometry, walk grid, camera and shooting lanes.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {courts} from '../shared/courts.mjs'
import {buildBoom} from '../src/live/classroom-boom.mjs'
import {standColors,obsoleteDormBedding} from '../src/vendor/district117.mjs'

const world=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)))
const src=readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
// Use the same world decoder and geometry-to-grid rasterisation as the live campus.
const run=`
 const pi=Math.PI,{cos,sin,abs,hypot}=Math,clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
`+src.slice(src.indexOf('const locs='),src.indexOf('const lights='))+
 geometry(src)+`
 }
 fixedFurniture(meta)
 function sample(x,y,u){
  px=x;py=y;up=u
  return {pass:can(x,y,u),z:height(x,y)}
 }
 return {meta,data,sample}
`
const {meta,data,sample}=new Function('bytes','standColors','obsoleteDormBedding',run)(
 world.buffer.slice(world.byteOffset,world.byteOffset+world.byteLength),standColors,obsoleteDormBedding)
const boom=buildBoom(meta,data,[])
const {abs,hypot,min,max}=Math
const close=(v,w,precision=.0001)=>abs(v-w)<precision
const failures=new Set()
function verify(ok,c,reason){
 if(!ok)failures.add(c.id+' '+c.name+' '+reason)
}

// Independently recover the centre, diameter and local height of each rim
// from the orange tube in the two exported kits. The flat support angles
// and backboard markings share this material, so exclude the mounting plate.
let offset=0
const tested=new Set()
for(const [count,name] of meta.blocks){
 const start=offset
 offset+=10*count
 if(!name||!/^@(球架 · 侧支座与网圈|操场 · 白框篮板与红白篮网)$/.test(name))continue
 const edges=[]
 for(let j=start;j<offset;j+=10)if(data[j+9]===665){
  for(let i=j;i<j+9;i+=3){
   const [x,y,z]=data.subarray(i,i+3)
   if(y< -295&&z>3000&&z<3100)edges.push([x*.001,y*.001,z*.001])
  }
 }
 assert(edges.length>300,name)
 const side=max(...edges.map(([x])=>x)),other=min(...edges.map(([x])=>x))
 const centre=edges.filter(([x])=>abs(x)>side-.005)
 const ys=centre.map(([,y])=>y),front=min(...edges.map(([,y])=>y))
 const back=(min(...ys)+max(...ys))/2
 const zs=edges.map(([, ,z])=>z),top=max(...zs),bottom=min(...zs)
 const h=(top+bottom)/2
 const rows=meta.kits[name.slice(1)].rows
 for(const m of rows){
  const c=courts.find(c=>close(c.x-c.dx*c.boardOffset,m[3])&&close(c.y-c.dy*c.boardOffset,m[7]))
  assert(c,'unregistered '+name+' at '+m[3]+','+m[7])
  assert(!tested.has(c.id),'duplicate '+c.id)
  tested.add(c.id)
  verify(close(c.dx,-m[1])&&close(c.dy,-m[5]),c,'orientation')
  verify(close(c.radius+c.tube,(side-other)/2,.005),c,'outer radius')
  verify(close(c.tube,(top-bottom)/2,.003),c,'tube radius')
  verify(close(c.boardOffset,-back,.005)&&close(-front,c.boardOffset+c.radius+c.tube,.004),c,'board offset')
  verify(close(c.z,m[11]+h,.001),c,'hoop height')
 }
}
assert.equal(tested.size,23)
assert.equal(tested.size,courts.length)

function walk(c,a,b){
 const n=Math.ceil(hypot(a.x-b.x,a.y-b.y)/.07)
 for(let i=0;i<=n;i++){
  const t=n?i/n:0
  const x=a.x+t*(b.x-a.x),y=a.y+t*(b.y-a.y)
  const v=sample(x,y,c.u)
  verify(v.pass,c,'walkway blocked')
  verify(close(v.z,c.floor),c,'floor at '+v.z+' expected '+c.floor)
 }
}
const eye=(p,h)=>({...p,z:p.z+h})
function visible(c,a,b,label){
 const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z,d=hypot(x,y,z)
 const span=boom(a.x,a.y,a.z,x/d,y/d,z/d,d)
 verify(span>d-.01,c,label+' blocked')
}
for(const c of courts){
 assert.equal(c.spots.length,3)
 assert.deepEqual([c.wait,...c.spots].map(p=>p.z),Array(4).fill(c.floor))
 const watcher=eye(c.wait,1.62)
 visible(c,watcher,c,'waiting area → hoop')
 for(const [i,p] of c.spots.entries()){
  const x=c.x-p.x,y=c.y-p.y,d=hypot(x,y),dx=x/d,dy=y/d
  verify(d>=[2.8,4.2,6.5][i]&&d<=[3.5,5,7][i],c,'distance')
  verify(dx*c.dx+dy*c.dy<-.87,c,'wrong side')
  if(i===1)verify(abs(dx*c.dy-dy*c.dx)>.18,c,'angled shot')
  walk(c,p,c.wait)
  walk(c,p,i?c.spots[i-1]:c)
  const cam={x:p.x-3*dx+dy,y:p.y-3*dy-dx,z:c.floor+2}
  visible(c,watcher,eye(p,1.46),'waiting area → player')
  visible(c,cam,c,'over-shoulder → hoop')
  visible(c,cam,eye(p,1.4),'over-shoulder → player')
  verify(hypot(c.wait.x-cam.x,c.wait.y-cam.y)>3,c,'spectator against camera')
  // Test a representative parabolic arc against the real walls, nets and ceilings.
  const release=eye(p,2)
  let last=release
  for(let j=1;j<=32;j++){
   const t=j/32
   const next={x:p.x+x*t,y:p.y+y*t,z:release.z+t*(c.z-release.z)+(5.4+d*.52)*t*(1-t)}
   visible(c,last,next,'flight path')
   last=next
  }
 }
}
assert.deepEqual([...failures],[])
console.log('Verified',tested.size,'basket meshes,',tested.size*3,'shot positions and',tested.size,'spectator positions')
