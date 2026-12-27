import {run} from './basic.mjs'

await run(async p=>{
 await p.click('#start');await p.play()
 const stats=await p.evaluate(()=>{
  const q=__qa,s=q.scene(),c=q.cam(),r=q.renderer(),before=s.onBeforeRender,after=s.onAfterRender
  q.recording=true;q.freezeActors=true
  q.live.motion.weather.choose(0)
  if(q.live.motion.third)q.live.motion.action('view')
  const poses=[[.394,-99,.018,.154],[-71.035,151,0,.25],[-71.89,51.78,-.95,-.03],[-112,57,-1.7,0],[0,-52,0,.14],[40,-23,-2,.07]]
  const end=r.renderBufferDirect
  const seen=[],times=[]
  let list,t
  s.onBeforeRender=function(rr,ss,cam,target){
   if(c===cam)t=performance.now()
   before.call(this,rr,ss,cam,target)
   if(c===cam)times.push(performance.now()-t)
  }
  r.renderBufferDirect=function(camera,scene,g,mat,o,group){
   if(camera===c&&list){
    const kind=g.attributes.wallSide?'tree':g.attributes.kind?.array[0]===78?'grass':o.isInstancedMesh?'instance':g.attributes.kind?'wall':'other'
    const n=g.index?.count||g.attributes.position?.count||0
    const count=Math.floor(Math.min(n,group?.count??g.drawRange.count)/3)*(o.isInstancedMesh?o.count:1)
    const d=o.isInstancedMesh?0:g.boundingSphere?.center?.clone().applyMatrix4(o.matrixWorld).distanceTo(c.position)
    list.push([count,o.name.slice(0,30),kind,Math.round(d||0),o.count])
   }
   return end.call(this,camera,scene,g,mat,o,group)
  }
  for(const pose of poses){
   list=null;q.pos(...pose);q.draw();q.draw()
   list=[]
   q.draw()
   const sums={},distance=[0,0,0,0,0]
   for(const [n,k,cat,d] of list){
    sums[cat]=(sums[cat]||0)+n
    if(cat==='wall')distance[d<35?0:d<80?1:d<140?2:d<210?3:4]+=n
   }
   seen.push({pose,sums,distance,meshes:list.sort((a,b)=>b[0]-a[0]).slice(0,21)})
  }
  return {seen,times}
 })
 console.log('visibility',stats.times.map(x=>+x.toFixed(3)))
 for(const scene of stats.seen)console.log(JSON.stringify(scene))
},!!process.env.MOBILE)
