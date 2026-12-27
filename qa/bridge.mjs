import {buildBoom} from '../src/live/classroom-boom.mjs'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
const raw=gunzipSync(readFileSync('docs/assets/world.bin')),n=raw.readUInt32LE(0)
const meta=JSON.parse(raw.subarray(4,4+n))
assert.match(meta.names[221],/蒙子桥/)
const data=new Int32Array(raw.buffer,raw.byteOffset+4+4*Math.ceil(n/4))
const ray=buildBoom(meta,data,[])
let nTest=0
for(const x of [-138.21,-137.6,-136.9,-136.11,-123.76,-123.32,-122.7,-121.71])
 for(const z of [1.53,1.85,2.05])for(const dy of [-1,1]){
  const gap=ray(x,65.702,z,0,dy,0,4)
  assert.ok(gap>2.38&&gap<2.74,[x,z,dy,gap])
  nTest++
 }
for(const y of [65.702,66,65.1]){
 assert.ok(ray(-140,y,1.88,1,0,0,20)>19)
 assert.ok(ray(-121,y,1.88,-1,0,0,19)>18)
}
console.log('✓ Both pairs of gate leaves stop the camera, center of bridge stays clear',nTest)
