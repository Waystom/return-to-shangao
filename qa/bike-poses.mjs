// Node QA: bicycle and rider preview,
// recovery and joint motion. For a still preview redirect --preview to a JPEG.
import {T} from '../src/vendor/district117.mjs'
import {createStudent} from '../src/live/student.mjs'
import assert from 'node:assert/strict'


const list=[0,.7,2.2,3.1]
if(process.argv.includes('--preview')){
 const {chromium}=await import('playwright-core')
 const {readFileSync}=await import('node:fs')
 const {resolve}=await import('node:path')
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage']})
 try{
  const width=Number(process.env.WIDTH)||335,height=Number(process.env.HEIGHT)||337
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
    const a=createStudent({shape:[0,1,2][j],stature:[0,1,6][j],hair:[0,1,4][j],skin:[2,1,3][j],uniform:j,bag:j+1,trim:[0,2,3][j]})
    scene.add(a.group)
    const yaw=detail?[.06,1.41,2.79][j]:[.50,-1.55,2.37][j]
    for(let i=0;i<list.length;i++){
     const t=list[i]
     a.animate({t:1.16+i*.02,bike:{speed:t?5:0,lean:i===3?.145:0,steer:i===3?.22:0,grade:0,distance:t}},1/60)
     ball.position.set(.677,1.9,-.455)
     ball.visible=false
     const d=detail?1.52:3.53
     cam.position.set(d*Math.sin(yaw),detail?1.12:1.284,-d*Math.cos(yaw));cam.lookAt(0,detail?1.01:.861,detail?-.26:0)
     renderer.render(scene,cam)
     const x=i*w,y=j*h
     ctx.fillStyle=i%2?'#ccd8d8':'#dce5e4';ctx.fillRect(x,y,w,h)
     ctx.drawImage(renderer.domElement,x,y)
     ctx.fillStyle='#204344';ctx.font='500 15px "Noto Sans CJK SC",sans-serif'
     ctx.fillText(['停车','起步','直行','转弯'][i]+'    '+t.toFixed(2)+' m',x+13,y+23)
    }
    a.dispose()
   }
   renderer.dispose()
  },{width,height,list,detail:!!process.env.DETAIL})
  process.stdout.write(await p.screenshot({type:'jpeg',quality:93}))
 }finally{await browser.close()}
}

else{
 const max={wrist:0,pedal:0,floor:0,stop:0}
 let poses=0,faces=0
 const at=(o,x=0,y=0,z=0)=>new T.Vector3(x,y,z).applyMatrix4(o.matrixWorld)
 for(let shape=0;shape<4;shape++)for(let stature=0;stature<7;stature++){
  const d=createStudent({shape,stature,bag:1,trim:shape})
  const get=name=>d.group.getObjectByName(name)
  for(const speed of [0,1.62,5.9])for(const steer of [-.58,-.18,0,.16,.58]){
   for(let i=0;i<25;i++){
    d.animate({t:1.618,bike:{speed,steer,lean:0,grade:0,distance:i*.24}},.02)
    const root=get('放学单车')
    d.group.updateMatrixWorld(true)
    if(!faces)root.traverse(m=>{faces+=(m.geometry?.index.count||0)/3})
    for(let j=0;j<2;j++){
     const name=j?'右':'左'
     const hand=at(get(name+'手'),0,-84,0),pedal=at(get(name+'踏板'),0,10,0)
     const handle=at(get('车把'),(j?1:-1)*235,1048,161)
     const sole=at(get(name+'脚'),0,-80,-91)
     max.wrist=Math.max(max.wrist,hand.distanceTo(handle))
     if(j||speed>0)max.pedal=Math.max(max.pedal,sole.distanceTo(pedal))
     else max.stop=Math.max(max.stop,Math.abs(sole.y))
     const wheel=get(j?'前轮':'后轮')
     max.floor=Math.max(max.floor,Math.abs(at(wheel).y-root.parent.scale.y*326))
    }
    poses++
   }
  }
  d.animate({t:2.71})
  assert.ok(!get('放学单车'))
  d.dispose()
 }
 console.log({poses,faces,max})
 assert.ok(Object.values(max).every(x=>x<.002))
}
