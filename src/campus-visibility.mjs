// Tight culling for the campus pass. Three already checks a bounding sphere per
// object, but the foliage patches are 69 m across and a single furniture batch
// can cover a whole building. Test the real bounds of each selected instance.
import {T} from './vendor/district117.mjs'

import {visibilityMap} from './campus-cover.mjs'

const {abs}=Math
function localBounds(g,plant){
 if(!g.boundingBox)g.computeBoundingBox()
 const {min:a,max:b}=g.boundingBox
 // The canopy shader can bend branches back towards their trunk, and the grass
 // sinks a little at its fade distance. Include those limits in the local box.
 const x=plant?Math.min(a.x,0):a.x,z=plant?Math.min(a.z,0):a.z
 const y=g.attributes.kind?.array[0]===78?Math.min(a.y,-.015):a.y
 const X=plant?Math.max(b.x,0):b.x,Z=plant?Math.max(b.z,0):b.z
 return [(X+x)/2,(b.y+y)/2,(Z+z)/2,(X-x)/2,(b.y-y)/2,(Z-z)/2]
}

function prepare(mesh){
 const matrix=mesh.instanceMatrix,wall=mesh.geometry.attributes.wallSide
 let geom=mesh.geometry.attributes.position,bounds=localBounds(mesh.geometry,!!wall)
 // Maximum shader displacement at the highest supported wind speed.
 const pad=wall?.35:mesh.geometry.attributes.kind?.array[0]===78?.29:.03
 const boxes=new Float32Array(matrix.count*6)
 const filtered=new Float32Array(matrix.array.length)
 const sides=wall&&new Float32Array(wall.array.length)
 let savedMatrix,savedWall,total,version=-1,oldCount=-1
 function update(){
  const [x,y,z,u,v,w]=bounds,m=matrix.array
  for(let i=0,j=0;i<mesh.count;i++,j+=16){
   for(let k=0;k<3;k++){
    const a=m[j+k],b=m[j+4+k],c=m[j+8+k]
    boxes[6*i+k]=a*x+b*y+c*z+m[j+12+k]
    boxes[6*i+k+3]=abs(a)*u+abs(b)*v+abs(c)*w+pad
   }
  }
 }
 const restore=()=>{
  mesh.count=total
  matrix.array=savedMatrix;matrix.needsUpdate=true
  if(wall){wall.array=savedWall;wall.needsUpdate=true}
  version=matrix.version
 }
 function filter(planes,changed,mask){
  const n=mesh.count
  if(!n)return false
  if(geom!==mesh.geometry.attributes.position){
   geom=mesh.geometry.attributes.position
   bounds=localBounds(mesh.geometry,!!wall)
   oldCount=-1
  }
  if(version!==matrix.version||oldCount!==n){
   update();oldCount=n;version=matrix.version
  }
  let count=0,first=0
  const a=matrix.array,b=wall?.array
  for(let i=0,j=0;i<n;i++,j+=6){
   const x=boxes[j],y=boxes[j+1],z=boxes[j+2]
   const u=boxes[j+3],v=boxes[j+4],w=boxes[j+5]
   let outside=false
   for(let h=0;h<6;h++){
    const p=planes[h],normal=p.normal
    if(p.constant+normal.x*x+normal.y*y+normal.z*z+
        abs(normal.x)*u+abs(normal.y)*v+abs(normal.z)*w<0){
     outside=true;break
    }
   }
   if(outside||mask?.hidden(x,y,z,u,v,w))continue
   if(count!==i){
    for(let j=0;j<16;j++)filtered[16*count+j]=a[16*i+j]
    if(wall)for(let j=0;j<3;j++)sides[3*count+j]=b[3*i+j]
   }else first++
   count++
  }
  if(count>0&&count<n){
   for(let j=0;j<16*first;j++)filtered[j]=a[j]
   if(wall)for(let j=0;j<3*first;j++)sides[j]=b[j]
   total=n;savedMatrix=a;mesh.count=count
   matrix.array=filtered;matrix.needsUpdate=true
   if(wall){savedWall=b;wall.array=sides;wall.needsUpdate=true}
   changed.push(restore)
  }
  return count>0
 }
 return {mesh,filter}
}

