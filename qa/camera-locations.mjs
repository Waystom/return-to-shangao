// Development build only, with synthetic avatars in an isolated local campus.
// Test the real collision grid and candidate cameras for all 61 meeting points.
// Pass --render=2,8 to see thumbnail sheets from actual WebGL captures.
import {run} from './basic.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {options,stature} from '../src/live/student-look.mjs'
import assert from 'node:assert/strict'
const only=process.argv.find(arg=>arg.startsWith('--only='))?.slice(7).split(',').map(Number)
const ids=JSON.parse(readFileSync('src/album.json','utf8')).map(r=>r[2]).filter(n=>!only||only.includes(n)).sort((a,b)=>a-b)
assert.ok(ids.length)
const looks=Array.from({length:8},(_,i)=>Object.fromEntries(options.map(o=>[o.key,(i+2)%o.choices.length])))
const heights=looks.map(stature)
const render=(process.argv.find(arg=>arg.startsWith('--render='))?.slice(9)||'').split(',').map(Number).filter(n=>n>0&&n<=8)
await run(async A=>{
 assert.ok(await A.evaluate(()=>!!globalThis.__qa),'use npm run dev for the collision grid')
 await A.click('#start');await A.play()
 const sizes=[1,2,4,8],results=[]
 await A.evaluate(()=>{
  const q=globalThis.__qa
  q.recording=true
  q.live.motion.weather.choose(1)
  q.setTime(1)
 })
 for(let i=0;i<ids.length;i+=6){
  const part=await A.evaluate(({sizes,ids,looks,heights,render})=>{
   const q=globalThis.__qa,m=q.live.motion,s=q.live.session
   const tests=[],images=[]
   s.me.look=looks[0]
   for(const n of ids){
    const group=[]
    for(let j=0;j<8;j++){
     q.jump(n-1)
     m.lineUp(j)
     const {x,y,z,yaw}=m.getPose()
     group.push({x,y,z,yaw,gesture:j%4,id:j?'photo-test-'+j:s.id})
    }
    q.jump(n-1)
    if(render.length)q.draw()
    for(const [j,p] of group.entries())if(j)s.players.set(p.id,{id:p.id,look:looks[j],name:'测试 '+j,pose:{...p,action:'idle',pitch:0}})
    for(const num of sizes){
     const party=group.slice(0,num),cam=q.cam().clone()
     cam.aspect=16/9
     const started=performance.now()
     const result=render.includes(num)?q.stationPhoto(party):null
     const elapsed=render.includes(num)?performance.now()-started:0
     if(render.includes(num)&&!result){tests.push({n,num,obstruction:true});continue}
     const plan=result?.plan||q.portrait(cam,m.getPose(),s,q.rooms(),party,q.can)
     if(!plan){tests.push({n,num,noCamera:true});continue}
     cam.position.copy(plan.pos);cam.rotation.copy(plan.rot);cam.fov=plan.fov
     cam.updateProjectionMatrix();cam.updateMatrixWorld()
     let limit=0,gap=999
     const faces=[]
     for(const [index,p] of party.entries()){
      const sample=plan.samples.get(p.id)
      const at=h=>new q.T.Vector3(sample.x,sample.z+h,-sample.y).project(cam)
      const head=at(heights[index]-.106)
      head.radius=405*.109/(Math.tan(cam.fov*Math.PI/360)*Math.abs(new q.T.Vector3(sample.x,sample.z+heights[index]-.106,-sample.y).applyMatrix4(cam.matrixWorldInverse).z))
      for(const c of [at(1.92),head,at(0)])limit=Math.max(limit,Math.abs(c.x),Math.abs(c.y))
      for(const b of faces)gap=Math.min(gap,Math.hypot((b.x-head.x)*720,(b.y-head.y)*405)/(b.radius+head.radius))
      faces.push(head)
     }
     tests.push({n,num,limit:+limit.toFixed(2),gap:+gap.toFixed(2),elapsed,
      ...(gap<1.05?{details:{party,lens:[...cam.position.toArray(),cam.fov],faces:faces.map(f=>[f.x*720,f.y*405,f.radius])}}:{})})
     if(result){
      const c=document.createElement('canvas');c.width=320;c.height=180
      const g=c.getContext('2d')
      g.drawImage(result.frame,0,0,c.width,c.height)
      g.fillStyle='#143c32';g.fillRect(0,0,38,22)
      g.font='bold 17px sans-serif';g.fillStyle='#fff';g.fillText(n,6,17)
      images.push({n,num,src:c.toDataURL('image/jpeg',.9)})
     }
    }
    for(const p of group.slice(1))s.players.delete(p.id)
   }
   return {tests,images}
  },{sizes,ids:ids.slice(i,i+6),looks,heights,render})
  results.push(...part.tests)
  if(render.length)console.log('Station set',ids.slice(i,i+6).join(','))
  if(part.images.length)await A.evaluate(async items=>{
   for(const {n,num,src} of items){
    const image=new Image()
    image.src=src;await image.decode()
    const list=globalThis.__qa['sheet'+num]??=[]
    list.push(image)
   }
  },part.images)
 }
 for(const num of render){
  const shots=await A.evaluate(num=>{
   const pics=globalThis.__qa['sheet'+num]||[],data=[]
   for(let i=0;i<pics.length;i+=16){
    const c=document.createElement('canvas');c.width=1280;c.height=720
    const g=c.getContext('2d')
    pics.slice(i,i+16).forEach((img,j)=>g.drawImage(img,j%4*320,Math.floor(j/4)*180))
    data.push(c.toDataURL('image/jpeg',.94))
   }
   return data
  },num)
  for(const [i,d]of shots.entries())writeFileSync('qa/stills/'+(process.env.PREFIX||'')+'frames-'+num+'-'+i+'.jpg',Buffer.from(d.split(',')[1],'base64'))
 }
 for(const num of sizes){
  const subset=results.filter(r=>r.num===num)
  const no=subset.filter(r=>r.noCamera),cropped=subset.filter(r=>r.limit>1),overlap=subset.filter(r=>r.gap<1.05)
  if(process.env.TRACE_LENS)for(const o of overlap)console.log(o.n,JSON.stringify(o.details,(_,v)=>typeof v==='number'?+v.toFixed(3):v))
  console.log(num,'people, obstruction',subset.filter(r=>r.obstruction).map(r=>r.n),'unresolved',no.map(r=>r.n),'crop',cropped.map(r=>r.n),'overlap risk',overlap.map(r=>[r.n,r.gap]))
 }
 const timings=results.map(r=>r.elapsed).filter(Boolean).sort((a,b)=>a-b)
 if(timings.length)console.log('Shutter (ms, including canvas read)',timings.length,'captures, median',Math.round(timings[timings.length>>1]),'peak',Math.round(timings.at(-1)))
 await A.evaluate(()=>{globalThis.__qa.recording=false})
 assert.equal(results.length,ids.length*sizes.length)
 assert.equal(results.filter(r=>r.noCamera||r.limit>1||r.obstruction||r.elapsed&&r.gap<1).length,0)
})
