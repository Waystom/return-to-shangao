import {trailing} from './bike-camera.mjs'
import {stature} from './student-look.mjs'
import {store} from './session.mjs'
import {rollOwner} from './film-store.mjs'
import {invitationCard} from './postcard.mjs'
import {dismissPicture} from './keep.mjs'
import {saddle,shareRide,parking,meters,handlebars,viaLink} from './cycle-hud.mjs'
import {length,advance,closestRoad,cyclePose,roadPose,axis,stops,codeOK,bellGap,bounded,deltaAngle} from '../../shared/bike.mjs'

const $=id=>document.getElementById(id)
const clock=()=>performance.now()
const gearSet=['stop','slow','ride','rush']
const {sin,cos,min,max,hypot,abs}=Math
const shortcut={Digit1:'slow',Digit2:'ride',Digit3:'rush',Space:'stop',KeyR:'turn',KeyE:'ring',KeyV:'view',KeyB:'audio',Escape:'park',KeyI:'invite'}
const idle=()=>({from:'gate',at:null,d:1,code:''})
function starting(hash){
 const q=new URLSearchParams(hash.slice(1))
 const raw=q.get('ride'),at=Number(q.get('s'))
 const code=codeOK(raw)?raw:''
 const along=raw==='along'&&q.has('s')&&at>0&&at<length
 const from=along?'along':stops.find(a=>a[0]===raw)?.[0]||'gate'
 return {from,d:from==='shop'||from!=='gate'&&q.get('d')==='-1'?-1:1,at:along?at:null,code}
}

