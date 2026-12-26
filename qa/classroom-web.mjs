// Optional render audit using the read-only 119 source specified by BASE119.
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {chromium} from 'playwright-core'
import esbuild from 'esbuild'
import assert from 'node:assert/strict'
const src=process.env.BASE119
if(!src) throw Error('Set BASE119 to the "app" folder of the original 119 build.')
const read=p=>readFileSync(resolve(src,p),'utf8')
const student=process.env.STUDENT==='yes'
const script= `
 import {createClassroom} from '${resolve('src/live/classroom.mjs')}';
 import {byId} from '${resolve('shared/fixtures.mjs')}';
 ${student?"import {createStudent} from '"+resolve('src/live/student.mjs')+"';":''}
 let wings;
`+read('src/main.js')
.replace(' fixedFurniture(meta);',' wings=createClassroom({T,scene,meta,geos,worldmat,renderer,data}); fixedFurniture(meta);')
.replace('function can(x,y,isup=up){','function can(x,y,isup=up){if(wings?.blocks(x,y,isup))return false;')
.replace('globalThis.__qa={','globalThis.__qa={byId, rooms:()=>wings,'+(student?'createStudent,':''))
const bundle=(await esbuild.build({
 stdin:{contents:script,resolveDir:resolve(src,'src'),loader:'js'},
 bundle:true,write:false,charset:'utf8',target:'chrome114',define:{__LOCAL_TEST__:'true'}
})).outputFiles[0].text
const alb=JSON.parse(read('src/album.json'))
const html=read('src/template.html').replace('GUIDEBOOK',()=>read('src/guide.html'))
.replace('EDITIONCSS',()=>read('src/edition.css'))
.replace('COVERPAGE',()=>read('src/cover.html').replace('WORDMARK',()=>read('src/wordmark.svg')))
.replace('ALBUMVIEW',()=>read('src/album.html')).replace('COVERIMAGE',()=>alb[0][1])
.replace('PICTURES',()=>JSON.stringify(alb)).replace('WORLD','{}')
.replace('JSCODE',()=>bundle.replace(/<\/script/gi,'<\\/script'))
const b=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',headless:true,args:['--enable-webgl','--enable-gpu','--use-angle=gl','--disable-dev-shm-usage']})
try{
 const p=await b.newPage({viewport:{width:960,height:540}})
 const errors=[]
 p.on('console',e=>{if(e.type()==='error'){console.log(e.text().slice(0,1200));errors.push(e.text())}})
 p.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 const origin='http://localhost:17177/'
 await p.route('**/*',route=>{
  const url=route.request().url()
  if(url===origin)return route.fulfill({body:html,contentType:'text/html'})
  if (!url.startsWith(origin+'assets/'))return route.abort()
  const key=decodeURIComponent(url.slice(origin.length)), file=resolve('docs',key)
  if(!file.startsWith(resolve('docs/assets')+'/'))return route.abort()
  return route.fulfill({path:file})
 })
 await p.goto(origin)
 await p.click('#start')
 await p.waitForFunction(()=>window.__qa?.get().opened,null,{timeout:45000})
 await p.evaluate(()=>{
   document.getElementById('ui').hidden=true
   __qa.recording=true
 })
 const capture=async(name,eye,active=[],day=0)=>{
  await p.evaluate(({eye,active,day})=>{
   const q=window.__qa
   const target={}
   for(const k of active)target['3-1-2:'+k]=true
   q.rooms().reset(target)
   const id=eye[1]===48.268?'front':eye[1]===51.55?'light':eye[1]===56.17?'s44':''
   q.rooms().focus(id?'3-1-2:'+id:'')
   for(let j=0;j<20;j++)q.rooms().update(1/60,{x:eye[0],y:eye[1],z:.11,u:0},day)
   q.setTime(day)
   q.pos(...eye)
   q.settle()
  },{eye,active,day})
  await p.screenshot({path:'qa/classroom-'+name+'.jpg',type:'jpeg',quality:90})
 }
 const door = [-71.8,48.268,0,-.078,0,1.68,66]
 const lights = [-78.67,56.17,1.58,.062,0,1.723,67]
 const panel = [-72.75,51.55,-3.135,-.22,0,1.692,56]
 await capture('1-open',door)
 await capture('2-closed',door,['front'])
 await capture('3-switch',panel)
 await capture('4-switch',panel,['light','fan'])
 await capture('5-lit',lights,[],2)
 await capture('6-dark',lights,['light','fan'],2)
 await capture('7-lit',lights)
 await capture('8-dark',lights,['light','fan'])
 if(student){
  await p.evaluate(()=>{
   const q=window.__qa
   const self=q.createStudent({})
   self.group.position.set(-73.92,.11,-52.127)
   self.group.rotation.y=.95
   q.scene().add(self.group)
   self.animate({t:1,pitch:-.03,action:'idle',held:''},1/30)
   q.mine=self
  })
  const spawn=await p.evaluate(()=>{
   const a=-.95,b=-.187,dx=-Math.sin(a)*Math.cos(b),dy=-Math.cos(a)*Math.cos(b)
   const cap=Math.min(...[0,-.09,.09].map(side=>__qa.rooms().boom(-73.92-Math.cos(a)*side,52.127+Math.sin(a)*side,1.52,dx,dy,-Math.sin(b),3.34)))-.18
   return [-73.92+dx*cap,52.127+dy*cap,a,b,0,1.52-cap*Math.sin(b),69]
  })
  console.log('Spawn check',spawn)
  await capture('12-spawn',spawn,[])
  await p.evaluate(()=>{
   const q=window.__qa
   q.mine.dispose()
   for(let id of [11,12,27,28]){
    const f=q.byId.get('3-1-2:s'+id)
    const s=q.createStudent({})
    s.group.position.set(f.x,f.z,-f.y)
    s.group.rotation.y=-f.yaw
    q.scene().add(s.group)
    for(let i=0;i<45;i++)s.animate({t:i/30,pitch:0,action:'sit',held:''},1/30)
   }
  })
  await capture('9-sit',[-72.31,56.481,-2.07,-.271,0,1.802,66])
  await capture('10-sit',[-74.27,54.149,3.1416,-.127,0,1.501,75])
  await capture('11-sit',[-73.33,53.847,-.55,-.428,0,1.724,68])
 }
 console.log('rooms checked',await p.evaluate(()=>__qa.scene().children.filter(m=>m.name.startsWith('教学区 ·')).map(m=>m.count)))
 assert.equal(errors.length,0)
}finally{await b.close()}
