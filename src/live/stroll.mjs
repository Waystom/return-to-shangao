import {icon,esc} from './icons.mjs'
import {invitationCard} from './postcard.mjs'
import {closeWalk,signals,codeForWalk} from '../../shared/stroll.mjs'
import {frameLink} from '../../shared/camera-place.mjs'
import {momentName} from '../../shared/moment.mjs'
import {skyFor} from './film.mjs'
import {footpath} from './footpath.mjs'

const $=id=>document.getElementById(id)
const btn=(act,body,kind='')=>'<button data-pals="'+act+'" class="'+kind+'">'+body+'</button>'
const set=(el,label)=>{if(el&&el.textContent!==label)el.textContent=label}
const url=key=>location.origin+location.pathname+'#stroll='+key
const hint=t=>'<p>'+t+'</p>'
const space=(p,q)=>{
 if(!q)return '正在找同伴'
 if(p.zone!==q.zone)return q.zone==='street'?'在校外':'在校园'
 const d=Math.round(Math.hypot(p.x-q.x,p.y-q.y))
 return (Math.abs(p.u-q.u)>.52?q.u>p.u?'楼上 · ':'楼下 · ':'')+(d>=1000?(d/1000).toFixed(1)+' 公里':d+' 米')
}
const peerName=p=>p?.name||'同学'

