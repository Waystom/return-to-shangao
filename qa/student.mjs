// Preview character parts without loading the campus. Run node qa/student.mjs [mode].
import fs from 'node:fs'
import path from 'node:path'
import {chromium} from 'playwright-core'
const mode=process.argv[2]||'head', cols=+process.env.COLUMNS||(mode==='head'?4:6), rows=+process.env.ROWS||2
const width=+process.env.WIDTH||366,height=+process.env.HEIGHT||(mode==='head'?395:620)
const tab=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage']})
try{
 const p=await tab.newPage({viewport:{width:cols*width,height:rows*height}})
 p.on('console',m=>console.log(m.type(),m.text()))
 p.on('pageerror',e=>console.log('ERROR',e))
 await p.route('**/*',route=>{
  const url=new URL(route.request().url())
  const file=path.resolve('.'+url.pathname)
  if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><body style="margin:0;overflow:hidden;background:#53656b">'})
  if(url.hostname!=='preview.local'||(!file.startsWith(path.resolve('src')+'/')&&!file.startsWith(path.resolve('shared')+'/'))||!file.endsWith('.mjs'))return route.abort()
  return route.fulfill({contentType:'text/javascript',body:fs.readFileSync(file)})
 })
 await p.goto('http://preview.local/')
 await p.evaluate(async({cols,rows,w,h,mode,extra,yaw,light})=>{
  const {T}=await import('/src/vendor/district117.mjs')
  const {portrait}=await import('/src/live/student-face.mjs')
  const {hairstyle}=await import('/src/live/student-hair.mjs')
  const {parseLook}=await import('/src/live/student-look.mjs')
  const {builder}=await import('/src/live/student-mesh.mjs')
  const api=mode==='head'?null:await import('/src/live/student.mjs')
  const scene=new T.Scene()
  const sun=new T.DirectionalLight(0xfff3dc,2.5)
  sun.position.set(1,1.6,-1.05)
  const hemi=new T.HemisphereLight(0xc5dbf5,0xe5d8c2,2)
  const rim=new T.DirectionalLight(0xbad5e7,1.4);rim.position.set(-1,.85,1)
  if(light==='night'){hemi.color.set(0x7b98d8);hemi.groundColor.set(0x9396b5);hemi.intensity=.619;sun.intensity=.414;sun.color.set(0x98b3ee);sun.position.set(.42,.84,.7);rim.intensity=0}
  scene.add(sun,hemi,rim)
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
  if(mode==='closer'){
   renderer.toneMapping=T.NoToneMapping
   hemi.intensity=1.94;hemi.color.set(0xfff9f0);hemi.groundColor.set(0xe3dbd2)
   sun.position.set(-1,2,-1.91);sun.color.set(0xffeed9);sun.intensity=1.93
   rim.position.set(2,2,1.8);rim.color.set(0xd9eeff);rim.intensity=2.54
  }
  renderer.setSize(w,h)
  const cam=new T.PerspectiveCamera(mode==='head'?24:32,w/h,.01,1000)
  const output=document.createElement('canvas')
  output.width=w*cols;output.height=h*rows
  document.body.append(output)
  const ctx=output.getContext('2d')
  const avatars=[]
  for(let i=0;i<cols*rows;i++){
   const look=parseLook({shape:[0,1,1,2,2,1][i%6],stature:[0,3,2,5,4,1][i%6],hair:i%9,tint:i===3?2:i===4?1:0,face:i%5,brow:i%4,skin:i%6,eyes:i%5,glasses:i<5?0:i%4+1,uniform:i%6,bag:i%6,trim:i%6,shoes:i%5,mark:i%5,...extra})
   const g=new T.Group()
   const start=performance.now()
   if(mode!=='head'){
    const player=api.createStudent(look),t=1.25+i*.14
    const action=mode==='sit'?'sit':mode==='pose'?['sit','run','walk','wave','jump','crouch'][i%6]:'idle'
    const held=mode==='pose'?['water','tea','bread','book','tea',''][i%6]:''
    for(let j=0;j<30;j++)player.animate({t:t+j/60,action,held,pitch:.02},1/60)
    if(mode==='sign'){
     const k=['applause','heart','stretch','cheer','five'][i%5]
     const span={applause:2.75,heart:3.5,stretch:4.28,cheer:3.1,five:3.6}[k]
     player.animate({t:1.2,gesture:{kind:k,t:k==='five'?1.84:k==='applause'?1.17:1.56,span,gap:.75,top:1.56}},.016)
    }
    if(mode==='placard'||mode==='portrait'||mode==='smile'){
     for(let j=0;j<21;j++)player.animate({t:1.2+j/60,gesture:mode==='portrait'?null:{kind:'placard',style:i%6,t:1.76+j/60,span:4.65}},1/60)
    }
    g.add(player.group)
    avatars.push(player)
    g.rotation.y=yaw===null?(i>=cols?1.38+i*.05:.24-i*.082):yaw
    if(mode==='sign'){
     g.rotation.y=i>=cols?1.32:.05
     cam.position.set(0,1.51,-2.4);cam.lookAt(0,1.396,0)
    }else if(mode==='placard'){
     cam.fov=31;cam.updateProjectionMatrix();cam.position.set(.04,player.height-.312,-1.91);cam.lookAt(0,player.height-.373,0)
    }else if(mode==='portrait'||mode==='smile'){
     cam.fov=20;cam.updateProjectionMatrix();cam.position.set(0,player.height*.925+.016,-.917);cam.lookAt(0,player.height*.925,0)
    }else if(mode==='far'){
     cam.fov=11;cam.updateProjectionMatrix();cam.position.set(0,1.39,-10);cam.lookAt(0,.89,0)
    }else if(mode==='closer'){cam.fov=26;cam.updateProjectionMatrix();cam.position.set(0,player.height*.886+.063,-1.29);cam.lookAt(0,player.height*.886,0)}
    else if(mode==='upper'){cam.position.set(0,player.height-.31,-1.42);cam.lookAt(0,player.height-.355,0)}
    else{cam.position.set(0,1.23,-3.44);cam.lookAt(0,.9,0)}
   }else{
    const geo=builder(false)
    portrait(geo,look);hairstyle(geo,look)
    const mesh=new T.Mesh(geo.finish(),new T.MeshStandardMaterial({vertexColors:true,roughness:.77,side:T.DoubleSide}))
    g.scale.setScalar(.001)
    g.add(mesh)
    g.rotation.y=yaw===null?(i<cols?0:i===cols?1.57:i===cols+1?.872:(i*.37-2.8)):yaw
    cam.position.set(0,.132,-.727);cam.lookAt(0,.103,0)
   }
   scene.add(g)
   renderer.render(scene,cam)
   const x=(i%cols)*w,y=Math.floor(i/cols)*h
   ctx.fillStyle=(i+Math.floor(i/cols))%2?'#96acb2':'#b9c2c0';ctx.fillRect(x,y,w,h)
   ctx.drawImage(renderer.domElement,x,y)
   console.log(i,'ms',Math.floor(performance.now()-start),'tri',renderer.info.render.triangles,'dc',renderer.info.render.calls)
   scene.remove(g)
  }
  avatars.forEach(a=>a.dispose())
 },{cols,rows,w:width,h:height,mode,extra:JSON.parse(process.env.LOOK||'{}'),yaw:process.env.YAW?+process.env.YAW:null,light:process.env.LIGHT})
 await p.screenshot({path:'qa/stills/'+(process.env.PREFIX||'')+'student-'+mode+'.jpg',quality:95})
}finally{await tab.close()}
