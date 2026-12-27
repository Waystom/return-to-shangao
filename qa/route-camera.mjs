// Real browser exercises for the in-world route camera. No account or uploads.
// When a public HTTPS origin is explicitly given, restrict to the two test guests.
import {run} from './basic.mjs'
import {checkCode} from './check-code.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'

const target=process.argv[2]?new URL(process.argv[2]):null
if(target)assert.ok(target.protocol==='https:'&&target.href===target.origin+'/')
const shotName=tag=>'qa/stills/'+(process.env.PREFIX||'')+tag
const lens=(p,k)=>p.click('#sgLens[open] [data-lens="'+k+'"]')
const route=(p,k)=>p.click('#sgRoute[open] [data-route="'+k+'"]')
const ready=(p,n)=>p.waitForSelector('#sgLens .snapFrame[data-people="'+n+'"] canvas')
const waitLine=(p,n)=>p.waitForFunction(n=>document.querySelector('.snapLobby b')?.textContent.includes(n+' / 8'),n)
async function shot(p,n,file){
 await ready(p,n)
 const info=await p.locator('.snapFrame canvas').evaluate(c=>{
  const pixels=c.getContext('2d').getImageData(0,0,c.width,c.height).data
  const test=new Set()
  for(let j=0;j<pixels.length;j+=116)test.add((pixels[j]<<8)+pixels[j+1])
  return [c.width,c.height,test.size,c.toDataURL('image/jpeg',.9).split(',')[1]]
 })
 assert.ok(info[0]===1440&&info[1]===810&&info[2]>100)
 writeFileSync(shotName(file)+'.jpg',Buffer.from(info[3],'base64'))
 console.log('✓ 1440×810',file,info[2])
}
await run(async(A,next)=>{
 const base=target?.origin||new URL(A.url()).origin
 const health=()=>A.evaluate(async()=>await(await fetch('/health')).json())
 const tag='#route=74.83.15'
 const frames=[],requests=[]
 const B=await next('',true),players=[A,B]
 if(target){
  await A.goto(base+'/',{timeout:60000})
  if((await health()).online!==0){console.log('Skip test while campus in use');return}
  await B.goto(base+'/',{timeout:60000})
  for(const p of players)p.setDefaultTimeout(60000)
 }
 const all=fn=>Promise.all(players.map(fn))
 for(const [i,p] of players.entries()){
  p.on('websocket',ws=>ws.on('framesent',e=>frames.push(e.payload)))
  p.on('request',r=>{if(!['GET','HEAD'].includes(r.method()))requests.push(r.method())})
  await p.fill('#guestNick',i?'夏荷':'子川')
  await p.goto(base+'/'+tag)
 }
 await route(A,'ask');await route(A,'start')
 const link=await A.inputValue('#routeURL')
 await route(A,'back')
 await B.goto(link);await route(B,'join')
 await all(p=>p.waitForSelector('.tripRow button:nth-child(2)'))
 await all(p=>route(p,'stamp'))
 await all(p=>p.waitForSelector('.routeSign.together span'))
 for(const p of players){
  await route(p,'enter')
  await p.waitForSelector('#ui:visible',{timeout:150000})
  await p.waitForSelector('#routeLens')
 }
 await A.waitForFunction(()=>document.getElementById('onlineCount')?.textContent.includes('2 人'))
 console.log('✓ real 3D guests entered bridge')
 await A.click('#routeLens')
 await shot(A,0,'snapEmpty')
 await A.shot('lensScenery')
 await lens(A,'me')
 await A.click('#sgLens [data-pose="1"]')
 assert.equal(await A.getAttribute('#sgLens [data-pose="1"]','aria-pressed'),'true')
 await shot(A,1,'snapPortrait')
 assert.ok(frames.every(f=>JSON.parse(f).t!=='snap'))
 await B.tap('#routeLens')
 await ready(B,0)
 await lens(A,'group')
 await waitLine(A,1)
 await B.waitForTimeout(140)
 assert.ok(await A.isDisabled('[data-lens=shoot]'))
 assert.ok(await B.isHidden('.snapLobby'))
 await B.tap('#sgLens [data-pose="2"]')
 await ready(B,1)
 await lens(B,'group')
 await all(p=>waitLine(p,2))
 await B.waitForFunction(()=>parseInt(document.querySelector('.snapLobby time')?.textContent)>70)
 await B.shot('lensJoined')
 await lens(B,'out')
 await waitLine(A,1)
 assert.ok(await A.isDisabled('[data-lens=shoot]'))
 await lens(B,'group')
 await all(p=>waitLine(p,2))
 const roster=(await A.locator('.snapLobby small span').allTextContents()).sort()
 assert.deepEqual(roster,['访客·子川','访客·夏荷'].sort())
 assert.ok(await B.isDisabled('#sgLens [data-pose="2"]'))
 if(target)assert.equal((await health()).online,2)
 await lens(A,'shoot')
 await all(p=>ready(p,2))
 await shot(A,2,'snapFriends');await shot(B,2,'snapFriendsMobile')
 await A.shot('lensClass');await B.shot('lensTouch')
 const get=A.waitForEvent('download')
 await lens(A,'download')
 await (await get).saveAs(shotName('snapDownload')+'.jpg')
 await lens(B,'close')
 await B.tap('#routeQuick')
 assert.equal(await B.locator('#sgRoute .routeScene.taken').count(),0)
 await lens(A,'put')
 await A.waitForSelector('.routeScene.taken')
 assert.ok((await A.getAttribute('.routeScene img','src')).startsWith('blob:'))
 await A.shot('lensRoute')
 await route(A,'getpic')
 const saved=A.waitForEvent('download')
 await A.click('#keepPic [data-keep=download]')
 assert.deepEqual(readFileSync(await (await saved).path()),readFileSync(shotName('snapDownload')+'.jpg'))
 await A.click('#keepPic [data-keep=close]')
 await route(A,'share');assert.equal(await A.inputValue('#routeURL'),link);await route(A,'back')
 await route(A,'close')
 await A.waitForSelector('#sgRoute[data-pane=exit]')
 await A.click('#sgRoute header [data-route=back]')
 assert.ok(await A.isVisible('.routeScene.taken'))
 await route(A,'next')
 await route(A,'stamp')
 await route(A,'next')
 await route(A,'stamp')
 await route(A,'ticket')
 const dl=A.waitForEvent('download')
 await A.click('#keepPic [data-keep=download]')
 const file=shotName('lensTicket')+'.png'
 await (await dl).saveAs(file)
 checkCode(file,base+'/'+tag)
 await A.click('[data-keep=close]')
 assert.deepEqual(requests,[])
 for(const m of frames.map(f=>JSON.parse(f))){
  if(m.t==='snap')assert.ok(Object.keys(m).every(k=>['t','op','rev','n','gesture'].includes(k)))
  assert.ok(!JSON.stringify(m).includes('data:image'))
 }
 await A.click('.routeStops [data-at="0"]')
 await route(A,'resetpic')
 assert.ok(!(await A.getAttribute('.routeScene img','src')).startsWith('blob:'))
 await all(p=>route(p,'close'))
 console.log('✓ One-shot opt-in and withdrawal, original and ticket PNG with public stops only, private preview, reset, no uploads')
})
