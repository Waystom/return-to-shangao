import geometry from '../tools/block-input.cjs'
// Exercise the same collision grid as the browser and verify the shipped kit instances.
import {roomStart,roomOf} from '../shared/rooms.mjs'
import * as T from 'three'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {createClassroom} from '../src/live/classroom.mjs'
import {classrooms,roomAt,fixtures,byId} from '../shared/fixtures.mjs'
import {standColors,obsoleteDormBedding} from '../src/vendor/district117.mjs'

const world = gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)))
const src = readFileSync(new URL('../src/main.js',import.meta.url),'utf8')
const simulation = `
const pi=Math.PI, {sin,cos,abs,hypot}=Math, clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
`+src.slice(src.indexOf("const locs="),src.indexOf("const lights="))+ `
let bytes=buf.buffer.slice(buf.byteOffset,buf.byteOffset+buf.byteLength);
`+geometry(src)+ `
 }
 const firstCount=meta.bodies.length
 const staticKits = JSON.parse(JSON.stringify(meta.kits))
 scene=new T.Scene()
 worldmat=new T.MeshStandardMaterial()
 for (const label of Object.keys(meta.kits)) geos['@'+label]=new T.BoxGeometry()
 const start=performance.now()
 const stock = setup({T,scene,meta,geos,worldmat,data})
 console.log('Room and camera creation ms', Math.round(performance.now()-start))
 fixedFurniture(meta)
 const point=(x,y,u,p=x,q=y) => {px=p;py=q;up=u;return !stock.blocks(x,y,u)&&can(x,y,u)}
 return {stock,scene,worldmat,point,staticKits,meta,firstCount}
`
const {stock,scene,worldmat,point,staticKits,meta,firstCount}=new Function(
  'buf','T','setup','standColors','obsoleteDormBedding',simulation
)(world,T,createClassroom,standColors,obsoleteDormBedding)
assert.equal(firstCount-meta.bodies.length,104)
assert.equal(byId.size,2704)
assert.equal(classrooms.length,52)
const boards=Object.keys(staticKits).filter(k=>k.startsWith('教室 · 讲台侧黑板')).flatMap(k=>staticKits[k].rows)
const problems=[]
for(const r of classrooms){
 const taken=[]
 const ref=boards.filter(m=>Math.hypot(m[3]-(r.east-.16),m[7]-(r.north+r.south)*.5,m[11]-r.z)<.001)
 assert.equal(ref.length,1,'missing chalk screen for '+r.id)
 for(let n=0;n<21;n++){
  const a=roomStart(r.id,taken)
  if(roomOf(a)!==r.id||!point(a.x,a.y,a.u))problems.push([r.id,n,a.x,a.y])
  taken.push(a)
 }
}
console.log('Screen geometry matches',classrooms.length,'arrival points blocked',problems.length,problems.slice(0,8))
assert.ok(!problems.length)
const matrix = new T.Matrix4()
const lamps = meta.kits['教室 · 天花悬吊平板灯'].rows
const shader = {uniforms:{},fragmentShader:'vec2 irr=readLight(pWorld,N);'}
worldmat.onBeforeCompile(shader)
const dim = shader.uniforms.classLightCut.value
const counts = {fan:0,door:0}
for (const mesh of scene.children.filter(m=>m.name.startsWith('教学区 · '))) {
  const label=mesh.name.slice('教学区 · '.length)
  const kit=staticKits[label].rows
  const key=label.startsWith('棕色门扇')?'door':'fan'
  counts[key]+=mesh.count
  assert.equal(kit.length-meta.kits[label].rows.length,mesh.count)
  for (let i=0;i<mesh.count;i++) {
    mesh.getMatrixAt(i,matrix)
    const a=matrix.elements
    const k=kit.find(m=>Math.hypot(m[3]-a[12],m[7]+a[14],m[11]-a[13])<.001)
    assert(k)
    assert(Math.abs(a[0]-k[0])<.00001 && Math.abs(-a[2]-k[4])<.00001)
  }
}
assert.deepEqual(counts,{fan:208,door:104})
const exits=[]
for (const f of fixtures) {
  if(f.kind==='seat') {
    assert.equal(roomAt(f.x,f.y,f.u),f.room)
    assert.equal(roomAt(f.exitX,f.exitY,f.u),f.room)
    const x=f.exitX,y=f.exitY,u=f.u
    if (!point(x,y,u)) exits.push([f.id, x,y,[-.5,-.36,-.22,-.11,.11,.22,.36,.5].filter(d=>point(x,y+d,u))])
    const room=classrooms.find(r=>r.id===f.room)
    const target=f.row<=3?room.east-1.848:room.west+1.332
    for (let a=x;Math.abs(a-target)>.06;a+=.03*Math.sign(target-x)) {
      if (Math.abs(a-target)<.07) break
      if (!point(a,y,u)) {exits.push([f.id,a,y,'path']);break}
    }
  } else if (f.kind==='door') {
    for (let i=-10;i<=15;i++) assert(point(f.x,f.y+i/10,f.u), f.id+' blocked by open leaf')
    stock.set(f.id,true)
    for(let i=0;i<40;i++) stock.update(1/60,null,0)
    for (let i=-10;i<=10;i++) assert(!point(f.x+i*.056,f.y+.053,f.u),f.id+' hole through closed panel')
    stock.set(f.id,false)
    for(let i=0;i<40;i++) stock.update(1/60,null,0)
    assert(point(f.x,f.y,f.u), f.id+' still blocked')
    const trace=()=>stock.boom(f.x,f.y-1.2,f.z+1.51,0,1,0,2.13)
    assert(Math.abs(trace()-2.13)<.001, f.id+' open trace '+trace())
    stock.reset({[f.id]:true})
    assert(Math.abs(trace()-1.253)<.001,f.id+' closed trace')
    stock.reset({})
  } else if (f.kind==='light') {
    const r = classrooms.find(c=>c.id===f.room)
    const lights = lamps.filter(m=>roomAt(m[3],m[7],Math.floor(m[11]/3.8))===f.room)
    assert.equal(lights.length,9)
    stock.set(f.id,true)
    assert.equal(dim[r.index],1)
    assert.equal(dim.reduce((a,b)=>a+b),1)
    stock.set(f.id,false)
    assert.equal(dim[r.index],0)
  }
}
console.log('doors, seats, furniture, lighting verified',counts,'blocked exits',exits.length,exits.slice(0,7))
assert(!exits.length)
stock.reset({'3-1-2:front':true,'3-1-2:light':true,'3-1-2:fan':true})
assert(stock.blocks(-71.82,50.68,0))
assert(stock.update(1/60,null,0))
stock.reset({})
assert(!stock.blocks(-71.82,50.68,0))
assert(!stock.update(1/60,null,0))
console.log('Classroom snapshot and reset PASS')