// Attach after load, before any pass. Only the main view may use the reduced
// lists; a shadow refresh or a nested clock-tower reflection uses all casters.
// Restore source matrices before gameplay ticks, mirror cameras or tile updates.
export function campusVisibility(scene,camera,worldmat,skip,solids,distance){
 const instances=[],blocks=[],hidden=[],changed=[]
 const view=new T.Frustum(),matrix=new T.Matrix4()
 for(const mesh of scene.children){
  if(!mesh.isMesh||mesh.children.length)continue
  const g=mesh.geometry
  if(mesh.isInstancedMesh){
   if((mesh.material===worldmat||g.attributes.wallSide)&&!mesh.instanceColor)
    instances.push(prepare(mesh))
  }else if(mesh.material===worldmat){
   if(!g.boundingBox)g.computeBoundingBox()
   blocks.push(mesh)
  }
 }
 const occluders=[],prior=new T.Matrix4(),map=visibilityMap()
 for(const mesh of blocks){
  const g=mesh.geometry,p=solids.get(g)
  if(p)occluders.push({mesh,g,p,active:false})
 }
 let ready=false
 function depth(cam){
  if(!cam.isPerspectiveCamera||scene.overrideMaterial||worldmat.side!==T.DoubleSide||
     worldmat.transparent||!worldmat.visible||!worldmat.depthWrite||worldmat.opacity<1||
     __LOCAL_TEST__&&globalThis.__qa?.noCover)return null
  let refresh=!ready||!prior.equals(matrix)
  for(const batch of occluders){
   const {mesh:m,g}=batch
   const draw=m.visible&&m.geometry===g&&m.material===worldmat&&g.drawRange.start===0&&
    g.drawRange.count===Infinity&&!g.groups.length&&m.layers.test(cam.layers)&&
    identity.equals(m.matrixWorld)&&(!m.frustumCulled||view.intersectsObject(m))
   if(draw!==batch.active){batch.active=draw;refresh=true}
  }
  if(refresh){
   ready=true;prior.copy(matrix)
   map.begin(matrix,cam.near,cam.far,cam.aspect)
   for(const {p,active} of occluders)if(active)map.add(p)
  }
  return map
 }
 const before=scene.onBeforeRender,after=scene.onAfterRender
 const identity=new T.Matrix4()
 scene.onBeforeRender=function(renderer,s,cam,target){
  before.call(this,renderer,s,cam,target)
  if(cam!==camera)return
  if(skip())return
  if(renderer.shadowMap.needsUpdate||renderer.shadowMap.autoUpdate){
   distance.start(cam,renderer);return
  }
  if(__LOCAL_TEST__&&globalThis.__qa?.unculled){distance.start(cam,renderer);return}
  view.setFromProjectionMatrix(matrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
  const mask=cam.position.z>90||cam.position.z< -310?null:depth(cam)
  distance.start(cam,renderer)
  for(const {mesh,filter} of instances){
   if(!mesh.visible||!identity.equals(mesh.matrixWorld))continue
   if((mesh.frustumCulled&&!view.intersectsObject(mesh))||!filter(view.planes,changed,mask)){
    mesh.visible=false;hidden.push(mesh)
   }
  }
  for(const m of blocks){
   if(m.visible&&identity.equals(m.matrixWorld)&&m.geometry.boundingBox&&
      (!view.intersectsBox(m.geometry.boundingBox)||mask?.box(m.geometry.boundingBox))){
    m.visible=false;hidden.push(m)
   }
  }
 }
 scene.onAfterRender=function(renderer,s,cam){
  if(cam===camera){
   for(const m of hidden)m.visible=true
   for(const restore of changed)restore()
   distance.end()
   hidden.length=changed.length=0
  }
  after.call(this,renderer,s,cam)
 }
}
