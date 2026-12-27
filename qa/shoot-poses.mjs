// Node QA: palm/ball contact across body proportions, reference trajectory,
// recovery and joint motion. For a still preview redirect --preview to a JPEG.
import {T} from '../src/vendor/district117.mjs'
import {createStudent,palmBall} from '../src/live/student.mjs'
import assert from 'node:assert/strict'
const build=(phase,t=0,power=.65)=>({phase,t,power})
const list=[build('ready'),build('charge',.13),build('charge',.32),build('lift',.079),build('release'),build('release',.172),build('release',.51),build('release',.85)]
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
   const {createStudent,palmBall}=await import('/src/live/student.mjs')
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
   const ball=new T.Mesh(new T.SphereGeometry(.12,32,24),new T.MeshStandardMaterial({color:0xd7602e}))
   scene.add(ball)
   for(let j=0;j<3;j++){
    const a=createStudent({shape:[0,1,2][j],stature:[0,1,6][j],hair:[0,1,4][j],skin:[2,1,3][j],uniform:j,trim:[0,2,3][j]})
    scene.add(a.group)
    const yaw=detail?[.06,1.41,2.79][j]:[.50,-1.55,2.37][j]
    for(let i=0;i<list.length;i++){
     const hoop=list[i],key=hoop.phase==='release'?hoop.t:-1
     a.animate({t:1.16+i*.02,hoop},1/60)
     const P=palmBall(hoop)
     ball.position.set(P.x,P.y,P.z)
     ball.visible=key<=.01
     const d=detail?2.16:4.05
     cam.position.set(d*Math.sin(yaw),detail?1.61:1.38,-.18-d*Math.cos(yaw));cam.lookAt(0,detail?1.60:1.13,-.157)
     renderer.render(scene,cam)
     const x=i*w,y=j*h
     ctx.fillStyle=i%2?'#ccd8d8':'#dce5e4';ctx.fillRect(x,y,w,h)
     ctx.drawImage(renderer.domElement,x,y)
     ctx.fillStyle='#204344';ctx.font='500 15px "Noto Sans CJK SC",sans-serif'
     ctx.fillText(['持球','屈膝','举球','蹬伸','出手','压腕','落地','还原'][i]+'    '+hoop.t.toFixed(2)+' s',x+13,y+23)
    }
    a.dispose()
   }
   renderer.dispose()
  },{width,height,list,detail:!!process.env.DETAIL})
  process.stdout.write(await p.screenshot({type:'jpeg',quality:93}))
 }finally{await browser.close()}
}else{
 const stats={}
 function observe(k,v){
  assert.ok(Number.isFinite(v))
  if(!stats[k])stats[k]=[v,v]
  stats[k]=[Math.min(stats[k][0],v),Math.max(stats[k][1],v)]
 }
 const v=new T.Vector3()
 for(let shape=0;shape<4;shape++)for(let stature=0;stature<7;stature++){
  const p=createStudent({shape,stature})
  let m
  p.group.traverse(o=>{if(!m&&o.isSkinnedMesh)m=o})
  const bones=m.skeleton.bones,selected=[],skin=m.geometry.attributes.skinIndex
  for(let i=0;i<skin.count;i++){
   const n=bones[skin.getX(i)].name
   if(/手|指/.test(n))selected.push([i,n.startsWith('左')?'guide':'right'])
  }
  let prev
  function frame(hoop){
   p.animate({t:1.4,hoop},1/60);p.group.updateMatrixWorld(true)
   for(const [k,b] of bones.entries())if(prev)observe('rotation/frame',prev[k].angleTo(b.quaternion))
   prev=bones.map(b=>b.quaternion.clone())
   if(hoop.phase!=='release'){
    const ball=palmBall(hoop),d={right:1,guide:1}
    for(const [i,key] of selected){
     m.getVertexPosition(i,v).applyMatrix4(m.matrixWorld)
     d[key]=Math.min(d[key],Math.hypot(v.x-ball.x,v.y-ball.y,v.z-ball.z)-.12)
    }
    observe('right hand gap (m)',d.right)
    if(hoop.phase!=='lift')observe('guide hand gap (m)',d.guide)
   }
  }
  frame(build('ready'))
  for(let i=0;i<=20;i++)frame(build('charge',i/60))
  for(let i=0;i<=9;i++)frame(build('lift',i/60))
  for(let i=0;i<=53;i++)frame(build('release',i/60))
  p.dispose()
 }
 assert.deepEqual(palmBall(build('release')),palmBall(build('lift',.14)))
 assert.deepEqual(palmBall(build('charge',.32)),palmBall(build('lift')))
 assert.deepEqual(palmBall(build('charge',.56,.88)),palmBall(build('charge',1.86,0)))
 console.log(stats)
}
