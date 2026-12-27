// Node QA: palm/frame contact across body proportions, reference trajectory,
// recovery and joint motion. For a still preview redirect --preview to a JPEG.
import {T} from '../src/vendor/district117.mjs'
import {createStudent} from '../src/live/student.mjs'
import assert from 'node:assert/strict'
import {bed} from '../src/live/student-shuttle.mjs'
import {contact,strokeHeight} from '../shared/shuttle.mjs'
const list=[-.5,-.23,-.155,-.08,0,.063,.167,.48]
if(process.argv.includes('--preview')){
 const {chromium}=await import('playwright-core')
 const {readFileSync}=await import('node:fs')
 const {resolve}=await import('node:path')
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage']})
 try{
  const width=Number(process.env.WIDTH)||219,height=Number(process.env.HEIGHT)||425
  const p=await browser.newPage({viewport:{width:width*list.length,height:height*3}})
  await p.route('**/*',route=>{
   const url=new URL(route.request().url())
   const path=resolve('.'+url.pathname)
   if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><body style="margin:0;overflow:hidden">'})
   if(url.hostname!=='shoot.local'||(!path.startsWith(resolve('src')+'/')&&!path.startsWith(resolve('shared')+'/'))||!path.endsWith('.mjs'))return route.abort()
   return route.fulfill({contentType:'text/javascript',body:readFileSync(path)})
  })
  await p.goto('http://shoot.local/')
  await p.evaluate(async({width:w,height:h,list,detail})=>{
   const {T}=await import('/src/vendor/district117.mjs')
   const {createStudent}=await import('/src/live/student.mjs')
   const scene=new T.Scene()
   const sun=new T.DirectionalLight(0xfff3dc,2.5)
   sun.position.set(1,1.6,-1.05)
   const hemi=new T.HemisphereLight(0xc5dbf5,0xe5d8c2,2)
   const rim=new T.DirectionalLight(0xbad5e7,1.4);rim.position.set(-1,.85,1)
   scene.add(sun,hemi,rim)
   const renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true})
   renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02
   renderer.setSize(w,h)
   const cam=new T.PerspectiveCamera(34,w/h,.01,50)
   const output=document.createElement('canvas')
   output.width=w*list.length;output.height=h*3
   document.body.append(output)
   const ctx=output.getContext('2d')
   const ball=new T.Mesh(new T.SphereGeometry(.042,32,24),new T.MeshStandardMaterial({color:0xd7602e}))
   scene.add(ball)
   for(let j=0;j<3;j++){
    const a=createStudent({shape:[0,1,2][j],stature:[0,1,6][j],hair:[0,1,4][j],skin:[2,1,3][j],uniform:j,trim:[0,2,3][j]})
    scene.add(a.group)
    const yaw=detail?[.06,1.41,2.79][j]:[.50,-1.55,2.37][j]
    for(let i=0;i<list.length;i++){
     const t=list[i]
     a.animate({t:1.16+i*.02,racket:{t,reach:1,slide:0}},1/60)
     ball.position.set(.677,1.9,-.455)
     ball.visible=t<=.004
     const d=detail?2.16:4.5
     cam.position.set(d*Math.sin(yaw),detail?1.61:1.38,-.18-d*Math.cos(yaw));cam.lookAt(0,detail?1.60:1.11,-.157)
     renderer.render(scene,cam)
     const x=i*w,y=j*h
     ctx.fillStyle=i%2?'#ccd8d8':'#dce5e4';ctx.fillRect(x,y,w,h)
     ctx.drawImage(renderer.domElement,x,y)
     ctx.fillStyle='#204344';ctx.font='500 15px "Noto Sans CJK SC",sans-serif'
     ctx.fillText(['接球','预备','引拍','上抬','击球','下压','随挥','还原'][i]+'    '+t.toFixed(2)+' s',x+13,y+23)
    }
    a.dispose()
   }
   renderer.dispose()
  },{width,height,list,detail:!!process.env.DETAIL})
  process.stdout.write(await p.screenshot({type:'jpeg',quality:93}))
 }finally{await browser.close()}
}else{
 const worst={},counts={poses:0,hits:0}
 function measure(name,value,info){
  assert.ok(Number.isFinite(value))
  if(!worst[name]||value>worst[name].value)worst[name]={value,...info}
 }
 for(let stature=0;stature<7;stature++)for(let shape=0;shape<4;shape++){
  const a=createStudent({stature,shape})
  const wrist=a.group.getObjectByName('右手')
  const bones=[]
  a.group.traverse(o=>{if(o.isBone)bones.push(o)})
  for(const slide of [0,-1,1]){
   let prev
   for(let i=-35;i<=36;i++){
    const t=i/60
    const move=slide*Math.max(0,Math.min(1,(Math.abs(t)-.17)/.2))
    a.animate({t:12+t,action:move?'run':'idle',racket:{t,slide:move,reach:1}},1/60)
    a.group.updateMatrixWorld(true)
    const prop=a.group.getObjectByName('羽毛球拍')
    const grip=new T.Vector3().applyMatrix4(prop.matrixWorld)
    const hand=new T.Vector3().applyMatrix4(wrist.matrixWorld)
    const info={shape,stature,t,slide}
    measure('wrist',Math.abs(hand.distanceTo(grip)-.07),info)
    if(prev)bones.forEach((b,j)=>measure('delta',prev[j].angleTo(b.quaternion),{...info,bone:b.name}))
    prev=bones.map(b=>b.quaternion.clone())
    if(!i){
     const spot=new T.Vector3(0,bed,0).applyMatrix4(prop.matrixWorld)
     measure('strike',spot.distanceTo(new T.Vector3(contact.right,strokeHeight,-contact.front)),info)
     counts.hits++
    }
    counts.poses++
   }
  }
  a.animate({t:0})
  assert.ok(!a.group.getObjectByName('羽毛球拍'))
  a.dispose()
 }
 console.log('All rackets released',counts,worst)
 assert.ok(worst.wrist.value<.006)
 assert.ok(worst.strike.value<.01)
 assert.ok(worst.delta.value<.49)
}
