import {gameOption} from '../../shared/pickup-games.mjs'
import {byId} from '../../shared/fixtures.mjs'
import {byCourt} from '../../shared/shot.mjs'
import {act,esc,icon} from './icons.mjs'
import {store} from './session.mjs'
import {meetingPlace} from '../../shared/meet-places.mjs'
import {roomLabel} from './seats.mjs'

const $=id=>document.getElementById(id)
const activities={stroll:'结伴散步',meet:'一起逛校园',room:'回教室',pair:'做同桌',board:'去黑板前',photo:'一起拍毕业照',court:'比一局投篮'}
export function directCalls(api,s,ui,goTo){
 const incoming=new Map(),outgoing=new Map()
 let quiet=store.get('quietCalls',false)===true,awaiting=null
 const send=data=>s.send({t:'call',...data})
 const name=id=>s.players.get(id)?.name||'同学'
 const others=()=>Array.from(s.players.values()).filter(p=>p.id!==s.id&&!s.blocked(p.id))
 const together=d=>d.game==='bike'?{name:'放学骑一程',place:'双人同行 · 沿途可见'}:gameOption(d.game)
 const details=d=>meetingPlace(d.game,d.place)
 const signature=d=>d.kind==='gather'?details(d)?.here||'在校内会合':d.kind==='stroll'?'彼此可见方向和距离':d.kind==='play'?(d.game==='bike'?'沿途可见':d.game==='duel'||d.game==='rally'?'食堂前':together(d).place):d.room?roomLabel(d.room):d.court?byCourt.get(d.court)?.name:'来我身边'
 const title=d=>d.kind==='gather'?'去「'+(details(d)?.name||'校园')+'」':d.kind==='play'?'一起玩「'+together(d).name+'」':activities[d.kind]||'同学邀约'
 const who=kind=>'callTo-'+kind
 const page=()=>ui.on()
 function picker(kind){
  return '<div data-call-list="'+kind+'" class="directCall"></div>'
 }
 function inCard(url){
  if(!s.ready)return
  const sheet=$('sendCard')?.querySelector('.shareFoot')
  if(!sheet)return
  const h=new URLSearchParams(new URL(url,location.href).hash.slice(1))
  const place=['dinner','stone','hall'].find(k=>meetingPlace(k,h.get(k)))
  const kind=place?'gather':'play'
  if(!place&&!((h.has('race')&&ui.race.phase==='lobby')||(h.has('fly')&&ui.flyer.state?.code)))return
  const target=document.createElement('div')
  target.className='cardMeeting'
  target.innerHTML=picker(kind)+'<small role="status"></small>'
  const row=target.firstChild
  if(place){row.dataset.game=place;row.dataset.place=h.get(place)}
  sheet.prepend(target)
  playersIn(target,kind)
 }
 function playersIn(modal,kind='play'){
  const wrap=modal.querySelector('[data-call-list='+kind+']')
  if(!wrap)return
  wrap.onclick=e=>{
   const b=e.target.closest('button[data-do]')
   if(b&&!b.disabled)action(b.dataset.do,b.dataset.arg)
  }
  paintPickers()
 }
 function paintPickers(){
  // Do not reset another student's selected name on unrelated game events.
  for(const wrap of document.querySelectorAll('[data-call-list]')){
   const kind=wrap.dataset.callList,current=wrap.querySelector('select')?.value
   const omit=kind==='photo'?ui.life.photoLine():[]
   const play=kind==='play'||kind==='stroll'||kind==='gather'
   const names=others().filter(p=>!omit.includes(p.id)&&(!play||!(p.away||p.cycling||p.racing)))
   const friends=new Set(play?s.account.friends.filter(f=>f.status==='friend').map(f=>f.id):[])
   if(play)names.sort((a,b)=>Number(friends.has(b.id))-Number(friends.has(a.id)))
   const waiting=Array.from(outgoing.values()).filter(p=>p.kind===kind&&
    (!wrap.dataset.game||wrap.dataset.game===p.game&&wrap.dataset.place===p.place))
   const avail=names.filter(p=>!waiting.some(a=>a.to===p.id))
   const options=avail.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===current?' selected':'')+'>'+(friends.has(p.id)?'好友 · ':'')+esc(p.name)+'</option>').join('')
   const select=avail.length?'<div><select aria-label="选择在线同学" id="'+who(kind)+'">'+options+'</select>'+act('sendCall','邀请在线同学','soft',kind)+'</div>':''
   const called=waiting.map(p=>'<div class="callSent"><small>已邀请 '+esc(name(p.to))+'</small>'+act('endCall','撤回','quiet',p.id)+'</div>').join('')
   wrap.hidden=!select&&!called
   const next=select+called
   if(wrap.dataset.body!==next){wrap.dataset.body=next;wrap.innerHTML=next}
  }
 }
 function box(){
  const received=Array.from(incoming.values()).reverse().map(d=>
   '<div class="callRow"><div><b>'+esc(name(d.from))+' 约你'+title(d)+'</b><small>'+esc(signature(d))+'　·　'+(d.kind==='play'?'邀请剩余 ':'')+'<span data-call-left="'+d.id+'">'+left(d)+'</span></small></div>'+
   act('endCall','忽略','quiet',d.id)+act('goCall','赴约','major',d.id)+'</div>').join('')
  const sent=Array.from(outgoing.values()).map(d=>'<div class="callRow sent"><div>已邀请 '+esc(name(d.to))+' '+title(d)+'</div>'+act('endCall','撤回','quiet',d.id)+'</div>').join('')
  return '<div class="callHead"><b>同学邀约'+(incoming.size?'　'+incoming.size:'')+'</b>'+
   act('hushCalls',quiet?'恢复接收':'暂不接收','quiet')+'</div>'+received+sent+
   (!received&&!sent?'<small>'+(quiet?'暂停接收中。设置保存在这台设备上。':'点一位同学，邀对方来身边。邀约保留两分钟。')+'</small>':'')
 }
 function inbox(){return '<div id="callsInbox">'+box()+'</div>'}
 function meet(id){
  if(!s.players.has(id)||s.blocked(id))return ''
  const item=[...outgoing.values()].find(i=>i.to===id)
  return item?act('endCall','撤回邀请','quiet wide',item.id):act('invitePeer',icon('share')+' 邀同学来身边','soft wide',id)+(ui.stroll.paired?'':act('inviteWalk',icon('walk')+' 约同学结伴散步','soft wide',id))
 }
 function left(d){return Math.max(0,Math.ceil((d.expire-performance.now())/1000))+' 秒'}
 function tick(){
  for(const label of document.querySelectorAll('[data-call-left]')){
   const d=incoming.get(label.dataset.callLeft)
   if(d)label.textContent=left(d)
  }
 }
 function update(){
  const panel=$('callsInbox')
  if(panel)panel.innerHTML=box()
  const badge=$('myCalls')
  if(badge){
   badge.hidden=!incoming.size
   if(incoming.size)badge.innerHTML=icon('share')+'<span>'+incoming.size+' 条邀约</span>'
  }
  const peer=$('callPeer')
  if(peer)peer.innerHTML=meet(peer.dataset.id)
  paintPickers()
 }
 function action(k,v){
  if(k==='sendCall'||k==='inviteWalk'||k==='invitePeer'){
   const to=k!=='sendCall'?v:$(who(v))?.value
   const gathering=k==='sendCall'&&v==='gather'&&$(who(v))?.closest('[data-call-list=gather]')
   if(gathering&&to){
    const {game,place}=gathering.dataset
    if(meetingPlace(game,place))send({op:'offer',kind:v,to,game,place})
   }else if(to)send({op:'offer',kind:k==='inviteWalk'?'stroll':k==='invitePeer'?'meet':v,to})
   else ui.notice('这位同学刚刚离开了')
  }else if(k==='endCall')send({op:'clear',id:v})
  else if(k==='hushCalls')send({op:'mode',quiet:!quiet})
  else if(k==='goCall'&&incoming.has(v)){
   if(ui.court.playing||ui.court.joining){ui.notice('结束手里的球局再赴约吧');return true}
   const call=incoming.get(v)
   if(call.kind==='play'){
    if(!api.opened()||!s.ready||ui.hunt.pending||ui.hunt.inGame||ui.hunt.showing||
       !['roster','buddies'].includes(page())||s.blocked(call.from))return true
    const option=gameOption(call.game)
    if(option?.sport==='fly')ui.flyer.open({id:v})
    else if(option?.sport==='race')ui.race.visit(v,option.mode)
    else ui.hunt.visit(call.game,v)
    return true
   }
   if(call.kind==='stroll'){send({op:'accept',id:v});return true}
   if(send({op:'accept',id:v}))awaiting={id:v,until:performance.now()+12000}
  }else return false
  return true
 }
 function follow(m){
  if(!awaiting||awaiting.id!==m.id||performance.now()>awaiting.until||!api.opened()||!s.ready||
     (page()!=='roster'&&page()!=='buddies')||s.blocked(m.from)||!incoming.has(m.id))return
  awaiting=null
  if(m.kind==='gather'){
   const loc=details(m)
   if(!loc)return ui.notice('地点已变，请同学再发一张邀请。')
   if(m.game==='dinner')ui.lunch.visit(loc.point)
   if(m.game==='hall')ui.hall.open(loc.point)
   if(m.game==='stone')ui.stone.open()
  }else if(m.kind==='meet')goTo(s.players.get(m.from)?.pose,true)
  else if(m.kind==='court'){
   const g=s.courts.get(m.court)
   if(g?.kind!=='open'||g.serial!==m.serial)return ui.notice('球场上已经开局了')
   ui.court.enter('join',m.court)
  }else ui.life.enter(m.room,{seat:byId.get(m.seat),board:m.kind==='board',photo:m.kind==='photo'})
 }
 function event(m){
  if(m.t==='welcome'||m.t==='offline'||m.t==='ended'){
   incoming.clear();outgoing.clear();awaiting=null
   if(m.t==='welcome'&&quiet)send({op:'mode',quiet})
  }else if(m.t==='player'||m.t==='leave'||m.t==='account'){
   for(const d of incoming.values())if(!s.players.has(d.from)||s.blocked(d.from))incoming.delete(d.id)
   for(const d of outgoing.values())if(!s.players.has(d.to)||s.blocked(d.to))outgoing.delete(d.id)
  }else if(m.t==='error'&&m.request==='call'){
   const target=$('sendCard')?.querySelector('.cardMeeting small[role=status]')
   if(target)target.textContent=m.message
   if($('strollBook')?.open)$('strollNote').textContent=m.message
   const el=document.querySelector('dialog[open] [data-call-list=play]')?.closest('dialog')?.querySelector('.huntAlert')
   if(el)el.textContent=m.message
   return
  }else if(m.t==='call'){
   if(m.op==='mode'){
    quiet=m.quiet;store.set('quietCalls',quiet)
    ui.notice(quiet?'已暂停接收邀约':'可以接收同学的邀约了')
   }
   if(m.op==='offer'){
    m.expire=performance.now()+m.ttl
    if(m.to){
     const target=$('sendCard')?.querySelector('.cardMeeting small[role=status]')
     if(target)target.textContent=''
     outgoing.set(m.id,m)
     ui.notice('已邀请 '+name(m.to)+'，等同学回应')
    }else if(!quiet&&!s.blocked(m.from)){
     incoming.set(m.id,m)
     if(api.opened()&&!ui.court.playing&&!page()&&!api.busy())ui.notice(name(m.from)+' 约你'+title(m)+'　·　点「邀约」查看',3800)
    }
   }
   if(m.op==='accepted'){
    if(m.from)follow(m)
    else if(!ui.court.playing)ui.notice(name(m.to)+' 接受了邀请')
   }
   if(m.op==='clear'){
    if(awaiting?.id===m.id){awaiting=null;ui.notice('这条邀请已经结束')}
    incoming.delete(m.id);outgoing.delete(m.id)
   }
  }else return
  update()
 }
 return {inCard,inbox,meet,picker,paintPickers,playersIn,event,action,tick,abandon:()=>{awaiting=null}}
}
