import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {rooms} from '../shared/rooms.mjs'
import {defaultRoom,meetingHash,meetingRoom} from '../src/live/meeting-room.mjs'
import {checkCode} from './check-code.mjs'

for(const id of rooms.keys())assert.equal(meetingRoom('#'+meetingHash(id)),id)
assert.equal(meetingRoom('#play'),defaultRoom)
for(const h of ['#play=1-1-1','#play=4-2-1','#play=2-3-1&seat=1','#room=3-1-2','#play=<img>','#play=%00'])assert.equal(meetingRoom(h),'')
const pick=(p,k,v)=>p.click('#classPicker [data-pick="'+k+'"]'+(v?'[data-value="'+v+'"]':''))
const choice=(p,k)=>p.click('#recess [data-choice="'+k+'"]')
const menu=p=>p.waitForSelector('#recess[open]')
const links=p=>p.locator('#recess a').evaluateAll(all=>all.map(a=>a.hash))
const noModel=p=>p.evaluate(()=>performance.getEntriesByType('resource').every(a=>!a.name.includes('assets/world')&&!a.name.includes('.bin?')))
await run(async(A,newPlayer)=>{
 const base=new URL(A.url()).origin+'/'
 await A.goto(base+'#play');await menu(A)
 await A.fill('#recessNick','叶子')
 const initial=await links(A)
 await choice(A,'place')
 await pick(A,'wing',1)
 assert.equal(await A.locator('#classPicker [data-pick=number]:enabled').count(),1)
 assert.equal(await A.getAttribute('#classPicker [data-pick=number]:enabled','data-value'),'4')
 await A.key('Escape');await A.waitForSelector('#classPicker',{state:'hidden'})
 assert.deepEqual(await links(A),initial)
 await choice(A,'place')
 const valid=await A.evaluate(()=>{
  const el=document.querySelector('#classPicker'),out=[]
  for(let k=1;k<=3;k++)for(let floor=1;floor<=5;floor++){
   el.querySelector('[data-pick=wing][data-value="'+k+'"]').click()
   el.querySelector('[data-pick=floor][data-value="'+floor+'"]').click()
   for(const b of el.querySelectorAll('[data-pick=number]:enabled')){
    b.click()
    if(b.getAttribute('aria-pressed')!=='true')throw Error('room cannot be selected')
    out.push([k,floor,b.dataset.value].join('-'))
   }
  }
  return out
 })
 assert.deepEqual(valid.sort(),[...rooms.keys()].sort())
 await pick(A,'wing',2);await pick(A,'floor',3);await pick(A,'number',4)
 await A.shot('pickRoom')
 await pick(A,'apply')
 assert.equal(await A.inputValue('#recessNick'),'叶子')
 const address=base+'#play=2-3-4'
 assert.equal(A.url(),address)
 const selected=await links(A)
 assert.deepEqual(selected,initial.map(h=>h.replace('3-1-2','2-3-4')))
 await A.context().grantPermissions(['clipboard-read','clipboard-write'])
 for(const [item,expect] of [['all',address],['room',base+'#room=2-3-4'],['chalk',base+'#room=2-3-4&board=1'],['group',base+'#room=2-3-4&photo=1']]){
  await A.click('#recess [data-copy-choice="'+item+'"]')
  await A.waitForFunction(async expected=>await navigator.clipboard.readText()===expected,expect)
 }
 await choice(A,'card');await A.waitForSelector('#sendCard [data-card=save]:enabled')
 const got=A.waitForEvent('download')
 await A.click('#sendCard [data-card=save]')
 const file='qa/stills/meetingCard.png'
 await (await got).saveAs(file)
 checkCode(file,address)
 await A.key('Escape');await A.waitForSelector('#sendCard',{state:'hidden'})
 const B=await newPlayer('#play=2-3-4',true)
 await menu(B);assert.deepEqual(await links(B),selected)
 assert.equal(await B.inputValue('#recessNick'),'')
 for(const [w,h] of [[320,568],[568,320],[390,844]]){
  await B.setViewportSize({width:w,height:h})
  await B.tap('#recess [data-choice=place]');await B.waitForSelector('#classPicker[open]')
  const fits=await B.locator('#classPicker').evaluate(d=>d.scrollWidth<=d.clientWidth+1&&d.scrollHeight<=d.clientHeight+1)
  await B.shot('pickRoom'+w,100)
  assert.ok(fits,'room picker size '+w)
  await pick(B,'reset');await pick(B,'cancel')
  assert.deepEqual(await links(B),selected)
 }
 await B.shot('meetingSheet')
 assert.ok(await noModel(A)&&await noModel(B))
 console.log('✓ 52/52 rooms, safe parsing, desktop/touch layouts, cancellation, QR and deep links before login or model')
 if(process.argv.includes('--light'))return
 await choice(A,'room');await A.play()
 await A.waitForSelector('.classTitle')
 assert.match(await A.textContent('.classTitle'),/二号楼.*3 层.*第 4 间/)
 await choice(B,'chalk');await B.play();await B.waitForSelector('#chalkPaper')
 assert.match(await B.textContent('.boardTop'),/二号楼.*3 层.*第 4 间/)
 await A.closePage();await A.key('Tab');await A.do('activities')
 await menu(A)
 await choice(A,'group')
 await A.waitForSelector('[data-do=year-join]')
 assert.match(await A.innerText('#liveModal'),/二号楼.*3 层.*第 4 间/)
 await A.do('year-join')
 await B.closePage();await B.key('Tab');await B.do('activities');await menu(B)
 await choice(B,'group')
 await B.waitForSelector('[data-do=year-join]');await B.do('year-join')
 for(const p of [A,B])await p.waitForFunction(()=>document.querySelectorAll('.yearRoster>span').length===2)
 console.log('✓ Selected class reached from room, blackboard and opt-in group photo by two guests')
})
