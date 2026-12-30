// Local development bundle. Simulate bad high resolution ink, restoring from
// low data usage, profile changes during transfer, and one admission only.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const entry=['world125.bin','first125.bin','ink125.webp']
await run(async p=>{
 const names=[],bad='paper2.webp'
 let ready=0,first=true
 p.on('websocket',s=>s.on('framereceived',f=>{if(typeof f.payload==='string'&&JSON.parse(f.payload).t==='welcome')ready++}))
 p.on('request',r=>{if(r.url().includes('?v='))names.push(new URL(r.url()).pathname.split('/').pop())})
 // Invalid image but HTTP and size are valid. The renderer should retain its
 // current texture. Retry only the file with the decoding problem.
 await p.route('**/assets/'+bad+'?v=*',async route=>{
  if(!first)return route.continue()
  first=false
  const res=await route.fetch(),raw=await res.body()
  raw.fill(0,0,48)
  await route.fulfill({response:res,body:raw})
 })
 if(!await p.locator('#coverGraphics').evaluate(el=>el.getAttribute('aria-pressed')==='true'))await p.click('#coverGraphics')
 if(await p.getAttribute('#entryData','aria-pressed')!=='true')await p.click('#entryData')
 await p.reload()
 assert.equal(await p.getAttribute('#entryData','aria-pressed'),'true')
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().ready)
 const state=()=>p.evaluate(()=>__qa.details())
 assert.deepEqual(names.slice().sort(),entry.slice().sort())
 assert.equal((await state()).saving,true)
 const dimensions=()=>p.evaluate(()=>[__qa.campusPrint.value.image.width,__qa.contactSettings.contactAtlas.value.image.width,__qa.lighting.field.value.image.height])
 assert.deepEqual(await dimensions(),[1024,256,216])
 const here=()=>p.evaluate(()=>{const {px,py,up}=__qa.get();return [px,py,up]})
 const where=await here()
 await p.key('i')
 await p.locator('#limitData:visible').click()
 await p.waitForFunction(()=>__qa.details().miss.length===1&&__qa.details().active.length===0)
 assert.deepEqual((await state()).miss,['ink'])
 assert.deepEqual(await dimensions(),[1024,2048,432])
 assert.equal(await p.locator('#moreDetail').isVisible(),true)
 await p.click('#moreDetail')
 await p.waitForFunction(()=>__qa.details().complete)
 assert.equal(names.filter(v=>v===bad).length,2)
 assert.deepEqual(await dimensions(),[2048,2048,432])
 await p.click('#graphics')
 await p.waitForFunction(()=>__qa.details().complete)
 assert.deepEqual(await dimensions(),[4096,4096,864])
 assert.deepEqual(await here(),where)
 assert.equal(names.filter(n=>n==='leaves125.bin').length,1)
 assert.equal(names.filter(n=>n==='world125.bin').length,1)
 assert.equal(ready,1)
 await p.shot('detail-gear')
 await p.click('#close')
 console.log('Low data, texture retry, detail switch without location reset',names)
})
