import {answerMS,doneAfter,fountainBank,fountainNear,sideName} from '../../shared/fountain.mjs'

export function poolWaves(session,ui,getPose,now=()=>performance.now()){
 let show=null,stamp=0
 function current(){
  if(show){
   show.age=now()-stamp
   if(show.age>=doneAfter(show.answer))show=null
  }
  return show
 }
 function event(m){
  if(m.t==='ended'||m.t==='denied'){show=null;return}
  const welcome=m.t==='welcome'
  if(!welcome&&m.t!=='fountain')return
  const v=welcome?m.fountain:m
  if(!v){show=null;return}
  stamp=now()-v.age-Math.min(300,.5*(session.rtt||0))
  show={age:v.age,answer:v.answer,side:v.side}
  if(!welcome&&!ui.on()&&fountainNear(getPose())){
   if(v.answer>=0)ui.notice('两岸都有人挥手，看看水面中央！')
   else ui.notice(sideName(v.side)+'的喷泉开了，等'+sideName(-v.side)+'的同学挥手回应。')
  }
 }
 function available(p){
  const side=fountainBank(p),v=current()
  return !!side&&(!v||v.answer<0&&v.age<answerMS&&v.side!==side)
 }
 function nearby(p,list){
  if(!available(p))return
  const d=Math.abs(p.x)-6.14
  list.push({id:'basin',t:'fountain',label:show?'向对岸挥手':'挥手 · 唤醒喷泉',d,
    score:1.241+d*.264+Math.max(0,Math.sign(p.x)*Math.sin(p.yaw))})
 }
 // Use a matched spot on the opposite side if a classmate is waiting.
 // An ordinary spot or saved story always stays on its own exact side.
 function landing(){
  const v=current()
  if(v&&v.answer<0&&v.age<answerMS)return v.side>0?114:113
  let moreEast=0
  for(const p of session.players.values())if(!p.away&&p.id!==session.id&&!session.blocked(p.id))moreEast+=fountainBank(p.pose)
  return moreEast>0?114:113
 }
 return {current,event,nearby,available,landing}
}
