// Check actual screen-space impact before enabling a smooth-mode detail set.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
import {writeFileSync,mkdirSync} from 'node:fs'

const poses=[
 ['Gate',.394,-99,.018,.154],['Court',-71.035,151,0,.14],['Room',-71.89,51.78,-.95,-.03],
 ['Canal',-112,57,-1.7,0],['Statue',0,-52,0,.14],['Round',40,-23,-2,.07],
 ['Path',-53.93,49.26,-1.561,.002],['GateName',-.5,-88,-.23,.104],['Maple',31,120,-1.2,.11],
 ['Tower',-44,-12,-1.5,.12],['Square',-22,-44,1.3,.04],['Study',-53.93,49.26,-1.561,-.13,2,9.25]
]
process.env.QA_SMOOTH='1'
await run(async p=>{
 await p.click('#start');await p.play()
 await p.evaluate(()=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  q.live.motion.weather.choose(0);q.live.motion.weather.chooseSky('clear')
  if(q.live.motion.third)q.live.motion.action('view')
 })
 const results=[]
 mkdirSync('qa/stills',{recursive:true})
 for(const [name,...pose] of poses){
  const {stats,images}=await p.evaluate(async({pose,save})=>{
   const q=__qa,r=q.renderer(),gl=r.getContext(),pick=()=>new Promise(requestAnimationFrame)
   const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
   const images=[]
   const capture=async state=>{
    q.noHorizon=state
    q.pos(...pose)
    for(let i=0;i<4;i++){await pick();q.draw()}
    const triangles=r.info.render.triangles
    const bytes=new Uint8Array(w*h*4)
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,bytes)
    if(save)images.push(r.domElement.toDataURL('image/png'))
    return {bytes,triangles}
   }
   const a=await capture(true),b=await capture(false)
   let total=0,n=0,strong=0,high=0
   for(let i=0;i<a.bytes.length;i+=4){
    let d=0
    for(let j=0;j<3;j++)d=Math.max(d,Math.abs(a.bytes[i+j]-b.bytes[i+j]))
    if(d){total+=d;n++;if(d>12)strong++;if(d>55)high++}
   }
   const avg=x=>+(x/(w*h)).toFixed(5)
   return {stats:{a:a.triangles,b:b.triangles,mean:avg(total),all:avg(n),strong:avg(strong),high:avg(high)},images}
  },{pose,save:process.argv.includes('--save')})
  console.log(name,JSON.stringify(stats));results.push(stats)
  for(let i=0;i<images.length;i++)writeFileSync('qa/stills/LOD'+name+i+'.png',Buffer.from(images[i].split(',')[1],'base64'))
 }
 const sum=k=>results.reduce((tot,x)=>tot+x[k],0)
 console.log('Reduction',100*(1-sum('b')/sum('a')),'%')
 assert.ok(sum('b')<sum('a')*.927)
 assert.ok(results.every(x=>x.high<.001&&x.mean<.2))
})
