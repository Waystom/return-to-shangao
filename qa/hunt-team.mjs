import {run} from './basic.mjs'
import {checkCode} from './check-code.mjs'
import {walkTo} from './walk-to.mjs'
import {yard,separation} from '../shared/yard.mjs'
import {turnPoints} from './trail.mjs'
import assert from 'node:assert/strict'
const hit=(p,k)=>p.locator('button[data-hunt="'+k+'"]:visible').last().click()
const id=process.argv[2]||'shelf',field=yard(id)
const state=a=>a.evaluate(()=>window.__qa.live.hunt.view)
const pose=a=>a.evaluate(()=>window.__qa.live.motion.getPose())
const wait=(a,q,timeout=15000)=>a.waitForSelector(q,{timeout})
async function inspect(b,width,height){
 await b.setViewportSize({width,height})
 await b.waitForFunction(([w,h])=>innerWidth===w&&innerHeight===h,[width,height],{timeout:4400})
 await b.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
 await b.waitForTimeout(150)
 const bad=await b.evaluate(()=>{
  const buttons=['.huntTag','.huntMini','.huntPing','.huntAbility','.huntSound','.huntStatus','.huntQuit','#touchWalk']
  const rect=buttons.map(s=>document.querySelector(s).getBoundingClientRect())
  let bad=[]
  for(const [i,r] of rect.entries()){
   if(r.left<0||r.right>innerWidth+.5||r.top<0||r.bottom>innerHeight+.5||r.width<30)bad.push([buttons[i],Math.round(r.x),Math.round(r.y),Math.round(r.width),Math.round(r.height)])
   for(let j=0;j<i;j++){
    const q=rect[j]
    if(q.left<r.right-1&&q.right>r.left+1&&q.top<r.bottom-1&&q.bottom>r.top+1)bad.push([buttons[i],buttons[j],[r.x,r.y,r.width,r.height],[q.x,q.y,q.width,q.height],[innerWidth,innerHeight]])
   }
  }
  return bad
 })
 if(bad.length||[320,390,844,568].includes(width))await b.shot('team'+width)
 console.log(width,height,JSON.stringify(bad))
 assert.deepEqual(bad,[])
}
await run(async(A,next)=>{
 const base=new URL(A.url()).origin
 await A.goto(base+'/#planes='+id+'&team=1')
 await wait(A,'[data-hunt=coop][aria-pressed=true]')
 await A.fill('#huntNick','松子')
 await hit(A,'team')
 await A.play()
 const link=await A.inputValue('#huntURL')
 assert.match(link,/team=1/)
 const B=await next(link.slice(base.length+1),true)
 await B.fill('#huntNick','月亮')
 await B.shot('teamInvite')
 await hit(B,'join')
 await B.play()
 await wait(A,'button[data-hunt=begin]:enabled')
 await hit(A,'begin')
 for(const p of [A,B])await wait(p,'#huntField[data-phase=planes]:visible')
 assert.ok(await A.evaluate(()=>window.__qa?.live.hunt.view.team),'Use dev build')
 const {planes}=await state(A)
 assert.deepEqual((await state(B)).planes,planes)
 assert.equal(planes.length,8)
 for(const [w,h] of [[320,568],[360,640],[390,844],[430,920],[568,320],[640,360],[844,390],[768,1024],[390,844]])await inspect(B,w,h)
 await hit(B,'ping')
 await A.locator('.huntToast').filter({hasText:'号点'}).waitFor({timeout:2900})
 await hit(A,'map')
 await A.shot('teamSignal')
 await hit(A,'map')
 await hit(B,'hint')
 await B.locator('.huntToast').filter({hasText:'金色纸屑'}).waitFor({timeout:2700})
 assert.equal((await state(B)).bonus,0)
 console.log('✓ Co-op invitations, responsive controls, rally on teammate minimap, hint')
 const sorted=planes.slice().sort((a,b)=>a.x-b.x)
 async function part(a,list,tag){
  for(let i=1;i<=4;i++){
   const p=await pose(a)
   list.sort((x,y)=>separation(p,x)-separation(p,y))
   const q=list.shift(),route=turnPoints(field,p,q,5)
   const r=await walkTo(a,route,q)
   assert.ok(separation(r,q)<2)
   await wait(a,'#huntField.aimed',4200)
   if(i===1)await a.shot('teamPick'+tag)
   await hit(a,'catch')
   await a.waitForFunction(n=>{
    const v=__qa.live.hunt.view
    return v.group.find(q=>q.n===v.me).score===n
   },i,{timeout:5200})
  }
 }
 await Promise.all([part(A,sorted.slice(0,4),'A'),part(B,sorted.slice(4),'B')])
 for(const a of [A,B]){
  await wait(a,'#sgHunt[open][data-mode=end]')
  const v=await state(a)
  assert.equal(v.reason,'planes')
  assert.equal(v.found.length,8)
  assert.equal(v.bonus,0)
  assert.deepEqual(v.group.map(m=>m.score),[4,4])
 }
 await hit(B,'stats')
 assert.equal(await B.locator('.huntLog li').count(),8)
 await Promise.all([A.shot('teamResult'),B.shot('teamStars')])
 await hit(A,'result')
 const got=A.waitForEvent('download')
 await A.click('#keepPic [data-keep=download]')
 const file='qa/stills/TeamRun.png'
 await (await got).saveAs(file)
 checkCode(file,base+'/#planes='+id+'&team=1')
 await A.click('#keepPic [data-keep=close]')
 await hit(A,'again')
 await hit(B,'again')
 await wait(A,'#huntField:visible')
 assert.ok((await state(A)).planes.every(Boolean))
 await hit(A,'quit');await hit(A,'quit')
 await B.waitForFunction(()=>__qa.live.hunt.view.group.length===1)
 assert.ok(await B.isVisible('#huntField:visible'))
 await hit(B,'quit');await hit(B,'quit')
 await wait(B,'#schoolHud:visible')
 console.log('✓ Two paths, 4 + 4 picks, same scores, neutral QR, fresh game and continue after teammate quits')
},false)
