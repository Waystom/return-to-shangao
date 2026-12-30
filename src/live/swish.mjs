import {T} from '../vendor/district117.mjs'
import {netAt,netSolver} from './net-physics.mjs'

// Rest vertices are shared. Allocate a small writable position buffer only
// for the duration of the impact and its after-swing, one per active hoop.
export function installNets(scene){
 const parts=new Map(),moving=new Set(),keep=new Set()
 function add(id,o){
  o.frustumCulled=false
  const g=o.geometry
  parts.set(id,{o,rest:g,geo:null,bind:null})
 }
 function start(){keep.clear()}
 function recover(n){
  n.o.geometry=n.rest
  n.solver=n.shot=null
  moving.delete(n)
 }
 function stop(){
  for(const n of moving)if(!keep.has(n))recover(n)
 }
 function flex(c,shot,t){
  if(t<0||!shot)return
  const n=parts.get(c.id)
  if(!n?.o.visible)return
  if(n.shot!==shot){
   if(n.o.geometry!==n.rest)recover(n)
   n.shot=shot
   n.solver=netSolver(c,shot)
  }
  if(!n.solver)return
  const a=n.solver.at(t)
  if(!a)return
  const src=n.rest.attributes.position.array
  if(!n.geo){
   const g=n.geo=new T.BufferGeometry()
   const bind=n.bind=new Uint16Array(src.length/3)
   // A private set of positions, shared remap and shading attributes.
   for(const [name,attr] of Object.entries(n.rest.attributes)){
    g.setAttribute(name,name==='position'?attr.clone().setUsage(T.DynamicDrawUsage):attr)
   }
   if(n.rest.index)g.setIndex(n.rest.index)
   for(let i=0;i<src.length;i+=3)bind[i/3]=3*netAt(src[i],-src[i+2],src[i+1])
   g.boundingSphere=new T.Sphere(new T.Vector3(0,-.24,0),.72)
  }
  keep.add(n);moving.add(n)
  const g=n.o.geometry=n.geo,dst=g.attributes.position.array,f=n.solver.flat
  for(let i=0;i<src.length;i+=3){
   const j=n.bind[i/3]
   dst[i]=src[i]+a[j]-f[j]
   dst[i+1]=src[i+1]+a[j+2]-f[j+2]
   dst[i+2]=src[i+2]-a[j+1]+f[j+1]
  }
  g.attributes.position.needsUpdate=true
 }
 return scene.userData.basketNets={add,start,flex,stop,get active(){return moving.size}}
}
