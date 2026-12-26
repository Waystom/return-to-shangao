import {CHALK} from '../../shared/rooms.mjs'
import {esc,act,icon} from './icons.mjs'
import {roomLabel} from './seats.mjs'
import {drawChalk,slateSurface,chalkCard} from './slate.mjs'
const $=k=>document.getElementById(k)
const {h,w,colors,maxText}=CHALK
const penNames=['米白','明黄','珊瑚','天蓝','草绿','淡紫']
const wide=(op,label,cls='soft')=>act('bbd-'+op,label,cls+' wide')
const linkButton=()=>act('classInvite',icon('share')+' 邀同学来','quiet wide','board')
const running=g=>g&&['draw','pick','reveal'].includes(g.phase)
const clamp=(n,s)=>Math.max(0,Math.min(s,Math.round(n)))
export function blackboard(api,s,ui){
 let id='',surface,v=0,lines=[],g=null,offset=0,nonce=0,pen=0,size=1
 let stroke=null,waiting=[],timer,raf=0,lastTime=-1,currentLabel='',activeText='',ready=false
 let schedule=0,retry=0,full=false
 const names=p=>s.blocked(p)?'同学':s.players.get(p)?.name||'同学'
 const self=()=>g?.players?.includes(s.id)
 const draws=()=>g?.artist===s.id
 const editable=()=>ready&&(!g||g.phase==='draw'&&draws())
 const canSave=()=>lines.length&&(!g||['reveal','done'].includes(g.phase))
 const send=(op,data)=>s.send({t:'chalk',op,room:id,v,no:g?.no,...data})
 const visible=()=>ui.on()==='chalk'
 const available=()=>lines.filter(a=>!s.blocked(a.owner))
 const mine=()=>lines.some(a=>a.owner===s.id)
 const total=()=>g?.players?.length||0
 function resetPen(){
  stroke=null;waiting=[];activeText=currentLabel=''
  clearTimeout(timer);timer=0
 }
 function request(){
  if(!id||!s.ready)return
  ready=false
  retry=performance.now()+4000
  send('watch')
 }
 function reset(to=''){
  clearTimeout(schedule)
  resetPen();ready=false;v=0;lines=[];g=null;id=to;retry=0;full=false
  surface?.hide();api.invalidate()
 }
 function connect(room,immediate=false){
  if(id===room&&(!room||ready))return
  if(room!==id){
   reset(room)
   if(room&&s.ready){
    if(immediate)request()
    else schedule=setTimeout(request,255)
   }
  }else if(immediate&&!retry){clearTimeout(schedule);request()}
 }
 function paint(){
  raf=0
  const list=available(),canvas=$('chalkPaper')
  if(canvas){
   const local=waiting.slice()
   if(stroke)local.push(stroke)
   const tags=new Set(local.map(a=>a.n))
   drawChalk(canvas,list.filter(a=>a.owner!==s.id||!tags.has(a.n)).concat(local))
  }
  if(full){
   surface?.show(id,list)
   api.invalidate();full=false
   for(const k of ['undo','erase']){
    const b=document.querySelector('[data-do="bbd-'+k+'"]')
    if(b)b.disabled=!mine()
   }
   const save=$('chalkSave')
   if(save)save.disabled=!canSave()
   const hint=$('chalkEmpty')
   if(hint)hint.hidden=!!list.length||!!stroke||waiting.length>0||!!activeText
  }
 }
 function redraw(world=true){
  if(world)full=true
  if(!raf)raf=requestAnimationFrame(paint)
 }
 const phaseTitle=()=>{
  if(!g)return '自由黑板'
  if(g.phase==='hidden')return '这间教室正在游戏'
  if(g.phase==='lobby')return '你画我猜　·　等同学'
  if(g.phase==='done')return '你画我猜　·　成绩单'
  return '第 '+(g.turn+1)+' / '+total()+' 轮　·　'+(draws()?'我来画':self()?'我来猜':'观战')
 }
 function clue(){
  if(!g)return '可以一起写，也可以一起画。'
  if(g.phase==='hidden')return '这局暂时无法观看'
  if(g.phase==='lobby')return '每个人画一轮，看看谁最有默契。'
  if(g.phase==='pick')return draws()?'选一个词，画给同学猜':'等 '+names(g.artist)+' 选词…'
  if(g.phase==='draw')return draws()?'请画出「'+g.answer+'」':g.hint+'　·　'+g.length+' 个字'+(g.initial?'　·　首字「'+g.initial+'」':'')
  if(g.phase==='done'){
   const best=Math.max(...g.scores)
   return best?(g.scores.filter(k=>k===best).length>1?'并列第一　·　'+best+' 分':names(g.players[g.scores.indexOf(best)])+'　·　'+best+' 分夺冠'):'下课了，再约一局吧'
  }
  return (g.solved?names(g.solved)+' 猜中了':g.reason==='skip'?'跳过一题':'时间到')+'　·　'+g.answer
 }
 function scores(){
  if(!total())return ''
  return g.players.map((p,i)=>'<div class="chalkPupil'+(p===s.id?' isMe':'')+'"><b>'+esc(names(p))+'</b><small>'+
   (g.phase==='lobby'?(i?'已加入':'发起人'):p===g.solved?'猜中':g.artist===p&&running(g)?'画笔':'')+
   '</small><span>'+g.scores[i]+' 分</span></div>').join('')
 }
 function feedback(){
  if(!g?.feed?.length)return ''
  return '<div class="chalkReplies">'+g.feed.slice(-3).map(a=>'<p><small>'+esc(names(a.id))+'</small>'+esc(a.text)+'</p>').join('')+'</div>'
 }
 function gamePanel(){
  if(!g){
   return '<div class="drawIntro"><b>你画我猜</b><p>钟楼、纸飞机、黑板擦……<br>还记得这些吗？画给同学猜。</p><small>2 到 8 人　·　每人画一轮</small>'+
    wide('new','发起一局','major')+'</div>'+linkButton()+
    '<p class="fine chalkInfo">同一间教室里的人都能看到。只能撤回自己的笔迹。教室空置 5 分钟后自动擦除，服务器重启也会清空。</p>'
  }
  if(g.phase==='hidden')return '<p class="fine">你和场上的同学互相不可见，可以换一间教室。</p>'+act('rooms','换间教室','major')
  const join=g.phase==='lobby'&&!self()&&total()<8
  const playing=g.phase==='lobby'&&g.players[0]===s.id
  let top=''
  if(join)top=wide('join','加入这局','major')
  if(playing)top=total()>1?wide('play','开始猜画','major'):'<p class="fine">再来一位同学，才能开始。</p>'
  if(g.phase==='pick'&&draws())top='<div class="chalkChoice">'+g.choices.map((t,i)=>act('bbd-pick',esc(t),'major',i)).join('')+'</div><small>选词后开始计时，超时自动选第一项。</small>'
  if(g.phase==='draw'&&self()&&!draws())top='<form id="giveAnswer"><input name="answer" maxlength="18" placeholder="你猜是什么？" required autocomplete="off"><button type="submit" class="major">猜</button></form>'
  if(g.phase==='draw'&&draws())top='<p class="fine">画在板上，别把答案说出来。有人猜中你就得 2 分。</p>'+wide('pass','跳过这题','quiet')
  if(g.phase==='reveal')top='<p class="chalkCaption">'+(g.solved?'猜中 +3 分　画画 +2 分':'这轮没有得分')+'</p>'
  if(g.phase==='done')top=self()?wide('close','回到自由黑板','major'):'<p class="fine">即将自动回到自由黑板。</p>'
  return top+(g.phase==='lobby'?linkButton()+'<small>轮流画 65 秒。首位猜中的同学得 3 分，画画的人得 2 分。自由黑板稍后会恢复。</small>':'')+
   '<div id="chalkFeed">'+feedback()+'</div><div class="chalkList">'+scores()+'</div>'+
   (self()&&g.phase!=='done'?wide('quit',playing&&total()===1?'取消邀约':'退出这局','quiet'):'')+
   (running(g)&&!self()?'<small>正在旁观。下次开局前可加入。</small>':'')
 }
 function toolbar(){
  return '<div class="inkKit"><div class="chalkPalette">'+colors.map((c,i)=>act('bbd-color','<i style="background:'+c+'"></i>','',i,'aria-pressed="'+(pen===i)+'" aria-label="'+penNames[i]+'粉笔" title="'+penNames[i]+'"')).join('')+
    '</div><div class="chalkSizes">'+['细','中','粗'].map((c,i)=>act('bbd-width',c,'',i,'aria-pressed="'+(i===size)+'"')).join('')+'</div></div>'+
    (!g?'<form id="chalkType"><input name="label" placeholder="也能打字，点黑板放上去" maxlength="'+maxText+'" autocomplete="off" value="'+esc(currentLabel)+'"><button type="submit" class="soft">写字</button></form>':'')+
    '<div class="inkActions">'+act('bbd-undo','撤回一笔','quiet','',mine()?'':'disabled')+act('bbd-erase','擦掉我的','quiet','',mine()?'':'disabled')+
    (g?'':act('bbd-save','保存板书','soft','','id="chalkSave" '+(canSave()?'':'disabled')))+'</div>'
 }
 function html(){
  if(!ready)return '<div class="blank">正在连接教室黑板…</div>'
  const prompt=!g?'写下第一笔吧':g.phase==='lobby'?'等同学到齐，一起开画':g.phase==='pick'?'选词时间':g.phase==='draw'?(draws()?'在这里画，大家在看':'正在等第一笔…'):''
  return '<div class="boardLayout"><div class="studio"><div class="boardTop"><div><small>'+roomLabel(id)+'　/　'+phaseTitle()+'</small><b id="chalkClue">'+esc(clue())+'</b></div><time id="chalkTime"></time></div>'+
   '<div class="slateFrame '+(editable()?'canInk':'')+'"><canvas width="1000" height="600" id="chalkPaper" aria-label="班级共享黑板"></canvas>'+
   '<span id="chalkEmpty" hidden>'+prompt+'</span><span id="chalkPlace" hidden>点黑板放置文字</span></div>'+
   (editable()?toolbar():canSave()?wide('save','保存这一幅画','soft'):'')+'</div><aside class="playBox">'+gamePanel()+'</aside></div>'
 }
 function status(){
  const t=$('chalkTime')
  if(!t||!g?.until)return
  const seconds=Math.max(0,Math.ceil((g.until-Date.now()-offset)/1000))
  if(lastTime===seconds)return
  lastTime=seconds
  t.textContent=seconds>=60?Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):seconds+' 秒'
  t.classList.toggle('lastSecs',seconds<=10)
 }
 function flush(){
  clearTimeout(timer);timer=0
  const a=stroke
  if(!a||a.sent===a.xy.length)return
  while(a.sent<a.xy.length){
   const xy=a.xy.slice(a.sent,a.sent+96)
   send('line',{n:a.n,c:a.c,size:a.size,xy,more:!!a.sent})
   a.sent+=xy.length
  }
 }
 function finish(){
  if(!stroke)return
  flush()
  if(stroke.sent>stroke.ack)waiting.push(stroke)
  stroke=null
  redraw()
 }
 function mount(){
  const canvas=$('chalkPaper')
  if(!canvas)return
  lastTime=-1;status();redraw()
  if(!editable())return
  const input=$('chalkType')?.elements.label
  if(input){
   input.oninput=()=>{activeText='';currentLabel=input.value;$('chalkPlace').hidden=true}
   $('chalkType').onsubmit=e=>{
    e.preventDefault()
    const l=input.value.trim()
    if(!l){input.focus();return}
    activeText=l;input.blur()
    $('chalkPlace').hidden=false
    redraw()
   }
  }
  function point(e){
   const rect=canvas.getBoundingClientRect()
   return [clamp((e.clientX-rect.left)*w/rect.width,w),clamp((e.clientY-rect.top)*h/rect.height,h)]
  }
  canvas.onpointerdown=e=>{
   if(e.button!==0||stroke||!editable())return
   e.preventDefault()
   const xy=point(e)
   if(activeText||input?.value.trim()){
    if(send('label',{n:++nonce,xy,c:pen,size,label:activeText||input.value.trim()})){
     activeText=currentLabel=input.value='';input.blur();$('chalkPlace').hidden=true
    }
    return
   }
   canvas.setPointerCapture(e.pointerId)
   stroke={n:++nonce,xy,size,c:pen,ptr:e.pointerId,sent:0,ack:0}
   timer=setTimeout(flush,70);redraw(false)
  }
  canvas.onpointermove=e=>{
   if(!stroke||e.pointerId!==stroke.ptr)return
   const [x,y]=point(e),a=stroke.xy
   if(Math.hypot(x-a.at(-2),y-a.at(-1))<2.2)return
   a.push(x,y)
   if(a.length>2800){finish();return}
   if(!timer)timer=setTimeout(flush,80)
   redraw(false)
  }
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===stroke?.ptr)finish()}
  canvas.oncontextmenu=e=>e.preventDefault()
 }
 function action(op,k){
  if(op==='color'||op==='width'){
   if(op==='color')pen=+k
   else size=+k
   document.querySelectorAll('[data-do="bbd-'+op+'"]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.arg===k)))
  }else if(op==='save'){
   if(canSave())chalkCard(available(),id,g,ui.notice)
  }else if(op==='pick')send(op,{k:+k})
  else if(op==='erase'||op==='quit'||op==='pass'){
   if(confirm(({erase:'擦掉自己写在这页的全部内容？',pass:'跳过这道题？这一轮双方都不得分。',quit:'要退出你画我猜吗？'})[op]))send(op)
  }else send(op)
 }
 function guess(text){if(g?.phase==='draw'&&text.trim())return send('guess',{text:text.trim()})}
 function event(m){
  if(['offline','welcome','ended'].includes(m.t)){reset();return}
  if(m.t==='error'&&m.request==='chalk'){resetPen();if(id){ready=false;retry=performance.now()+2400};redraw();return}
  if(m.t==='account'){redraw();return}
  if(m.t!=='chalk'||m.room!==id)return
  if(m.op==='tip'){ui.notice(m.text);return}
  if(m.op==='sync'||m.op==='state'){
   const next=m.game
   const refresh=!ready||v!==m.v||g?.no!==next?.no||g?.phase!==next?.phase||next?.phase==='lobby'
   if(m.op==='sync'){
    resetPen();lines=m.lines;v=m.v;ready=true;retry=0
   }
   offset=m.now-Date.now();g=next;redraw()
   if(visible()){
    if(refresh)ui.open('chalk',id,false)
    else{
     if($('chalkFeed'))$('chalkFeed').innerHTML=feedback()
     if($('chalkClue'))$('chalkClue').textContent=clue()
     const list=document.querySelector('.chalkList');if(list)list.innerHTML=scores()
    }
   }
   return
  }
  if(m.v!==v)return
  if(m.op==='remove')lines=lines.filter(a=>!m.ids.includes(a.id))
  if(m.op==='ink'||m.op==='more'){
   const a=m.op==='ink'?m.line:lines.find(a=>a.id===m.id)
   if(!a)return
   if(m.op==='ink')lines.push(a)
   else a.xy.push(...m.xy)
   if(a.owner===s.id){
    if(stroke?.n===a.n)stroke.ack=a.xy.length
    waiting=waiting.filter(q=>q.n!==a.n||q.xy.length>a.xy.length)
   }
  }
  redraw()
 }
 function tick(day){
  if(id&&!ready&&retry&&performance.now()>=retry&&s.ready)request()
  if(visible())status()
  if(id)surface?.light(!s.fixtures[id+':light'],day)
 }
 return {connect,reset,request,html,mount,event,action,guess,tick,finish,setup:scene=>{surface=slateSurface(scene)},get game(){return g},get room(){return id},get ready(){return ready}}
}
