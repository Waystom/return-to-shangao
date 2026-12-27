import * as T from 'three'
import assert from 'node:assert/strict'
import {campusBatches} from './world-batches.mjs'
import {campusIndex,campusBounds} from '../src/campus-index.mjs'

const compact=campusIndex(T)
const cost=g=>(g.index?.array.byteLength||0)+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0)
let n=0,m=0,time=0,high=0,size=0,total=0,savings=0,blocks=0,used=0,large=0
await campusBatches(g=>{
 g.computeBoundingBox();g.computeBoundingSphere()
 const {boundingBox:box,boundingSphere:sphere}=g
 const before=cost(g)
 size+=before;blocks++
 const src=Object.keys(g.attributes).map(k=>[k,g.attributes[k].array,g.attributes[k].normalized])
 n+=g.attributes.position.count
 const t=performance.now()
 compact(g)
 const dt=performance.now()-t
 time+=dt;high=Math.max(high,dt)
 campusBounds(T,g)
 assert.ok(box.equals(g.boundingBox)&&sphere.equals(g.boundingSphere))
 const after=cost(g)
 assert.ok(after<=before)
 savings+=before-after
 m+=g.attributes.position.count
 if(!g.index)return
 used++
 const map=g.index.array
 if(map instanceof Uint32Array)large++
 for(const [k,v,norm] of src){
  const {array:a,itemSize:d,count,normalized}=g.attributes[k]
  assert.equal(a.constructor,v.constructor)
  assert.equal(a.length,count*d)
  assert.equal(norm,normalized)
  assert.equal(v.length,map.length*d)
  const next=a instanceof Float32Array?new Uint32Array(a.buffer):a
  const prev=v instanceof Float32Array?new Uint32Array(v.buffer):v
  for(let i=0;i<map.length;i++)for(let j=0;j<d;j++){
   if(next[map[i]*d+j]!==prev[i*d+j])assert.fail('Mismatch at vertex '+i+', attribute '+k+'['+j+']')
  }
  total+=v.length
 }
},process.argv[2])
console.log({n,m,size,savings,blocks,used,large,total,time,high})
assert.ok(total>60000000)
assert.ok(savings>25e6)
console.log('✓ identical topology, UVs, normals, materials and coordinates')
