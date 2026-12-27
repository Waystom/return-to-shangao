// Render directly from the current scene. The cast is local to this test.
// No peers, shared rooms, names or uploaded images are used.
import {run} from './basic.mjs'
import {mkdirSync,writeFileSync} from 'node:fs'
const save=process.argv.includes('--write')
const pitchOnly=process.argv.includes('--pitch')
const wide=process.argv.includes('--wide')
const folder=save?(wide?'docs/assets/break/full':'docs/assets/break'):'qa/stills'
mkdirSync(folder,{recursive:true})
await run(async p=>{
 await p.setViewportSize(wide?{width:1568,height:882}:{width:1060,height:790})
 await p.click('#start');await p.play()
 await p.evaluate(()=>{
  const a=__qa
  if(!a)throw Error('Need npm run dev first')
  if(a.live.motion.third)a.live.motion.action('view')
 })
 for(const kind of pitchOnly?['kick']:['kick','bird','hide','planes','gate','letter','river']){
  if(wide&&kind==='letter')continue
  const jpg=await p.evaluate(async({kind,save,wide})=>{
   const a=__qa,scene=a.scene(),{T}=a,cam=a.cam()
   const stage=new T.Group(),models=[]
   function student(look,x,y,z,yaw,pose){
    const doll=a.createStudent(look,false,true),o=doll.group
    models.push(doll);stage.add(o);o.position.set(x,z,-y);o.rotation.y=-yaw
    doll.animate({t:2,...pose});return o
   }
   const place=(x,y,h,az,pitch,fov,level=0)=>a.pos(x,y,az,pitch,level,h,fov)
   const look=(x,y,h,x1,y1,h1,fov,level=0)=>place(x,y,h,Math.atan2(x1-x,y1-y),Math.atan2(h1-h,Math.hypot(x1-x,y1-y)),fov,level)
   const f=kind==='bird'?0:['hide','gate'].includes(kind)?0:1
   a.live.motion.weather.choose(f);a.live.motion.weather.chooseSky('clear')
   a.live.session.huntActors=[]
   scene.add(stage)
   if(kind==='kick'){
    const [x,y,z]=[32.42,100.67,.129]
    student({hair:3,skin:2,uniform:0,trim:0,shape:0},x+.18,y+.74,z,Math.PI-.05,{action:'idle',kick:.46})
    student({hair:1,stature:4,uniform:1,trim:3},x-.6,91.07,z,0,{action:'idle',save:.35})
    const ball=new T.Mesh(a.pitchBall(),new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
    ball.position.set(x+.03,z+.26,-y+.316);stage.add(ball)
    look(x-1.175,y+3.47,z+.755,x+.46,y-.42,z+.946,36)
   }else if(kind==='bird'){
    const [x,y,z]=[-71.035,141.14,.142]
    student({hair:1,skin:1,uniform:0,trim:0,shape:1},x,y,z,0,{racket:{t:-.049,reach:1,slide:0}})
    const s=a.shuttleMesh()
    s.scale.setScalar(.00222);s.position.set(x+.72,z+1.948,-y-.544)
    s.rotation.set(-.73,-.4,.08);stage.add(s)
    look(x+2.13,y+2.45,z+1.38,x+.36,y+.16,z+1.494,38)
   }else if(kind==='hide'){
    student({hair:3,skin:2,bag:1,trim:0,uniform:1},44.38,-38.86,3.91,-1.59,{action:'crouch'})
    student({hair:7,skin:0,trim:3},49,-39.35,3.91,1.79,{action:'run'})
    look(42.82,-39.48,4.81,44.38,-38.92,4.97,45,1)
   }else if(kind==='planes'){
    const s=a.paperPlane();s.position.set(-77.92,5.41,-49.05)
    s.rotation.set(.45,-.84,.22);s.scale.setScalar(1.43);stage.add(s)
    look(-79.02,48.83,5.65,-77.92,49.05,5.33,37,1)
   }else if(kind==='gate'){
    look(.3,-83.65,1.71,-2,-33,6.2,43)
   }else if(kind==='river'){
    look(-113,67,2.6,-142,56,2.7,45)
   }else{
    look(4,-40,1.88,-1,-6,9.34,51)
   }
   a.draw();a.settle()
   const out=document.createElement('canvas')
   out.width=save?kind==='kick'?848:530:662;out.height=save?kind==='kick'?632:395:493
   if(wide){out.width=1280;out.height=720}
   const c=out.getContext('2d');c.imageSmoothingQuality='high'
   c.drawImage(a.renderer().domElement,0,0,out.width,out.height)
   stage.removeFromParent();models.forEach(d=>d.dispose());stage.traverse(m=>{m.geometry?.dispose();m.material?.dispose()})
   a.live.session.huntActors=null
   return out.toDataURL(save?'image/webp':'image/jpeg',save?.815:.92).split(',')[1]
  },{kind,save,wide})
  const file=folder+'/'+(save?kind+'.webp':'draft-'+kind+'.jpg')
  writeFileSync(file,Buffer.from(jpg,'base64'))
  console.log(file,Math.round(jpg.length*.75))
 }
})
