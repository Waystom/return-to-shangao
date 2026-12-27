import * as T from 'three'
import assert from 'node:assert/strict'
import {visibilityMap,opaquePanels} from '../src/campus-cover.mjs'
import {campusBatches} from './world-batches.mjs'

const corners=[[-5,-5,-4],[5,-5,-4],[5,5,-4],[-5,5,-4]]
const rect=(ids,points=corners)=>opaquePanels(new Float32Array(ids.flatMap(id=>points[id])))
const faces=rect([0,1,2,2,3,0])
assert.equal(faces.length,7)
assert.equal(rect([1,3,0,1,2,3]).length,7)
assert.equal(rect([1,3,0,1,3,0]).length,0)
assert.equal(rect([0,1,2,1,2,3]).length,0)
assert.equal(rect([0,1,2,2,3,0],corners.map((p,i)=>i!==3?p:[...p.slice(0,2),-4.02])).length,0)
const map=visibilityMap(74)
const camera=new T.PerspectiveCamera(60,1,.053,780),clip=new T.Matrix4()
const start=()=>{
 camera.updateMatrixWorld(true);camera.updateProjectionMatrix()
 clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 map.begin(clip,camera.near,camera.far,camera.aspect)
}
start()
map.add(faces)
assert.ok(map.hidden(0,0,-8,2,2,1))
assert.ok(!map.hidden(0,0,-8,2,2,4))
assert.ok(!map.hidden(0,0,-3,1,1,1))
assert.ok(!map.hidden(0,0,5,1,1,1))
start()
assert.ok(!map.hidden(0,0,-8,2,2,1))
let seed=2110124
function random(){return (seed=seed*48271%2147483647)/2147483647}
const p=new T.Vector3(),to=new T.Vector3()
let rays=0,clipped=0
for(let i=0;i<400;i++){
 camera.fov=34+random()*70
 camera.aspect=i%2?.51:1.73
 camera.near=i%4?.05:.47
 camera.position.set(random()*14-7,random()*14-7,-4+(i%3?-1:1)*(.1+18*random()))
 camera.lookAt(to.set(random()*10-5,random()*10-5,-4))
 camera.rotateY((random()-.5)*1.5)
 camera.rotateZ(random()*3)
 start()
 map.add(faces)
 const {grid,W,H}=map.read(),eye=camera.position
 if(corners.some(pt=>p.fromArray(pt).applyMatrix4(camera.matrixWorldInverse).z>-camera.near))clipped++
 for(let j=0;j<grid.length;j++)if(grid[j]){
  const u=j%W,v=Math.floor(j/W)
  for(let k=0;k<4;k++){
   p.set(2*(u+(k&1))/W-1,2*(v+(k>>1))/H-1,.5).unproject(camera).sub(eye)
   const t=(-4-eye.z)/p.z
   p.multiplyScalar(t).add(eye)
   // Independently intersect the camera ray with the finite source panel.
   if(t<=0||Math.abs(p.x)>=5||Math.abs(p.y)>=5)assert.fail('covered a cell outside the panel')
   const depth=-p.applyMatrix4(camera.matrixWorldInverse).z
   if(depth<=camera.near||depth>=camera.far||1/depth<grid[j])assert.fail('overestimated depth')
   rays++
  }
 }
}
assert.ok(rays>400000&&clipped>20)
console.log('✓',rays,'corner rays over 400 oblique cameras,',clipped,'near-plane crossings')
if(process.argv.includes('--time')){
 const blocks=[]
 await campusBatches((g,{layer,n})=>{
  if(layer)return
  g.computeBoundingBox()
  blocks.push([opaquePanels(g.attributes.position.array),g.boundingBox,n])
 },null)
 const mask=visibilityMap(),f=new T.Frustum()
 const poses=[[.394,-99,.018,.154],[-71.035,151,0,.25],[-71.89,51.78,-.95,-.03],[-112,57,-1.7,0],[0,-52,0,.14],[40,-23,-2,.07]]
 camera.aspect=1.78;camera.fov=69;camera.near=.053
 for(let round=0;round<2;round++)for(const [x,y,a,b] of poses){
  let base=0,removed=0,count=0
  const N=94,t=performance.now()
  for(let i=0;i<N;i++){
   camera.position.set(x,1.65,-y)
   camera.rotation.set(b,-a-.0005*i,0,'YXZ')
   start()
   f.setFromProjectionMatrix(clip)
   mask.begin(clip,camera.near,camera.far,camera.aspect)
   for(const [p,box] of blocks)if(p.length&&f.intersectsBox(box))mask.add(p)
   for(const [,box,n] of blocks)if(f.intersectsBox(box)){
    base+=n
    if(mask.box(box)){removed+=n;count++}
   }
  }
  if(round)console.log(x,y,((performance.now()-t)/N).toFixed(3),'ms of moving camera;',Math.round(removed/N),'/',Math.round(base/N),'triangles')
 }
}
