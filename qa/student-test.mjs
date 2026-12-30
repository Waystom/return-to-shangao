// Pure Node. Exercise every style, all actions / props, orientation, LOD and
// cleanup without using a WebGL context or starting the campus server.
import assert from 'node:assert/strict'
import {T} from '../src/vendor/district117.mjs'
import {createStudent,options,parseLook} from '../src/live/student.mjs'
const v=new T.Vector3()
assert.ok(options.length<=16)
for(const o of options){
 assert.match(o.key,/^[a-z]{1,16}$/)
 assert.ok(o.choices.length<=24)
 assert.equal(parseLook({[o.key]:o.choices.length})[o.key],0)
 assert.equal(parseLook({[o.key]:-1})[o.key],0)
}
function skins(p){
 const out=[]
 p.group.traverse(o=>{if(o.isSkinnedMesh)out.push(o)})
 return out
}
let count=0,poses=0,maxNear=0,maxFar=0
const limits={floor:[99,-99],seat:[99,-99],desk:[99,-99],top:[99,-99]}
function sample(key,n){
 limits[key][0]=Math.min(limits[key][0],n)
 limits[key][1]=Math.max(limits[key][1],n)
}
for(let i=0;i<36;i++){
 const look=Object.fromEntries(options.map(o=>[o.key,i%o.choices.length]))
 look.shape=i%4
 look.uniform=Math.floor(i/4)%6
 look.stature=Math.floor(i/4)%7
 const p=createStudent(look);count++
 const [near,far]=skins(p)
 assert.equal(near.skeleton,far.skeleton)
 maxNear=Math.max(maxNear,near.geometry.index.count/3)
 maxFar=Math.max(maxFar,far.geometry.index.count/3)
 for(const {geometry:g,skeleton} of [near,far]){
  for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
  assert.ok(g.index.array.every(k=>k<g.attributes.position.count))
  assert.ok(g.attributes.skinIndex.array.every(k=>k<skeleton.bones.length))
  const w=g.attributes.skinWeight
  for(let k=0;k<w.count;k++)assert.ok(Math.abs(w.getX(k)+w.getY(k)-1)<1e-5)
 }
 for(const action of ['idle','sit','crouch','run','walk','jump','wave']){
  const held=['','tea','water','book','bread'][i%5]
  for(let j=0;j<26;j++)p.animate({t:i*.13+j/24,action,pitch:action==='sit'?0:.31,held},1/24)
  p.group.updateMatrixWorld(true);poses++
  for(const b of near.skeleton.bones)assert.ok(b.matrixWorld.elements.every(Number.isFinite))
  if(action!=='sit'&&action!=='idle')continue
  let bottom=Infinity,top=-Infinity,seat=Infinity,desk=Infinity
  const {position:g,skinIndex:si}=near.geometry.attributes
  for(let k=0;k<g.count;k++){
   near.getVertexPosition(k,v).applyMatrix4(near.matrixWorld)
   const y=g.getY(k),x=g.getX(k)
   bottom=Math.min(v.y,bottom);top=Math.max(v.y,top)
   if(Math.abs(v.z)<.123&&y>650&&y<934&&Math.abs(x)<120)seat=Math.min(v.y,seat)
   if(y>640&&y<1100&&v.z<-.23&&/臂|手|指/.test(near.skeleton.bones[si.getX(k)].name))desk=Math.min(v.y,desk)
  }
  assert.ok(Math.abs(bottom)<.005);sample('floor',bottom)
  if(action==='idle'){
   assert.ok(Math.abs(top-p.height)<.045);sample('top',top-p.height)
  }else{
   assert.ok(Math.abs(seat-.442)<.023);sample('seat',seat)
   assert.ok(desk>.762);sample('desk',desk)
  }
 }
 p.dispose()
}
const a=createStudent(),b=createStudent()
const first=skins(a)[0],second=skins(b)[0]
assert.equal(first.geometry,second.geometry)
assert.notEqual(first.skeleton,second.skeleton)
let disposals=0
first.geometry.addEventListener('dispose',()=>disposals++)
a.dispose();a.dispose();assert.equal(disposals,0)
b.dispose();assert.equal(disposals,1)
console.log('PASS students',{count,poses,maxNear,maxFar,limits})
