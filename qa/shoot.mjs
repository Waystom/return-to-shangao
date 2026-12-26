import {run} from './basic.mjs'
import assert from 'node:assert/strict'
await run(async(p)=>{
 await p.click('#start');await p.play()
 await p.shot('newgate')
 await p.do('hoops');await p.shot('lobby')
 await p.do('bbSolo')
 await p.waitForSelector('#bbShoot:visible')
 await p.shot('basket',860)
 for(let n=0;n<3;n++){
  let ms=[643,769,857][n]
  const b=p.locator('#bbShoot')
  await b.waitFor({state:'visible'})
  if(process.env.MOBILE){
   const box=await b.boundingBox()
   const client=await p.context().newCDPSession(p)
   await client.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:box.x+50,y:box.y+15}]})
   await p.waitForTimeout(ms)
   await client.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await client.detach()
  }else{
   await p.keyboard.down('Space')
   await p.waitForTimeout(ms)
   await p.keyboard.up('Space')
  }
  await p.waitForSelector('#bbShoot:disabled',{timeout:5000})
  await p.shot('fly'+n,750)
  await p.waitForSelector('#bbResult:not([hidden])',{timeout:5000})
  const result=await p.innerText('#bbResult')
  console.log(n,result)
  assert.ok(result.includes(n===2?'+3':'+2'),result)
  await p.shot('result'+n,100)
  await p.waitForSelector('#bbShoot:enabled',{timeout:6000})
  await p.shot('round'+n,550)
 }
 await p.locator('[data-do=challenge]').click()
 await p.shot('courtlink')
 await p.locator('#bbGame [data-do=leave]').first().click()
 await p.shot('back')
 await p.do('hoops');await p.selectOption('#bbCourts','c18');await p.do('bbSolo')
 await p.waitForSelector('#bbShoot:visible');await p.shot('inside',1000)
 await p.key('Escape')
 console.log('COURTS PASS')
})