// Check the 3D camera independently of the walker grid. A chair and a desktop must
// not shorten the camera at head height. Intermediate floors and outside walls must.
let walls=0, slabs=0, above=0, clear=0
for(const r of classrooms) {
  const x=r.west+4.26, y=(r.north+r.south)/2
  const a=stock.boom(r.west+1.5,y,r.z+1.47,-1,0,0,3.16)
  if(a<1.58&&a>1.1)walls++
  const low=stock.boom(x,y,r.z+1.36,0,0,-1,2.95)
  const high=stock.boom(x,y,r.z+1.36,0,0,1,3.2)
  if(low>1.29&&low<1.46)slabs++
  if(high<2.52&&high>1.46)above++
  if(stock.boom(r.west+5.8,y,r.z+1.4,-1,0,0,3.16)>=3.15)clear++
}
console.log('Camera walls/floors/ceilings/desk aisles',walls, slabs, above,clear)
assert.equal(walls,52)
assert.equal(slabs,52)
assert.equal(above,52)
assert.equal(clear,52)
const start=performance.now()
const chairs=fixtures.filter(f=>f.kind==='seat')
for(let j=0;j<6000;j++){
  const seat=chairs[j%chairs.length]
  const a=.28+.57*Math.sin(2.23*j),rot=j*1.78
  const d=stock.boom(seat.x,seat.y,seat.z+1.072,Math.cos(rot)*Math.cos(a),
    Math.sin(rot)*Math.cos(a),Math.sin(a),3.16)
  assert(d>=0 && d<=3.17)
}
console.log('per 3.16 m camera ray',((performance.now()-start)/6).toFixed(2),'μs')


if (process.env.PICK_NEARBY) {
 const test=(x,y,a)=>{
  const p=.18,dx=-Math.sin(a)*Math.cos(p),dy=-Math.cos(a)*Math.cos(p)
  return Math.min(...[-.09,0,.09].map(side=>stock.boom(x+side*dy,y-side*dx,1.52,dx,dy,Math.sin(p),3.34)))-.18
 }
 const room='3-1-2'
 const door=byId.get(room+':front')
 const candidates=[]
 for(let i=-22;i<=8;i++)for(let j=4;j<30;j++) {
   const x=door.x+i*.1,y=door.y+j*.1
   if(!point(x,y,0))continue
   const seats=fixtures.filter(f=>f.room===room&&f.kind==='seat'&&Math.hypot(x-f.x,y-f.y)<3.17).length
   const camera=test(x,y,-.95)
   if(camera<1.5||!seats)continue
   candidates.push([camera,x,y,seats])
 }
 console.log('near original camera',[-.95,-1.58,-1.94,-2.01,-2.15].map(a=>test(-71.89,51.78,a)))
 console.log('other spawns',candidates.sort((a,b)=>b[0]-a[0]).slice(0,5))
}

// A rock at the courtyard pool must stop an approaching lens. When the
// avatar faces away, or the lens travels above the rock, keep the full arm.
{
 const d=stock.garden(-1.75,-59.41,1.15,0,1,0,3.52)
 assert.ok(Math.abs(d-1.84)<.001,'courtyard stone at '+d)
 assert.equal(stock.garden(-1.75,-59.41,1.15,0,-1,0,3.52),3.52)
 assert.equal(stock.garden(-1.75,-59.41,4.95,0,1,0,3.52),3.52)
 assert.equal(stock.garden(-1.75,-59.41,1.15,0,1,0,1),1)
 assert.equal(stock.garden(-1.75,-57.19,1.15,0,1,0,3.52),.05)
 console.log('✓ Courtyard stones stop the approaching lens only')
}

// The stair windows are filled with thin frames, not contiguous triangles.
// The highest observatory landing is above the old seventh camera cell.
{
 let tested=0
 for(let level=0;level<5;level++)for(const y of [24,38])for(const x of [-57.61,-56.24,-55.77,-54.83,-53.69,-52.79])for(const dy of [-1,1]){
  const d=stock.boom(x,y-1.31*dy,1.79+level*3.8,0,dy,0,2.32)
  assert.ok(d>1.01&&d<1.365,[level,x,y,dy,d])
  tested++
 }
 const ray=stock.boom(-44.86,-27.876,31.92,-Math.sin(.782)*Math.cos(.286),-Math.cos(.782)*Math.cos(.286),Math.sin(.286),3.34)
 assert.ok(ray>2.18&&ray<2.4,'observatory window at '+ray)
 console.log('✓ Courtyard windows from both sides, 5 floors,',tested,'rays and high observatory')
}
