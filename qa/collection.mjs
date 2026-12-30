import {chromium} from 'playwright-core'
import {readFileSync,mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
import {checkCode} from './check-code.mjs'
const data=JSON.parse(readFileSync('tools/invitations.json'))
const origin=new URL(process.argv[2]).origin
const file=resolve(process.argv[3]||'125_同学集合卡.html')
const errors=[],seen=new Set(),irregular=[]
const browser=await chromium.launch({executablePath:process.env.CHROME||'/usr/bin/google-chrome',args:['--disable-gpu']})
try{
 const page=await browser.newPage()
 page.on('pageerror',e=>errors.push(e.message))
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Remote asset')})
 await page.goto(pathToFileURL(file).href)
 await page.addScriptTag({path:resolve('node_modules/jsqr/dist/jsQR.js')})
 mkdirSync('qa/stills',{recursive:true})
 for(const [width,height] of [[1220,810],[390,844],[320,640],[768,1024]]){
  await page.setViewportSize({width,height})
  for(const tab of await page.locator('nav button').all()){
   await tab.click()
   for(const b of await page.locator('#picks button').all()){
    await b.click()
    const i=+await b.getAttribute('value')
    const [name,hash]=data[i],dest=origin+'/#'+hash
    assert.equal(await page.innerText('#title'),name)
    assert.equal(await page.locator('#enter').getAttribute('href'),dest)
    const result=await page.evaluate(async check=>{
     const el=document.querySelector('#card')
     await el.decode()
     const wide=[...document.querySelectorAll('body,button,main,h1,.bar,nav')].filter(k=>k.scrollWidth>k.clientWidth+2)
     if(wide.length)return {clip:wide.map(e=>e.tagName+' '+e.className)}
     if(check){
      const can=document.createElement('canvas'),ctx=can.getContext('2d')
      can.width=el.naturalWidth;can.height=el.naturalHeight
      ctx.drawImage(el,0,0)
      return {url:jsQR(ctx.getImageData(0,0,can.width,can.height).data,can.width,can.height)?.data}
     }
     return {}
    },!seen.has(i))
    assert.ok(!result.clip,JSON.stringify([width,name,result.clip]))
    if(!seen.has(i)){
     if(result.url!==dest)irregular.push(name)
     const qr=await page.locator('#scan').getAttribute('src')
     checkCode(Buffer.from(qr.split(',')[1],'base64'),dest)
    }
    seen.add(i)
    if((width===390&&i===2)||(width===1220&&i===1)){
     await page.screenshot({path:'qa/stills/collection'+width+'.jpg',fullPage:true,quality:90})
    }
   }
  }
 }
 await page.click('#zoom')
 assert.equal(await page.isVisible('dialog[open]'),true)
 await page.keyboard.press('Escape')
 assert.equal(await page.isVisible('dialog[open]'),false)
 await page.evaluate(()=>{Object.defineProperty(navigator,'clipboard',{value:null});document.execCommand=()=>false})
 await page.click('#copy')
 assert.equal(await page.isVisible('#link'),true)
 assert.equal(await page.inputValue('#link'),await page.locator('#enter').getAttribute('href'))
 assert.equal(seen.size,data.length)
 assert.deepEqual(irregular,[])
 assert.deepEqual(errors,[])
 console.log('PASS',seen.size,'offline cards, scan, activity, fallback copy, 4 layouts')
}finally{await browser.close()}
