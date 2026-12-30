import {cards,isCard,nearGate} from '../../shared/placards.mjs'
import {canStand,still,knownMotion,motions} from '../../shared/gestures.mjs'
import {gesturePrint,previews} from './gesture-images.mjs'
import {roomToMeet,signShow} from './gesture-camera.mjs'
import {icon,esc} from './icons.mjs'
import {store,when,distance} from './session.mjs'
import {deliverPicture} from './keep.mjs'

const $=id=>document.getElementById(id)
const btn=(k,text,extra='')=>'<button type="button" data-sign="'+k+'" '+extra+'>'+text+'</button>'
const names={wave:'挥手',...Object.fromEntries(Object.entries(motions).map(([k,v])=>[k,v.name]))}
export function campusSigns(api,s,ui,motion){
 const menu=document.createElement('dialog'),note=document.createElement('div'),bar=document.createElement('div')
 menu.id='signMenu';menu.setAttribute('aria-label','课间动作')
 note.id='signNote';bar.id='signBar';note.hidden=bar.hidden=true
 note.setAttribute('aria-live','polite')
 document.body.append(menu,note,bar)
 const pending=new Map(),poses=new Map()
 let invite=null,own=null,lens=null,latest,timeout=0,quiet=!!store.get('quietFive',false),opening=false
 const send=(op,obj={})=>s.send({t:'gesture',op,...obj})
 const available=()=>s.ready&&api.opened()&&motion.loaded&&!ui.hunt.inGame&&!ui.hunt.pending&&!ui.court.playing&&!ui.court.joining
 const clear=()=>available()&&!api.busy()&&!api.photographing()&&!ui.on()&&!api.reading()&&!document.querySelector('dialog[open]')&&!document.hidden
 const canPair=(p,id)=>!!p&&p.id!==s.id&&!p.away&&!p.held&&!s.blocked(id)&&!s.me?.held&&roomToMeet(motion.getPose(),p.pose,api)
 function mainMessage(){
  if(!available())return '请先回到校园。'
  if(!canStand(motion.getPose()))return '请在校内站稳后再做动作。'
  if(s.me?.held)return '先把手里的物品放回书包。'
  return ''
 }
 function open(){
  if(!available())return ui.notice('先回到校园再做动作。')
  if(own||invite)return ui.notice('有一个动作正在进行中')
  ui.close();api.stop()
  const pose=motion.getPose(),status=mainMessage()
  const near=Array.from(s.players.values()).filter(p=>p.id!==s.id&&distance(p.pose,pose)<3.6&&canPair(p,p.id))
   .sort((a,b)=>distance(a.pose,pose)-distance(b.pose,pose)).slice(0,8)
  const roster=near.map(p=>btn('offer','<span><b>'+esc(p.name)+'</b><small>'+distance(p.pose,pose).toFixed(1)+' 米</small></span>邀请击掌 '+icon('forward'),'data-to="'+esc(p.id)+'"')).join('')
  menu.innerHTML='<header><div><small>北校区　/　课间</small><h2>做个动作</h2></div>'+btn('close',icon('x'),'aria-label="收起动作" autofocus')+'</header>'+
   '<div class="signBody"><div class="signList">'+['wave','applause','heart','cheer','stretch'].map(k=>
    btn(k,'<canvas data-pose="'+k+'" width="184" height="184" aria-hidden="true"></canvas><strong>'+names[k]+'</strong>',k!=='wave'&&status?'disabled':'')).join('')+'</div>'+
   '<p class="signTip">'+(status||'附近的同学也能看到。走动可结束，挥手按 U。')+'</p>'+
   btn('cards',icon('camera')+' 举牌留影　·　选一句祝福','class="wishChoose"')+
   (latest?btn('save',icon('camera')+' 查看上次的瞬间'):'')+
   '<div class="signLine"><b>双人击掌</b>'+btn('quiet',quiet?'已暂停接收':'接收邀请','aria-pressed="'+(!quiet)+'"')+'</div>'+
   '<div class="signPeers">'+(roster||'<p>站到同学身边，隔着桌椅或墙壁时不能击掌。</p>')+'</div></div>'+
   '<footer><span>双方同意后可各自保存一张合照。</span>'+btn('roster','找同学 '+icon('forward'))+'</footer>'
  if(!menu.open)menu.showModal()
  previews(menu,s.me?.look||{})
 }
 function close(){
  if(menu.open)menu.close()
  menu.innerHTML=''
 }
 function ask(id){
  const p=s.players.get(id)
  if(!canPair(p,id))return ui.notice(mainMessage()||'请先靠近同学，站到中间没有障碍物的地方。')
  if(own||invite||opening)return
  if(!available())return
  close();ui.close();api.stop()
  motion.sendLocation(true)
  opening=true;send('offer',{id})
 }
 function cardMenu(){
  if(!available()||mainMessage()||own||invite||opening)return ui.notice(mainMessage()||'结束当前动作再举牌。')
  ui.close();api.stop()
  const exam=nearGate(motion.getPose())&&motion.weather?.skyMode==='exam'
  const grid=cards.map(([word,bg,ink,trim],i)=>btn('hold','<span><small>✧</small>'+word+'<small>✧</small></span>',
   'data-style="'+i+'" style="--bg:#'+bg+';--ink:#'+ink+';--trim:#'+trim+'" aria-label="'+word+'"')).join('')
  menu.innerHTML='<header><div><small>'+(exam?'人民大道　/　2025 年 6 月':'北校区　/　纪念照')+'</small><h2>'+(exam?'走过七条红毯':'给同学举块牌')+'</h2></div>'+btn('close',icon('x'),'aria-label="收起" autofocus')+'</header>'+
   '<div class="signBody">'+(exam?'<p class="wishStory">那年高考，校门口铺了七条红毯。七条线，一句祝福，愿大家都能「上线」。<a href="https://www.pazjw.gov.cn/gongchuangpingan/202506/t20250609_31044610.shtml" target="_blank" rel="noopener noreferrer">看当年的照片 ↗</a></p>':'')+
   '<div class="wishChoices">'+grid+'</div>'+
   '<p class="signTip">选一句举起来，附近同学也能看到。站好四秒，动作结束后可以保存照片。照片只留在本机。</p></div>'+
   '<footer>'+btn('other','其他动作')+btn('writeHere',icon('story')+' 在这里写故事')+'</footer>'
  if(!menu.open)menu.showModal()
  menu.querySelector('.signBody').scrollTop=0
 }
 function solo(kind,style){
  if(kind==='wave'){close();motion.action('wave');return}
  const problem=mainMessage()
  if(problem)return ui.notice(problem)
  close();api.stop();motion.sendLocation(true)
  opening=send('solo',{kind,style})
 }
 function quietMode(){
  quiet=!quiet;store.set('quietFive',quiet)
  send('quiet',{on:quiet})
  if(menu.open){
   const b=menu.querySelector('[data-sign=quiet]')
   b.textContent=quiet?'已暂停接收':'接收邀请'
   b.setAttribute('aria-pressed',String(!quiet))
  }
  if(quiet&&invite){hideOffer();ui.notice('已暂停接收击掌邀请，可在动作里重新打开')}
 }
 function hideOffer(){note.hidden=true;note.innerHTML='';invite=null}
 function offer(m){
  const receive=m.op==='ask',peer=s.players.get(m.id)
  if(!clear()||!canPair(peer,m.id)||receive&&quiet){
   send('cancel',{code:m.code})
   return
  }
  clearTimeout(timeout);bar.hidden=true
  invite={...m,end:performance.now()+12000}
  const title=receive?peer.name+' 想和你击掌':'等 '+peer.name+' 回应'
  note.innerHTML='<div><b>'+esc(title)+'</b><small>'+(receive?'同意后可各自保存合照。':'走开会取消邀请。')+'<time></time></small></div>'+
   '<section>'+(receive?btn('quiet','免打扰'):'')+btn('cancel',receive?'先不了':'取消')+(receive?btn('yes','击掌'):'')+'</section>'
  note.hidden=false
 }
 function yes(){
  if(!invite||invite.op!=='ask')return
  if(!clear()||!canPair(s.players.get(invite.id),invite.id))return cancel()
  api.stop()
  motion.sendLocation(true)
  note.querySelector('[data-sign=yes]').disabled=true
  send('yes',{code:invite.code})
 }
 function cancel(){
  if(invite){if(s.ready)send('cancel',{code:invite.code});hideOffer()}
  if(own){
   if(s.ready)send('cancel',{code:own.code})
   stop(own)
  }
 }
 function save(){
  const p=latest
  if(!p)return
  const picture=gesturePrint(p.shot,p.kind,p.place,p.stamp,p.style)
  close();bar.hidden=true
  picture.toBlob(blob=>{
   if(p!==latest)return
   deliverPicture(blob,'重返善高-'+names[p.kind]+'.png',ui.notice,
    {preview:true,title:'课间瞬间',tip:'合照只留在这台设备上，不会自动发给其他人。'})
  })
 }
 const onClick=e=>{
  const b=e.target.closest('[data-sign]');if(!b)return
  const k=b.dataset.sign
  if(k==='close')return close()
  if(k==='cards')return cardMenu()
  if(k==='other')return open()
  if(k==='writeHere'){close();ui.open('compose');return}
  if(k==='hold'&&isCard(Number(b.dataset.style)))return solo('placard',Number(b.dataset.style))
  if(k==='quiet')return quietMode()
  if(k==='offer')return ask(b.dataset.to)
  if(k==='yes')return yes()
  if(k==='cancel')return cancel()
  if(k==='save')return save()
  if(k==='dismiss'){bar.hidden=true;return}
  if(k==='roster'){close();ui.open('roster');return}
  if(knownMotion(k)||k==='wave')solo(k)
 }
 menu.oncancel=e=>{e.preventDefault();close()}
 menu.onclick=e=>{if(e.target===menu)close();else onClick(e)}
 note.onclick=bar.onclick=onClick
 function stop(show,done=false){
  if(!show||!pending.delete(show.code))return
  for(const id of show.members)poses.delete(id)
  if(own===show){
   own=lens=null
   document.body.removeAttribute('data-signing')
   api.invalidate()
   if(done&&show.shot){
    latest={shot:show.shot,kind:show.kind,style:show.style,place:show.place,stamp:when(Date.now())}
    bar.innerHTML=btn('save',icon('camera')+' 保存这张'+(show.kind==='five'?'合照':'照片'))+btn('dismiss',icon('x'),'aria-label="收起保存提示"')
    bar.hidden=false
    timeout=setTimeout(()=>bar.hidden=true,8200)
   }else bar.hidden=true
  }
 }
 function remove(clearPic=false){
  for(const show of pending.values())stop(show)
  close();hideOffer()
  opening=false;clearTimeout(timeout);bar.hidden=true
  if(clearPic)latest=null
 }
 function start(m){
  if(m.kind==='placard'&&!isCard(m.style))return
  if(!knownMotion(m.kind)||m.actors.some(q=>s.blocked(q.id)||!s.players.has(q.id)))return
  const mine=m.actors.some(q=>q.id===s.id)
  if(mine){
   opening=false
   if(m.kind==='five'&&m.code!==invite?.code){send('cancel',{code:m.code});return}
   hideOffer()
   if(!clear()){send('cancel',{code:m.code});return}
  }
  if(!available())return
  const show=signShow(m,s.players,s.id,performance.now()+m.wait,motion.getPose().place)
  for(const q of m.actors)for(const g of pending.values())if(g.members.has(q.id))stop(g,true)
  pending.set(m.code,show)
  if(!mine)return
  api.stop()
  if(['five','applause'].includes(m.kind))motion.warmSound('palm')
  own=show;clearTimeout(timeout)
  document.body.dataset.signing='true'
  bar.innerHTML='<span>'+names[show.kind]+'</span>'+btn('cancel','结束 '+icon('x'))
  bar.hidden=false
  api.invalidate()
 }
 function event(m){
  if(m.t==='offline'||m.t==='ended'||m.t==='denied')remove(m.t!=='offline')
  if(m.t==='welcome'){
   if(!m.reconnect)remove(true)
   if(quiet)send('quiet',{on:true})
  }
  if(m.t==='leave'||m.t==='account'){
   const hidden=id=>!s.players.has(id)||s.blocked(id)
   if(invite&&hidden(invite.id))hideOffer()
   for(const g of pending.values())if(g.actors.some(q=>hidden(q.id)))stop(g)
  }
  if(m.t==='error'&&m.request==='gesture'){
   opening=false;hideOffer();ui.notice(m.message);return true
  }
  if(m.t!=='gesture')return false
  if(m.op==='ask'||m.op==='waiting'){opening=false;offer(m)}
  if(m.op==='play')start(m)
  if(m.op==='clear'){
   const mention=invite?.code===m.code
   if(mention)hideOffer()
   stop(pending.get(m.code))
   if(mention&&m.note)ui.notice(m.note)
  }
  return true
 }
 function tick(){
  const now=performance.now()
  if(invite){
   if(now>invite.end||!available())hideOffer()
   else{
    const seconds='　'+Math.ceil((invite.end-now)/1000)+' 秒'
    const timer=note.querySelector('time')
    if(timer.textContent!==seconds)timer.textContent=seconds
   }
  }
  if(!pending.size)return false
  for(const show of pending.values()){
   if(now>=show.end){stop(show,true);continue}
   if(show.own&&(!clear()||!still(motion.getPose(),show.actors.find(a=>a.id===s.id)))){
    cancel();continue
   }
   show.advance(now)
   for(const [id,p] of show.pose)poses.set(id,p)
   if(show.own&&show.t>0){
    if(show.kind==='five'&&show.t>=show.peak&&!show.touched){motion.fx('palm');show.touched=true}
    if(show.kind==='applause'&&show.t>=.55&&show.t<2.31){
     const hit=Math.floor((show.t-.55)/.31)
     if(hit!==show.clap){motion.fx('clap');show.clap=hit}
    }
   }
  }
  return pending.size>0
 }
 function key(e){
  if(menu.open){e.stopImmediatePropagation();return true}
  if(own||invite){
   if(e.code==='Escape'&&!document.pointerLockElement){
    e.preventDefault();e.stopImmediatePropagation();cancel();return true
   }
   if(/^(Key[WASD]|Arrow\w+|Space|Tab)$/.test(e.code))cancel()
   else if(own){e.stopImmediatePropagation();return true}
  }
  return false
 }
 function camera(cam){
  lens=own?.camera(cam,api)?own:null
  return !!lens
 }
 function capture(){
  if(!lens||lens!==own||own.t<own.peak||own.skipPrint)return
  own.skipPrint=true
  try{own.shot=api.signFrame()}catch{ui.notice('暂时无法生成动作照片。')}
 }
 const result={event,open,cardMenu,ask,key,tick,camera,capture,remove,cancel,poses,
  get lens(){return lens},get active(){return own},get last(){return !!latest},get opened(){return menu.open}}
 s.signs=result
 return result
}
