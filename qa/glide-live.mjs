import {run} from './basic.mjs'
import assert from 'node:assert/strict'
const mobile=!!process.env.MOBILE,pair=!!process.env.PAIR
const btn=(p,k)=>p.locator('#airfield [data-air="'+k+'"]:visible').first()
const act=(p,k)=>btn(p,k).click()
const see=(p,k)=>p.locator('#airfield[open][data-kind='+k+']').waitFor()
const shot=(p,k,ms=120)=>p.shot('fly-'+k,ms)
const go=async(p,n)=>{
 await p.fill('#guestNick',n);await p.click('#start');await p.play()
 await see(p,'aim');await p.waitForFunction(()=>__qa.details().complete)
}
const time=(p,a)=>p.waitForFunction(d=>__qa.live.flyer.data?.t>=d,a)
const sign=(p,k)=>p.evaluate(k=>__qa.live.flyer.state[k],k)
const layouts=[]
async function check(p){
 const bad=await p.evaluate(()=>{
  const a=document.querySelector('#airfield')
  const items=[a,...a.querySelectorAll('.glCast,.glCatch,.glBtns,.glScale,button,.glHeading,.glRow,.glSheet,.glStamps,.glRecord,.glPair,.glPlayback')]
  return items.filter(v=>v.clientWidth&&(v.scrollWidth>v.clientWidth+3||v.getBoundingClientRect().bottom>innerHeight+1||v.getBoundingClientRect().top<0)).map(v=>[a.dataset.kind,v.dataset.air||v.className||v.id,v.clientWidth,v.scrollWidth,v.getBoundingClientRect().bottom])
 })
 if(bad.length){console.log('overflow',bad);layouts.push(...bad)}
}
const ready=(p,m)=>p.waitForFunction(m=>__qa.live.flyer.state?.me===m&&__qa.live.flyer.state.group.length===2,m)
async function launch(p,touch){
 if(touch){
  await btn(p,'cast').tap()
  await p.waitForTimeout(668)
  await btn(p,'cast').tap()
 }else{
  await p.keyboard.down('Space')
  await p.waitForTimeout(727)
  await p.keyboard.up('Space')
 }
 await see(p,'flight')
 console.log('cast',await sign(p,'p'))
}
async function catchPlane(b){
 await see(b,'flight')
 const {lat,until}=await b.evaluate(()=>{
  const f=__qa.live.flyer.data.f
  return {lat:.5+(f.goal.y-144.4)*.0157,until:f.grabAt}
 })
 const lane=await b.locator('#glLane').boundingBox()
 await b.touchscreen.tap(lane.x+lat*lane.width,lane.y+lane.height*.52)
 await shot(b,'pursuit')
 await check(b)
 await time(b,until-.569)
 await btn(b,'reach').tap({timeout:1500})
 await shot(b,'caught',313)
}
await run(async(p,second)=>{
 await p.goto(new URL('#fly=1',p.url()).href)
 await go(p,'纸鸢')
 await check(p);await shot(p,'aim')
 console.log('ready')
 await act(p,'fold1');await act(p,'style1')
 await act(p,'left');await act(p,'down')
 await shot(p,'glide')
 await act(p,'right');await act(p,'up');await act(p,'fold0')
 let b
 if(process.env.DIRECT){
  b=await second('',true)
  await b.fill('#guestNick','风铃');await b.click('#start');await b.play()
  await b.waitForFunction(()=>__qa.details().complete)
 }
 await act(p,'invite');await p.locator('#sendCard [data-card=save]:enabled').waitFor()
 await shot(p,'qr')
 if(process.env.DIRECT){
  await p.click('#sendCard [data-do=sendCall]')
  await b.click('#myCalls')
  await b.waitForSelector('#callsInbox [data-do=goCall]')
  await shot(b,'inbox')
  await b.do('goCall')
  await see(b,'aim')
  await p.waitForSelector('#sendCard',{state:'hidden'})
 }else await p.locator('#sendCard [data-card=close]').click()
 if(pair&&!b){
  const code=await sign(p,'code')
  assert.match(code,/^[0-9a-f]{16}$/)
  b=await second('#fly='+code,true)
  await go(b,'风铃')
 }
 if(b){
  await ready(b,1);await ready(p,0)
  await shot(b,'receiver');await check(b)
  console.log('invited')
 }
 await launch(p,mobile)
 const show=async()=>{
  await shot(p,'leave',197);await check(p)
  await time(p,1.25);await shot(p,'ring')
  await act(p,'angle');await shot(p,'top')
  await act(p,'angle');await shot(p,'side')
 }
 await Promise.all([show(),...b?[catchPlane(b)]:[]])
 await see(p,'done');await check(p)
 const res=await sign(p,'result')
 console.log(res)
 await shot(p,'result')
 if(b){await see(b,'done');await shot(b,'duo');await check(b)}
 await act(p,'save');await p.locator('#keepPic img').waitFor()
 await p.waitForFunction(()=>document.querySelector('#keepPic img').naturalWidth>=900)
 await shot(p,'print')
 await p.click('#keepPic [data-keep=close]')
 await act(p,'replay');await see(p,'replay')
 await act(p,'slow');await act(p,'pause')
 const scr=await p.locator('#glScrub').boundingBox()
 await p.mouse.click(scr.x+scr.width*.33,scr.y+scr.height/2)
 await shot(p,'watch');await check(p)
 await act(p,'angle');await shot(p,'replay')
 await act(p,'back');await see(p,'done')
 if(pair)assert.equal(res.outcome,'caught')
 if(!b){
  await act(p,'land');await p.waitForFunction(()=>!__qa.live.flyer.on())
  await p.locator('#liveModal[data-page=compose]').waitFor()
  await shot(p,'story')
  await p.closePage()
 }else{
  await act(p,'next')
  await ready(b,0);await ready(p,1)
  assert.equal(await sign(p,'course'),1)
  await act(p,'exit')
  await b.waitForFunction(()=>__qa.live.flyer.state?.group.length===1)
  await act(b,'exit')
  await b.waitForFunction(()=>!__qa.live.flyer.on())
 }
 assert.deepEqual(layouts,[])
})
