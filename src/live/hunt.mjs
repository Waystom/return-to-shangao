import {groundByID} from '../../shared/playgrounds.mjs'
import {yard,huntSpeed,separation} from '../../shared/yard.mjs'
import {store} from './session.mjs'
import {invitationCard} from './postcard.mjs'
import {deliverPicture,dismissPicture} from './keep.mjs'
import {startPanel,directoryPanel,waiting,results,duration} from './hunt-menu.mjs'
import {huntHUD} from './hunt-hud.mjs'
import {huntProps} from './hunt-art.mjs'
import {matchTicket,planeLink} from './hunt-ticket.mjs'

const $=id=>document.getElementById(id)
const isCode=v=>typeof v==='string'&&/^[a-f0-9]{16}$/.test(v)
const isRound=x=>!!x&&['hide','seek','planes'].includes(x.phase)
const action=['idle','walk','run','crouch']
export function hideAndSeek(api,s,ui,motion,enter){
 const modal=document.createElement('dialog')
 modal.id='sgHunt';modal.setAttribute('aria-label','课间游戏')
 document.body.appendChild(modal)
 const hud=huntHUD(key,motion)
 let state=null,field,me,keyData,pending,before,mode='',requested=false,back=false
 let solo=false,team=false,id='shelf',invite='',timer=0,last=0,signature='',lock=0,end=0,
  card=null,resuming=false,savedPath=[],personal=[],meshes,quiet=0
 let actors=new Map(),scene=null
 function setup(v){scene=v}
 function link(v=state){
  return v&&!v.solo&&v.phase==='lobby'?location.origin+location.pathname+'#hide='+v.code+'&arena='+v.arena+(v.team?'&team=1':''):
   planeLink(v?.arena||id,v?.solo??solo,v?.team??team)
 }
 function show(html,k){
  mode=k
  modal.dataset.mode=k
  modal.innerHTML=html
  if(!modal.open)modal.showModal()
  if(k==='lobby')ui.calls.playersIn(modal)
  const box=modal.querySelector('.huntSheet')
  if(box)box.scrollTop=0
 }
 function dismiss(){
  card?.();card=null
  clearInterval(timer);timer=0
  if(modal.open)modal.close()
  modal.innerHTML='';mode=''
 }
 function alert(msg){
  const el=modal.querySelector('.huntAlert')
  if(el)el.textContent=msg
  else if(isRound(state))hud.flash(msg)
  else ui.notice(msg)
 }
 function menu(){
  requested=false
  show(startPanel({id,solo,team,invite,nick:!s.active&&!s.token,inCampus:s.active}),'menu')
  const nick=$('huntNick')
  if(nick){nick.value=$('guestNick').value;nick.oninput=()=>{$('guestNick').value=nick.value}}
 }
 function offer(){
  const q=new URLSearchParams(location.hash.slice(1))
  if(!q.has('hide')&&!q.has('planes'))return false
  if(state||requested||pending)return true
  if(ui.on())ui.close()
  if(api.opened())api.stop()
  team=q.get('team')==='1';solo=!team&&q.has('planes');invite=!q.has('planes')&&isCode(q.get('hide'))?q.get('hide'):''
  const a=q.get(q.has('planes')?'planes':invite?'arena':'hide')
  id=groundByID.has(a)?a:'shelf'
  menu()
  return true
 }
 function discard(){
  dismiss();invite='';requested=false;pending=null
  if(/^(#hide|#planes)(=|&|$)/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)
 }
 const transmit=obj=>s.send({t:'hunt',...obj})
 function intent(obj){
  if(requested||pending||s.active&&!s.ready)return alert('正在连接校园，稍等一下。')
  if(!s.active||!motion.loaded||!api.opened()){
   pending=obj;dismiss();enter();return
  }
  if(motion.seat)motion.stand(true)
  motion.sendLocation(true)
  if(obj.op!=='list')requested=true
  transmit(obj)
 }
 function arrived(){
  if(!pending)return false
  const obj=pending;pending=null
  $('lesson').hidden=true
  if(!s.guest)api.go(s.me.pose)
  else if(back)api.go(back)
  back=false
  menu()
  intent(obj)
  return true
 }
 function ready(v){
  if(!before){
   before={pos:motion.getPose(),day:motion.weather.mode,sky:motion.weather.skyMode}
   api.stop();ui.close();ui.life.pause();api.rooms().focus('')
   $('lesson').hidden=true
   if($('ui').hidden)$('ui').hidden=false
  }
  document.body.dataset.hunt=v.phase
 }
 function release(note){
  keyData=null;requested=false;resuming=false;lock=0
  if(before){
   actors.clear();s.huntActors=null
   meshes?.clear();hud.hide();api.stop()
   state=me=null
   document.body.removeAttribute('data-hunt')
   api.rooms()?.reset(s.fixtures)
   motion.arrival();motion.weather?.choose(before.day);motion.weather?.chooseSky(before.sky)
   api.go(before.pos,true);before=null
   motion.sendLocation(true)
  }
  dismissPicture();discard()
  if(note)ui.notice(note==='离开活动'?'已回到活动前的位置':note)
 }
 function leave(){
  if(s.ready&&(state||keyData||requested))transmit({op:'leave'})
  release('已回到校园')
 }
 function lobbyTimer(v){
  clearInterval(timer);end=performance.now()+(v.until-v.now)
  const tick=()=>{
   const el=modal.querySelector('[data-wait]')
   if(el)el.textContent='还剩 '+duration(Math.ceil(Math.max(0,end-performance.now())/1000)*1000)
  }
  tick();timer=setInterval(tick,500)
 }
 function sendStep(p,force=false){
  if(!state||!isRound(state)||!s.ready||resuming||frozen())return
  const t=performance.now()
  if(!force&&t-last<82)return
  const {x,y,yaw,pitch}=p
  const low=p.action==='crouch'
  const sig=[x,y,yaw,pitch,low].join('/')
  if(sig===signature&&!force)return
  const prev=savedPath.at(-1)
  if(!prev||separation(p,prev)>.17)savedPath.push({x,y})
  if(transmit({op:'walk',round:state.round,x,y,yaw,pitch,low})){
   signature=sig;last=t
  }
 }
 function frozen(){return !isRound(state)||resuming||!s.ready||me.seeker&&state.phase==='hide'}
 function update(v){
  const old=state,joining=resuming||!state,reset=joining||old.round!==v.round
  if(!me||me.n!==v.me)actors.clear()
  resuming=false
  ready(v)
  field=yard(v.arena)
  state=v;me=v.group.find(p=>p.n===v.me)
  id=v.arena;solo=v.solo;team=v.team
  if(v.phase==='lobby'){
   show(waiting(v,link()),'lobby');lobbyTimer(v);return
  }
  const foundNow=!joining&&old?.phase==='planes'&&old.round===v.round&&me.score>old.group.find(p=>p.n===v.me)?.score
  if(foundNow){
   motion.fx('fold')
   personal.push({...api.pose()})
  }
  if(v.phase==='end'){
   hud.hide();meshes?.clear();api.stop();s.huntActors=[]
   const key='planes.'+v.arena,oldScore=store.get(key)
   let best=oldScore?.day===v.day?oldScore.time:null
   if(v.solo&&v.reason==='planes'){
    best=Math.min(best||Infinity,v.elapsed+v.bonus)
    store.set(key,{day:v.day,time:best})
   }
   show(results(v,best),'end');lobbyTimer(v);return
  }
  if(reset){
   dismiss();dismissPicture();api.stop()
   actors.clear();s.huntActors=[]
   if(!resuming&&(!old||old.round!==v.round)){savedPath=[];personal=[]}
   signature='';last=0
   motion.arrival();motion.weather.choose(0);motion.weather.chooseSky('clear')
   api.rooms().reset({})
   api.go(v.own,true)
   meshes??=huntProps(scene)
  }
  if(!reset&&v.phase==='planes'&&old.planes.filter(Boolean).length>v.planes.filter(Boolean).length){
   const left=v.planes.filter(Boolean).length
   const who=foundNow?'你':v.group.find(p=>p.n===v.latest?.by)?.name||'队友'
   hud.flash(who+'捡到第 '+(v.total-left)+' 架，还剩 '+left+' 架。',1850)
  }
  if(!reset&&old?.group.find(p=>p.n===v.me)?.seeker!==me.seeker)api.invalidate()
  for(const p of actors.values())p.seeker=v.group.find(b=>b.n===p.n)?.seeker
  hud.show(v,field,reset,joining)
  api.invalidate()
 }
 function frame(m){
  if(!isRound(state)||m.round!==state.round)return
  const seen=new Set()
  for(const [n,x,y,yaw,pitch,code] of m.near){
   const b=state.group.find(p=>p.n===n)
   if(!b||b.n===me.n||s.blocked(b.id))continue
   const p=s.players.get(b.id)
   const participant=actors.get(n)||{id:'hunt-'+n,n,look:p?.look||{},name:b.name}
   if(p)participant.look=p.look
   participant.seeker=b.seeker
   participant.pose={x,y,yaw,pitch,action:action[code],z:field.g.z,u:field.g.u,zone:'campus'}
   participant.received=performance.now()
   actors.set(n,participant);seen.add(n)
  }
  for(const n of actors.keys())if(!seen.has(n))actors.delete(n)
  s.huntActors=Array.from(actors.values())
  api.invalidate()
 }
 function tick(p){
  if(!isRound(state))return
  sendStep(p)
  const peers=s.huntActors||[]
  hud.paint(p,peers,p.action==='crouch',s.ready&&!resuming)
  meshes?.draw(!frozen(),field,state,peers,performance.now(),hud.trail)
 }

 function event(m){
  if(m.t==='denied'||m.t==='ended'){
   if(state||keyData)release()
   pending=null;requested=false
  }
  if(m.t==='offline'){
   if(keyData){
    resuming=true;api.stop();alert('尝试重连本局，离线时角色会留在原地。')
   }else if(requested){requested=false;alert('连接已中断，稍后可以重试。')}
  }
  if(m.t==='welcome'&&m.reconnect&&keyData){
   resuming=true;transmit({op:'resume',...keyData})
  }
  if(m.t==='error'&&m.request==='hunt'){
   requested=false
   if(resuming){release(m.message);return true}
   if(!state&&!modal.open&&ui.on()){ui.notice(m.message);return true}
   if(!state&&!modal.open)menu()
   alert(m.message);return true
  }
  if(m.t!=='hunt')return false
  switch(m.op){
   case 'directory':if(!state&&modal.open)show(directoryPanel(m.entries),'directory');break
   case 'joined':
    if(!requested&&!resuming){transmit({op:'leave'});return true}
    requested=false;keyData={code:m.code,key:m.key}
    break
   case 'state':if(keyData?.code===m.code)update(m);break
   case 'frame':frame(m);break
   case 'reset':
    if(isRound(state)&&state.round===m.round){
     api.shiftAt(m.pos)
     signature='';last=0
     if(!resuming&&performance.now()>quiet){quiet=performance.now()+2400;hud.flash('已校正位置，继续走。',1050)}
    }
    break
   case 'left':if(state||keyData)release(m.note);break
   case 'bell':
    if(m.event==='tag'&&me&&(m.who===me.n||m.by===me.n))personal.push({...api.pose()})
    if(isRound(state))hud.event(m,motion.getPose())
    break
   case 'miss':case 'wait':case 'waitPing':case 'clue':
    if(isRound(state))hud.event(m,motion.getPose())
    break
  }
  return true
 }
 function key(k){
  if(k==='leave')return leave()
  if(frozen())return
  if(k==='crouch'){motion.action('crouch');sendStep(motion.getPose(),true);return}
  const t=performance.now()
  if(t<lock)return
  lock=t+300
  if(k==='catch'&&!me.seeker&&state.phase!=='planes'||k==='ping'&&!state.team)return
  sendStep(motion.getPose(),true)
  transmit({op:k,round:state.round})
 }
 function keyboard(e){
  if(!state&&!modal.open&&!requested)return false
  if(modal.open||$('sendCard')?.open||$('keepPic')?.open){
   if(e.target.id==='huntNick'&&e.code==='Enter')e.target.blur()
   e.stopImmediatePropagation()
   return true
  }
  if(e.ctrlKey||e.metaKey||e.altKey){e.stopImmediatePropagation();return true}
  if(isRound(state)&&(/^(Key[WASDF]|Arrow(Up|Down|Right|Left))$/.test(e.code))&&!frozen())return true
  e.stopImmediatePropagation()
  if(e.repeat||!isRound(state))return true
  if(e.code==='Escape'){
   if(!document.pointerLockElement)hud.askToLeave()
   return true
  }
  const k={KeyE:'hint',KeyQ:'catch',KeyF:'ping',Space:'catch',KeyZ:'crouch'}[e.code]
  if(k){e.preventDefault();key(k)}
  if(e.code==='KeyB')$('huntField').querySelector('[data-hunt=sound]')?.click()
  if(e.code==='KeyM')$('huntField').querySelector('[data-hunt=map]')?.click()
  return true
 }
 modal.oncancel=e=>{
  e.preventDefault()
  if(state){
   const b=modal.querySelector('footer [data-hunt=leave]')
   b?.focus()
   alert('点「离开」或「回校园」退出本局。')
  }else discard()
 }
 modal.onclick=async e=>{
  if(!modal.open||requested)return
  const area=e.target.closest('[data-area]')?.dataset.area
  if(area){id=area;menu();return}
  const b=e.target.closest('[data-hunt]')
  if(!b)return
  const k=b.dataset.hunt
  if(k==='close')return discard()
  if(k==='leave')return leave()
  if(k==='elsewhere'||k==='back'){invite='';return menu()}
  if(k==='single'||k==='group'||k==='coop'){solo=k==='single';team=k==='coop';return menu()}
  if(k==='browse'||k==='reload')return intent({op:'list'})
  if(k==='pick'||k==='join')return intent({op:'join',code:k==='join'?invite:b.dataset.code,...(k==='join'?{team,arena:id}:{})})
  if(k==='planes'||k==='team'||k==='create')return intent({op:k,arena:id})
  if(k==='begin'||k==='again'||k==='ready'||k==='public'){
   b.disabled=true
   transmit({op:k,round:state.round,open:!state.open})
   setTimeout(()=>{if(b.isConnected)b.disabled=false},850)
   return
  }
  if(k==='stats'){
   const p=modal.querySelector('.huntLog')
   p.hidden=!p.hidden;b.setAttribute('aria-expanded',String(!p.hidden))
   if(!p.hidden)p.scrollIntoView({block:'nearest'})
  }
  if(k==='result'){
   const v=state
   matchTicket(v,field,savedPath,personal).toBlob(blob=>{
    if(v===state)deliverPicture(blob,'善高-'+(v.team?'一起找':v.solo?'纸飞机':'捉迷藏')+'-'+field.g.name+'.png',alert,
     {title:'课间成绩卡',preview:true,tip:'只附自己的行走路线，不带本局邀请码。'})
   })
  }
  if(k==='card'){card?.();card=invitationCard(link());return}
  if(k==='copy'){
   const el=$('huntURL')
   if(!el)return
   try{
    await navigator.clipboard.writeText(el.value)
    alert(['localhost','127.0.0.1'].includes(location.hostname)?'已复制本机链接。跨设备请从公网或局域网打开。':'已复制本局邀请。开局前把它发给同学。')
   }catch{el.focus();el.select();alert('请复制选中的链接，或点二维码保存邀请卡。')}
  }
 }
 function match(v,host){
  if(api.opened())api.stop()
  id=v.arena;team=!!v.team;solo=false;invite=''
  intent({op:'match',game:v.id,host})
 }
 return {offer,setup,tick,event,arrived,keyboard,discard,leave,match,
  get inGame(){return !!state},
  get active(){return isRound(state)},
  get pending(){return pending||requested},
  visit:id=>intent({op:'visit',id}),get showing(){return modal.open},
  get speed(){return frozen()?0:huntSpeed(state.phase==='planes',me.seeker,motion.getPose().action==='crouch')},
  permits:(x,y)=>isRound(state)&&field.walk(x,y),
  get view(){return state}
 }
}
