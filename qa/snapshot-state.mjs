// Exercise both a first-use snapshot and a hidden first-person sun caster, then
// switch back to third person. Only a texture placeholder needs the DOM.
import assert from 'node:assert/strict'
import {T} from '../src/vendor/district117.mjs'
import {stationView} from '../src/live/station-view.mjs'
globalThis.window={innerWidth:1200}
globalThis.document={createElement:()=>({
 getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})
})}
const {createActors}=await import('../src/live/actors.mjs')
function countProps(model){
 let count=0
 model.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh)count++})
 return count
}
for(const firstPerson of [false,true])for(const gesture of [2,3,1,0]){
 const scene=new T.Scene()
 const cam=new T.PerspectiveCamera(49,16/9,.053,780)
 const pose={x:12,y:104,z:.12,pitch:0,yaw:0,zone:'campus',u:0,action:'idle'}
 const me={id:'local',look:{},held:'',pose}
 const s={id:me.id,me,players:new Map([[me.id,me]]),blocked:()=>false,stories:new Map(),drops:new Map()}
 const actors=createActors(scene,cam,s)
 if(firstPerson){
  actors.step(.08,pose,false,false,false)
  const body=scene.getObjectByName('同学')
  assert.ok(body&&!body.visible,'the shadow caster must be hidden in first person')
  assert.equal(scene.userData.waterBodies,'','no invisible subject in cached reflection')
 }else assert.ok(!scene.getObjectByName('同学'))
 const portrait=stationView(cam,pose,s,null,[{...pose,id:me.id,gesture}])
 assert.ok(portrait)
 actors.step(.08,pose,true,false,false,portrait)
 const model=scene.getObjectByName('同学')
 assert.ok(model?.visible,'the invited student is missing from the snapshot')
 assert.equal(countProps(model),+(gesture>=2))
 assert.equal(me.held,'')
 actors.step(.08,pose,true,false,true)
 assert.equal(countProps(model),0,'camera prop survived the shutter')
 const hips=model.getObjectByName('腰')
 const start=hips.position.y
 actors.step(.08,pose,true,false,true)
 assert.notEqual(hips.position.y,start,'snapshot time froze the walking model')
 me.held='water'
 actors.step(.08,pose,true,false,true)
 assert.equal(countProps(model),1,'regular held item is missing')
 actors.step(.08,pose,false,false,true)
 assert.equal(model.visible,false,'self model leaked into first person after photo')
}
console.log('✓ First-person arrival, four shutter gestures, return to regular pose, animation and held item')
