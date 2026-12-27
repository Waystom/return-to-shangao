import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {cameraHash,frameLink} from '../shared/camera-place.mjs'
import {roadPose} from '../shared/bike.mjs'
const view={time:1,sky:'rain',lens:{frame:0,zoom:200,yaw:-1.38452,pitch:.014}}
const gate={zone:'campus',x:-131.42,y:65.702,z:1.6,u:0,moment:view}
const standing=p=>p.evaluate(()=>__qa.live.motion.getPose())
const snapshot=p=>p.evaluate(()=>__qa.renderer().getContext().getError())
const enter=(p,hash)=>p.evaluate(v=>{location.hash=v},hash)
const take=p=>p.waitForSelector('#sgFilm[data-sheet=take]',{timeout:95000})
const dismiss=p=>p.click('#sgFilm [data-film=close]')
const verify=async(p,subject)=>{
 await take(p)
 const moment=frameLink(cameraHash(subject)).moment
 const a=await p.evaluate(()=>[__qa.cam().rotation.y,__qa.cam().rotation.x,__qa.live.motion.weather.skyMode,__qa.live.motion.weather.mode])
 assert.ok(Math.abs(a[0]+moment.lens.yaw)<.00001&&Math.abs(a[1]-moment.lens.pitch)<.00001,a)
 assert.deepEqual(a.slice(2),[moment.sky,moment.time])
 assert.ok((await p.innerText('#sgFilm .filmMark')).includes('同一机位'))
 assert.equal(new URL(p.url()).hash,'')
 assert.equal(await snapshot(p),0)
}
const far={...roadPose(560,0,1,0),moment:{sky:'mist',time:0,lens:{frame:1,zoom:100,yaw:.329,pitch:.127}}}
await run(async p=>{
 const messages=[]
 p.on('websocket',ws=>ws.on('framesent',r=>{if(typeof r.payload==='string')messages.push(JSON.parse(r.payload))}))
 const url=new URL(p.url()).origin
 await p.goto(url+'/'+cameraHash(gate))
 assert.ok((await p.innerText('#coverLead')).includes('同一机位'))
 assert.ok(await p.isHidden('#coverPlay'))
 assert.equal(messages.length,0)
 await p.shot('sameCover')
 await p.click('#start')
 await take(p);await p.shot('sameArrive')
 const base=await standing(p)
 await verify(p,gate)
 assert.ok(Math.hypot(base.x-gate.x,base.y-gate.y)>30)
 await dismiss(p)
 assert.ok(Math.hypot(base.x-(await standing(p)).x,base.y-(await standing(p)).y)<.001)
 await enter(p,cameraHash(far))
 await take(p)
 await p.shot('sameStreet')
 await verify(p,far)
 assert.ok(messages.filter(m=>m.t==='move').every(m=>m.pose.zone==='campus'))
 await p.click('#sgFilm [data-film=step]')
 await p.waitForSelector('#sgFilm [data-film=album]')
 await p.waitForFunction(()=>__qa.live.motion.getPose().zone==='street')
 const pos=await standing(p)
 assert.ok(Math.hypot(far.x-pos.x,far.y-pos.y)<.1)
 await dismiss(p);await enter(p,cameraHash(gate)+'&sky=pour')
 await p.waitForTimeout(450)
 assert.ok(await p.isHidden('#sgFilm'))
 console.log('✓ private camera on campus and street, view stays off movement stream, walk only on explicit tap')
})
