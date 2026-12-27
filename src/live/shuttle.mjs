import {styles,currentShot,responds,NET,judge} from '../../shared/shuttle.mjs'
import {store} from './session.mjs'
import {duration} from './hunt-menu.mjs'
import {dismissPicture,deliverPicture} from './keep.mjs'
import {invitationCard} from './postcard.mjs'
import {welcome,hall,rooms,results} from './shuttle-menu.mjs'
import {birdLink,birdTicket} from './shuttle-ticket.mjs'
import {gameHUD} from './shuttle-hud.mjs'
import {courtPlayers,badmintonCourt} from './shuttle-art.mjs'

const $=id=>document.getElementById(id)
const cap=(n,min,max)=>Math.min(max,Math.max(min,n))
const playing=g=>g?.phase==='play'
const stamp=()=>performance.now()
// Estimate presentation time with the fastest recent round trip. The meter
// leads the swing by approximately one-way latency. No client-supplied
// timestamp, network measurement or claimed result is scored by the server.
export function serviceClock(post){
 let seq=0,offset=0,lead=0,next=0
 const pending=new Map(),samples=[]
 function reset(t){
  offset=t-stamp();pending.clear();samples.length=0;lead=0;next=0
  tick()
 }
 function tick(){
  const now=stamp()
  if(now<next)return
  pending.set(++seq,now)
  if(pending.size>6)pending.delete(pending.keys().next().value)
  next=now+(samples.length>2?7400:570)
  post({op:'sync',seq})
 }
 function echo(m){
  if(!pending.has(m.seq))return
  const sent=pending.get(m.seq),t=stamp(),ping=t-sent
  pending.delete(m.seq)
  samples.push({ping,shift:m.now-(sent+t)*.5})
  if(samples.length>8)samples.shift()
  const best=samples.reduce((a,b)=>a.ping<b.ping?a:b)
  offset=best.shift;lead=cap(best.ping*.5,0,215)
 }
 return {tick,reset,echo,now:()=>stamp()+offset,lead:()=>lead}
}

