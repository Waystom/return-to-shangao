// dev build, real scene. Catch errors the permissive GPU in Chrome may hide.
import assert from 'node:assert/strict'
import {run} from './basic.mjs'

await run(async p=>{
 await p.click('#start');await p.play()
 const result=await p.evaluate(()=>{
  const q=globalThis.__qa
  if(!q)throw Error('Run npm run dev before this test')
  const street=q.getStreet(),s=q.scene(),gl=q.renderer().getContext()
  const campus=new Set(s.children.map(m=>m.geometry?.attributes.wallSide).filter(Boolean))
  const groups=[],bad=[],shared=[]
  q.recording=true;q.freezeActors=true
  q.live.motion.weather.choose(0)
  street.traverse(m=>{
   const attrs=m.geometry?.attributes,side=attrs?.wallSide
   if(!m.isInstancedMesh||!side)return
   groups.push({n:m.instanceMatrix.count,clearances:side.count})
   if(campus.has(side)||side.array.some(n=>n!==0)||!m.customDepthMaterial)shared.push(m.id)
  })
  for(const [x,y] of [[0,-99],[-112,57],[-178,63],[-45,-105],[0,-99]]){
   q.pos(x,y,-1.46,.06)
   q.draw()
   const e=gl.getError()
   if(e)bad.push(['WebGL',x,y,e])
   s.traverse(m=>{
    if(!m.isInstancedMesh)return
    for(const a of [...Object.values(m.geometry.attributes),m.instanceMatrix,m.instanceColor]){
     if(a?.isInstancedBufferAttribute&&m.count>a.count*a.meshPerAttribute)bad.push([m.name,m.count,a.count])
    }
   })
  }
  q.pos(-23,-98,-1.68,.04)
  q.draw()
  return {groups,shared,bad,campus:campus.size}
 })
 await p.shot('avenueTrees')
 assert.ok(result.campus>1&&result.groups.length>1)
 assert.deepEqual(result.shared,[])
 assert.deepEqual(result.bad,[])
 assert.ok(result.groups.every(g=>g.n===g.clearances))
 console.log('✓ Street trees and hedges have dedicated attributes and leaf shadows',JSON.stringify(result))
})
