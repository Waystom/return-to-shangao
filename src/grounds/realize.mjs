import {angleAt} from './clock-tower.mjs'
import {installNets} from '../live/swish.mjs'
import {T} from '../vendor/district117.mjs'
import {campusBounds,campusIndex} from '../campus-index.mjs'
import {flatNormals} from '../blocks.mjs'
import {breathe} from '../launch.mjs'
import {identity,transform} from './form.mjs'
import {grounds} from './site.mjs'

const buffer=(array,n,scaled=false)=>new T.BufferAttribute(array,n,scaled)
function meshData(p,colors,compact){
 const geometry=new T.BufferGeometry(),n=p.faces.length
 const positions=new Float32Array(n*9),rgb=new Uint8Array(n*9),slot=new Uint8Array(n*3)
 for(let i=0,u=0,j=0;i<n;i++){
  const face=p.faces[i],k=colors[face[3]]
  for(let m=0;m<3;m++){
   const [x,y,z]=p.points[face[m]]
   positions[u]=x;positions[u+1]=z;positions[u+2]=-y
   if(p.tint){
    const v=p.tint[face[m]]??1
    rgb[u]=Math.min(255,k[0]*v+.5);rgb[u+1]=Math.min(255,k[1]*v+.5);rgb[u+2]=Math.min(255,k[2]*v+.5)
   }else{rgb[u]=k[0];rgb[u+1]=k[1];rgb[u+2]=k[2]}
   slot[j++]=k[3];u+=3
  }
 }
 geometry.setAttribute('position',buffer(positions,3))
 geometry.setAttribute('color',buffer(rgb,3,true))
 geometry.setAttribute('kind',buffer(slot,1))
 geometry.setAttribute('normal',buffer(flatNormals(positions),3,true))
 compact(geometry)
 campusBounds(T,geometry)
 return geometry
}
const srgb=hex=>[0,2,4].map(i=>Math.round(255*(parseInt(hex.slice(i,i+2),16)/255)**2.2))
export const colorsFor=colors=>Object.fromEntries(Object.entries(colors).map(([id,[,hex,kind]])=>[id,[...srgb(hex),kind]]))
function matrix([x,y,z,a,sx,sy,sz]){
 const out=new T.Matrix4().makeRotationY(a)
 out.scale(new T.Vector3(sx,sz,sy))
 out.setPosition(x,z,-y)
 return out
}
// A placed model can also be carried, used on a table or held by a friend.
// The exported static model and dynamic arrangement use the same furniture.
export function makePiece(part,colors,material,compact=campusIndex(T)){
 const {options,copies}=part
 const g=meshData(part,colors,compact)
 const m=copies.length>1?new T.InstancedMesh(g,material,copies.length):new T.Mesh(g,material)
 if(copies.length>1){
  for(let i=0;i<copies.length;i++)m.setMatrixAt(i,matrix(copies[i]))
  m.instanceMatrix.needsUpdate=true
  m.computeBoundingBox();m.computeBoundingSphere()
 }else if(copies.length===1)m.applyMatrix4(matrix(copies[0]))
 m.name=part.name
 m.castShadow=options.shadow!==false;m.receiveShadow=true
 m.updateMatrix()
 if(!options.moving)m.matrixAutoUpdate=false
 return m
}
function touch(part,watch){
 const rows=part.copies.length?part.copies:[identity()]
 for(const matrix of rows){
  const vertices=part.points.map(p=>transform(p,matrix).map(x=>Math.round(x*1000)))
  const raw=new Int32Array(10*part.faces.length)
  let pos=0
  for(const [a,b,c] of part.faces){
   for(const j of [a,b,c]){
    const v=vertices[j]
    raw[pos++]=v[0];raw[pos++]=v[1];raw[pos++]=v[2]
   }
   pos++
  }
  watch.block([part.faces.length,'',true,-2,''],raw)
 }
}
export async function addSchool(scene,material,cameraData){
 const plan=grounds(),colors=colorsFor(plan.colors),compact=campusIndex(T)
 const hands=[],dials=[],boats=[],distances=[],meshes=new Map(),nets=installNets(scene)
 const root=new T.Group()
 root.name='善高 125 · 放学别走'
 let begin=performance.now()
 for(const p of plan.parts){
  if(!p.faces.length)continue
  if(p.options.nets){
   const g=meshData(p,colors,compact)
   for(const [i,id] of p.options.nets.entries()){
    const o=new T.Mesh(g,material)
    o.applyMatrix4(matrix(p.copies[i]))
    o.name=p.name+' · '+id
    o.castShadow=false;o.receiveShadow=true;o.matrixAutoUpdate=false
    root.add(o);nets.add(id,o);meshes.set(o.name,o)
    distances.push({o,bound:g.boundingBox.clone().applyMatrix4(o.matrix),far:p.options.range,small:p.options.low})
   }
   continue
  }
  const o=makePiece(p,colors,material,compact)
  meshes.set(p.name,o)
  if(p.options.afloat)boats.push([o,o.position.y,p.copies[0][3]])
  if(p.options.spindle){
   dials.push([o,p.options.spindle,p.copies.map(matrix)])
   // Enclose the full sweep even from above the pitched roofs.
   o.boundingSphere.radius+=1.16
  }
  if(p.options.hand)hands.push([o,p.options.hand])
  root.add(o)
  if(p.options.camera)touch(p,cameraData)
  if(p.options.range){
   const bound=o.isInstancedMesh?o.boundingBox:o.geometry.boundingBox.clone().applyMatrix4(o.matrix)
   distances.push({o,bound,far:p.options.range,season:p.options.season,small:p.options.low??p.options.range*.83})
  }
  if(performance.now()-begin>14){await breathe();begin=performance.now()}
 }
 scene.add(root)
 let x=Infinity,y=Infinity,z=Infinity,last,lastSeason
 const turn=new T.Matrix4(),place=new T.Matrix4()
 let second=-1,beat=-1
 function update(cam,light,now,waterTime=0,skyMode){
  const p=cam.position
  if(p.x< -60&&p.z> -125&&p.z<5){
   const t=waterTime
   for(const [o,level,yaw] of boats){
    o.position.y=level+.012*Math.sin(t*1.87)+.005*Math.sin(t*2.503)
    o.rotation.set(.007*Math.sin(t*1.081),yaw,.021*Math.sin(t*1.677),'YXZ')
   }
  }
  if(Math.abs(p.x)<247&&Math.abs(p.z)<250){
   const ms=now??Date.now(),t=Math.floor(ms/1000)
   if(beat!==t){
    beat=t
    for(const [o,h,mount] of dials){
     turn.makeRotationZ(-angleAt(ms,h))
     for(let j=0;j<mount.length;j++)o.setMatrixAt(j,place.multiplyMatrices(mount[j],turn))
     o.instanceMatrix.needsUpdate=true
    }
   }
  }
  if(p.x< -151&&p.z< -139&&p.y>5){
   const t=Math.floor((now??Date.now())/1000)+28800
   if(second!==t){
    second=t
    for(const [o,h] of hands)o.rotation.x=-Math.PI*2*(t%h)/h
   }
  }
  if(lastSeason===skyMode&&last===light&&Math.abs(x-p.x)+Math.abs(y-p.y)+Math.abs(z-p.z)<.95)return
  x=p.x;y=p.y;z=p.z;last=light;lastSeason=skyMode
  for(const {o,bound,far,small,season} of distances){
   if(season&&season!==skyMode){o.visible=false;continue}
   const radius=light?small:far
   o.visible=bound.distanceToPoint(p)<radius+(o.visible?2.6:0)
  }
 }
 return {root,meshes,update,barriers:plan.barriers}
}
