import {starter} from '../shared/starter.mjs'
import {T} from './vendor/district117.mjs'
import {getAsset} from './assets.mjs'
import {breathe} from './launch.mjs'
import {firstContacts,loadContacts,contactSettings,shadowTexture} from './contact.mjs'
import {firstLighting,lighting,dayTexture} from './daylight.mjs'
import {nearTrees} from './near-trees.mjs'

export const firstFiles=['world125.bin','first125.bin','ink125.webp']
export const campusPrint={value:null}
async function printTexture(renderer,file){
 const res=await getAsset('./assets/'+file)
 if(!res.ok)throw Error('校园标识未载入')
 const source=URL.createObjectURL(await res.blob())
 try{
  const img=new Image()
  img.src=source
  await img.decode()
  if(!img.width||img.width>renderer.capabilities.maxTextureSize)throw Error('校园标识尺寸有误')
  const map=new T.Texture(img)
  map.name='校内印刷品'
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  map.needsUpdate=true
  return map
 }finally{URL.revokeObjectURL(source)}
}

export async function initialPrints(renderer){
 try{
  campusPrint.value=await printTexture(renderer,firstFiles[2])
 }catch{
  try{campusPrint.value=await printTexture(renderer,'paper2.webp')}
  catch{
   const map=new T.DataTexture(new Uint8Array([194,187,160,255]),1,1)
   map.needsUpdate=true;campusPrint.value=map
  }
 }
}
export async function initialShading(renderer){
 try{
  const response=await getAsset('./assets/'+firstFiles[1])
  if(!response.ok)throw Error('Missing atlas')
  const stream=response.body.pipeThrough(new DecompressionStream('gzip'))
  const preview=starter(new Uint8Array(await new Response(stream).arrayBuffer()))
  firstLighting(renderer,preview)
  return ({signature})=>firstContacts(preview,signature)
 }catch(err){
  // Older mirror or failed optional atlas. Keep the school accessible.
  console.warn('改用备用阴影',err)
  const bind=await loadContacts('contactp2.bin')
  return ({meta})=>bind(new Uint8Array(meta.originContact))
 }
}

const element=id=>document.getElementById(id)
const manifest=__SG_PACK__
const label={ink:'校内标识',tree:'树木近景',shadow:'地面阴影',sun:'室内灯光'}
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
const amount=n=>(n/1e6).toFixed(1)+' MB'
export function detailControl(store){
 const network=navigator.connection
 let saving=store.get('limitData',null)??!!(network?.saveData||network?.effectiveType?.endsWith('2g'))
 let ready=false,profile='detail',activate=null
 const current=Object.create(null),wanted={},working=new Set(),failed=new Set()
 // Never discard the previous usable texture for a pending one.
 let upload=Promise.resolve()
 function status(){
  const keys=Object.keys(wanted)
  const left=keys.filter(k=>current[k]!==wanted[k])
  const miss=left.filter(k=>failed.has(wanted[k]))
  const pending=left.reduce((n,k)=>n+manifest['assets/'+wanted[k]].bytes,0)
  return {ready,saving,profile,complete:ready&&!left.length,active:[...working],waiting:left,miss,pending,current:{...current}}
 }
 function describe(){
  const s=status()
  const first=element('entryData'),sw=element('limitData'),retry=element('moreDetail'),note=element('detailNote')
  for(const button of [first,sw])button.setAttribute('aria-pressed',String(saving))
  first.textContent=sw.textContent=saving?'省流量已开':'省流量'
  retry.hidden=!s.miss.length||saving
  note.textContent=!ready?'进校后自动补齐近景和光照。':
   s.complete?'校园画面已就绪':
   saving?(s.active.length?'当前资源完成后暂停':'省流量中，可随时恢复细节。'):
   s.active.length?'正在加载'+s.active.map(k=>label[k]).join('、')+'…':
   s.miss.length?s.miss.map(k=>label[k]).join('、')+'未载入，仍可继续走动。':'待补齐画面细节'
  if(saving&&s.pending&&!s.active.length)note.textContent+=' 最多还需 '+amount(s.pending)
 }
 function begin(options){
  const {renderer,screenLife,world,veget,refresh}=options
  const gl=renderer.getContext(),max=gl.getParameter(gl.MAX_3D_TEXTURE_SIZE)
  const applies={
   ink:{uniform:campusPrint,load:file=>printTexture(renderer,file)},
   shadow:{uniform:contactSettings.contactAtlas,load:file=>shadowTexture(file,world.signature)},
   sun:{uniform:lighting.field,load:file=>dayTexture(renderer,file)},
   tree:{load:()=>nearTrees(world,veget)}
  }
  async function one(k,file){
   let next
   try{
    const {uniform,load}=applies[k]
    next=await load(file)
    // Serialize uploads. A lost context can be restored without redownloading.
    const commit=upload.then(async()=>{
     await frame()
     await screenLife.wait()
     if(wanted[k]!==file){next?.dispose?.();return}
     if(uniform){
      const before=uniform.value
      renderer.initTexture(next)
      uniform.value=next
      if(k==='sun')lighting.fallback.value=0
      before?.dispose()
     }else next()
     current[k]=file
     refresh(k)
    })
    upload=commit.catch(()=>{})
    await commit
   }catch(error){
    if(current[k]!==file)next?.dispose?.()
    failed.add(file)
    console.warn(label[k]+'暂未载入',error)
   }finally{
    working.delete(k)
    pump()
   }
  }
  function pump(){
   if(!saving&&!document.hidden){
    for(const [key,file] of Object.entries(wanted)){
     if(working.size>=2)break
     if(current[key]===file||working.has(key)||failed.has(file))continue
     working.add(key)
     one(key,file)
    }
   }
   describe()
  }
  activate=()=>{
   const smooth=profile==='smooth',compact=smooth||renderer.capabilities.maxTextureSize<4096
   wanted.ink=compact?'paper2.webp':'paper.webp'
   wanted.tree='leaves125.bin'
   if(contactSettings.contactStrength.value)wanted.shadow=compact?'shade125s.bin':'shade125.bin'
   if(max>=216)wanted.sun=max<432?'daylightp4.bin':smooth||max<864?'daylightp2.bin':'daylightp.bin'
   if(ready)pump()
  }
  function tryAgain(){failed.clear();pump()}
  element('moreDetail').onclick=tryAgain
  addEventListener('online',tryAgain)
  document.addEventListener('visibilitychange',()=>{if(ready&&!document.hidden)pump()})
  // The user gets controls and the connection finishes entering first.
  frame().then(breathe).then(()=>{ready=true;activate()})
 }
 element('entryData').onclick=element('limitData').onclick=()=>{
  saving=!saving
  store.set('limitData',saving)
  if(!saving)failed.clear()
  if(ready)activate()
  describe()
 }
 describe()
 return {status,begin,profile(value){
  profile=value
  if(ready)activate()
 }}
}
