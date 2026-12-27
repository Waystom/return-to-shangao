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
const [title,src,n,,,time]=album.find(v=>v[2]===83)
const cards=[
 ['课间活动单','play'],['课间公开局','play=open'],['结伴散步','stroll'],
 ['三号楼捉迷藏','hide=wing'],['合作找纸飞机','planes=shelf&team=1'],['双人羽毛球','bird=rally'],
 ['操场踢球','kick=field'],['课间投篮','court=c1'],['放学骑一程','ride=gate'],
 ['回校路线','route=15.83.74'],['课间广播','radio'],['窗台手记邀请','note=83',{src,place:title.replaceAll('＊',''),n,day:periods[time+1]}],
 ['三号楼回班邀请','room=3-1-2'],['毕业合影邀请','room=3-1-2&photo=1']
]
mkdirSync('qa/stills',{recursive:true})
const js=await build({stdin:{contents:"import {invitationCard} from './src/live/postcard.mjs';window.draw=invitationCard",resolveDir:process.cwd()},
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
 for(const [name,hash,spot] of cards){
  const dest=base.href+'#'+hash
  await page.evaluate(([link,spot])=>{window.cancel=window.draw(link,null,spot)},[dest,spot])
  await page.locator('#sendCard [data-card=save]:enabled').waitFor()
  const data=await page.evaluate(()=>{
   const c=document.querySelector('#sendCard canvas')
   const out=c.toDataURL()
   window.cancel()
   document.body.append(c)
   return out.split(',')[1]
  })
  const bytes=Buffer.from(data,'base64')
  assert(bytes.length>210000,'No campus picture on '+name)
  checkCode(bytes,dest)
  writeFileSync(out+'124_'+name+'.png',bytes)
 }
 await page.screenshot({path:'qa/stills/cards124.jpg',clip:{x:0,y:0,width:1280,height:1000},quality:90,type:'jpeg'})
 assert.deepEqual(failed,[])
 // Repeated covers may be satisfied from Chrome's decoded image cache.
 assert.equal(new Set(calls).size,12)
 console.log('✓ '+cards.length+' reusable codes, no meeting secrets. All images read from local project.')
}finally{await browser.close()}