export function playBadminton(api,s,ui,motion,enter){
 const modal=document.createElement('dialog')
 modal.id='sgBird';modal.setAttribute('aria-label','课间羽毛球')
 document.body.appendChild(modal)
 const hud=gameHUD(action,motion),looks=new Map()
 let scene,court,style='solo',invite='',requested=false,pending=null,card,keys,back,waiting=0,
  g=null,resuming=false,whenOffline=0,press=0,lock=-1
 let pick={lane:0,depth:1}
 const post=obj=>s.send({t:'bird',...obj})
 const sync=serviceClock(post)
 function show(html,mode){
  modal.dataset.mode=mode;modal.innerHTML=html
  if(!modal.open)modal.showModal()
  if(mode==='lobby')ui.calls.playersIn(modal)
  const el=modal.querySelector('.huntSheet')
  if(el)el.scrollTop=0
  clearInterval(waiting)
  if(g&&modal.querySelector('[data-wait]')){
   const paint=()=>{
    const el=modal.querySelector('[data-wait]')
    if(el&&g)el.textContent='剩 '+duration(Math.ceil(Math.max(0,g.until-sync.now())/1000)*1000)
   }
   paint();waiting=setInterval(paint,660)
  }
 }
 function message(text){
  if(playing(g))return hud.flash(text,1350)
  const el=modal.querySelector('.huntAlert')
  if(el)el.textContent=text
  else ui.notice(text)
 }
 function menu(){
  requested=false
  show(welcome(style,invite,!s.active&&!s.token),'menu')
  const nick=$('birdNick')
  if(nick){nick.value=$('guestNick').value;nick.oninput=()=>{$('guestNick').value=nick.value}}
 }
 function dismiss(){
  card?.();card=null
  clearInterval(waiting)
  if(modal.open)modal.close()
  modal.innerHTML=''
 }
 function discard(){
  dismiss();requested=false;pending=null;invite=''
  if(/^#bird(=|&|$)/.test(location.hash))history.replaceState(null,'',location.pathname+location.search)
 }
 function offer(){
  const q=new URLSearchParams(location.hash.slice(1))
  if(!q.has('bird'))return false
  if(g||requested||pending)return true
  if(ui.on())ui.close()
  if(api.opened())api.stop()
  const raw=q.get('bird')
  invite=/^[a-f0-9]{16}$/.test(raw)?raw:''
  const k=invite?q.get('style'):raw
  style=styles.includes(k)?k:invite?'rally':'solo'
  menu();return true
 }
 function intent(obj){
  if(pending||requested||s.active&&!s.ready)return message('正在连接校园，请稍等')
  if(!s.active||!motion.loaded||!api.opened()){
   pending=obj;dismiss();enter();return
  }
  if(motion.seat)motion.stand(true)
  motion.sendLocation(true)
  requested=obj.op!=='list'
  if(!post(obj)){requested=false;message('网络未连接，请稍后重试')}
 }
 function arrived(){
  if(!pending)return false
  const obj=pending;pending=null
  $('lesson').hidden=true
  if(!s.guest)api.go(s.me.pose)
  menu();intent(obj);return true
 }
 function release(note){
  keys=null;requested=false;resuming=false;whenOffline=0
  g=null;lock=-1
  if(back){
   looks.clear();s.huntActors=null
   hud.active(false);court?.clear()
   document.body.removeAttribute('data-bird')
   api.stop();api.rooms()?.reset(s.fixtures)
   motion.arrival();motion.weather.choose(back.day);motion.weather.chooseSky(back.sky)
   api.go(back.pose,true);back=null;motion.sendLocation(true)
  }
  dismissPicture();discard()
  if(note)ui.notice(note)
 }
 function leave(){
  if(s.ready&&(g||keys||requested))post({op:'leave'})
  release('已回到活动前的位置')
 }
 function update(m){
  const reset=!g||g.round!==m.round,join=!back
  if(join){
   back={pose:motion.getPose(),day:motion.weather.mode,sky:motion.weather.skyMode}
   api.stop();ui.close();ui.life.pause();api.rooms().focus('')
   $('lesson').hidden=true;$('ui').hidden=false
  }
  if(reset||resuming||join)sync.reset(m.now)
  resuming=false;whenOffline=0
  g=m;style=m.style;document.body.dataset.bird=m.phase
  if(m.phase==='lobby'){
   show(hall(m,birdLink(m.style,m.code)),'lobby')
   return
  }
  if(!playing(g)){
   hud.active(false);court?.clear();api.stop();s.huntActors=[]
   let best=Number(store.get('bird.record'))||0
   if(style==='solo'&&m.total>best){best=m.total;store.set('bird.record',best)}
   show(results(m,best),'end');api.invalidate()
   return
  }
  if(reset){
   dismiss();dismissPicture();api.stop();looks.clear()
   s.huntActors=[];motion.arrival();motion.weather.choose(0);motion.weather.chooseSky('clear')
   api.rooms().reset({})
   api.go({...NET,y:NET.y-3.62,u:0,yaw:0,pitch:0,zone:'campus'},true)
   court??=badmintonCourt(scene)
   hud.active(true);press=0;lock=-1;pick={lane:0,depth:1}
  }
  hud.score(g);hud.select(pick,g);api.invalidate()
 }
 function event(m){
  if(m.t==='denied'||m.t==='ended'){
   if(g||keys)release()
   pending=null;requested=false
  }
  if(m.t==='offline'&&keys){
   resuming=true;whenOffline=sync.now()
   if(!playing(g))message('网络中断，等你重连球场')
  }
  if(m.t==='offline'&&requested){requested=false;message('网络中断，请重连后再试')}
  if(m.t==='welcome'&&m.reconnect&&keys){resuming=true;post({op:'resume',...keys})}
  if(m.t==='error'&&m.request==='bird'){
   requested=false
   if(resuming){release(m.message);return true}
   if(!g&&!modal.open&&ui.on()){ui.notice(m.message);return true}
   if(!g&&!modal.open)menu()
   message(m.message);return true
  }
  if(m.t!=='bird')return false
  switch(m.op){
   case 'directory':if(modal.open&&!g)show(rooms(m.entries),'directory');break
   case 'sync':if(g)sync.echo(m);break
   case 'joined':
    if(!requested&&!resuming){post({op:'leave'});return true}
    requested=false;keys={code:m.code,key:m.key}
    break
   case 'state':if(keys?.code===m.code)update(m);break
   case 'timing':
    if(g?.round===m.round&&playing(g)&&lock===m.n){
     lock=-1;hud.flash(m.grade==='early'?'早了，等绿区再按':'再早一点',590)
    }
    break
   case 'left':if(g||keys)release(m.note);break
  }
  return true
 }
 function tick(){
  if(!playing(g))return
  const ready=s.ready&&!resuming
  if(ready)sync.tick()
  const now=whenOffline||sync.now(),sim=g.freeze||Math.max(now,g.resumeAt)
  const v=currentShot(g,sim)
  s.huntActors=courtPlayers(g,v,sim,s,looks)
  court.draw(g,sim,v,pick)
  hud.draw(g,v,now,sync.lead(),ready)
 }
 function swing(){
  const now=sync.now(),v=currentShot(g,now)
  if(g.freeze||!s.ready||resuming||g.resumeAt>now||stamp()-press<90)return
  if(!responds(g.style,v)||g.me===v.from||lock===v.n||g.next&&v!==g.next)return
  press=stamp()
  if(judge(v.hitAt-now-sync.lead())==='early'){hud.flash('等白线走到绿区再按',590);return}
  if(post({op:'hit',round:g.round,n:v.n,...pick}))lock=v.n
 }
 function action(key,x,y){
  if(!playing(g))return
  if(key==='leave')return leave()
  if(key==='audio'){
   motion.audio(!motion.sound);hud.audio()
   return
  }
  if(key==='swing')return swing()
  if(key==='select'){
   pick={lane:cap(x,-1,1),depth:cap(y,0,2)}
   hud.select(pick,g)
  }
 }
 function keyboard(e){
  if(!g&&!modal.open&&!requested)return false
  e.stopImmediatePropagation()
  if(!playing(g)||e.ctrlKey||e.metaKey||e.altKey){
   if(e.target.id==='birdNick'&&e.code==='Enter')e.target.blur()
   return true
  }
  const k=e.code
  if(k==='Escape'){e.preventDefault();if(!e.repeat)hud.prompt();return true}
  if(hud.confirming())return true
  if(k==='Tab')return true
  e.preventDefault()
  if(e.repeat)return true
  if(k==='Space'||k==='KeyQ'||k==='Enter')swing()
  if(k==='KeyB')action('audio')
  if(k==='ArrowLeft'||k==='KeyA')action('select',pick.lane-1,pick.depth)
  if(k==='ArrowRight'||k==='KeyD')action('select',pick.lane+1,pick.depth)
  if(k==='ArrowDown'||k==='KeyS')action('select',pick.lane,pick.depth-1)
  if(k==='ArrowUp'||k==='KeyW')action('select',pick.lane,pick.depth+1)
  if(/^(Digit|Numpad)[1-9]$/.test(k)){
   const z=Number(k.at(-1))-1
   action('select',z%3-1,Math.floor(z/3))
  }
  return true
 }
 modal.oncancel=e=>{
  e.preventDefault()
  if(g){modal.querySelector('footer [data-bird=leave]')?.focus();message('点「离开」或「回校园」退出球场。')}
  else discard()
 }
 modal.onclick=async e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled||!modal.open||requested)return
  const k=b.dataset.bird
  if(k==='close'||k==='leave'){if(g)leave();else discard();return}
  if(k==='other')leave()
  if(k==='style'||k==='browse'||k==='other'){
   if(k==='style')style=b.dataset.style
   history.replaceState(null,'',birdLink(style));invite='';menu();return
  }
  if(k==='list')return intent({op:k})
  if(k==='join')return intent({op:k,code:b.dataset.code,style:b.dataset.style})
  if(k==='start')return intent(invite?{op:'join',code:invite,style}:{op:'create',style})
  if(!g)return
  if(k==='public'||k==='begin'||k==='again'||k==='ready')return post({op:k,open:!g.open,round:g.round})
  if(k==='ticket'){
   const v=g
   birdTicket(v).toBlob(blob=>{
    if(g===v)deliverPicture(blob,'善高-课间羽毛球.png',message,{title:'羽毛球成绩卡',preview:true,tip:'只带自己的回球分布，不含昵称和本局邀请。'})
   })
   return
  }
  if(k==='card'){card?.();card=invitationCard(birdLink(style,g.code));return}
  if(k==='copy'){
   const el=$('birdURL');if(!el)return
   try{
    await navigator.clipboard.writeText(el.value)
    message(['localhost','127.0.0.1'].includes(location.hostname)?'已复制本机链接。跨设备请用公网或局域网地址。':'已复制邀请，等球友到场就能开球。')
   }catch{el.focus();el.select();message('可以手动复制，或保存二维码邀请卡。')}
  }
 }
 function match(v,host){
  if(api.opened())api.stop()
  style=v.style;invite=''
  intent({op:'match',game:v.id,host})
 }
 return {match,setup(v){scene=v},get view(){return g},get inGame(){return !!g},get active(){return playing(g)},
  get pending(){return pending||requested},visit:id=>intent({op:'visit',id}),get showing(){return modal.open},
  setupClock:__LOCAL_TEST__?sync:null,
  camera(cam){court.camera(cam,g);return true},
  offer,event,arrived,discard,leave,keyboard,tick}
}
