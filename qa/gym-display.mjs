import assert from 'node:assert/strict'
import {run} from './basic.mjs'
import {byCourt,simulate} from '../shared/shot.mjs'
await run(async p=>{
 await p.click('#start');await p.play()
 await p.waitForFunction(()=>__qa.details().complete)
 await p.addStyleTag({content:'body>*:not(#render){display:none!important}#render{visibility:visible!important}'})
 await p.evaluate(()=>{
  const q=__qa
  q.recording=true;q.freezeActors=true
  if(q.live.motion.third)q.live.motion.action('view')
  q.live.motion.weather.chooseSky('clear');q.live.motion.weather.choose(0)
 })
 const c=byCourt.get('c20'),shot=simulate(c,2,.765)
 let angle
 for(const [index,t] of [-520,92,283,4899,6100,8414].entries()){
  const data=await p.evaluate(({i,t,c,made,points})=>{
   const clock=Date.now
   try{
    const q=__qa,s=q.live.session
    const stage=1e8
    Date.now=()=>stage+Math.round(made*1000)+t
    const game={kind:'duel',id:c.id,ids:['qa1','qa2'],turn:1,seq:5,i:2,scores:[5,3],shot:{at:stage,k:.765,made,points}}
    if(i>=3)Object.assign(game,{scores:[5,6],seq:6,shot:null,kind:'done'})
    s.courts.clear();s.courts.set(c.id,game)
    s.notify({t:'hoop',id:c.id,game,now:Date.now()})
    if(i===4)s.courts.clear()
    if(i===5)q.pos(-172,192,.02,.01,0,1.84,66)
    else if(i===2)q.pos(-183.584,203.796,2.04,.133,1,9.89,63)
    else q.pos(-175.481,199.259,1.98,.415,1,9.92,34)
    q.draw();q.draw();q.settle(5)
    const obj=q.scene().getObjectByName('体艺馆 · 现场计分')
    return {score:obj?.userData.info,show:obj?.visible,rotation:q.grounds().meshes.get('运动馆 · 秒针').rotation.x,error:q.renderer().getContext().getError()}
   }finally{Date.now=clock}
  },{i:index,t,c,made:shot.made,points:shot.points})
  console.log(index,t,JSON.stringify(data))
  assert.equal(data.error,0)
  assert.equal(data.show,index!==5)
  if(index===0)angle=data.rotation
  if(index===3)assert.notEqual(data.rotation,angle)
  if(index<5){
   assert.equal(data.score.away,index===0?3:index===4?0:6)
   await p.shot('gym-screen-'+index,21)
  }
 }
})