export function companions(api,s,ui,motion,goTo){
 const dialog=document.createElement('dialog')
 dialog.id='strollBook'
 dialog.setAttribute('aria-label','结伴散步')
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
 document.body.appendChild(dialog)
 let peer='',follows='',ticket='',ticketUntil=0,received='',picture=null,lookUntil=0,last=0,chip,card,follow=null
 let actionUntil=0,joining=false,align=null
 const send=(op,other)=>s.send({t:'stroll',op,...other})
 const other=()=>peer&&!s.blocked(peer)&&s.players.get(peer)
 const linked=()=>location.hash==='#stroll'||!!codeForWalk(location.hash)
 const turnOff=()=>{follow=null;actionUntil=0}
 const meNext=()=>follows&&follows===s.id
 const waiting=()=>ticket&&ticketUntil>performance.now()
 const image=()=>picture&&performance.now()<lookUntil
 const busy=()=>!!(api.busy()||ui.on()||api.reading()||api.photographing()||ui.court.playing||
   ui.hunt.inGame||ui.pitch.active||ui.signs.active||document.querySelector('dialog[open]'))
 function info(text){
  if(!dialog.open){ui.notice(text);return}
  set($('strollNote'),text)
 }
 function stop(why=''){
  if(!meNext()&&!actionUntil)return
  turnOff();follows=''
  if(s.ready)send('stop')
  if(why)info(why)
 }
 function close(){
  card?.();card=null
  if(dialog.open)dialog.close()
  dialog.innerHTML='';received='';joining=false
 }
 function clear(){
  peer=ticket=follows='';picture=null
  turnOff();close()
  align?.disconnect();align=null;chip?.remove();chip=null
 }
 function position(){
  const q=other()?.pose
  if(!q)return
  const p=motion.getPose(),dx=q.x-p.x,dy=q.y-p.y
  const dist=space(p,q)
  const angle=Math.atan2(dx,dy)-p.yaw
  const text=meNext()?'跟走中':follows?'在带路':image()?'看风景':peerName(other())
  if(chip){
   set(chip.querySelector('b'),text)
   set(chip.querySelector('small'),dist)
   const pointer=chip.querySelector('i')
   pointer.style.transform='rotate('+angle.toFixed(3)+'rad)'
   pointer.style.opacity=p.zone===q.zone?'1':'.37'
   chip.classList.toggle('hasGift',!!image())
  }
  if(dialog.open){
   set($('strollPlace'),(q.place||'校园')+' · '+dist)
   const marker=$('strollArrow')
   if(marker)marker.style.transform='rotate('+angle.toFixed(3)+'rad)'
  }
 }
 function dock(){
  if(!peer||chip)return
  chip=document.createElement('button')
  chip.id='strollDock';chip.type='button';chip.className='glass';chip.setAttribute('aria-label','同伴方向和结伴操作')
  chip.title='同伴方向和距离，点击查看'
  chip.innerHTML='<i>'+icon('heading')+'</i><b></b><small></small>'
  chip.onclick=()=>open()
  $('ui').append(chip);position()
  if(typeof ResizeObserver==='function'){
   const placard=$('location')
   const resize=()=>{
    if(!chip)return
    const bottom=placard.getBoundingClientRect().bottom
    if(bottom>0)chip.style.setProperty('--dock-under',Math.ceil(bottom+7)+'px')
   }
   align=new ResizeObserver(resize)
   align.observe(placard);align.observe($('ui'));resize()
  }
 }
 function welcome(){
  return '<h3>想和谁走一段？</h3>'+
   hint('两个人在校园里自由走。看同伴在哪个方向，也能把眼前的风景指给对方。')+
   '<div class="directCall" data-call-list="stroll" hidden></div>'+
   (waiting()?'<div class="walkPass"><b>发给一位同学</b><span id="strollTime"></span><input id="strollURL" readonly aria-label="结伴链接" value="'+esc(url(ticket))+'">'+
    '<div>'+btn('copy',icon('share')+'复制链接','main')+btn('card',icon('qr')+'邀请卡')+'</div><div>'+
    btn('another','换链接','pale')+btn('cancel','撤回','pale')+'</div></div>':btn('invite',icon('share')+'生成结伴链接','main block'))+
   hint('链接十分钟内有效，一人用过即失效。请只发给认识的人。结束结伴、断线或开始独立活动会散队。')
 }
 function paired(){
  const p=other()
  const waitingObject=image()?'<div class="lookAgain">'+btn('peek',icon('view')+'看看同伴眼前的风景','main')+'<small>'+momentName(picture.moment)+' · 只看风景，不移动你的位置</small></div>':''
  return '<div class="walkMate"><i id="strollArrow">'+icon('heading')+'</i><div><h3>'+esc(peerName(p))+'</h3><span id="strollPlace"></span></div></div>'+
   waitingObject+
   '<div class="walkDuo">'+btn('meet',icon('pin')+'到身边')+(follows?btn('stop',icon('x')+(meNext()?'停止跟走':'停止带路')):btn('follow',icon('walk')+'跟着走','main'))+
   btn('look',icon('view')+'指给你看')+btn('scene',icon('camera')+'随手拍')+'</div>'+
   hint(follows?(meNext()?'关掉面板继续跟走，自己移动就能停下。':'同伴在跟着你走。遇到楼梯或转弯，可以慢一些。'):'靠近后点跟着走，自己移动即可停止。指给你看只分享游戏里的取景和天气。')+
   '<strong>跟同伴打招呼</strong><div class="walkNotes">'+signals.map((q,i)=>btn('say'+i,q)).join('')+'</div>'+
   '<div class="pairFoot">'+btn('leave','结束结伴','pale')+btn('back','继续逛','main')+'</div>'
 }
 function paint(){
  const q=other()
  dialog.innerHTML='<header><div><small>重返善高　 /　 两个人的散步</small><h2>结伴散步</h2></div>'+
    btn('back',icon('x')+'<span>关闭</span>','back')+'</header><section>'+
    (q?paired():received?'<h3>一起逛逛善高吧。</h3>'+hint('接受后，你和邀请人能看到彼此的方向和距离。跟走和分享视角都需要自己点。校内其他人仍能看见你在游戏里的位置。')+
     '<div class="walkDuo">'+btn('back','稍后再说')+btn('join','接受邀请','main')+'</div>':welcome())+
    '<div id="strollNote" role="status"></div></section>'
  if(!q&&!received)ui.calls.paintPickers()
  position();updateTime()
 }
 function open(key=''){
  if(!s.ready||ui.hunt.inGame||ui.court.playing||ui.pitch.active)return ui.notice('请先结束当前活动')
  api.stop()
  if(ui.on())ui.close()
  received=key||''
  paint()
  if(!dialog.open)dialog.showModal()
  dialog.querySelector('header button').focus({preventScroll:true})
 }
 function arrive(){
  if(!linked())return false
  const key=codeForWalk(location.hash)
  history.replaceState(null,'',location.pathname+location.search)
  open(key);return true
 }
 function updateTime(){
  if(!ticket)return
  const secs=Math.ceil((ticketUntil-performance.now())/1000)
  if(secs<=0){
   ticket='';card?.();card=null
   if(dialog.open){paint();info('邀请过期了，可以再发一张。')}
  }else set($('strollTime'),Math.floor(secs/60)+' 分 '+secs%60+' 秒')
 }
 async function copy(){
  if(!waiting())return info('请再发一张邀请')
  const link=url(ticket)
  try{await navigator.clipboard.writeText(link);info('已复制，发给一位同学吧')}
  catch{
   const field=$('strollURL')
   if(field){field.focus();field.select();info('请复制选中的链接')}
  }
 }
 dialog.onclick=e=>{
  const pick=e.target.closest('[data-do]')
  if(pick){
   ui.calls.action(pick.dataset.do,pick.dataset.arg);return
  }
  const b=e.target.closest('[data-pals]')
  if(!b){if(e.target===dialog)close();return}
  const op=b.dataset.pals
  if(op==='back')return close()
  if(op==='invite'||op==='another')return send('invite')
  if(op==='cancel')return send('cancel')
  if(op==='copy')return copy()
  if(op==='card'&&waiting()){card?.();card=invitationCard(url(ticket));return}
  if(op==='join'&&received&&!joining){joining=send('join',{code:received});return}
  const p=other()
  if(!p)return
  if(op==='leave'){send('leave');clear();return}
  if(op==='stop'){send('stop');turnOff();return}
  if(op==='meet'){
   if(follows)send('stop')
   turnOff();close()
   if(goTo(p.pose,true))ui.notice('已到 '+p.name+' 身边')
   return
  }
  if(op==='follow'){
   if(!closeWalk(motion.getPose(),p.pose))return info('先点「到身边」，在同一层靠近同伴再跟走。')
   if(motion.seat||p.pose.action==='sit')return info('先和同伴一起起身。')
   motion.sendLocation(true)
   if(send('follow')){close();actionUntil=performance.now()+5500}
   return
  }
  if(op==='look'){
   motion.sendLocation(true)
   const w=motion.weather
   send('look',{time:api.day(),sky:w.skyMode==='live'?skyFor(w.data):w.skyMode});return
  }
  if(op==='peek'&&image()){
   const p=picture;picture=null;close();ui.film.open(false,p.moment,p);return
  }
  if(op==='scene'){close();ui.film.open();return}
  if(op.startsWith('say')){
   const index=Number(op.slice(3));send('signal',{index});info('已打招呼 · '+signals[index])
  }
 }
 function event(m){
  if(['offline','ended','welcome'].includes(m.t)){
   const lost=!!peer;clear()
   if(lost&&m.t==='offline')ui.notice('连接中断，结伴已结束')
  }else if(m.t==='error'&&m.request==='stroll'){
   joining=false;actionUntil=0;info(m.message);return true
  }
  if(m.t!=='stroll')return false
  switch(m.op){
   case 'key':
    ticket=m.code;ticketUntil=performance.now()+m.ttl
    if(dialog.open)paint()
    break
   case 'cancel':ticket='';card?.();card=null;if(dialog.open)paint();break
   case 'paired':{
    card?.();card=null;joining=false
    received=ticket='';peer=m.who;follows='';turnOff()
    if(!other())return send('leave')
    if(['roster','buddies'].includes(ui.on()))ui.close()
    dock()
    if(dialog.open)paint()
    if(!dialog.open)info('已和 '+peerName(other())+' 结伴 · 点同伴方向标查看')
    break
   }
   case 'end':{
    const had=peer
    clear()
    if(had)ui.notice('这段结伴散步已结束')
    break
   }
   case 'signal':info(peerName(other())+'　·　'+signals[m.index]);break
   case 'sent':info('已把眼前的风景指给同伴');break
   case 'look':
    picture=frameLink(m.hash)
    if(picture){
     picture.place=api.cameraName(picture)
     lookUntil=performance.now()+90000
     if(dialog.open)paint()
     if(!dialog.open)info(peerName(other())+' 想给你看一处风景 · 点同伴方向标查看')
    }
    break
   case 'follow':{
    follows=m.who
    if(meNext()){
     if(performance.now()>actionUntil||busy()||document.hidden){stop();break}
     actionUntil=0;follow=footpath()
     info('开始跟走。自己移动或按 Esc 就会停。')
    }else{
     turnOff()
     if(dialog.open)paint()
     info(follows?peerName(other())+' 正跟着你走':'跟走已停止')
    }
    break
   }
  }
  return true
 }
 function key(e){
  if(dialog.open){
   e.stopImmediatePropagation()
   if(e.code==='Escape'&&!e.repeat&&!$('sendCard')?.open){e.preventDefault();close()}
   return true
  }
  if(e.code==='Escape'&&(meNext()||actionUntil)){
   e.stopImmediatePropagation();e.preventDefault();stop('你已停止跟走');return true
  }
  if(!e.ctrlKey&&!e.altKey&&!e.metaKey&&/^(Key[WASDEMRGCBLJ]|Space|Tab|Digit[1-9])$/.test(e.code))stop()
  return false
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 $('render').addEventListener('webglcontextlost',()=>stop())
 addEventListener('blur',()=>stop())
 function tick(dt,off){
  if(!peer&&!ticket)return false
  const now=performance.now()
  const p=other()
  if(now-last>=120){
   last=now
   if(ticket)updateTime()
   if(peer&&!p){clear();return false}
   if(picture&&now>lookUntil){picture=null;if(dialog.open)paint()}
   if(chip){
    chip.hidden=!!(off||ui.hunt.inGame||ui.court.playing||ui.pitch.active||api.reading()||api.photographing()||ui.signs.active)
    if(!chip.hidden)position()
   }
  }
  if(!p||!follow||!meNext())return false
  if(off||document.hidden||api.steering()||busy()){
   stop();return false
  }
  const next=follow.step(motion.getPose(),p.pose,dt)
  if(next.stop){stop(next.stop);return false}
  if(next.x||next.y){api.walkWith(next.x,next.y,dt);return true}
  return false
 }
 function home(){
  if(s.ready&&peer)send('leave')
  if(s.ready&&ticket)send('cancel')
  clear()
 }
 return {open,linked,arrive,tick,key,event,home,get paired(){return !!peer},get following(){return !!follow}}
}
