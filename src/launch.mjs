// Let input, layout, WebSocket messages and subsequent downloads run during
// reconstruction. A foreground frame is not required (e.g. a hidden tab).
export function breathe(){
 return globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0))
}
export function entryMeter(){
 let net=0,scene=0,current='',data='',prev=-1
 const el=id=>document.getElementById(id)
 function report(){
  const percent=Math.floor(net*.62+scene*.38)
  const wire=net<100
  el('bootLabel').textContent=wire?current||'正在载入校园':label
  el('bootInfo').textContent=wire?data:percent+'%'
  if(percent!==prev){
   el('bootBar').style.width=percent+'%'
   el('bootBar').setAttribute('aria-valuenow',String(percent))
  }
  el('arrival').classList.toggle('preparing',!wire)
  prev=percent
 }
 let label='正在展开模型'
 return {
  network(n,stats){
   net=n
   current=stats?.retrying?'网络波动，正在补载':'正在下载校园'
   data=stats&&n<100?(stats.bytes/1e6).toFixed(1)+' / '+(stats.total/1e6).toFixed(1)+' MB':''
   report()
  },
  model(text,percent){
   label=text
   scene=Math.max(scene,percent)
   report()
  },
  complete(){net=100;report()}
 }
}

// Prepare only the meshes required by the *actual* first camera and shadow.
// In Three r180, projection uploads visible geometry buffers even when the
// material is invisible. Proxy meshes borrow their geometry, and issue zero
// draws. This keeps the 200 MB-ish upload from monopolising one frame.
export async function prepareView(T,renderer,cam,sun,scene,effects,meter,textures,screen){
 // Repeat only the device uploads after a loss, using decoded geometry.
 // A rotation can also change which meshes are visible in the first view.
 const gl=renderer.getContext()
 for(;;){
  await screen.wait()
  const epoch=screen.epoch
  const valid=()=>screen.epoch===epoch&&!gl.isContextLost()
  await prepareBuffers(T,renderer,cam,sun,scene,effects,meter,textures,valid)
  if(valid())return
 }
}
async function prepareBuffers(T,renderer,cam,sun,scene,effects,meter,textures,valid){
 scene.updateMatrixWorld(true)
 cam.updateMatrixWorld(true)
 sun.shadow.updateMatrices(sun)
 const view=new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 const light=sun.shadow.getFrustum()
 const batches=[],used=new Set(),geos=new Set(),examples=new Map()
 let list=[],amount=0,total=0
 scene.traverseVisible(o=>{
  if(!o.isMesh||!o.geometry?.attributes?.position||!o.layers.test(cam.layers))return
  const inView=!o.frustumCulled||view.intersectsObject(o)
  if(!inView&&(!o.castShadow||!light.intersectsObject(o)))return
  const geo=o.geometry
  // The same material can have distinct regular and instanced programs.
  if(inView&&o.material?.visible&&!o.isSkinnedMesh&&!o.isBatchedMesh){
   const key=[o.material.uuid,!!o.isInstancedMesh,!!o.instanceColor,!!geo.attributes.color,!!geo.attributes.tangent].join('.')
   if(!examples.has(key))examples.set(key,o)
  }
  if(geos.has(geo))return
  geos.add(geo)
  let size=0
  for(const attr of [geo.index,...Object.values(geo.attributes)]){
   const obj=attr?.isInterleavedBufferAttribute?attr.data:attr
   if(!obj?.array||used.has(obj))continue
   used.add(obj);size+=obj.array.byteLength
  }
  if(size<66000)return
  list.push(geo);amount+=size;total+=size
  if(amount>2900000){batches.push({list,amount});list=[];amount=0}
 })
 if(list.length)batches.push({list,amount})
 const wasAuto=renderer.autoClear,wasSort=renderer.sortObjects
 let done=0,last=performance.now()
 meter.model('准备光影',60)
 await breathe()
 if(!valid())return
 const programs=effects.prepare([...examples.values()])
 // The volume, shadow atlas and printed signs are three independent
 // uploads. Keep slow drivers from serialising all three on first draw.
 for(let i=0;i<textures.length;i++){
  meter.model(['调整天空光','准备建筑阴影','布置校园标识'][i],60+i)
  await breathe()
  if(!valid())return
  if(textures[i])renderer.initTexture(textures[i])
 }
 await breathe()
 if(!valid())return
 const stage=new T.Scene(),clear=new T.MeshBasicMaterial({visible:false})
 last=performance.now()
 // Upload while the driver compiles eligible programs in parallel.
 try{
  for(const {list,amount} of batches){
   for(const geo of list){
    const obj=new T.Mesh(geo,clear)
    obj.frustumCulled=false
    stage.add(obj)
   }
   const shadow=renderer.shadowMap.needsUpdate
   try{
    renderer.shadowMap.needsUpdate=false
    renderer.autoClear=false;renderer.sortObjects=false
    renderer.render(stage,cam)
   }finally{
    stage.clear()
    renderer.autoClear=wasAuto;renderer.sortObjects=wasSort
    renderer.shadowMap.needsUpdate=shadow
   }
   done+=amount
   if(performance.now()-last>22){
    meter.model('布置校园',62+31*done/total)
    await breathe();if(!valid())return
    last=performance.now()
   }
  }
  meter.model('调整光影',94)
  const until=performance.now()+5000
  while(valid()&&performance.now()<until&&programs.some(p=>!p.isReady())){
   await new Promise(next=>setTimeout(next,10))
  }
 }finally{clear.dispose()}
 meter.model('准备进校',98)
 await breathe()
}