export function cycleTrip(api,s,ui,motion,enter){
 const modal=document.createElement('dialog')
 modal.id='sgCycle';modal.setAttribute('aria-label','放学骑一程')
 document.body.append(modal)
 const hud=handlebars(action,look,motion)
 const post=(op,extra)=>s.send({t:'ride',op,...extra})
 let start=idle(),requested=false,pending=null,key='',g=null,offline=false,exit='',card=null,lastBell=-1e5
 let state,received,prev,rig=null,first=false,glance=0,tilt=0,releaseAt=0,turnSmooth=0,orient=0,focus=0,seat=0
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const recordKey=()=> 'ride.record.'+rollOwner(s)
 const best=()=>Number(store.get(recordKey()))||0
 function nearby(){
  const p=motion.getPose()
  if(p.zone!=='street')return 'ride=gate'
  const q=closestRoad(p.x,p.y)
  if(q.d>15)return 'ride=gate'
  if(q.at<.5)return 'ride=gate'
  if(q.at>length-.5)return 'ride=shop'
  const d=cos(axis(q.at,0,1).yaw-p.yaw)<0?-1:1
  return 'ride=along&s='+q.at.toFixed(3)+'&d='+d
 }
 function show(kind,html){
  modal.dataset.mode=kind;modal.innerHTML=html
  if(!modal.open)modal.showModal()
  if(kind==='share')ui.calls.playersIn(modal)
 }
 function message(note,ms){
  const el=modal.querySelector('.huntAlert')
  if(el)el.textContent=note
  else if(g)hud.flash(note,ms)
  else ui.notice(note)
 }
 function dismiss(){
  card?.();card=null
  if(modal.open)modal.close()
  modal.innerHTML=''
 }
 function menu(){
  show('menu',saddle(start,!s.active&&!s.token))
  const nick=$('rideNick')
  if(nick){nick.value=$('guestNick').value;nick.oninput=()=>{$('guestNick').value=nick.value}}
 }
 function clearURL(){
  if(new URLSearchParams(location.hash.slice(1)).has('ride'))history.replaceState(null,'',location.pathname+location.search)
 }
 function discard(){dismiss();clearURL();requested=false;pending=null;start=idle()}
 function offer(){
  if(!new URLSearchParams(location.hash.slice(1)).has('ride'))return false
  if(g||requested||pending)return true
  if(ui.on())ui.close()
  if(api.opened())api.stop()
  start=starting(location.hash);menu()
  return true
 }
 function intent(obj){
  if(requested||pending||s.active&&!s.ready)return message('正在连接校园，请稍等')
  if(!s.active||!motion.loaded||!api.opened()){
   pending=obj;dismiss();enter();return
  }
  if(motion.seat)motion.stand(true)
  motion.sendLocation(true);requested=true
  if(!post(obj.op,obj))requested=false
 }
 function arrived(){
  if(!pending)return false
  const a=pending;pending=null
  $('lesson').hidden=true
  if(!s.guest)api.go(s.me.pose)
  menu();intent(a)
  return true
 }
 function release(m={}){
  const after=exit
  key='';exit='';offline=false;discard()
  if(!g)return
  const distance=max(0,m.meters??g.meters-g.start)
  if(distance>best())store.set(recordKey(),distance)
  const p=m.pose||roadPose(g.s,g.me,g.d,0)
  if(rig){rig.cam.near=rig.near;rig=null}
  g=null;state=null;s.rideActors=null
  hud.show(false);document.body.removeAttribute('data-cycle')
  api.stop();api.rooms()?.reset(s.fixtures)
  motion.arrival();api.go(p,true);motion.sendLocation(true)
  if(m.reason)ui.notice(m.reason)
  else if(after==='film'&&s.ready)ui.film.open()
  else if(after==='read'&&s.ready)ui.roadStories()
  else if(after==='story'&&s.ready)ui.open('compose')
  else if(distance>=1)ui.notice('已下车 · 这次骑了 '+meters(distance))
 }
 function leave(){
  // Used by the global return-home action, even while reconnecting.
  if(s.ready&&(g||key||requested))post('leave')
  release()
 }
 function update(m){
  const join=!g,reset=join||offline||g.me!==m.me
  if(join){
   api.stop();ui.close();ui.life.pause();api.rooms().focus('')
   $('lesson').hidden=true;$('ui').hidden=false
   dismiss();dismissPicture();clearURL()
   document.body.dataset.cycle='active'
   s.rideActors=new Map()
   motion.arrival()
   api.go(roadPose(m.s,m.me,m.d,m.v),true)
   first=!!store.get('ride.first',false)
   hud.show(true);motion.warmSound('ring')
  }else if(offline){
   hud.flash('重新连上了 · 请选择速度出发')
  }else if(g.people.length!==m.people.length){
   if(modal.dataset.mode==='share')dismiss()
   hud.flash(m.people.length===2?'同学到了，出发吧':'同学已下车，可以继续骑')
  }else if(g.lead!==m.lead)hud.flash(m.lead===m.me?'轮到你领骑了':'已交给同学领骑')
  else if(m.code&&m.code!==g.code&&modal.open&&modal.dataset.mode==='share'){
   dismiss();show('share',shareRide(m.code));message('之前的邀请已失效')
  }
  const instant=reset||g.d!==m.d
  if(instant){
   prev=clock();state={...m}
   turnSmooth=orient=axis(m.s,m.me,m.d).yaw
   tilt=glance=focus=0;seat=m.me
  }
  offline=false;g=m;received=clock()
  if(instant)tick(true)
  else hud.draw(g,false,true)
  api.invalidate()
 }
 function hear(m){
  const local=m.id===s.id,p=s.rideActors?.get(m.id)||s.players.get(m.id)?.pose
  if(!p||s.blocked(m.id)||!api.opened())return
  const here=motion.getPose()
  if(here.zone!=='street')return
  const dx=p.x-here.x,dy=p.y-here.y,r=hypot(dx,dy)
  const pan=local?.16:bounded((dx*cos(here.yaw)-dy*sin(here.yaw))/max(r,2),-.91,.91)
  motion.fx('ring',pan,r)
  if(local)hud.ring()
  if(g)hud.flash(local?'叮铃！':(s.players.get(m.id)?.name||'同学')+' · 叮铃！',1140)
 }
 function event(m){
  if(m.t==='denied'||m.t==='ended')release({reason:m.message})
  if(m.t==='offline'){
   requested=false
   if(key){
    offline=true
    if(modal.open)dismiss()
    if(exit)release()
    else if(g){g={...g,gear:'stop',v:0};state={...g};tick()}
   }
  }
  if(m.t==='welcome'&&m.reconnect&&key){offline=true;post('resume',{key})}
  if(m.t==='error'&&m.request==='ride'){
   requested=false;exit=''
   if(offline&&s.ready){release({reason:m.message});return true}
   if(!g&&!modal.open&&ui.on()){ui.notice(m.message);return true}
   if(!g&&!modal.open)menu()
   message(m.message);return true
  }
  if(m.t!=='ride')return false
  if(m.op==='joined'){
   if(!requested&&!offline){post('leave');return true}
   requested=false;key=m.key
  }
  if(m.op==='state'&&key)update(m)
  if(m.op==='left'&&(g||key))release(m)
  if(m.op==='bell')hear(m)
  return true
 }
 function look(dx,dy){
  if(!g)return
  glance=bounded(glance-dx*4.1,first?-1.7:-3.15,first?1.7:3.15)
  tilt=bounded(tilt-dy*1.92,first?-1.04:-.79,first?.73:.35)
  releaseAt=clock()+1320
 }
 function tick(force,stamp){
  if(!g)return
  const now=max(prev,stamp??clock()),dt=bounded((now-prev)/1000,0,.132)
  prev=now
  // Extrapolate only briefly. Ease ordinary corrections, snap on a jump
  // after switching tabs. The server is the sole source of ride distance.
  const prediction=advance({...g},bounded(.001*(now-received),0,.98))
  const exp=1-Math.exp(-dt*7)
  const next=advance({...state,gear:g.gear},dt)
  const instant=abs(prediction.s-next.s)>1.4||!prediction.v&&prediction.gear==='stop'
  const k=instant?1:exp
  for(const f of ['s','meters','v'])prediction[f]=next[f]+(prediction[f]-next[f])*k
  state=prediction
  if(!hud.drag&&now>releaseAt&&state.v>.1){
   glance*=Math.exp(-dt*3.24);tilt*=Math.exp(-dt*3.24)
  }
  const map=s.rideActors
  map.clear()
  for(const p of g.people){
   if(p.away||s.blocked(p.id))continue
   const actor=cyclePose(state.s,p.lane,g.d,state.v,state.meters)
   if(p.lane===g.me)actor.bike.glance=-glance*.54
   map.set(p.id,actor)
  }
  const me=map.get(s.id)
  if(!me)return
  api.cycleAt(me)
  const smooth=reduced.matches?3.7:6.75
  const targetYaw=axis(state.s+g.d*.65,g.me,g.d).yaw
  turnSmooth+=deltaAngle(targetYaw,turnSmooth)*(1-Math.exp(-smooth*dt))
  orient+=deltaAngle(turnSmooth,orient)*(1-Math.exp(-10.7*dt))
  const both=map.size>1
  seat+=((both?.5:g.me)-seat)*(1-Math.exp(-dt*3.9))
  focus+=((first?0:state.v/6.88)-focus)*(1-Math.exp(-dt*1.32))
  hud.draw(state,offline,force===true)
 }
 function camera(cam){
  const p=s.rideActors?.get(s.id)
  if(!g||!p)return false
  if(!rig)rig={cam,near:cam.near}
  const angle=orient+glance,scale=stature(s.me?.look)/1.7
  const label=first?.175:rig.near
  const roll=reduced.matches?0:p.bike.lean*(first?-.22:-.145)
  let zoom
  if(first){
   cam.position.set(p.x+sin(p.yaw)*.32*scale,p.z+1.549*scale,-p.y-cos(p.yaw)*.32*scale)
   cam.rotation.set(-.213+tilt+p.bike.grade,-angle,roll,'YXZ')
   zoom=cam.aspect<.7?86:78
  }else{
   const pad=bounded((.98-cam.aspect)*1.8,0,1)
   const boom=3.84+.69*pad+(reduced.matches?0:.22*focus)+.91*pad*(1-abs(seat*2-1))
   const pitch=-.249+tilt
   const r=boom*cos(pitch),base=trailing(state.s,seat,g.d,r,orient),a=base.angle+glance
   cam.position.set(base.x-sin(a)*r,p.z+.948-boom*sin(pitch),-base.y+cos(a)*r)
   cam.rotation.set(pitch,-a,roll,'YXZ')
   zoom=60+pad*5+(reduced.matches?0:2*focus)
  }
  if(abs(cam.fov-zoom)>.037||cam.near!==label){
   cam.near=label;cam.fov=zoom;cam.updateProjectionMatrix()
  }
  return true
 }
 $('render').addEventListener('webglcontextlost',()=>{if(g)action('stop')})
 function action(k){
  if(!g||exit)return
  const can=!offline&&s.ready&&!g.people.some(o=>o.away)
  if(k==='audio'){
   motion.audio(!motion.sound);hud.sound();motion.warmSound('ring')
   return hud.flash(motion.sound?'环境音已开启':'环境音已关闭',1150)
  }
  if(k==='view'){
   first=!first;store.set('ride.first',first);tilt=glance=0
   return hud.flash(first?'第一人称 · 拖动看四周':'跟随视角 · 拖动看四周',1470)
  }
  if(k==='park'){
   if(can&&g.gear!=='stop')post('pace',{gear:'stop'})
   show('park',parking(state,!s.ready||offline,best()));return
  }
  if(k==='ring'){
   if(!s.ready||offline||clock()-lastBell<bellGap)return
   lastBell=clock();post('ring');return
  }
  if(!can)return
  if(k==='invite'&&g.code){show('share',shareRide(g.code));return}
  if(g.lead!==g.me&&k!=='stop')return hud.flash('领骑同学控制速度，你也可以刹车',1360)
  if(k==='pass'&&g.people.length>1)post('pass')
  if(k==='turn'){
   if(g.v||g.gear!=='stop')return hud.flash('先刹车，停稳后再掉头')
   post('turn')
  }
  if(gearSet.includes(k)&&k!==g.gear)post('pace',{gear:k})
 }
 function keyboard(e){
  if(!g&&!modal.open&&!requested)return false
  e.stopImmediatePropagation()
  if(modal.open||!g||e.ctrlKey||e.altKey||e.metaKey)return true
  if(e.code==='Tab')return true
  if(e.target?.closest?.('#cycleHUD button')&&e.code==='Enter')return true
  e.preventDefault()
  const c=e.code
  if(c==='KeyA'||c==='ArrowLeft')look(.135,0)
  else if(c==='KeyD'||c==='ArrowRight')look(-.135,0)
  else if(c==='ArrowDown')look(0,.132)
  else if(c==='ArrowUp')look(0,-.132)
  if(e.repeat)return true
  if(shortcut[c])action(shortcut[c])
  if(c==='KeyW'||c==='KeyS')action(gearSet[bounded(gearSet.indexOf(g.gear)+(c==='KeyW'?1:-1),0,3)])
  return true
 }
 modal.oncancel=e=>{e.preventDefault();if(g)dismiss();else discard()}
 modal.onchange=e=>{
  if(e.target.id==='rideStart'){
   start.from=e.target.value
   if(start.from==='shop')start.d=-1
   if(start.from==='gate')start.d=1
   menu()
  }
  if(e.target.id==='rideDirection')start.d=+e.target.value
 }
 modal.onclick=async e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled||!modal.open||requested||exit)return
  const k=b.dataset.cycle
  if(k==='close')return g?dismiss():discard()
  if(k==='solo'){clearURL();start=idle();menu();return}
  if(k==='start'){
   intent(start.code?{op:'join',code:start.code}:{op:'start',from:start.from,d:start.d,s:start.at})
   return
  }
  if(!g)return
  if(['film','story','read','leave'].includes(k)){
   exit=k
   if(offline||!s.ready||!post('leave'))release()
   return
  }
  if(!g.code)return
  if(k==='reset')return post('reset')
  if(k==='card'){card?.();card=invitationCard(viaLink(g.code));return}
  if(k==='copy'){
   const el=$('rideURL')
   try{
    await navigator.clipboard.writeText(el.value)
    if(el.isConnected)message(['localhost','127.0.0.1'].includes(location.hostname)?'已复制本机链接。跨设备请用公网或局域网地址。':'已复制，等同学上车吧。')
   }catch{if(el.isConnected){el.focus();el.select();message('请手动复制，或保存二维码邀请卡。')}}
  }
 }
 return {offer,arrived,event,keyboard,leave,discard,nearby,camera,tick,
  visit:id=>intent({op:'visit',id}),get showing(){return modal.open},get pending(){return pending||requested},get inGame(){return !!g},
  get view(){return g},...(__LOCAL_TEST__?{reading:()=>state}:null)}
}
