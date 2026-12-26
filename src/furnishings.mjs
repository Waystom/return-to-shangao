import {T} from './vendor/district117.mjs'
export function makeFurnishings(scene,geos,mat,kits){
 const groups=[]
 for(const [label,{rows,cull}] of Object.entries(kits||{})){
  const geo=geos['@'+label]
  if(!geo)continue
  const mesh=new T.InstancedMesh(geo,mat,rows.length)
  mesh.name=label;mesh.castShadow=!!cull[2];mesh.receiveShadow=true;
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  const transforms=rows.map(a=>new T.Matrix4().set(a[0],a[2],-a[1],a[3],a[8],a[10],-a[9],a[11],-a[4],-a[6],a[5],-a[7],0,0,0,1))
  groups.push({mesh,cull,transforms})
  scene.add(mesh)
 }
 return (x,y,z,cut=false)=>{
  for(const {mesh,cull:[range,vertical],transforms} of groups){
   let i=0
   for(const m of transforms){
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
}
