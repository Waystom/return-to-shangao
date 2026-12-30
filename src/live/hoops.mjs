import {playback,filmUI,filmTick,filmKey,filmAction,seek} from './basket-replay.mjs'
import {byCourt,rounds,power,yawTo} from '../../shared/shot.mjs'
import {courts} from '../../shared/courts.mjs'
import {createCourtAudio} from './court-audio.mjs'
import {invitationCode} from './postcard.mjs'
import {saveTicket} from './ticket.mjs'
import {basketRender} from './basket-render.mjs'
import {distance,store} from './session.mjs'
import {icon,act,esc} from './icons.mjs'
const $=id=>document.getElementById(id)
const pct=k=>(k*100).toFixed(2)+'%'
const stand=(c,p)=>({...p,zone:'campus',u:c.u,yaw:yawTo(p,c),pitch:.12})
const warm=g=>g?.kind==='open'&&g.private===true
const inviteParams=()=>{
 const h=new URLSearchParams(location.hash.slice(1))
 if(!byCourt.has(h.get('court'))||!h.has('pass'))return null
 const key=h.get('pass'),serial=Number(h.get('game'))
 return {key,serial,valid:/^[a-zA-Z0-9_-]{32}$/.test(key)&&Number.isSafeInteger(serial)&&serial>0}
}
const bar=(name,sub,mark)=>'<div class="bbLine"><span>'+esc(name)+'</span><b>'+sub+'</b>'+mark+'</div>'
const siteLink=()=>new URLSearchParams(location.hash.slice(1)).get('court')
const touch=()=>matchMedia('(pointer:coarse)').matches
const heading=(t)=>'<h3>'+esc(t)+'</h3>'
const buttons=(s)=>'<div class="tools">'+s+'</div>'
export function hoopGame(api,s,ui,motion){
 let gameID='',selected='',watch=false,view,offset=0,contact=null,queued='',shown='',lastSeq='',releaseTimer,inviteKey='',sharing=false,inviteNote='',joining=false
 let enabled=store.get('courtAudio',true),streak=0,best=0,recap='',savedDay=null,comment='',soundShot=''
 let highlight=null,replay=null,finish=null
 const canReplay=()=>!!(highlight&&finish&&!finish.score.ids.some(id=>s.blocked(id)))
 // An in-memory reel of this duel, or the most recent practice shots.
 const shots=[]
 function clip(at,g=highlight){
  const id=g.ids[g.turn]
  const peer=finish?.players.find(p=>p.id===id)||s.players.get(id)||s.me
  return playback(g,{id,name:peer?.name||'同学',look:peer?.look||{}},at)
 }
 function canReview(g){
  return g?.kind==='solo'&&!watch&&shots.length>0&&!contact&&!g.shot&&!g.charge&&shots.at(-1).seq<g.seq
 }
 function review(){
  if(!replay&&canReview(game())){
   replay=clip(-.5,shots.at(-1))
   show(game(),true)
  }
 }
 const audio=createCourtAudio()
 const hud=document.createElement('section')
 hud.id='bbGame';hud.hidden=true
 document.body.appendChild(hud)
 const game=()=>s.courts.get(gameID)
 const openGames=()=>[...s.courts.values()].filter(g=>g.kind==='open'&&!g.private&&!s.blocked(g.ids[0]))
 const name=id=>id===s.id?'我':s.blocked(id)?'同学':s.players.get(id)?.name||finish?.players.find(p=>p.id===id)?.name||'同学'
 const now=()=>Date.now()+offset
 const bestKey=()=>s.guest?'hoop.guest':s.id+'.hoop'
 const send=(op,more={})=>{
  const g=game()
  return s.send({t:'hoop',id:gameID,op,serial:g?.serial,seq:g?.seq,...more})
 }
 function menu(id){
  const pending=openGames()
  const free=courts.filter(c=>!s.courts.has(c.id))
  const near=nearest(motion.getPose())
  if(!selected)selected=byCourt.has(id)?id:(pending[0]?.id||near?.id||free[0]?.id||'c1')
  const c=byCourt.get(selected),g=s.courts.get(selected)
  const hint=g?warm(g)?'同学正在热身 · 凭链接加入':g.kind==='open'?name(g.ids[0])+' 正在等对手':g.kind==='duel'?'双人对局 · '+g.scores.join(' 比 '):g.kind==='solo'?'有人在练球':'本局已结束':'场地空闲'
  const options=courts.map(a=>'<option value="'+a.id+'" '+(a.id===selected?'selected':'')+'>'+a.name+'　'+(s.courts.has(a.id)?warm(s.courts.get(a.id))?'已约人':s.courts.get(a.id).kind==='open'?'等人':'使用中':'空闲')+'</option>').join('')
  return '<div class="bbCover"><span>北校区　/　课间球场</span><strong>下楼，投三球。</strong><small>近投 2 分　 ·　 侧投 2 分　 ·　 三分球</small></div>'+
   (inviteNote?'<p class="bbExpired">'+esc(inviteNote)+'</p>':'')+
   '<label>选个篮架　<small>'+free.length+' 个空闲</small><select id="bbCourts">'+options+'</select></label>'+
   '<div class="bbTag">'+icon('ball')+' '+esc(hint)+'</div>'+
   (!g?act('bbInviteOnly',icon('share')+' 约一位同学','major',c.id)+
    buttons(act('bbSolo','单人练习','soft',c.id)+act('bbOpen','公开约战','soft',c.id))+
    '<p class="fine">约同学只凭链接应战，等人时能热身。公开约战时，校内任何同学都能加入。</p>':
   (g.kind==='open'&&!g.private&&!s.blocked(g.ids[0])?act('bbJoin','和 '+esc(name(g.ids[0]))+' 比一局','major',c.id):'')+
    act('bbWatch','去场边看看','soft wide',c.id)+(free.length?act('bbFree','换一个空篮架','quiet wide',free[0].id):''))+
   (pending.some(q=>q.id!==selected)?heading('等你上场')+pending.filter(q=>q.id!==selected).map(q=>act('bbJoin',icon('ball')+'<span><b>'+esc(name(q.ids[0]))+'</b><small>'+byCourt.get(q.id).name+'</small></span>应战','tile',q.id)).join(''):'')+
   heading('怎么投')+'<p class="fine">按住'+(touch()?'投篮键':'空格或投篮键')+'，白色指针进入绿色区域时松开。虚线预览出手方向，远距离的绿区更窄。</p>'+
   '<p class="fine">双人轮流在相同的三个位置投球，每次限时 25 秒。平分最多加投两轮三分。</p>'
 }
 function card(){
  const n=openGames().length
  return act('hoops',icon('ball')+'<span><b>课间投篮</b><small>'+(n?n+' 场正在等对手':'单人练习　·　双人比一局')+'</small></span>'+icon('forward'),'tile bbEntry')
 }
 function nearest(p){
  if(p.zone!=='campus')return null
  let c0=null,d0=12
  for(const c of courts){const d=distance(c,p);if(p.u===c.u&&d<d0){c0=c;d0=d}}
  return c0
 }
 function near(p){
  const c=nearest(p)
  if(!c||gameID)return null
  return {t:'hoops',label:'课间投篮 · '+c.name.split(' · ')[1],d:distance(p,c),id:c.id,score:1.96}
 }
 function stopContact(){
  clearTimeout(releaseTimer)
  if(contact&&!contact.sent&&gameID)send('cancel')
  contact=null
 }
 function end(note=''){
  shots.length=0
  highlight=replay=finish=null
  inviteKey='';sharing=false;joining=false;inviteNote=''
  stopContact();queued='';gameID='';shown='';lastSeq='';watch=false;audio.stop()
  document.body.classList.remove('onCourt')
  hud.hidden=true;hud.innerHTML=''
  if(savedDay!=null){motion.weather.choose(savedDay);savedDay=null}
  api.courtEnd();api.invalidate()
  if(note)ui.notice(note)
 }
 function exit(){
  stopContact()
  if(gameID&&!watch)send('leave')
  end()
 }
 function go(c,p){
  motion.stand(true);motion.arrival();api.stop()
  if(!api.go(stand(c,p)))return false
  motion.sendLocation(true);return true
 }
 function enter(op,id,key){
  const c=byCourt.get(id)
  if(!c||queued||gameID)return
  const g=s.courts.get(id)
  inviteNote=''
  if(op==='watch'){
   ui.close()
   if(!go(c,c.wait))return ui.notice('这个观赛位暂时无法到达')
   if(g){gameID=id;watch=true;audio.enable(enabled);show(g)}
   return
  }
  ui.close()
  if(!go(c,op==='join'?c.wait:c.spots[0]))return ui.notice('没有找到可用站位')
  audio.enable(enabled);queued=id
  joining=!!key
  if(!s.send({t:'hoop',id,op,serial:g?.serial,key})){queued='';joining=false}
 }
 function interact(k,v){
  if(k==='bbFree'){inviteNote='';selected=v;ui.open('hoops',v);return true}
  const op={bbInviteOnly:'invite',bbSolo:'solo',bbOpen:'open',bbJoin:'join',bbWatch:'watch'}[k]
  if(!op)return false
  enter(op,v);return true
 }
 function offer(){
  const code=siteLink()
  if(!code||!byCourt.has(code)||!api.opened())return false
  const invite=inviteParams(),g=s.courts.get(code)
  history.replaceState(null,'',location.pathname+location.search)
  selected=code;inviteNote=''
  if(invite){
   if(invite.valid&&warm(g)&&invite.serial===g.serial&&!s.blocked(g.ids[0])){
    enter('join',code,invite.key)
    return true
   }
   inviteNote='这次邀请已经结束。你可以另约一局，或选个空篮架练球。'
  }
  ui.open('hoops',code)
  return true
 }
 function active(g){return g&&!replay&&!watch&&g.ids[g.turn]===s.id&&!sharing&&(['solo','duel'].includes(g.kind)||warm(g))}
 function sync(g){
  const sig=[g.id,g.serial,g.seq,g.kind].join('.')
  if(sig===lastSeq)return
  const c=byCourt.get(g.id)
  const start=!lastSeq
  if(shots[0]?.serial!==g.serial||g.reason==='left')shots.length=0
  if(highlight&&highlight.serial!==g.serial||g.reason==='left'||replay&&replay.game.serial!==g.serial)highlight=replay=finish=null
  // Preserve this result locally while one player is still on the score screen.
  // If the match was abandoned there is no result to save.
  if(g.kind==='done'&&g.ids.length===2&&highlight&&!finish){
   const players=g.ids.map(id=>{
    const p=s.players.get(id)
    return {id,name:p?.name||'同学',look:p?.look||{}}
   })
   finish={score:g,at:now(),players}
  }
  if(!warm(g)){
   if(inviteKey&&g.kind==='duel'){
    if(ui.on()==='chat')ui.close()
    ui.notice('同学到了！现在开始计分',2000)
   }
   inviteKey='';sharing=false
  }else if(!watch&&g.seq===0&&!inviteKey)sharing=true
  lastSeq=sig;contact=null;clearTimeout(releaseTimer);recap='';soundShot=''
  if(!watch&&g.kind!=='done'){
   if(g.seq===0){streak=0;best=store.get(bestKey(),0)}
   if(!go(c,g.ids[g.turn]===s.id?c.spots[g.i]:c.wait)){
    exit();ui.notice('投篮位置暂时无法到达');return
   }
  }
  if(start){
   api.stop();document.body.classList.add('onCourt');hud.hidden=false
   if(api.day()===2&&c.u===0){savedDay=motion.weather.mode;motion.weather.choose(0)}
  }
  if(g.kind==='done')audio.play('end',.56)
  else if(g.kind==='duel'&&g.seq===0)audio.play('start',.55)
 }
 function event(m){
  if(m.t==='offline'||m.t==='ended'||m.t==='welcome'){
   if(gameID||queued)end()
   offset=(s.weather?.now||Date.now())-Date.now()
   selected='';return
  }
  if(m.t==='courtkey'){
   if(m.id===gameID&&game()?.serial===m.serial&&warm(game())&&!watch){
    inviteKey=m.key;show(game(),true)
   }
   return
  }
  if(m.t==='error'&&m.request==='hoop'){
   queued='';contact=null;clearTimeout(releaseTimer)
   if(joining){
    joining=false;inviteNote='邀请已失效或有人先到了，请同学重新开一局。'
    ui.open('hoops',selected)
   }
   return
  }
  if(m.t!=='hoop')return
  offset=m.now-Date.now()
  const g=m.game
  if(g&&g.ids.includes(s.id)){
   if(watch&&gameID!==m.id)end()
   gameID=m.id;watch=false;queued='';joining=false
  }
  if(gameID===m.id){
   if(!g)return end(m.previousKind==='open'?'约球时间到了，可重新发起':'本场已结束')
   if(g.shot){
    contact=null
    if(g.kind==='solo'||g.kind==='duel'){
     if(shots[0]?.serial!==g.serial)shots.length=0
     if(shots.at(-1)?.seq!==g.seq)shots.push(g)
     if(shots.length>12)shots.shift()
    }
    // Default to the last highest scoring throw in the match.
    if(g.kind==='duel'&&(!highlight||highlight.serial!==g.serial||g.shot.points>=highlight.shot.points))highlight=g
   }
   if(!g.charge&&contact&&contact.sent)contact=null
   show(g)
  }
  if(ui.on()==='hoops'&&m.previousKind!==g?.kind)ui.open('hoops',selected,false)
  const b=$('bbNotice')
  if(b){
   const n=openGames().length
   b.hidden=!n;b.textContent=n+' 场等人'
  }
 }
 function press(){
  const g=game()
  if(contact||!active(g)||g.shot||ui.on())return
  motion.sendLocation(true)
  if(send('charge')){
   contact={at:performance.now()};api.invalidate()
   releaseTimer=setTimeout(()=>{stopContact();ui.notice('按得太久了，重新试一次')},6100)
  }
 }
 function release(){
  if(!contact||contact.sent)return
  const g=game()
  if(!g)return stopContact()
  clearTimeout(releaseTimer)
  const ms=Math.round(performance.now()-contact.at)
  contact.sent=true;contact.frozen=power(ms,g.i)
  send('shoot',{ms});api.invalidate()
 }
 function keyboard(e){
  if(!gameID)return false
  if(e.target.closest('dialog'))return false
  if(e.target.closest('select,input:not(#replayTime)')&&e.code!=='Escape'){e.stopImmediatePropagation();return true}
  if(replay&&['Space','ArrowLeft','ArrowRight'].includes(e.code)){
   if(!e.repeat||e.code!=='Space'){filmKey(replay,e.code);api.invalidate()}
  }else if(e.code==='KeyR'&&!e.repeat)review()
  else if(e.code==='Space'){if(!e.repeat)press()}
  else if(e.code==='Escape'){if(replay){replay=null;show(game(),true)}else if(sharing){sharing=false;show(game(),true)}else exit()}
  else if(e.code==='Enter'&&!sharing&&!replay){stopContact();ui.open('chat')}
  else if(e.code==='KeyF')$('full').click()
  e.preventDefault();e.stopImmediatePropagation()
  return true
 }
 window.addEventListener('keyup',e=>{if(gameID&&e.code==='Space')release()},true)
 $('render').addEventListener('webglcontextlost',stopContact)
 window.addEventListener('blur',stopContact)
 hud.addEventListener('pointerdown',e=>{
  const b=e.target.closest('#bbShoot');if(!b||e.button!==0||contact)return
  e.preventDefault()
  b.setPointerCapture(e.pointerId);press()
  if(contact)contact.pointer=e.pointerId
 })
 hud.addEventListener('pointerup',e=>{if(contact?.pointer===e.pointerId)release()})
 hud.addEventListener('pointercancel',e=>{if(contact?.pointer===e.pointerId)stopContact()})
 hud.addEventListener('contextmenu',e=>e.preventDefault())
 hud.addEventListener('input',e=>{
  if(e.target.id!=='replayTime'||!replay)return
  seek(replay,Number(e.target.value)/1000);api.invalidate()
 })
 hud.addEventListener('click',async e=>{
  const cmd=e.target.closest('button')?.dataset.do
  if(cmd==='sendCall'||cmd==='endCall'){ui.calls.action(cmd,e.target.closest('button').dataset.arg);return}
  if(cmd==='leave')exit()
  if(cmd==='backScore'){replay=null;show(game(),true);return}
  if(cmd==='review'){review();return}
  if(replay&&cmd?.startsWith('shot')){
   if((cmd==='shotPrev'||cmd==='shotNext')&&shots.length>1){
    const j=shots.indexOf(replay.game)+(cmd==='shotNext'?1:-1)
    const next=clip(-.5,shots[(j+shots.length)%shots.length])
    next.speed=replay.speed;next.lens=replay.lens;next.manual=true
    replay=next
    show(game(),true)
   }else filmAction(replay,cmd,e.target.closest('button').dataset.arg,api,ui)
   return
  }
  if((cmd==='replay'||cmd==='ticket')&&canReplay()&&game()?.kind==='done'){
   const g=game()
   if(cmd==='replay'){
    replay=clip(-.5)
    show(g,true)
   }else{
    try{
     replay={...clip(.51),still:true}
     saveTicket(api.courtFrame(),finish.score,byCourt.get(g.id),finish.players.map(p=>p.name),finish.at,ui.notice)
    }catch{ui.notice('暂时无法生成纪念票')}
    finally{replay=null;api.invalidate()}
   }
   return
  }
  if(cmd==='shareLink'||cmd==='warmup'){
   stopContact();sharing=cmd==='shareLink';show(game(),true);return
  }
  if(cmd==='shareNative'){
   const url=$('bbInvite')?.value
   if(url)try{await navigator.share({title:'重返善高 · 下楼投三球',text:'在善高等你，点链接直接上场！',url})}catch(err){if(err.name!=='AbortError')ui.notice('请复制链接分享')}
   return
  }
  if(cmd==='showQR'){
   const input=$('bbInvite'),wrap=$('bbQR')
   if(!input||!wrap)return
   try{
    if(!wrap.firstChild)wrap.appendChild(invitationCode(input.value))
    wrap.hidden=!wrap.hidden
    e.target.textContent=wrap.hidden?'扫码':'收起'
   }catch{ui.notice('请复制链接邀请')}
   return
  }
  if(cmd==='copy'){
   const input=$('bbInvite')
   if(!input?.value)return
   try{await navigator.clipboard.writeText(input.value);ui.notice('球局链接已复制')}
   catch{if(input.isConnected){input.select();ui.notice(document.execCommand('copy')?'球局链接已复制':'请复制选中的球局链接')}}
  }
  if(cmd==='chat'){stopContact();ui.open('chat')}
  if(cmd==='day'){if(savedDay==null){savedDay=motion.weather.mode;motion.weather.choose(0)}else{motion.weather.choose(savedDay);savedDay=null};show(game())}
  if(cmd==='sound'){enabled=!enabled;store.set('courtAudio',enabled);audio.enable(enabled);show(game())}
  if(['challenge','practice','again'].includes(cmd)){stopContact();send(cmd==='challenge'?'invite':cmd)}
 })

 function show(g,redraw=false){
  if(!g)return
  sync(g)
  if(!gameID)return
  const uid=[g.serial,g.seq,g.kind,g.votes.length,g.reason,enabled,savedDay,sharing].join('/')
  if(shown===uid&&!redraw)return
  shown=uid
  const c=byCourt.get(g.id),cfg=rounds[g.i],solo=g.kind==='solo'||warm(g),duel=g.kind==='duel',done=g.kind==='done',self=g.ids.indexOf(s.id)
  let bottom='',middle='',top=''
  if(replay&&(done||solo)){
   const f=filmUI(replay,name(replay.game.ids[replay.game.turn]),shots,done)
   top=f[0];bottom=f[1]
  }else if(duel||solo){
   const activeId=g.ids[g.turn]
   const step=g.seq<6?'第 '+(1+Math.floor(g.seq/2))+' / 3 轮':'加赛 '+(1+Math.floor((g.seq-6)/2))+' / 2'
   top='<div class="bbScore">'+(duel?
    g.ids.map((id,j)=>'<div class="'+(j===g.turn?'bbTurn':'')+'"><b>'+esc(name(id))+'</b><strong>'+g.scores[j]+'</strong></div>').join('<small>'+step+'</small>'):
    '<div><b>'+(warm(g)?'热身得分':'练习得分')+'</b><strong>'+g.scores[0]+'</strong></div><small>连中 '+streak+' 球</small><div><b>最佳连中</b><strong>'+best+'</strong></div>')+'</div>'
   top+='<div class="bbSubtitle"><span>'+cfg.name+'　'+cfg.points+' 分</span><time id="bbClock"></time></div>'
   if(canReview(g))top+='<div class="bbReview">'+act('review','回看上一球'+(touch()?'':'　R'))+'</div>'
   if(active(g)){
    bottom='<div id="bbPower"><div class="bbWords"><strong id="bbFeedback">按住蓄力，绿区松手</strong><span>'+(touch()?'按住下方按钮':'长按空格或投篮键')+'</span></div>'+
     '<div class="bbTrack"><i style="left:'+pct(cfg.target-cfg.width)+';width:'+pct(2*cfg.width)+'"></i><em style="left:'+pct(cfg.target)+'"></em><span id="bbCursor"></span></div>'+
     '<div class="bbActions"><button id="bbShoot" type="button">'+icon('ball')+' 按住投篮</button>'+(warm(g)?act('shareLink','邀请链接'):solo?act('challenge','约同学对战'):'')+'</div></div>'
   }else bottom='<div class="bbCall">'+(watch?'场边观赛　':'轮到对手　')+'<strong>'+esc(name(activeId))+'</strong> 投篮</div>'
   middle='<div id="bbResult" hidden></div>'
   if(warm(g)&&sharing&&!watch){
    const link=inviteKey?location.origin+'/#court='+c.id+'&game='+g.serial+'&pass='+inviteKey:''
    top='';bottom=''
    middle='<div class="bbSlip bbLetter"><small>'+icon('ball')+' 专属约球　·　<time id="bbClock"></time></small><h2>'+c.name+'</h2>'+
     '<p>把链接发给一位同学，先点进来的人上场。等人时可以热身，开赛后分数清零。</p>'+
     (link?'<input id="bbInvite" aria-label="专属球局链接" readonly value="'+esc(link)+'">'+
      '<div id="bbQR" hidden></div><div class="bbActions">'+act('copy','复制链接')+act('showQR','扫码')+(navigator.share?act('shareNative','分享'):'')+'</div>':'<p>正在生成链接…</p>')+
     ui.calls.picker('court')+
     (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)?'<p>本机网址只能在这台设备上打开。</p>':'')+
     '<div class="bbActions">'+act('warmup','先投几球')+act('practice','取消邀请')+'</div></div>'
   }
  }else if(done){
   const soloNow=g.ids.length===1,score=finish?.score||g
   const j=watch?0:self
   const title=soloNow?(g.reason==='left'?'对手离开了':'本场结束'):watch?'本场结束':g.scores[0]===g.scores[1]?'平局，下次再战':g.scores[j]>g.scores[1-j]?'这场你赢了！':'下场扳回来'
   middle='<div class="bbSlip"><small>'+c.name+'　/　终场</small><h2>'+title+'</h2>'+
    score.ids.map((id,j)=>bar(name(id),score.results[j].map(v=>'<i class="'+(v>0?'hit':'')+'">'+(v===-1?'超时':v)+'</i>').join(''),'<strong>'+score.scores[j]+'</strong>')).join('')+
    (canReplay()?'<div class="bbActions bbExtras">'+act('replay','高光回放')+(watch?'':act('ticket','保存纪念票'))+'</div>':'')+
    '<div class="bbActions">'+(watch?'':soloNow?act('practice','继续练球'):g.votes.includes(s.id)?'<span>等同学同意重赛</span>':act('again',g.votes.length?'接受重赛':'再来一局'))+act('leave','回校园')+'</div><time id="bbClock"></time></div>'
  }else{
   const local=/^(localhost|127\.0\.0\.1)$/.test(location.hostname)
   const url=location.origin+'/#court='+c.id
   middle='<div class="bbSlip"><small>1 对 1　/　等对手</small><h2>'+c.name+'</h2>'+
   (watch?'<p>等待 '+esc(name(g.ids[0]))+' 的球局开始</p>':'<p>同学进校后点「比一局」即可上场。其他在线同学也能应战。</p>'+
   '<input id="bbInvite" aria-label="球局链接" value="'+esc(url)+'" readonly><div id="bbQR" hidden></div><div class="bbActions">'+act('copy','复制链接')+act('showQR','扫码')+act('practice','改为练习')+'</div>'+
   (local?'<p>本机地址只能邀请这台电脑上的另一个浏览器。</p>':''))+
   '<time id="bbClock"></time></div>'
  }
  hud.innerHTML='<div class="bbTop">'+act('leave','‹  离场')+'<span>'+esc(c.name)+'</span></div>'+
   '<div class="bbSide">'+act('sound',enabled?'音效开':'音效关')+act('day',savedDay!=null?'恢复光照':'白天')+act('chat','聊天')+'</div>'+
   '<div class="bbHeader">'+top+'</div>'+middle+'<div class="bbBottom">'+bottom+'</div>'
  if($('bbInvite')){$('bbInvite').onclick=e=>e.target.select();ui.calls.paintPickers()}
  api.invalidate()
 }
 function tick(){
  const g=game(),hint=$('bbNotice')
  if(hint&&hint.hidden===!!openGames().length){
   const n=openGames().length;hint.hidden=!n;hint.textContent=n+' 场等人'
  }
  if(!g){
   if(!s.courts.size)return false
   const p=motion.getPose()
   for(const id of s.courts.keys())if(distance(byCourt.get(id),p)<50)return true
   return false
  }
  const t=now()
  if(replay){
   if(!replay.still&&(replay.game.ids.some(id=>s.blocked(id))||filmTick(replay))){replay=null;show(g,true)}
   return !replay?.paused
  }
  const reviewButton=hud.querySelector('[data-do=review]')
  if(reviewButton)reviewButton.disabled=!canReview(g)
  const clock=$('bbClock')
  if(clock){
   const secs=Math.max(0,Math.ceil((g.until-t)/1000))
   const text=g.kind==='done'?secs+' 秒后回到校园':warm(g)?'等同学 '+Math.floor(secs/60)+':'+String(secs%60).padStart(2,'0'):g.shot?'出手':(g.kind==='open'?'保留球场 ':g.kind==='solo'?'练习 · ':'')+secs+' 秒'
   clock.classList.toggle('clockLow',g.kind==='duel'&&!g.shot&&secs<=5)
   if(clock.textContent!==text)clock.textContent=text
  }
  if(g.shot){
   const d=(t-g.shot.at)/1000
   if(soundShot!==g.shot.at&&d>=0){soundShot=g.shot.at;audio.play('throw',.67)}
   const reveal=g.shot.made||1.67
   if(d>=reveal&&(recap!==g.shot.at||$('bbResult')?.hidden)){
    const first=recap!==g.shot.at
    recap=g.shot.at
    const hit=g.shot.points>0
    if((g.kind==='solo'||warm(g))&&!watch&&first){
     streak=hit?streak+1:0
     if(best<streak){best=streak;store.set(bestKey(),best)}
    }
    const scores=hud.querySelectorAll('.bbScore strong')
    if(scores[g.turn])scores[g.turn].textContent=g.scores[g.turn]+g.shot.points
    if((g.kind==='solo'||warm(g))&&!watch&&scores[1]){
     scores[1].textContent=best
     hud.querySelector('.bbScore small').textContent='连中 '+streak+' 球'
    }
    const r=$('bbResult')
    if(r){
     r.innerHTML='<b>'+g.shot.label+'</b><span>'+(hit?'+'+g.shot.points:'未得分')+'</span>'
     r.className=hit?'hit':'miss';r.hidden=false
    }
   }
  }
  const cursor=$('bbCursor')
  if(cursor){
   const k=g.shot?.k??contact?.frozen??(contact?power(performance.now()-contact.at,g.i):0)
   cursor.style.left=pct(k)
   const text=g.shot?'看球！':contact?'松开出手':'按住蓄力，绿区松手'
   if($('bbFeedback').textContent!==text)$('bbFeedback').textContent=text
   $('bbShoot').classList.toggle('holding',!!contact)
   $('bbShoot').disabled=!!g.shot
   const duel=hud.querySelector('[data-do=challenge],[data-do=shareLink]')
   if(duel)duel.disabled=!!g.shot||!!contact
  }
  return true
 }
 return {menu,card,enter,near,interact,keyboard,event,tick,exit,offer,hide:()=>view?.hide(),
  linkedCourt:()=>byCourt.get(siteLink()),hasInvite:()=>!!inviteParams(),get joining(){return joining},select(id){if(!id||selected!==id)inviteNote='';selected=id},get playing(){return !!gameID},setup(scene){view=basketRender(scene,s,audio)},
  render(p,cam){return view.step(p,cam,gameID,now(),contact,replay)}}
}
