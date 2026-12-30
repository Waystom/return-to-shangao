import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {byCourt,simulate} from '../shared/shot.mjs'
// Rewind a deterministic spectator clock on a disposable server. No shot
// or score is submitted. The kinematics path is the same as in a real game.
await run(async p=>{
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 await p.evaluate(()=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  document.getElementById('ui').hidden=true
  if(q.live.motion.third)q.live.motion.action('view')
  q.live.motion.weather.choose(0)
  q.live.motion.weather.chooseSky('clear');q.setTime(0)
 })
 const rest=new Map()
 for(const [id,t,i=2,k=.765] of [
  ['c20',-500],['c20',54],['c20',112],['c20',558],['c20',54],
  ['c1',-500],['c1',43],['c1',54],['c1',116],['c1',202],
  ['c11',39,0,.906],['c19',83],['c22',121,1,.631]
 ]){
  const c=byCourt.get(id)
  const shot=simulate(c,i,k)
  assert.ok(shot.made,'miss')
  const state=await p.evaluate(({c,t,i,k,made})=>{
   const clock=Date.now
   try{
    const q=__qa,session=q.live.session,nets=q.scene().userData.basketNets
    const stage=1e8+(i+Math.round(k*10000))*10000
    Date.now=()=>stage+Math.round(made*1000)+t
    const game={kind:'solo',id:c.id,ids:['qa-spectator'],turn:0,i,shot:{at:stage,k}}
    session.courts.clear();session.courts.set(c.id,game)
    session.notify({t:'hoop',id:c.id,game,now:Date.now()})
    const a=1.654,b=1.692
    const x=c.x+a*c.dx+b*c.dy,y=c.y+a*c.dy-b*c.dx,z=c.z-.412
    q.pos(x,y,Math.atan2(c.x-x,c.y-y),.129,c.u,z,36)
    q.draw();q.draw();q.settle(5)
    let mesh=null
    q.scene().traverseVisible(o=>{if(o.name?.endsWith(' · '+c.id))mesh=o})
    if(!mesh)return null
    const values=mesh.geometry.attributes.position.array
    let h=0
    for(const x of values)h=(Math.imul(h,31)+Math.round(x*1e5))|0
    return [nets.active,h,values.length,q.renderer().getContext().getError(),mesh.name]
   }finally{Date.now=clock}
  },{c,t,i,k,made:shot.made})
  console.log(id,t,shot.label,state)
  assert.ok(state)
  assert.equal(state[3],0)
  assert.equal(state[0],t>0?1:0)
  const key=id+'-'+t
  if(rest.has(key))assert.equal(rest.get(key),state[1])
  rest.set(key,state[1])
  await p.shot('net-'+key,28)
 }
 assert.notEqual(rest.get('c20-54'),rest.get('c20-112'))
 assert.notEqual(rest.get('c1-54'),rest.get('c1-43'))
})
