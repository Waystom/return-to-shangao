// node qa/court-cameras.mjs. No WebGL or browser needed. --flip=c14,c16,...
// optionally tests a sideline camera on the opposite side, at equal distance.
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {T} from '../src/vendor/district117.mjs'
import {basketRender} from '../src/live/basket-render.mjs'
import {courts} from '../shared/courts.mjs'

const {abs,min,max,floor}=Math
const flip=new Set((process.argv.find(a=>a.startsWith('--flip='))?.slice(7)||'').split(','))
const area=(...v)=>new T.Box3(new T.Vector3(...v.slice(0,3)),new T.Vector3(...v.slice(3)))
const regions=[area(-108,110,1.28,-33,168,3.55),area(34,220,1.28,90,309,3.55),
 area(-226,166,9.42,-156,226,11.75)]
const world=gunzipSync(readFileSync(new URL('../docs/assets/world.bin',import.meta.url)))
const len=world.readUInt32LE(0),meta=JSON.parse(world.subarray(4,len+4))
const faces=new Int32Array(world.buffer,world.byteOffset+4+Math.ceil(len/4)*4)

// Broad phase only. Keep the original (unquantized) mesh faces, including
// fine wire fence, glazing, furniture and high detail canopies, double sided.
const cells=new Map()
let triangles=0
const key=(i,j)=>i*512+j
function index(a,b,c,label){
 const x0=floor(min(a.x,b.x,c.x)*.5),x1=floor(max(a.x,b.x,c.x)*.5)
 const y0=floor(min(a.y,b.y,c.y)*.5),y1=floor(max(a.y,b.y,c.y)*.5)
 const tri={a:a.clone(),b:b.clone(),c:c.clone(),label,seen:0}
 triangles++
 for(let i=x0;i<=x1;i++)for(let j=y0;j<=y1;j++){
  const k=key(i,j)
  if(!cells.has(k))cells.set(k,[])
  cells.get(k).push(tri)
 }
}
let offset=0
const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),box=new T.Box3()
for(const [count,name,,id,layer] of meta.blocks){
 const start=offset
 offset+=count*10
 if(layer==='pond')continue
 const kit=name.startsWith('@'),tree=name&&!kit
 if(tree&&!name.endsWith('|2'))continue
 const label=kit?name.slice(1):tree?name.slice(0,-2):meta.names[id]||'block '+id
 const rows=kit?meta.kits[label].rows:tree?meta.plants[label]:[null]
 const bounds=new T.Box3()
 for(let q=start;q<offset;q+=10)for(let i=q;i<q+9;i+=3)bounds.expandByPoint(a.fromArray(faces,i))
 for(const r of rows){
  const m=new T.Matrix4()
  if(r)m.set(...r.slice(0,12),0,0,0,1)
  m.scale(new T.Vector3(.001,.001,.001))
  box.copy(bounds).applyMatrix4(m)
  const relevant=regions.filter(zone=>zone.intersectsBox(box))
  if(!relevant.length)continue
  for(let q=start;q<offset;q+=10){
   a.fromArray(faces,q).applyMatrix4(m)
   b.fromArray(faces,q+3).applyMatrix4(m)
   c.fromArray(faces,q+6).applyMatrix4(m)
   box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
   for(const zone of relevant)if(zone.intersectsBox(box)){index(a,b,c,label);break}
  }
 }
}

