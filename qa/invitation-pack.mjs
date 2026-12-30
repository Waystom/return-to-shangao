// Build forwarding cards using the game's own renderer. Synthetic origin,
// no login, server, student data, external image or online QR service.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {periods} from '../shared/moment.mjs'
import {checkCode} from './check-code.mjs'
const base=new URL(process.argv[2])
assert.equal(base.href,base.origin+'/')
assert.equal(base.protocol,'https:')
const release=process.argv.includes('--write')
const out=release?'':'qa/stills/'
const album=JSON.parse(readFileSync('src/album.json'))
const cards=JSON.parse(readFileSync('tools/invitations.json'))
const bySpot=n=>{
 if(!n)return
 const [place,src,,,,t]=album.find(v=>v[2]===n)
 return {src,place:place.replaceAll('＊',''),n,day:periods[t+1]}
}
const thumbs=[]
assert.equal(new Set(cards.map(v=>v[1])).size,cards.length)
assert.equal(new Set(cards.map(v=>v[0])).size,cards.length)
const plain=await import('qrcode-generator')
const qr=plain.default(0,'M')
qr.addData(base.href,'Byte');qr.make()
const {PNG}=await import('pngjs')
const scale=10,width=(qr.getModuleCount()+8)*scale
const bitmap=new PNG({width,height:width})
bitmap.data.fill(255)
for(let y=4;y<width/scale-4;y++)for(let x=4;x<width/scale-4;x++)if(qr.isDark(y-4,x-4)){
 for(let j=0;j<scale;j++)for(let i=0;i<scale;i++){
  const pos=((y*scale+j)*width+x*scale+i)*4
  bitmap.data.set([12,46,40,255],pos)
 }
}
const png=PNG.sync.write(bitmap)
checkCode(png,base.href)
writeFileSync(out+'125_公网联机.png',png)
mkdirSync('qa/stills',{recursive:true})
const js=await build({stdin:{contents:"import {invitationCard,invitationCode} from './src/live/postcard.mjs';window.draw=invitationCard;window.qr=invitationCode",resolveDir:process.cwd()},
 define:{__LOCAL_TEST__:'false'},minify:true,bundle:true,write:false})
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--disable-gpu']})
try {
 const page=await browser.newPage({viewport:{width:1280,height:1740}})
 const calls=[],failed=[]
 await page.route('**/*',async route=>{
  const {origin,pathname}=new URL(route.request().url())
  assert.equal(origin,base.origin)
  if(pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><link rel=icon href="data:,"><body style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;background:#b7b6a9"><style>canvas{max-width:100%}dialog canvas{width:512px}</style>'})
  if(/^\/assets\/(photos|break(?:\/full)?)\/\w+\.(jpg|webp)$/.test(pathname)){
   calls.push(pathname)
   return route.fulfill({path:'docs'+pathname})
  }
  failed.push(pathname)
  await route.abort()
 })
 page.on('pageerror',e=>failed.push(e.message))
 await page.goto(base.href)
 await page.addScriptTag({content:js.outputFiles[0].text})
 for(const [name,hash,info,n] of cards){
  const spot=bySpot(n)
  const dest=base.href+'#'+hash
  await page.evaluate(([link,spot])=>{window.cancel=window.draw(link,null,spot)},[dest,spot])
  await page.locator('#sendCard [data-card=save]:enabled').waitFor()
  const [data,thumb,code]=await page.evaluate(dest=>{
   const c=document.querySelector('#sendCard canvas')
   const out=c.toDataURL()
   window.cancel()
   document.body.append(c)
   const img=document.createElement('canvas')
   img.width=540;img.height=700
   const g=img.getContext('2d')
   g.imageSmoothingQuality='high'
   g.drawImage(c,0,0,540,700)
   // Keep QR modules pixel aligned. Store the full-size code separately so
   // phones can present a sharp enlarged code without another network call.
   const qr=window.qr(dest),cells=qr.width/10
   const unit=Math.floor(185/cells),size=unit*cells
   g.fillStyle='#fbf7e9';g.fillRect(334,499,194,193)
   g.imageSmoothingEnabled=false
   g.drawImage(qr,Math.round(428-size/2),Math.round(595-size/2),size,size)
   return [out.split(',')[1],img.toDataURL('image/webp',0.90),qr.toDataURL()]
  },dest)
  const bytes=Buffer.from(data,'base64')
  assert(bytes.length>210000,'No campus picture on '+name)
  checkCode(bytes,dest)
  thumbs.push([name,hash,info,thumb,code])
  writeFileSync(out+'125_'+name+'.png',bytes)
 }
 await page.screenshot({path:'qa/stills/cards125.jpg',clip:{x:0,y:0,width:1280,height:1680},quality:90,type:'jpeg'})
 assert.deepEqual(failed,[])
 // Repeated covers may be satisfied from Chrome's decoded image cache.
 assert.equal(new Set(calls).size,22)
 const gallery=readFileSync('tools/invitations.html','utf8').replace('__HOME__',base.href).replace('__CARDS__',()=>JSON.stringify(thumbs))
 writeFileSync(out+'125_同学集合卡.html',gallery)
 console.log('✓ '+cards.length+' reusable codes, no meeting secrets. All images read from local project.')
}finally{await browser.close()}
