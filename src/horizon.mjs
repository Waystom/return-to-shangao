import information from './horizon.json' with {type:'json'}

// Use only in smooth mode. Index arrays are small ordered subsets of the
// original. All vertex data and bounds are shared and remain immutable.
export function subset(T,g,entry,level){
 const [n,small,mid,encoded]=entry
 const count=n-small-(level===2?mid:0)
 if(!count)return null
 if(count>n*.84||n-count<144)return g
 const src=g.index?.array
 if(n*3!==(src?.length??g.attributes.position.count))return g
 const Index=g.attributes.position.count>65535?Uint32Array:Uint16Array
 const idx=new Index(count*3)
 const runs=atob(encoded)
 let offset=0,used=0
 for(let i=0;i<runs.length;){
  let b,word=0,shift=0
  do{
   if(shift>28||i>=runs.length)return g
   b=runs.charCodeAt(i++)
   word|=(b&127)<<shift;shift+=7
  }while(b&128)
  const end=offset+3*(word>>>2)
  const tier=word&3
  if(end>3*n||end===offset)return g
  if(!tier||tier>level){
   if(src)for(let j=offset;j<end;j++)idx[used++]=src[j]
   else for(let j=offset;j<end;j++)idx[used++]=j
  }
  offset=end
 }
 if(used!==idx.length||offset!==3*n)return g
 const result=new T.BufferGeometry()
 for(const [key,attr] of Object.entries(g.attributes))result.setAttribute(key,attr)
 result.setIndex(new T.BufferAttribute(idx,1))
 result.boundingBox=g.boundingBox
 result.boundingSphere=g.boundingSphere
 return result
}
export function horizon(T,on){
 const jobs=[],edited=[]
 function track(o,i){
  const entry=information.levels[i],g=o.geometry
  if(!entry||!g.boundingBox||g.groups.length||g.drawRange.count!==Infinity)return
  const pair=[g]
  jobs.push({o,g,entry,pair})
 }
 function start(camera,renderer){
  if(!on()||__LOCAL_TEST__&&globalThis.__qa?.noHorizon)return
  const scale=Math.max(487,.5*renderer.domElement.height*camera.projectionMatrix.elements[5])
  const mid=scale*(information.mm[0]/945),far=scale*(information.mm[1]/945)
  for(const job of jobs){
   const {o,g,entry,pair}=job
   if(!o.visible||o.geometry!==g)continue
   const d=g.boundingBox.distanceToPoint(camera.position)
   if(d<mid)continue
   const level=d<far?1:2
   if(pair[level]===undefined)pair[level]=subset(T,g,entry,level)
   const use=pair[level]
   if(use===g)continue
   if(use)o.geometry=use
   else o.visible=false
   edited.push(job)
  }
 }
 function end(){
  for(const {o,g} of edited){o.geometry=g;o.visible=true}
  edited.length=0
 }
 return {track,start,end}
}


// The farthest trees start 49 m away. Keep all their leaf cards, normals
// and wall/instance attributes. Only the original woody triangles use an
// alternate index list, precomputed in metres by the build tool.
export function distantBranches(T,g,name){
 const entry=information.twigs[name]
 if(!entry||g.index||g.attributes.position.count!==entry[0]*3)return null
 const [n,old,encoded]=entry,wire=atob(encoded)
 const index=new Uint16Array(3*n-old+wire.length/2)
 const types=g.attributes.kind.array
 let used=0
 for(let j=0;j<n*3;j+=3)if(types[j]===8){
  index[used++]=j;index[used++]=j+1;index[used++]=j+2
 }
 for(let j=0;j<wire.length;j+=2){
  const k=wire.charCodeAt(j)+256*wire.charCodeAt(j+1)
  if(k>=3*n||types[k]===8)return null
  index[used++]=k
 }
 if(used!==index.length||used%3)return null
 return new T.BufferAttribute(index,1)
}
