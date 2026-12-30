// Invitation labels must follow the current fragment, including same-tab changes.
// Exercise the lightweight paths with WebGL unavailable and without downloading the model.
import {run} from './basic.mjs'
import assert from 'node:assert/strict'
await run(async(A,second)=>{
 const B=await second('',true)
 await B.addInitScript(()=>{
  const get=HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext=function(kind,...args){
   if(kind==='webgl2'||kind==='webgl')return null
   return get.call(this,kind,...args)
  }
 })
 await B.goto(new URL('/index.html#room=3-1-2&board=1',A.url()).href)
 const visit=async hash=>{await B.evaluate(hash=>{location.hash=hash},hash)}
 const wait=label=>B.waitForFunction(label=>document.getElementById('load')?.textContent===label,label)
 const play='#recess[open]'
 const light=async p=>assert.equal(await p.evaluate(()=>performance.getEntriesByType('resource').filter(r=>/\.bin\?/.test(r.name)).length),0)
 await B.waitForSelector('#guestNick:visible')
 assert.match(await B.innerText('#coverLead'),/三号楼/)
 await visit('room=3-1-2&seat=19');await wait('去找同桌')
 for(const [hash,label,where] of [
  ['court=c1','去投篮','食堂前 · 中场北架'],['court=c15','去投篮','生活区'],
  ['court=c18','去投篮','体艺馆'],['kick=field','去踢球','田径场'],
  ['stroll','结伴散步','结伴散步'],['court=missing','走进校园','多人在线']
 ]){
  await visit(hash)
  await B.waitForFunction(([label,where])=>document.getElementById('load').textContent===label&&
   document.getElementById('coverLead').textContent.includes(where),[label,where])
  assert.equal(await B.isVisible('#coverPlay'),hash==='court=missing')
  if(hash==='court=c1')await B.shot('basketLink')
 }
 for(const [hash,label,art] of [
  ['fly=1','去西看台','fly'],['race=100','去起跑线','race'],['race=400','去起跑线','relay'],
  ['stone=1','去石桌旁','stone'],['hall=1','去报告厅','stage'],['dinner=1','去食堂','dinner'],
  ['dinner=1-075','去同桌旁','dinner'],['kick=field','去踢球','kick'],['stroll','结伴散步','river'],
  ['dinner=no','走进校园','']
 ]){
  await visit(hash);await wait(label)
  const css=await B.locator('#cover').evaluate(el=>getComputedStyle(el).backgroundImage)
  assert.ok(css.includes(art?'break/full/'+art+'.webp':'photos/02d1.jpg'),[hash,css])
  if(['fly','stage','dinner','relay'].includes(art))await B.shot('invite-'+art,160)
 }
 for(const [w,h] of [[1366,768],[320,568],[744,1024]]){
  await B.setViewportSize({width:w,height:h})
  for(const [hash,label,art] of [['hall=1','去报告厅','stage'],['fly=1','去西看台','fly'],['dinner=1','去食堂','dinner']]){
   await visit(hash);await wait(label)
   await B.shot('invite-'+w+'-'+art,120)
  }
 }
 await visit('');await wait('走进校园')
 await light(B)
 console.log('✓ Fixed basketball links show the selected basket, soccer and stroll show their actions, unknown courts return to the regular entrance')
 await visit('play');await B.waitForSelector(play)
 assert.equal(await B.evaluate(()=>document.activeElement.id==='recessNick'),false)
 for(const [w,h] of [[320,568],[360,640],[375,667],[390,844],[412,915],[568,320],[844,390]]){
  await B.setViewportSize({width:w,height:h})
  const bounds=await B.locator('#recess').evaluate(el=>{
   const [left,nick,back]=[...el.querySelector('header').children].map(k=>k.getBoundingClientRect())
   return [el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight,nick.x-left.right,back.x-nick.right,el.getBoundingClientRect().right-innerWidth]
  })
  assert.ok(bounds[0]<2&&bounds[1]<2&&bounds[2]>=0&&bounds[3]>=0&&bounds[4]<2,'overlap '+[w,h,bounds])
  const feet=await B.locator('#recess footer button').evaluateAll(nodes=>nodes.map(b=>{
   const r=b.getBoundingClientRect()
   return [r.left,r.right,r.top,r.bottom,Math.min(r.right,innerWidth)-r.left,b.scrollWidth-b.clientWidth]
  }))
  for(let i=0;i<feet.length;i++){
   const [l,r,t,b,wid,diff]=feet[i]
   assert.ok(l>=0&&r<=w&&t>=0&&b<=h&&wid>=29&&diff<=1,'clipped '+[w,h,i,feet])
   for(const [x,y,u,v]of feet.slice(i+1))assert.ok(r<=x||y<=l||b<=u||v<=t,'overlap '+[w,h,i,feet])
  }
  console.log('SIZE',w,h,bounds.map(Math.round))
  if([320,390,568,844].includes(w))await B.shot('activities'+w,80)
 }
 await B.tap('#recess [data-choice=back]')
 await B.waitForSelector('#widePlay')
 await B.shot('coverWide',100)
 await B.tap('#widePlay')
 await B.setViewportSize({width:390,height:844})
 await B.fill('#recessNick','晴川');await B.key('Enter')
 await B.tap('#recess [data-choice=quiz]')
 await B.waitForSelector('#findGame[data-phase=pin][open]')
 await B.tap('[data-find=close]')
 assert.equal(await B.inputValue('#guestNick'),'晴川')
 await B.waitForSelector('#coverPlay')
 await B.tap('#coverPlay')
 assert.equal(await B.inputValue('#recessNick'),'晴川')
 await B.tap('[data-choice=back]')
 await B.waitForSelector('#coverPlay')
 await light(B)
 let requests=0
 B.on('websocket',()=>requests++)
 await B.tap('#coverPlay');await B.tap('[data-choice=room]')
 await B.waitForSelector('#visitLight[open]')
 await B.waitForFunction(()=>document.querySelector('.lightImage img')?.naturalWidth>0)
 await B.shot('liteRoom')
 assert.match(await B.innerText('.lightImage'),/三号楼/)
 await B.tap('[data-light=photos]');await B.waitForSelector('#viewer')
 assert.match(await B.innerText('#photoName'),/最后一排/)
 await B.tap('#exitviewer')
 await B.tap('#guestLook');await B.waitForSelector('#visitLight[open]')
 await B.tap('[data-light=quiz]');await B.waitForSelector('#findGame[open]')
 await B.tap('[data-find=close]');await B.waitForSelector('#coverPlay')
 await visit('spot=2&time=1&sky=rain&write=1')
 await B.waitForSelector('#visitLight[open]');assert.match(await B.innerText('.lightImage'),/倒影/)
 await B.key('Escape');await B.waitForSelector('#visitLight',{state:'hidden'})
 await B.tap('#accounts');await B.fill('#identify [name=name]','无法启动')
 await B.fill('#identify [name=password]','noWebGL-test')
 await B.click('#identify button[type=submit]');await B.waitForSelector('#visitLight[open]')
 assert.equal(requests,0);await light(B)
 console.log('✓ 缺少三维支持时不请求模型、不注册、不占服务器名额，教室与泮池分流到原照片')
 await A.click('#coverPlay')
 await A.fill('#recessNick','春分')
 await A.shot('activitiesDesk')
 await A.key('Escape');await A.waitForSelector('#coverPlay')
 assert.equal(await A.inputValue('#guestNick'),'春分')
 await light(A)
 console.log('✓ 同页切换邀约、横竖屏可达、可选昵称、无 WebGL 仍可游玩寻景')
})
