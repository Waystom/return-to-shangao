import {run} from './basic.mjs'
import {guestText} from '../src/live/nametags.mjs'
import assert from 'node:assert/strict'
const text=s=>({id:'g-'+s,guest:true,name:'访客·'+s})
const a=text('012a427e'),b=text('aa23427e')
assert.equal(guestText(a,[a,b]),'访客 2A427E')
assert.equal(guestText(a,[a]),'访客 427E')
assert.equal(guestText({...a,name:'访客·江边'},[a,b]),'访客·江边')
await run(async p=>{
 await p.click('#start');await p.play()
 const report=await p.evaluate(()=>{
  const q=__qa,s=q.live.session,m=q.live.motion
  if(m.third)m.action('view')
  m.weather.chooseSky('clear');m.weather.choose(0)
  q.pos(.268,-68.4,Math.PI,.017,0,0,58)
  const view=q.cam(),self=m.getPose()
  for(let i=0;i<19;i++){
   const id='g-'+(0x42d5d16+i*173947).toString(16).padStart(8,'a')
   const x=(i%5-2)*1.34+(i>5?.72:0),y=self.y-6.3-2.18*Math.floor(i/5)
   const r={id,name:['访客·南风吹','一粒叶子','三号楼靠窗的小陈',null,'常青树'][i]||'访客·'+id.slice(2),pose:{...self,x,y,yaw:0},guest:i%4!==1&&i!==2,
    look:{skin:i%4,hair:i%3,uniform:i%4,bag:1}}
   if(i===1)s.account.friends.push({id,status:'friend'})
   if(i===3||i===0)m.event({t:'chat',id,text:i===0?'食堂门口等我呀！':'帮我去球场占个位置，我们等下去投篮！'})
   s.players.set(id,r)
   q.draw()
  }
  q.draw();q.settle()
  const spots=[]
  function read(){
   const rows=[]
   q.scene().traverseVisible(o=>{
    if(!o.isSprite||!o.userData.tag)return
    const at=o.position.clone().project(view),distance=-o.position.clone().applyMatrix4(view.matrixWorldInverse).z
    const w=o.scale.x*view.projectionMatrix.elements[0]*.5*innerWidth/distance,h=o.scale.y*view.projectionMatrix.elements[5]*.5*innerHeight/distance
    const x=(at.x+1)*innerWidth*.5,y=(1-at.y)*innerHeight*.5
    const tag=o.userData.tag
    rows.push({kind:tag,name:o.userData.text,l:x-w/2,r:x+w/2,t:y-h/2,b:y+h/2})
   })
   spots.push(rows)
  }
  for(const a of [0,.135,-.316,-.084,.12,.217,.294,0]){
   q.pos(.268,-68.4,Math.PI+a,.017,0,0,58);q.draw();read()
  }
  return spots
 })
 const entries=report.flat()
 assert.ok(entries.some(o=>o.kind==='friend'))
 assert.ok(entries.some(o=>o.kind==='chat'))
 assert.ok(entries.some(o=>o.kind==='guest'))
 for(const row of report){
  for(const [i,a] of row.entries()){
   for(const b of row.slice(i+1)){
    assert.ok(a.r<b.l||a.l>b.r||a.t>b.b||a.b<b.t,JSON.stringify([a,b]))
   }
  }
 }
 console.log('✓ 19 visitors, 8 camera directions and '+entries.length+' unoccluded labels',report[0].map(({name})=>name))
 await p.shot('names-grid')
})
