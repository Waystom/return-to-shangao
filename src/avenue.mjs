// Coordinates are the lamp faces and tree pits in the bundled street model.
// They are not new survey points. The travelling view and the distant campus
// view reuse one canopy atlas, one lamp lookup, and the same sun direction.
import {T,highStreet,highWidth,roadY,westRoadY,avenueAt,avenuePlots,gateLampX,quays,quayDirections,fitVegetationPatch} from './vendor/district117.mjs'
import {closestRoad} from '../shared/bike.mjs'
const {min,max,abs,hypot,sin,cos}=Math

export function avenueLights(){
 const list=[]
 const add=(x,y,z)=>list.push([x,y,z-.031,z<5?14:23.15,z<5?.56:.922,z<5?1.14:1.69,0,0])
 for(const at of gateLampX){
  const x=at+.49
  add(x,roadY(x)+15.29,6.673)
 }
 for(const dir of [1,-1]){
  for(let x=dir===1?-152:-148;x>(dir===1?-273:-399);x-=dir===1?29.3:34)add(x+.71*dir,westRoadY(x)+20.84*dir,8.09)
  for(let w=0;w<12;w+=2){
   const y=1004+w*25.3+(dir===1?9:0)
   add(highStreet(y)+dir*(highWidth(y)-.99),y,7.108)
  }
 }
 for(const [y,d,n] of avenuePlots)if(n%4===2)add(avenueAt(y,7.16*d)[0],y,7.34)
 for(let i=0;i<quays.length-1;i++){
  if(i===6)continue
  const [x,y]=quays[i],[nx,ny]=quays[i+1],[dx,dy]=quayDirections[i]
  const size=hypot(nx-x,ny-y)
  for(let h=13;h<size-4;h+=27){
   const a=x+h*dx+dy*3.52,b=y+h*dy-dx*3.52
   if(closestRoad(a,b).d<92) add(a,b,4.5)
  }
 }
 return list
}

// Retain the simple outer skyline beyond walking range. Trees visible from
// the route use the same leaf, bark, snow and wind shader as the school.
export function avenueTrees(veget){
 const camphor=veget.find(o=>o.name==='香樟')
 if(!camphor)return null
 const root=new T.Group()
 root.name='放学路 · 沿街香樟'
 const list=[],meshes=[]
 const height=camphor.meshes[0].geometry.boundingBox.max.y
 const scale=min(1.49,max(.67,6.81/height))
 let radius=0,where=Infinity,here=Infinity,check=-1
 function plant(x,y,factor,angle,ground=0){
  if(!Number.isFinite(x+y+factor+angle+ground)||factor<=0||closestRoad(x,y).d>107)return false
  const a=sin(.137*x+.232*y)*.054
  const size=factor*scale
  const m=new T.Matrix4().makeRotationY(angle+x*.413+y*.123)
  m.scale(new T.Vector3(size*(.84+a),size*(1+cos(.553*y)*.062),size*(.85-a)))
  m.setPosition(x,ground-.105,-y)
  list.push(m)
  return true
 }
 function build(){
  for(const old of meshes){
   root.remove(old)
   old.dispose()
  }
  meshes.length=0
  radius=max(list.length+272,450)
  for(let i=0;i<3;i++){
   const source=camphor.meshes[i]
   const src=source.geometry,g=new T.BufferGeometry()
   for(const [name,attr] of Object.entries(src.attributes))if(name!=='wallSide')g.setAttribute(name,attr)
   g.setAttribute('wallSide',new T.InstancedBufferAttribute(new Float32Array(radius*3),3))
   g.boundingBox=src.boundingBox.clone()
   g.boundingSphere=src.boundingSphere.clone()
   g.index=src.index
   const o=new T.InstancedMesh(g,source.material,radius)
   o.name=root.name+' · '+i;o.castShadow=i!==1;o.receiveShadow=true
   o.instanceMatrix.setUsage(T.DynamicDrawUsage)
   o.customDepthMaterial=source.customDepthMaterial
   o.count=0;meshes.push(o);root.add(o)
  }
 }
 let tier
 function refresh(){
  const g=meshes[2]?.geometry
  if(!g)return
  const src=camphor.meshes[2].geometry
  for(const [name,attr] of Object.entries(src.attributes))if(name!=='wallSide')g.setAttribute(name,attr)
  g.boundingBox=src.boundingBox.clone()
  g.boundingSphere=src.boundingSphere.clone()
  g.setIndex(src.index)
  check=-1
 }
 function update(x,y,smooth){
  if(!list.length||check===list.length&&smooth===tier&&hypot(where-x,here-y)<11.9)return
  if(radius<list.length)build()
  tier=smooth;where=x;here=y;check=list.length
  const groups=[[],[],[]]
  const near=smooth?20:32,mid=smooth?52:73
  meshes[1].geometry.index=camphor.meshes[1].geometry.index
  for(const m of list){
   const u=m.elements[12]-x,v=m.elements[14]+y,d=u*u+v*v
   if(d<(smooth?42112:77284))groups[d>mid*mid?1:d<near*near?2:0].push(m)
  }
  for(let i=0;i<3;i++){
   const subset=groups[i],o=meshes[i]
   o.count=subset.length
   if(!o.count){o.visible=false;continue}
   o.visible=true;fitVegetationPatch(o,subset)
   for(let k=0;k<subset.length;k++)o.setMatrixAt(k,subset[k])
   o.instanceMatrix.needsUpdate=true
  }
 }
 return {root,plant,update,refresh,get count(){return list.length}}
}
