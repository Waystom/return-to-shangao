import {T,fitVegetationPatch} from './vendor/district117.mjs'
import {openWorld,flatNormals} from './blocks.mjs'
import {canopyBuffer} from './canopy.mjs'
import {getAsset} from './assets.mjs'
import {breathe} from './launch.mjs'

// The medium and nearest crowns temporarily share buffer attributes.
// Replacing a prototype must preserve the individual trimmed instances,
// the spatial bounds of the patch and the moving branches' shadow material.
export async function nearTrees({mats,signature},veget){
 const response=await getAsset('./assets/leaves125.bin')
 if(!response.ok)throw Error('无近景树冠')
 const source=await openWorld(new Uint8Array(await response.arrayBuffer()),__SG_LEAVES__)
 if(source.meta.source?.length!==8||signature.some((v,i)=>source.meta.source[i]!==v)||mats.length!==source.meta.mats.length)throw Error('树冠版本有变化')
 const list=new Map()
 for(const [count,plant] of source.meta.blocks){
  const name=plant.slice(0,-2)
  if(!plant.endsWith('|2')||list.has(name)||!veget.some(v=>v.name===name))throw Error('树冠类型有变化')
  const raw=source.block(count),g=new T.BufferGeometry()
  const p=new Float32Array(9*count),c=new Uint8Array(9*count),kind=new Uint8Array(3*count)
  for(let b=0,j=0,k=0;b<raw.length;b+=10){
   const m=mats[raw[b+9]]
   for(let i=0;i<3;i++){
    const a=b+3*i
    p[j]=raw[a]/1000;p[j+1]=raw[a+2]/1000;p[j+2]=-raw[a+1]/1000
    c[j]=m[0];c[j+1]=m[1];c[j+2]=m[2];j+=3
    kind[k++]=m[3]
   }
  }
  g.setAttribute('position',new T.BufferAttribute(p,3))
  g.setAttribute('color',new T.BufferAttribute(c,3,true))
  g.setAttribute('normal',new T.BufferAttribute(flatNormals(p),3,true))
  g.setAttribute('kind',new T.BufferAttribute(kind,1))
  canopyBuffer(g,/女贞|黄杨|红叶/.test(name),name.includes('银杏'))
  g.computeBoundingBox()
  list.set(name,g)
  await breathe()
 }
 source.finish()
 if(veget.some(v=>!list.has(v.name)))throw Error('树冠不完整')
 return ()=>{
  for(const {name,list:instances,meshes} of veget){
   const src=list.get(name),g=meshes[2].geometry
   for(const [k,attr] of Object.entries(src.attributes))g.setAttribute(k,attr)
   g.boundingBox=src.boundingBox.clone()
   g.boundingSphere=src.boundingSphere.clone()
   g.setIndex(src.index)
   fitVegetationPatch(meshes[2],instances)
  }
 }
}
