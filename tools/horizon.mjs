// Offline connectivity, not a mesh simplifier. A group can be omitted at a
// distance only as a whole. Any shared millimetre vertex joins two triangles,
// including across material, hard normal and printed UV seams. The export
// keeps the original order. Changing the world invalidates all run lengths.
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import {fileURLToPath} from 'node:url'
const path='src/horizon.json'
const mm=[103,258]
const version=2
await simplify.ready
function distantWood(table,n,mat){
 const points=new Float32Array(9*n),wood=[]
 for(let i=0;i<n;i++){
  for(let j=0;j<9;j++)points[9*i+j]=table[10*i+j]/1000
  if(mat[table[10*i+9]][3]!==8)wood.push(3*i,3*i+1,3*i+2)
 }
 if(wood.length<720)return
 const matches=simplify.generatePositionRemap(points,3),source=Uint32Array.from(wood,v=>matches[v])
 const [kept,error]=simplify.simplify(source,points,3,96,.032,['ErrorAbsolute','Permissive','PreserveFolds'])
 const allowed=new Set(wood)
 assert.ok(error<=.03201&&kept.length>=96&&kept.every(id=>allowed.has(id)&&id<65535))
 const bytes=Buffer.alloc(2*kept.length)
 for(let i=0;i<kept.length;i++)bytes.writeUInt16LE(kept[i],i*2)
 return [n,wood.length,bytes.toString('base64')]
}
function parts(data,n){
 const links=new Uint32Array(n),pool=new Map()
 const parent=i=>{
  while(links[i]!==i){links[i]=links[links[i]];i=links[i]}
  return i
 }
 for(let i=0;i<n;i++){
  links[i]=i
  for(let j=10*i;j<10*i+9;j+=3){
   const key=data[j]+','+data[j+1]+','+data[j+2]
   const l=pool.get(key)
   if(l===undefined)pool.set(key,i)
   else{
    const a=parent(i),b=parent(l)
    links[Math.max(a,b)]=Math.min(a,b)
   }
  }
 }
 const lo=new Int32Array(3*n).fill(0x7fffffff),hi=new Int32Array(3*n).fill(-0x7fffffff)
 for(let i=0;i<n;i++){
  const base=3*(links[i]=parent(i))
  for(let j=0;j<9;j++){
   const k=base+j%3,v=data[10*i+j]
   if(v<lo[k])lo[k]=v
   if(v>hi[k])hi[k]=v
  }
 }
 const tier=new Uint8Array(n)
 for(let i=0;i<n;i++){
  if(links[i]!==i){tier[i]=tier[links[i]];continue}
  const j=3*i,x=hi[j]-lo[j],y=hi[j+1]-lo[j+1],z=hi[j+2]-lo[j+2]
  const a=Math.max(x,y,z),b=x+y+z-a-Math.min(x,y,z)
  const reach=Math.max(b,a/7)
  tier[i]=reach<=mm[0]?1:reach<=mm[1]?2:0
 }
 const packed=[]
 const counts=[0,0,0]
 for(let i=0;i<n;){
  let j=i+1
  while(j<n&&tier[j]===tier[i])j++
  counts[tier[i]]+=j-i
  let word=(j-i)*4+tier[i]
  while(word>=128){packed.push((word&127)|128);word>>>=7}
  packed.push(word)
  i=j
 }
 if(counts[0]>n*.82||counts[1]+counts[2]<144)return
 return [n,counts[1],counts[2],Buffer.from(packed).toString('base64')]
}

export function horizon(world,rebuild=false){
 // The artist export and the reconstructed copy may use different gzip
 // settings. Only a change in decoded geometry should invalidate the cache.
 const raw=gunzipSync(world)
 const hash=createHash('sha256').update(raw).digest('hex').slice(0,16)
 const old=existsSync(path)?JSON.parse(readFileSync(path)):null
 if(!rebuild&&old?.hash===hash&&old.version===version&&String(old.mm)===String(mm))return old
 const n=raw.readUInt32LE(),off=(n+7)&~3
 const table=new Int32Array(raw.buffer,raw.byteOffset+off,(raw.length-off)/4)
 const meta=JSON.parse(raw.subarray(4,4+n))
 const levels={},twigs={}
 let start=0
 for(const [count,key,,id,layer] of meta.blocks){
  if(key&&key.endsWith('|1')&&count<21845){
   const wood=distantWood(table.subarray(start*10,(start+count)*10),count,meta.mats)
   if(wood)twigs[key.slice(0,-2)]=wood
  }
  if(id>=49&&!layer&&!key&&count>=280){
   const result=parts(table.subarray(start*10,(start+count)*10),count)
   if(result){assert.ok(!levels[id]);levels[id]=result}
  }
  start+=count
 }
 assert.equal(10*start,table.length)
 const out={hash,mm,version,levels,twigs}
 if(rebuild==='verify')assert.deepEqual(out,old,'Rebuild camera levels with node tools/horizon.mjs')
 else writeFileSync(path,JSON.stringify(out)+'\n')
 console.log('Distant detail,',Object.keys(levels).length,'batches,',JSON.stringify(out).length,'bytes')
 return out
}
if(process.argv[1]===fileURLToPath(import.meta.url))horizon(readFileSync('docs/assets/world.bin'),process.argv.includes('--verify')?'verify':true)
