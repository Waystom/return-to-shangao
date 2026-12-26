import geometry from '../tools/block-input.cjs'
// Recover all collision masks independently of a running browser.
import {flatNormals} from '../src/blocks.mjs'
import {BufferGeometry,BufferAttribute} from 'three'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {standColors,obsoleteDormBedding} from '../src/vendor/district117.mjs'
const base=new URL('../',import.meta.url)
const src=readFileSync(new URL('src/main.js',base),'utf8')
const world=gunzipSync(readFileSync(new URL('docs/assets/world.bin',base)))
const section=geometry(src)
let triangles=0
function normalCheck(pos){
 const g=new BufferGeometry().setAttribute('position',new BufferAttribute(pos,3))
 g.computeVertexNormals()
 const compact=flatNormals(pos),norm=g.attributes.normal.array
 assert.equal(compact.length,norm.length)
 for(let i=0;i<norm.length;i++){
  if(compact[i]!==Math.round(norm[i]*127))throw Error('Lighting change in triangle '+(triangles+Math.floor(i/9)))
 }
 triangles+=pos.length/9
 g.dispose()
}
const masks=new Function('normalCheck','bytes','standColors','obsoleteDormBedding',
 'const pi=Math.PI,{cos,sin,abs,hypot}=Math,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));'+src.slice(src.indexOf('const locs='),src.indexOf('const lights='))+
 section+'\n normalCheck(pos)\n }\n fixedFurniture(meta);for(const [name,rows] of Object.entries(meta.plants))for(const m of rows){if(!/黄杨|女贞|红叶/.test(name)){line(m[3]-.16,m[7],m[3]+.16,m[7]);line(m[3],m[7]-.16,m[3],m[7]+.16)}}\n return [grid,...topfloor]'
)(normalCheck,world.buffer.slice(world.byteOffset,world.byteOffset+world.byteLength),standColors,obsoleteDormBedding)
const sizes=[4000*5100,...Array(4).fill(3200*4000),...Array(4).fill(144*144)]
const total=sizes.reduce((a,n)=>a+n,0),actual=masks.reduce((a,m)=>a+m.byteLength,0)
const hash=createHash('sha256')
for(const [i,mask] of masks.entries()){
 const n=sizes[i]
 if(mask.length===n){hash.update(mask);continue}
 assert.equal(mask.length,Math.ceil(n/8))
 const unpacked=new Uint8Array(n)
 for(let j=0;j<n;j++)unpacked[j]=mask[j>>>3]>>>(j&7)&1
 hash.update(unpacked)
}
const digest=hash.digest('hex')
console.log(JSON.stringify({total,actual,digest,triangles}))

assert.equal(actual,total/8)
assert.equal(digest,'32a9a6bf972a4809933cdc2972b893b5baea736e09da85700923d1fe3f209e99','Grid must match the 122 raster byte for byte')
