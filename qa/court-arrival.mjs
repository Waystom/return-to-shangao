// Fresh temporary registration should preserve the shared court, including on touch devices.
import {randomUUID} from 'node:crypto'
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
await run(async(p)=>{
 const dest=new URL('/index.html#court=c1',p.url())
 await p.goto(dest.href)
 await p.waitForFunction(()=>document.querySelector('#load').innerText==='去投篮')
 await p.click('#accounts')
 await p.fill('#identify [name=name]','北架同学')
 await p.fill('#identify [name=password]',randomUUID())
 await p.click('#identify [type=submit]')
 await p.play()
 await p.waitForSelector('#liveModal:visible')
 const panel=await p.getAttribute('#liveModal','data-page')
 console.log('First panel on arrival for new registered player',panel)
 assert.equal(panel,'hoops')
 assert.equal(await p.inputValue('#bbCourts'),'c1')
 assert.equal(new URL(p.url()).hash,'')
 await p.closePage()
 console.log('✓ A new account entering from the basketball link keeps the invited court')
},true)
