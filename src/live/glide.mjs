import {launch,baseAim,task,atDeck,launchSite,sideAt,limit,powerFor,seatLimit,
 maxTurn,lowTilt,highTilt,inviteFor,late,handOpen,parseAim} from '../../shared/glider.mjs'
import {flightView} from './glider-pose.mjs'
import {gliderField} from './glider-field.mjs'
import {action,headsUp,displayFlight,displayAim,summary,aimHint,replayControls,toolNames} from './glider-controls.mjs'
import {flightCard} from './glider-stamp.mjs'
import {store} from './session.mjs'
import {deliverPicture} from './keep.mjs'
import {esc} from './icons.mjs'
const $=id=>document.getElementById(id)
const now=()=>performance.now()
const invitation=()=>inviteFor(location.hash)
export function gliders(api,s,ui,motion,origin,card){
 const dlg=document.createElement('dialog')
 dlg.id='airfield'
 dlg.setAttribute('aria-label','西看台 · 飞纸飞机')
 document.body.append(dlg)
 const field=gliderField()
 const quiet=matchMedia('(prefers-reduced-motion: reduce)')
 const on=()=>dlg.open
 const button=k=>dlg.querySelector('[data-air="'+k+'"]')
 const send=(op,data)=>s.send({t:'fly',op,game:g?.game,turn:g?.turn,...data})
 let g=null,f=null,frame=null,course,offline=false,queued=null,pending=false,closing=false
 let pressAt=0,latch=false,drag,foot,seq=0,hold,sideCapture,resume,earlier=0,timeout,noteID
 let aim={...baseAim},start=0,mode='',saved=0,t=-1,view=quiet.matches?2:0,replay=null,deadline=0
 const faces=new Map()
 function panel(next,html){
  const active=dlg.contains(document.activeElement)?document.activeElement?.dataset?.air:''
  const same=mode===next
  mode=next;dlg.dataset.kind=next
  dlg.innerHTML=html
  if(!on())dlg.showModal()
  if(same&&active&&button(active))button(active).focus({preventScroll:true})
  else if(next==='done')button('next')?.focus({preventScroll:true})
  else if(next==='fail')button('solo')?.focus({preventScroll:true})
  else dlg.focus({preventScroll:true})
 }
 function note(msg){
  clearTimeout(noteID)
  let o=$('glNote')
  if(!o){o=document.createElement('div');o.id='glNote';o.setAttribute('role','status');dlg.append(o)}
  o.textContent=msg;noteID=setTimeout(()=>o.remove(),2760)
 }
 const match=host=>{queued={host}}
 function begin(plan){
  clearTimeout(timeout)
  pending=true
  panel('pending','<div class="glQuestion">正在去西看台… '+action('exit','返回')+'</div>')
  if(!send(plan.id?'visit':plan.code?'join':('host' in plan)?'match':'practice',plan))return fail('请在重连后再试。')
  timeout=setTimeout(()=>{if(pending)note('正在等同学回应，可以按返回离开。')},6500)
 }
 function open(plan={}){
  if(on()||!s.ready||!motion.loaded)return false
  if(!atDeck(motion.getPose())||motion.seat){
   if(!ui.goTo(launchSite()))return false
  }else if(ui.on())ui.close()
  closing=false;api.stop();begin(plan)
  return true
 }
 function arrive(){
  const plan=queued||invitation()
  if(!plan||!s.ready||!motion.loaded||on())return false
  queued=null;history.replaceState(null,'',location.pathname+location.search)
  return open(plan)
 }
 function nearby(p,list,chair){
  if(!chair&&atDeck(p))list.push({t:'fly',label:'西看台 · 飞纸飞机',d:0,score:1.36})
 }
 function stopInput(){
  pressAt=0;latch=false;drag=foot=sideCapture=null
  clearInterval(hold);hold=null
 }
 function fail(msg){
  pending=false
  clearTimeout(timeout)
  if(closing)return clear()
  panel('fail','<div class="glQuestion"><b>'+esc(msg)+'</b>'+action('solo','自己试飞','glSolid')+action('exit','回看台')+'</div>')
 }
 function clear(){
  stopInput();ui.hideCard();clearTimeout(timeout);clearTimeout(resume);clearTimeout(noteID)
  if(on())dlg.close()
  dlg.innerHTML='';mode=''
  field.clear();faces.clear()
  if(g)s.huntActors=null
  g=f=frame=replay=null;letter=false
  pending=closing=offline=false
  api.invalidate()
 }
 function backAt(p,message,land){
  clear()
  if(motion.loaded){
   motion.arrival()
   const ok=p&&api.go(p,false)
   if(!ok)api.go(launchSite(),true)
   motion.sendLocation(true)
   if(ok&&land)ui.open('compose')
  }
  if(message)ui.notice(message)
 }
 let letter=false
 function leave(land=false){
  stopInput();queued=null
  if(!g&&!pending)return clear()
  if(offline||!s.ready)return backAt(launchSite())
  if(closing)return
  closing=true;letter=land
  if(g)send('leave',{land})
 }
 function info(){
  if(!g)return
  replay=null
  panel(g.paused?'pause':g.phase,headsUp(g,aim,view))
  if(g.phase==='aim'&&!g.me&&!g.paused&&!g.open)displayAim(aim,false,0,false)
 }
 function results(){
  if(!g?.result)return
  const key='fly.b'+g.course
  const record=store.get(key)
  saved=Math.max(Number.isInteger(record)&&record<=100?record:0,g.result.points)
  if(saved!==record)store.set(key,saved)
  replay=null
  panel('done',summary(g,saved))
  const hint=aimHint(course,f)
  if(hint&&g.result.outcome!=='caught')$('glAdvice').textContent+=hint
 }
 function apply(m){
  clearTimeout(resume);clearTimeout(timeout)
  if(!g){
   if(ui.on())ui.close()
   motion.stand(true);motion.arrival()
   api.stop();api.go(launchSite(),true)
  }
  if(closing){g=m;send('leave',{land:letter});return}
  const reset=!g||g.turn!==m.turn||g.game!==m.game
  const firstLaunch=m.phase==='flight'&&(!f||reset)
  const wasPaused=g?.paused||offline
  if(reset||m.paused||firstLaunch||g?.open!==m.open||g?.group.length!==m.group.length){
   stopInput();replay=null
   ui.hideCard()
  }
  if(reset){
   f=null;seq=0;t=-1;earlier=-1
   const kit=parseAim(store.get('fly.aim'))
   aim={...baseAim,style:kit?.style||0,fold:kit?.fold||0}
  }
  const sync=now()
  offline=pending=false
  g=m;course=task(g.course)
  if(m.p){
   if(!f)f=launch(m.p,course)
   aim={...m.p}
   seq=Math.max(seq,m.controls?.at(-1)?.seq||0)
   if(firstLaunch||wasPaused||!frame||m.phase==='end'){
    const latency=limit(m.lag||s.rtt*.5||0,0,205)
    start=sync-m.elapsed*1000-(m.paused?0:latency)
   }
  }
  deadline=sync+m.left
  g.paused&&(t=g.elapsed)
  if(g.phase==='end'&&!g.paused){
   if(!wasPaused)motion.fx(g.result.outcome==='caught'?'clap':'fold',.089)
   results()
  }else info()
  tick(false)
 }
 function event(m){
  if(m.t==='offline'){
   if(g){
    offline=true;stopInput();clearTimeout(resume);ui.hideCard()
    panel('pause','<div class="glQuestion"><b>正在重新连接…</b>'+action('exit','回到看台')+'</div>')
   }else if(on())clear()
   return false
  }
  if(m.t==='ended'||m.t==='denied'){if(on()||g)clear();return false}
  if(m.t==='welcome'&&offline&&g)resume=setTimeout(()=>{if(offline&&g)backAt(launchSite(),'这次试飞已收好。')},4300)
  if(m.t==='error'&&m.request==='fly'){
   if(g&&offline){backAt(launchSite(),m.message);return true}
   if(!g&&pending){fail(m.message);return true}
   closing=false;pending=false
   if(g)info()
   if(on())note(m.message)
   return true
  }
  if(m.t!=='fly')return false
  if(m.op==='probe'){send('echo',{n:m.n});return true}
  if(m.op==='resume'){
   if(g&&offline&&m.game===g.game)send('resume')
   return true
  }
  if(m.op==='out'){
   if(!g||g.game===m.game)backAt(m.pose,m.message,m.land&&letter)
   return true
  }
  if(m.op==='state'){apply(m);return true}
  if(!g||m.game!==g.game||m.turn!==g.turn)return true
  if(m.op==='edge'){
   const a=m.edge
   g.controls=g.controls.filter(q=>!q.local||q.seq>a.seq)
   g.controls.push(a)
   g.controls.sort((a,b)=>a.seq-b.seq)
   for(let i=1;i<g.controls.length;i++)g.controls[i].t=Math.max(g.controls[i-1].t,g.controls[i].t)
  }
  if(m.op==='reach')g.press=m.press
  if(m.op==='catch')g.caught=m.outcome
  if(m.op==='note')note(m.message)
  return true
 }
 function characters(v){
  const a=[]
  for(const [i,row] of g.group.entries()){
   const src=s.players.get(row.id)||faces.get(row.id)
   if(!src||s.blocked(row.id))continue
   faces.set(row.id,src)
   a.push({...src,held:'',away:false,pose:i?v.receiver:v.lead})
  }
  s.huntActors=a
 }
 function replayTime(){
  const a=now()
  if(!replay.hold)replay.t=Math.min(replay.end,replay.t+Math.min(143,a-replay.stamp)*.001*(replay.slow?.5:1))
  replay.stamp=a
  if(replay.t>=replay.end){replay.hold=true;button('pause').textContent='播放'}
  $('glScrub').value=1000*(replay.t+.831)/(replay.end+.831)
  return replay.t
 }
 function tick(off){
  if(!g||off)return false
  const stamp=now()
  if(g.paused){
   const left=Math.max(0,Math.ceil((deadline-stamp)/1000))
   txtPause(left)
  }else if(!offline){
   t=replay?replayTime():f?(stamp-start)*.001:-1
  }
  const age=!pressAt?0:(stamp-pressAt)*.001
  const ready=!!pressAt,p=ready?{...aim,power:powerFor(age)}:aim
  const first=g.group[0].id
  const v=flightView(g,p,f,t,stamp*.001,(s.players.get(first)||faces.get(first))?.look,ready?p.power*.01:0)
  frame={v,p,f,t,w:course,stamp:stamp*.001,view,receiver:!replay&&!!g.me,replay:!!replay}
  characters(v)
  if(mode==='aim'&&!g.me&&!g.open)displayAim(p,ready,age,latch)
  if(mode==='flight'){
   displayFlight(g,f,v,t)
   if(earlier<0&&t>=0)motion.fx('breeze',.074)
   if(earlier<f.enterAt&&t>=f.enterAt&&f.hit)motion.fx('catchStar',.078)
   if(g.me&&earlier<f.grabAt-handOpen&&t>=f.grabAt-handOpen)motion.fx('ready',.091)
   earlier=t
  }
  return true
 }
 function txtPause(n){if($('glRejoin'))$('glRejoin').textContent='等同学重新连接　'+n+' 秒'}
 function replayNow(){
  const end=g.caught==='caught'?f.grabAt+.861:f.t+.427
  replay={t:-.831,stamp:now(),slow:false,hold:false,end}
  panel('replay',replayControls(g,view,false))
 }
 function camera(cam){
  if(!frame)return false
  return field.camera(cam,frame,{quiet:quiet.matches})
 }

 function aiming(){return !!g&&!g.me&&!g.open&&!g.paused&&mode==='aim'&&!pending&&!closing}
 function steer(dx,dy){
  if(!aiming())return
  aim.angle=limit(aim.angle+dx,-maxTurn,maxTurn)
  aim.tilt=limit(aim.tilt+dy,lowTilt,highTilt)
 }
 function down(){
  if(!aiming())return
  if(pressAt){
   if(latch)fire()
   return
  }
  pressAt=now();latch=false
 }
 function up(){
  if(!aiming()||!pressAt||latch)return
  if(now()-pressAt<185){latch=true;return}
  fire()
 }
 function fire(){
  if(!aiming()||!pressAt)return
  aim.power=powerFor((now()-pressAt)*.001)
  if(send('throw',{p:aim})){
   pending=true
   store.set('fly.aim',aim)
  }
  stopInput()
 }
 function pursuing(){return mode==='flight'&&g?.me===1&&g.pair&&t<f.grabAt+late&&!closing&&!offline}
 function stepTo(offset){
  if(!pursuing()||t>=f.grabAt||g.controls.length>=75)return
  let u=Math.round(limit(offset,-seatLimit,seatLimit)*100)
  if(u===g.controls.at(-1)?.to*100)return
  const time=Math.max(0,(now()-start)*.001)
  if(send('move',{to:u,seq:++seq,time})){
   g.controls.push({to:u/100,seq,time,t:Math.max(g.controls.at(-1)?.t||0,time),local:true})
  }
 }
 function run(side){
  if(!pursuing())return
  foot=side;stepTo(side*seatLimit)
 }
 function rest(side){
  if(foot!==side)return
  foot=null
  if(pursuing())stepTo(sideAt(g.controls,Math.max(0,(now()-start)*.001)))
 }
 function point(e){
  const rect=$('glLane').getBoundingClientRect()
  stepTo(((e.clientX-rect.left)*100/rect.width-50)/1.57)
 }
 function reach(){
  if(!pursuing()||g.press!=null)return
  const a=(now()-start)*.001
  if(a<f.grabAt-1.74)return note('先靠近黄标，等亮绿灯。')
  if(send('reach',{time:a}))g.press=a
 }
 function move(k){
  if(k==='left'||k==='right')steer(k==='left'?-1:1,0)
  if(k==='down'||k==='up')steer(0,k==='down'?-1:1)
 }
 function play(k){
  if(k==='exit'){leave();return}
  if(k==='solo'){begin({});return}
  if(!g||offline||closing)return
  if(k==='angle'){
   view=(view+1)%3
   if($('glView'))$('glView').textContent=toolNames[view]
   return
  }
  if(k==='invite'&&g.code){
   stopInput();card(origin()+'/#fly='+g.code);return
  }
  if(k==='private'){send('list',{open:false});return}
  if(k==='back'){results();return}
  if(mode==='done'){
   if(k==='land')return leave(true)
   if(k==='save'){
    const png=flightCard(g,f)
    png.toBlob(blob=>deliverPicture(blob,'重返善高_飞行卡.png',ui.notice,{title:'西看台 · 飞行卡',preview:true,tip:'只保存本次飞行数据，不含同学的名字和邀请链接。'}))
   }
   if(k==='replay')return replayNow()
   if(k==='retry'||k==='next'){
    if(!pending)pending=send('next',{retry:k==='retry'})
    return
   }
  }
  if(mode==='replay'&&replay){
   if(k==='pause'){
    if(replay.t===replay.end)replay.t=-.831
    replay.stamp=now();replay.hold=!replay.hold
    button('pause').textContent=replay.hold?'播放':'暂停'
   }
   if(k==='slow'){
    replay.slow=!replay.slow;button('slow').textContent=replay.slow?'0.5 ×':'1 ×'
   }
   return
  }
  if(k==='reach')return reach()
  if(!aiming())return
  if(k==='swap'){send('swap');return}
  if(k.startsWith('fold')||k.startsWith('style')){
   if(k.startsWith('fold'))aim.fold=Number(k.slice(4))
   else aim.style=Number(k.slice(5))
   for(const el of dlg.querySelectorAll('#glFold button')){
    const k=el.dataset.air
    el.setAttribute('aria-pressed',k==='fold'+aim.fold||k==='style'+aim.style)
   }
  }
 }
 const delta={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',
  KeyW:'up',KeyA:'left',KeyS:'down',KeyD:'right'}
 function back(){
  if(mode==='replay')results()
  else if(pressAt)stopInput()
  else leave()
 }
 function key(e){
  const k=e.code
  if(e.type!=='keydown'||e.altKey||e.ctrlKey||e.metaKey)return
  if(k==='Escape'){e.preventDefault();if(!e.repeat)back();return}
  if(k==='KeyV'&&!e.repeat){e.preventDefault();play('angle');return}
  if(k==='Space'&&e.target.closest?.('button')&&e.target.matches(':focus-visible')&&mode==='done')return
  if(k==='Space'||k==='KeyQ'){
   e.preventDefault()
   if(!e.repeat){
    if(aiming())down()
    else if(pursuing())reach()
    else if(mode==='replay')play('pause')
    else if(mode==='done')play('next')
   }
   return
  }
  if(delta[k]){
   if(mode==='replay')return
   e.preventDefault()
   if(aiming())move(delta[k])
   else if(!e.repeat&&pursuing()&&['left','right'].includes(delta[k]))run(delta[k]==='left'?-1:1)
  }
 }
 addEventListener('keyup',e=>{
  if(!on()||$('sendCard')?.open)return
  if(e.code==='Space'||e.code==='KeyQ')up()
  if(delta[e.code]==='left')rest(-1)
  if(delta[e.code]==='right')rest(1)
 },true)
 dlg.addEventListener('pointerdown',e=>{
  if(e.button!==0)return
  const target=e.target.closest('[data-air],#glLane,#glAim')
  if(!target)return
  const k=target.dataset.air
  if(k==='cast'){
   e.preventDefault();target.setPointerCapture(e.pointerId);down()
   return
  }
  if(['left','right','up','down'].includes(k)){
   e.preventDefault();target.setPointerCapture(e.pointerId);move(k)
   clearInterval(hold);hold=setInterval(()=>move(k),148)
  }else if(k==='west'||k==='east'){
   e.preventDefault();target.setPointerCapture(e.pointerId)
   run(k==='west'?-1:1)
  }else if(target.id==='glLane'&&pursuing()){
   e.preventDefault();target.setPointerCapture(e.pointerId)
   sideCapture={id:e.pointerId,at:now()};point(e)
  }else if(target.id==='glAim'&&aiming()){
   e.preventDefault();target.setPointerCapture(e.pointerId)
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,...aim}
  }
 })
 dlg.addEventListener('pointermove',e=>{
  if(e.pointerId===sideCapture?.id&&now()-sideCapture.at>114){sideCapture.at=now();point(e)}
  if(e.pointerId!==drag?.id||!aiming())return
  const d=limit(Math.min(innerHeight,innerWidth)/46,7,14)
  aim.angle=limit(drag.angle+Math.round((e.clientX-drag.x)/d),-maxTurn,maxTurn)
  aim.tilt=limit(drag.tilt-Math.round((e.clientY-drag.y)/d),lowTilt,highTilt)
 })
 function release(e){
  const k=e.target.closest('[data-air]')?.dataset?.air
  if(k==='cast'&&e.type==='pointerup')up()
  if(k==='cast'&&e.type==='pointercancel'){pressAt=0;latch=false}
  if(k==='east'||k==='west')rest(k==='west'?-1:1)
  if(['left','right','up','down'].includes(k)){clearInterval(hold);hold=null}
  if(sideCapture?.id===e.pointerId){
   if(e.type==='pointerup')point(e)
   sideCapture=null
  }
  if(drag?.id===e.pointerId)drag=null
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])dlg.addEventListener(type,release)
 dlg.addEventListener('click',e=>{
  const k=e.target.closest('[data-air]')?.dataset?.air
  if(!k)return
  if(e.detail===0&&['left','right','up','down'].includes(k))move(k)
  if(k==='cast'&&!e.detail){down();if(pressAt)latch=true;return}
  play(k)
 })
 dlg.oninput=e=>{if(replay&&e.target.id==='glScrub')replay.t=(replay.end+.831)*Number(e.target.value)*.001-.831}
 dlg.addEventListener('cancel',e=>{e.preventDefault();back()})
 const blur=()=>{if(on()){if(foot)rest(foot);stopInput()}}
 addEventListener('blur',blur)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
 return {on,open,nearby,arrive,invite:invitation,match,event,tick,camera,key,setup:t=>field.setup(t),leave,
  get active(){return !!g},get state(){return g},get data(){return frame},get anchor(){return !frame?null:g.me?frame.v.receiver:frame.v.lead}}
}
