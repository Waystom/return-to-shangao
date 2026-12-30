// Keep the exact geometry in the source archive. Only the near crown
// variants are optional for entry. Trunks, collision footprints, medium
// and distant variants and every building are available before moving.
import {readFileSync,writeFileSync} from 'node:fs'
import {gunzipSync,crc32} from 'node:zlib'
import assert from 'node:assert/strict'
import {packCorners} from './compress-corners.mjs'
import {openWorld} from '../src/blocks.mjs'

const dir='docs/assets/',file=readFileSync(dir+'world.bin'),src=gunzipSync(file)
const length=src.readUInt32LE(0),offset=(length+7)&~3
const meta=JSON.parse(src.subarray(4,4+length))
const main=[],leaves=[]
let pos=offset,plantRegion=false
for(const block of meta.blocks){
 const [count,plant,,index,layer]=block
 const crown=plant&&layer!=='kit'
 if(crown)plantRegion=true
 if(plantRegion)assert.ok(crown,'Tree LODs must follow every non-plant mesh')
 const stream=crown&&plant.endsWith('|2')?leaves:main
 stream.push([block,src.subarray(pos,pos+=40*count)])
}
assert.equal(src.length,pos)
for(const [[,name]]of leaves)assert.ok(main.some(([[,p]])=>p===name.slice(0,-1)+'0'))
assert.equal(leaves.length,Object.keys(meta.plants).length)

async function write(name,parts,head){
 const template=Buffer.from(JSON.stringify({...head,blocks:parts.map(([b])=>b)}))
 const header=Buffer.alloc((template.length+7)&~3)
 header.writeUInt32LE(template.length)
 template.copy(header,4)
 const data=Buffer.concat([header,...parts.map(p=>p[1])])
 const signature=Buffer.alloc(8)
 signature.writeUInt32LE(crc32(data),0);signature.writeUInt32LE(data.length,4)
 const {compressed,boundaries}=packCorners(data,signature)
 const feed=await openWorld(compressed,boundaries)
 assert.deepEqual(Buffer.from(feed.signature),signature)
 // Compare with the unsplit Blender source, not the previous release.
 assert.equal(parts.length,feed.meta.blocks.length)
 for(let i=0;i<parts.length;i++){
  const [[n],bytes]=parts[i]
  assert.deepEqual(feed.meta.blocks[i],parts[i][0])
  const block=feed.block(n)
  assert.ok(bytes.equals(Buffer.from(block.buffer,block.byteOffset,block.byteLength)),name+' block '+i)
 }
 feed.finish()
 if(name==='world125.bin'){
  for(const k of Object.keys(meta))if(k!=='blocks'){
   assert.ok(JSON.stringify(feed.meta[k])===JSON.stringify(meta[k]),'Scene field '+k+' changed')
  }
 }
 writeFileSync(dir+name,compressed)
 console.log('Checked',name,parts.length,'meshes',compressed.length,'bytes')
 return {boundaries,signature}
}
const base=await write('world125.bin',main,{...meta,originContact:[...file.subarray(-8)]})
const growth=await write('leaves125.bin',leaves,{mats:{length:meta.mats.length},source:[...base.signature]})
export const split={boundaries:base.boundaries,leaves:growth.boundaries,signature:base.signature,blocks:main.map(p=>p[0]),source:file.subarray(-8)}