let traceId=0
const ray=new T.Ray(),hit=new T.Vector3()
function obstruction(cam,to,margin){
 traceId++
 const distance=cam.distanceTo(to)
 ray.origin.copy(cam);ray.direction.subVectors(to,cam).normalize()
 let closest=distance-margin,object=''
 for(let i=floor(min(cam.x,to.x)*.5);i<=floor(max(cam.x,to.x)*.5);i++){
  for(let j=floor(min(cam.y,to.y)*.5);j<=floor(max(cam.y,to.y)*.5);j++){
   const entries=cells.get(key(i,j))
   if(!entries)continue
   for(const tri of entries){
    if(tri.seen===traceId)continue
    tri.seen=traceId
    if(!ray.intersectTriangle(tri.a,tri.b,tri.c,false,hit))continue
    const depth=cam.distanceTo(hit)
    if(depth>.05&&depth<closest){closest=depth;object=tri.label}
   }
  }
 }
 return object?{object,depth:closest}:null
}
function look(cam,target,margin){
 const sideways=new T.Vector3().subVectors(cam,target)
 sideways.z=0;sideways.normalize()
 const result=[]
 // Sample the pupil-to-target centreline, then a head-sized disc to distinguish
 // isolated hits on wires from a full wall. Ignore only the target hoop itself.
 for(const [dx,dz] of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[-.7,.7],[.7,-.7],[-.7,-.7]]){
  const point=target.clone().add(new T.Vector3(-sideways.y*dx,sideways.x*dx,dz).multiplyScalar(.127))
  const object=obstruction(cam,point,margin)
  if(object)result.push(object)
 }
 return result
}

const s={id:'tester',blocked:()=>false,players:new Map(),courts:new Map()}
const render=basketRender(new T.Scene(),s,{})
let views=0,blocked=0,missed=0
const report=[]
for(const court of courts)for(const [i,spot] of court.spots.entries()){
 for(const [screen,aspect] of [['desktop',16/9],['mobile',390/844]]){
  for(const shooting of [true,false]){
   const cam=new T.PerspectiveCamera(54,aspect,.05,1400)
   const game={id:court.id,i,ids:['tester','other'],kind:'game',turn:shooting?0:1}
   s.courts.clear()
   s.courts.set(court.id,game)
   s.players.set('tester',{id:'tester',pose:shooting?spot:court.wait})
   s.players.set('other',{id:'other',pose:shooting?court.wait:spot})
   const poses=render.step(spot,cam,court.id,0,null)
   if(!shooting&&screen==='mobile')assert.ok(poses.get('tester')?.hidden)
   assert.ok(poses.get(game.ids[game.turn])?.hoop)
   if(!shooting&&screen==='mobile'&&flip.has(court.id)){
    const side=new T.Vector3(court.dy,0,court.dx)
    const along=new T.Vector3(court.dx,0,-court.dy)
    const base=new T.Vector3(court.x,court.floor,-court.y)
    cam.position.addScaledVector(side,-2*cam.position.clone().sub(base).dot(side))
    cam.lookAt(base.addScaledVector(along,3.1).add(new T.Vector3(0,1.9,0)))
   }
   cam.updateMatrixWorld()
   views++
   const from=new T.Vector3(cam.position.x,-cam.position.z,cam.position.y)
   const diagnostics={}
   for(const [label,point,margin] of [
    ['rim',new T.Vector3(court.x,court.y,court.z),.39],
    ['head',new T.Vector3(spot.x,spot.y,spot.z+1.59),.035]
   ]){
    const hits=look(from,point,margin)
    const ndc=new T.Vector3(point.x,point.z,-point.y).project(cam)
    if(max(abs(ndc.x),abs(ndc.y),abs(ndc.z))>1){
     diagnostics[label+'NDC']=[ndc.x.toFixed(2),ndc.y.toFixed(2)].join(',')
     missed++
    }
    if(hits.length){
     diagnostics[label]=hits.length+'/9 '+hits[0].object+' '+hits[0].depth.toFixed(2)+'m'
     if(hits.length>=5)blocked++
    }
   }
   if(Object.keys(diagnostics).length)report.push({id:court.id,i:i+1,screen,view:shooting?'throw':'side',...diagnostics})
  }
 }
}
console.log({triangles,views,segments:traceId,blocked,missed})
if(report.length)console.table(report)
assert.equal(views,23*3*2*2)
assert.equal(blocked+missed,0,'wall or framing failure')
