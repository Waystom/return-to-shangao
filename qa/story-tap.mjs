import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {run} from './basic.mjs'
import {Store} from '../server/store.mjs'
import {spawn} from '../server/validate.mjs'
await run(async(p,next,path)=>{
 const db=new Store(path),owner=randomUUID(),name='晚霞'
 try{
  db.register({id:owner,name,alias:name,salt:Buffer.alloc(16),verifier:Buffer.alloc(32),look:{}})
  const point=spawn()
  for(let i=1;i<=47;i++){
   const x=point.x-.4+(i%5)*.12,y=point.y+1.7
   const pose={...point,x,y,z:i===45?point.z+4:point.z,zone:i===46?'street':'campus'}
   const visibility=i===47?'private':'public'
   db.addStory({id:randomUUID(),owner,pose,at:Date.now()+i,title:'校门口的风 '+i,visibility,text:'车铃响过，我们说好在校门口见。'})
  }
  for(let i=0;i<2;i++){
   db.addStory({id:randomUUID(),owner,pose:{...point,x:point.x+(i?3:-3),y:point.y+6},at:Date.now(),title:i?'回家那趟车':'夕阳下的门牌',visibility:'public',text:'校门外的梧桐。'})
  }
 }finally{db.close()}
 await p.click('#start');await p.play()
 console.log('Current',await p.evaluate(()=>[__qa.live.motion.getPose(),__qa.live.motion.near().map(o=>o.label)]))
 await p.waitForFunction(()=>document.querySelector('#interact').textContent.includes('44 篇故事'))
 await p.shot('nearGate')
 await p.key('q')
 await p.waitForFunction(()=>document.querySelector('.storySummary')?.textContent.includes('44 篇'))
 assert.equal(await p.locator('.entry').count(),32)
 await p.shot('storyList')
 await p.locator('[data-do=nextStories]').first().click()
 assert.equal(await p.locator('.entry').count(),12)
 await p.locator('.entry').first().click()
 await p.waitForSelector('.storySheet')
 await p.do('back')
 assert.equal(await p.locator('.entry').count(),12)
 await p.do('all')
 assert.match(await p.innerText('.storySummary'),/48 篇/)
 console.log('✓ 44 same-site posts grouped, second page, back, all stories. Other level, street and private stay out.')
},true)
