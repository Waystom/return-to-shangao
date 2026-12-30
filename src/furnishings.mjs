import {atSteps} from './grounds/forecourt.mjs'
import {boxSeat} from '../shared/auditorium.mjs'
import {tableForProp} from '../shared/restaurant.mjs'
import {T} from './vendor/district117.mjs'
export function makeFurnishings(scene,geos,mat,kits){
 const groups=[]
 let occupied=new Set(),inUse=new Set()
 const folding=new Map(),extra=[]
 for(const [label,{rows,cull}] of Object.entries(kits||{})){
  const geo=geos['@'+label]
  if(!geo)continue
  const seats=label.startsWith('阶梯排椅 · 灰布 '),open=seats&&label.endsWith(' 0')
  const mesh=new T.InstancedMesh(geo,mat,rows.length+(open?64:0))
  mesh.name=label;mesh.castShadow=!!cull[2];mesh.receiveShadow=true;
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  // Four wall-mounted boards have a separate housing. Keep the floor stands.
  const placed=label==='球架 · 侧支座与网圈'?rows.filter(a=>a[11]<8||Math.abs(a[7]-196)<16):
    label.startsWith('门厅盆栽 ')?rows.filter(a=>!atSteps(label,a)):rows
  const transforms=placed.map(a=>new T.Matrix4().set(a[0],a[2],-a[1],a[3],a[8],a[10],-a[9],a[11],-a[4],-a[6],a[5],-a[7],0,0,0,1))
  if(/^(餐桌 ·|食堂 · 托盘与餐具)/.test(label)){
   for(const m of transforms){
    const e=m.elements
    m.table=tableForProp(e[12],-e[14],e[13])?.id
   }
  }
  if(seats&&!open)for(const m of transforms){
   const a=m.elements,s=boxSeat(a[12],-a[14])
   if(s){m.folds=s.id;folding.set(s.id,m)}
  }
  groups.push({mesh,cull,transforms,open})
  scene.add(mesh)
 }
 const update=(x,y,z,cut=false)=>{
  for(const {mesh,cull:[range,vertical],transforms,open} of groups){
   let i=0
   const count=transforms.length+(open?extra.length:0)
   for(let j=0;j<count;j++){
    const m=j<transforms.length?transforms[j]:extra[j-transforms.length]
    if(m.folds&&!open&&inUse.has(m.folds))continue
    if(m.table&&occupied.has(m.table))continue
    const a=m.elements
    if(cut&&a[12]>-112.5&&a[12]<-35.1&&a[14]<74.7&&a[14]>-118){
     if(a[13]-z>1.7||z-a[13]>5.5)continue
    }else if((a[12]-x)**2+(a[14]+y)**2>range**2||Math.abs(a[13]-z)>vertical)continue
    mesh.setMatrixAt(i++,m)
   }
   mesh.count=i
   if(i)mesh.instanceMatrix.needsUpdate=true
  }
 }
 // Only folded seats change geometry. Reuse an open seat from the
 // original kit in exactly the folded transform, without adding draw calls.
 update.hall=values=>{
  extra.length=0;inUse=new Set()
  for(const id of values)if(folding.has(id)&&extra.length<64){
   inUse.add(id);extra.push(folding.get(id))
  }
 }
 update.dining=values=>{occupied=values}
 return update
}
