// Record the public index with one anonymous loopback guest, from the
// same cameras used by the guide and the location-based memory pages.
import {run} from './basic.mjs'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const list=JSON.parse(readFileSync('src/album.json'))
const output=process.argv.includes('--write')
const subset=process.argv.filter(a=>/^\d+$/.test(a)).map(Number)
const folder='qa/stills/album125/'
mkdirSync(folder,{recursive:true})
await run(async p=>{
 await p.setViewportSize({width:1920,height:1080})
 if(await p.getAttribute('#coverGraphics','aria-pressed')==='true')await p.click('#coverGraphics')
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 await p.evaluate(()=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  if(q.live.motion.third)q.live.motion.action('view')
  q.live.motion.weather.chooseSky('clear')
  q.live.session.huntActors=[]
  const c=document.createElement('canvas')
  c.width=1200;c.height=920
  q.contact=c.getContext('2d')
 })
 let slot=0
 for(const [label,path,n,ref,caption,time] of list){
  if(subset.length&&!subset.includes(n))continue
  assert.match(path,/^assets\/photos\/\d+(?:d[12])?\.jpg$/)
  const {thumb,jpg,sheet,size,err}=await p.evaluate(async({n,time,slot,label})=>{
   const q=__qa
   const [name,x,y,yaw,pitch,u,fov]=q.locs[n-1]
   q.live.motion.weather.choose(time);q.setTime(time)
   q.pos(x,y,yaw,pitch,u||0,0,fov||69)
   q.draw();q.settle(5)
   await new Promise(r=>requestAnimationFrame(r))
   q.draw();q.settle(5)
   const r=q.renderer(),g=q.contact,cv=r.domElement
   const a=(slot%4)*300,b=Math.floor(slot%16/4)*230
   if(slot%16===0){g.fillStyle='#fffaee';g.fillRect(0,0,1200,920)}
   g.imageSmoothingQuality='high'
   g.drawImage(cv,a,b+3,298,168)
   g.fillStyle='#193832';g.font='bold 16px sans-serif';g.fillText(n+'  '+label,a+9,b+201,280)
   let thumb=''
   if(n===97||n===83){
    const photo=document.createElement('canvas')
    photo.width=636;photo.height=474
    const c=photo.getContext('2d')
    c.imageSmoothingQuality='high'
    const width=cv.height*636/474
    c.drawImage(cv,(cv.width-width)/2,0,width,cv.height,0,0,636,474)
    thumb=photo.toDataURL('image/webp',.82).split(',')[1]
   }
   return {thumb,jpg:cv.toDataURL('image/jpeg',.92).split(',')[1],sheet:g.canvas.toDataURL('image/jpeg',.86).split(',')[1],
    size:[cv.width,cv.height],err:r.getContext().getError()}
  },{n,time,slot,label})
  assert.equal(err,0)
  const file=Buffer.from(jpg,'base64')
  assert.ok(file.length>16000)
  if(output){
   assert.deepEqual(size,[1920,1080])
   writeFileSync('docs/'+path,file)
   if(thumb)writeFileSync('docs/assets/break/'+(n===83?'sill':'history')+'.webp',Buffer.from(thumb,'base64'))
  }else writeFileSync(folder+n+'.jpg',file)
  writeFileSync(folder+'page'+Math.floor(slot++/16)+'.jpg',Buffer.from(sheet,'base64'))
  console.log(n,label,size,file.length)
 }
})
