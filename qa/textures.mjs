// Use a dev build to verify decoded CPU texture bytes in real WebGL sessions.
// This script only runs on a random local port with an isolated database.
import {run} from './basic.mjs'
import {readFileSync} from 'node:fs'
import {gunzipSync} from 'node:zlib'
import {PNG} from 'pngjs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const sha=a=>createHash('sha256').update(a).digest('hex')
const source=path=>readFileSync('docs/assets/'+path)
const atlas=sha(PNG.sync.read(source('paper.png')).data)
await run(async(A,newPlayer)=>{
 for(const smooth of [false,true]){
  const p=smooth?await newPlayer('',true):A
  await p.addInitScript(()=>{
   window.returns=[]
   window.Worker=class extends Worker{
    constructor(...args){
     super(...args)
     this.addEventListener('message',e=>window.returns.push([args[1]?.name,e.data?.length]))
    }
   }
  })
  await p.reload()
  await p.setViewportSize({width:1100,height:640})
  if((await p.getAttribute('#coverGraphics','aria-pressed')==='true')!==smooth)await p.click('#coverGraphics')
  await p.click('#start');await p.play()
  await p.waitForFunction(()=>__qa.details().complete)
  const suffix=smooth?'2':''
  const day=gunzipSync(source('daylight'+suffix+'.bin'))
  const contacts=gunzipSync(source('contact'+suffix+'.bin'))
  const actual=await p.evaluate(async()=>{
   const q=__qa,day=q.lighting.field.value.image.data,contact=q.contactSettings.contactAtlas.value.image.data
   const hash=async data=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),v=>v.toString(16).padStart(2,'0')).join('')
   const img=q.campusPrint.value.image
   const w=img.naturalWidth,h=img.naturalHeight
   const c=document.createElement('canvas')
   c.width=w;c.height=h
   const g=c.getContext('2d',{willReadFrequently:true})
   g.drawImage(img,0,0)
   return {uv:window.returns.sort(),day:await hash(day),contact:await hash(contact),w,h,print:await hash(g.getImageData(0,0,w,h).data)}
  })
  assert.deepEqual(actual.uv,[['campus-daylight',day.length],['campus-occlusion',contacts.length-4*contacts.readUInt32LE(20)]])
  assert.equal(actual.day,sha(day.subarray(12)))
  assert.equal(actual.contact,sha(contacts.subarray(24+4*contacts.readUInt32LE(20))))
  assert.equal(actual.w,smooth?2048:4096)
  assert.equal(actual.w,actual.h)
  if(!smooth)assert.equal(actual.print,atlas)
  await p.key('h')
  for(const [name,label] of [['校史馆 · 路侧视角','Road'],['校史馆内','Gallery'],['一楼 · 校史长廊','Corridor'],['三号教学楼 · 教室','Class']]){
   await p.evaluate(name=>{
    const q=__qa
    q.recording=true;q.freezeActors=true
    if(q.live.motion.third)q.live.motion.action('view')
    q.live.motion.weather.choose(0)
    const [,x,y,a,b,u=0,f=69]=q.locs.find(r=>r[0].startsWith(name))
    q.pos(x,y,a,b,u,0,f);q.draw();q.settle()
   },name)
   await p.shot('ink'+(suffix||'1')+label,240)
  }
  console.log('PASS: 2 workers, light and occlusion bytes,',actual.w,'pixel print atlas',smooth?'mip':'full RGBA match')
  await p.close()
 }
})
