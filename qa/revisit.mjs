import {statSync} from 'node:fs'
import {chunkBytes} from '../shared/chunk.mjs'
import {run} from './basic.mjs'
import {Store} from '../server/store.mjs'
import {authenticate} from '../server/auth.mjs'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'

await run(async(p,another,path)=>{
 const db=new Store(path)
 try{
  const u=(await authenticate(db,{t:'register',name:'南窗',password:randomUUID()}))()
  for(let i=0;i<35;i++){
   db.addStory({owner:u.id,id:randomUUID(),visibility:i===34?'private':'public',at:Date.now()-10000+i,pose:u.pose,title:'夏天的球场 '+i,text:'体育课后的下午 '+i})
  }
 }finally{db.close()}
 const smooth=process.argv.includes('--mobile')
 if((await p.getAttribute('#coverGraphics','aria-pressed')==='true')!==smooth)await p.click('#coverGraphics')
 const suffix=smooth?'2':''
 const boot=['first125.bin','ink125.webp','world125.bin']
 const expected=[...boot,'leaves125.bin',smooth?'shade125s.bin':'shade125.bin','daylightp'+suffix+'.bin','paper'+suffix+'.webp'].map(name=>statSync('docs/assets/'+name).size)
 const expectedBytes=expected.reduce((a,b)=>a+b,0)
 const expectedParts=expected.reduce((a,b)=>a+Math.ceil(b/chunkBytes),0)
 assert.ok(expectedBytes<(smooth?10600000:16500000))
 assert.ok(boot.reduce((n,k)=>n+statSync('docs/assets/'+k).size,0)<4600000)
 console.log(smooth?'smooth':'detail',expectedBytes,expectedParts)
 const reads=[]
 p.on('websocket',socket=>socket.on('framesent',e=>{
  const m=JSON.parse(e.payload)
  if(m.t==='read')reads.push(m.id)
 }))
 for(let k=0;k<2;k++){
  if(k)await p.reload()
  const start=performance.now()
  await p.click('#start');await p.play()
  await p.waitForFunction(()=>document.getElementById('detailNote').textContent.includes('已就绪'))
  const assets=await p.evaluate(()=>performance.getEntriesByType('resource').filter(v=>v.name.includes('?v=')).map(v=>[v.name.split('/').at(-1).replace(/\?v=[a-f0-9]+&part=/,' #'),v.transferSize,v.encodedBodySize]))
  console.log(k?'Revisit':'First visit',Math.round(performance.now()-start),'ms',assets)
  assert.equal(assets.length,expectedParts)
  assert.equal(assets.reduce((n,r)=>n+r[2],0),expectedBytes)
  assert.ok(assets.every(([,bytes])=>k?bytes===0:bytes>1000))
  await p.key('y')
  await p.waitForSelector('#liveModal[data-page=journal] .entry')
  assert.equal(await p.locator('.entry').count(),32)
  assert.equal(await p.getByText('夏天的球场 34',{exact:true}).count(),0)
  await p.do('nextStories')
  assert.equal(await p.locator('.entry').count(),2)
  await p.getByText('夏天的球场 0',{exact:true}).click()
  await p.locator('.storySheet p').filter({hasText:'体育课后的下午 0'}).waitFor({timeout:5000})
  assert.equal(reads.length,k+1)
  await p.do('back')
  assert.equal(await p.locator('.entry').count(),2)
  await p.do('prevStories')
  assert.equal(await p.locator('.entry').count(),32)
  await p.closePage()
 }
 console.log('ASSET CACHE / STORY INDEX PASS')
})
