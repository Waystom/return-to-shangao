import {miniMap} from './hunt-art.mjs'
import {duration,btn,planeMark} from './hunt-menu.mjs'
import {icon} from './icons.mjs'
import {nearestPlane} from '../../shared/plane-path.mjs'
import {separation,heading} from '../../shared/yard.mjs'

export function huntHUD(key,motion){
 const hud=document.createElement('div')
 hud.id='huntField';hud.hidden=true;document.body.appendChild(hud)
 const $=selector=>hud.querySelector(selector)
 const text=(sel,value)=>{const el=$(sel);if(el.textContent!==value)el.textContent=value}
 const touch=()=>matchMedia('(pointer:coarse)').matches
 let map,state,field,me,clue,callAfter=0,calls=new Map(),until=0,next=0,echo=0,lastDraw=0,confirm=0,since=0,message='',blank=0,unlock=0
 function flash(t,d=2300){
  message=t;blank=performance.now()+d
  if(!hud.hidden)text('.huntToast',t)
 }
 function audioButton(){
  const b=$('.huntSound'),on=motion.sound
  if(!b)return
  b.setAttribute('aria-pressed',String(on))
  b.title=(on?'关闭':'打开')+'环境音和脚步声（B）'
  b.setAttribute('aria-label',b.title)
  b.innerHTML=icon(on?'sound':'silent')
  if(on)motion.warmSound(state?.phase==='planes'?'fold':'bell')
 }
 function show(info,f,newRound,restore){
  const now=performance.now()
  const last=state
  field=f;state=info;me=state.group.find(m=>m.n===state.me)
  const blind=me.seeker&&state.phase==='hide'
  until=now+(state.until-state.now)
  next=now+state.wait;echo=now+state.ghost;callAfter=now+state.callIn
  if(newRound||restore||hud.hidden){
   confirm=0;clue=null;calls.clear();message='';blank=0;lastDraw=0;since=now
   hud.hidden=false
   hud.innerHTML='<div class="huntStatus"><div><div class="huntRole"></div><div class="huntClock"></div></div><small class="huntCount"></small><i></i></div>'+
    btn('map','<div><strong>'+f.g.zone+'</strong><i>北 ↑</i></div><canvas width="230" height="104"></canvas>','huntMini','aria-label="放大或收起场地地图" aria-pressed="false"')+
    '<div class="huntMask">'+planeMark+'<b>闭上眼睛，数到零</b><span>等同学藏好，你来找。</span><strong></strong></div>'+
    '<div class="huntReticle"><i></i></div><div class="huntBearing" hidden><svg width="24" height="16" viewBox="0 0 24 16"><path d="M12 2 2 12l10-3 10 3Z" fill="currentColor" stroke="#613a1a" stroke-width="1.4" stroke-linejoin="round"/></svg></div><div class="huntToast" role="status"></div>'+
    '<div class="huntHelp"></div>'+
    '<div class="huntConsole">'+(state.team?btn('ping','<kbd>F</kbd><span>我在这</span>','huntPing'):btn('crouch','<kbd>Z</kbd><span>蹲下</span>','huntDuck'))+
    btn('hint','<kbd>E</kbd><span>看提示</span>','huntAbility')+
    btn('catch','<kbd>Q</kbd><span>找到</span>','huntTag')+'</div>'+
    btn('sound','','huntSound')+btn('quit',icon('x')+'<span>离场</span>','huntQuit','aria-label="离开本局"')
   audioButton()
   const mini=$('.huntMini canvas')
   map=miniMap(mini,field)
   $('.huntMini').style.setProperty('--ratio',String(mini.height/mini.width))
  }
  hud.dataset.phase=state.phase
  hud.classList.toggle('blind',blind)
  hud.classList.toggle('seeker',!!me.seeker)
  $('.huntTag').hidden=state.phase!=='planes'&&!me.seeker
  const left=state.group.filter(m=>!m.seeker).length
  text('.huntRole',state.team?'一起找':state.solo?'纸飞机':blind?'等出发':state.phase==='hide'?'快躲好':me.seeker?'寻找队':'躲藏中')
  text('.huntCount',state.team?'全队 '+(state.total-state.planes.filter(Boolean).length)+' / 8　我 '+me.score:state.solo?'找到 '+me.score+' / 5 架':blind?'藏好了吗？':left+' 人还没被找到')
  if(!newRound&&last?.phase==='hide'&&state.phase==='seek'){
   motion.fx('bell')
   flash(me.seeker?'出发！面向同学，走近点「找到」':'有人来找了。点「留脚步」后换个地方。',3900)
  }else if(newRound&&!blind){
   flash(state.team?'分头找齐八架纸飞机。点「我在这」召集队友。':state.solo?field.g.name+'里有五架金色纸飞机。':'趁倒数找个藏身处。被找到后也要帮忙找人。',3200)
  }
  if(me.seeker&&clue?.origin)clue=null
 }
 function askToLeave(){
  const now=performance.now()
  if(now<confirm){key('leave');return}
  confirm=now+3100
  text('.huntQuit span','确认离开');$('.huntQuit span').dataset.yes='1'
 }
 function event(m,p){
  const now=performance.now()
  if(m.op==='clue'){
   next=now+m.ms
   if(m.echo){
    motion.fx('lure')
    echo=now+m.echo
    clue={origin:{...p},end:echo}
    flash('留下了假脚步，快换个地方。')
   }else if(m.item){
    state.bonus=m.bonus
    clue={item:m.item,end:now+5850,at:0}
    flash(state.team?'跟着地上的金色纸屑走。':'跟着金色纸屑走，计时加 5 秒。',2950)
   }else{
    const dir=['北','东北','东','东南','南','西南','西','西北'][m.sector]
    motion.fx('step',.87*Math.sin(m.sector*Math.PI/4-p.yaw),m.band)
    clue={...m,end:now+4260}
    flash((m.final?'铃声提示 · ':'脚步声 · ')+dir+'边，'+['很近','有点距离','还很远'][m.band],3900)
   }
  }
  if(m.op==='waitPing')callAfter=now+m.ms
  if(m.op==='wait')next=now+m.ms
  if(m.op==='miss')flash(m.text,1050)
  if(m.op==='bell'){
   const name=n=>state?.group.find(b=>b.n===n)?.name||'同学'
   if(m.event==='rally'&&state?.team){
    const self=m.who===me.n
    calls.set(m.who,{x:m.x,y:m.y,n:m.who,self,end:now+5900})
    if(self)callAfter=now+m.ms
    flash(self?'已标记在队友的地图上。':name(m.who)+' 在地图 '+(m.who+1)+' 号点等你。',3200)
   }else if(m.event==='tag'){
    if(m.who===me.n||m.by===me.n)motion.fx('tag')
    if(m.who===me.n)flash('被找到了！加入寻找队，一起找人。',3400)
    else flash((m.by===me.n?'你':name(m.by))+' 找到了 '+name(m.who))
   }else flash(name(m.who)+' 接棒寻找')
  }
 }
 function paint(p,peers,low,online){
  if(hud.hidden)return
  const now=performance.now(),left=Math.max(0,until-now),blind=state.phase==='hide'&&me.seeker
  if(now-lastDraw<45)return
  lastDraw=now
  if(confirm&&confirm<now){confirm=0;text('.huntQuit span','离场');delete $('.huntQuit span').dataset.yes}
  text('.huntClock',duration(Math.ceil(left/1000)*1000))
  text('.huntMask strong',String(Math.ceil(left/1000)))
  const len=state.solo?120:state.phase==='hide'?field.g.hide:field.g.seek
  $('.huntStatus>i').style.transform='scaleX('+Math.min(1,left*.001/len)+')'
  hud.classList.toggle('lastBell',left<=14000&&state.phase!=='hide')
  const msg=!online?'连接中断，正在尝试回到本局…':now<blank?message:''
  text('.huntToast',msg)
  hud.classList.toggle('paused',!online)
  if(blind)return
  const bearing=$('.huntBearing')
  if(clue&&clue.end<=now)clue=null
  let angle=null
  if(clue?.item){
   if(!state.planes.some(q=>q&&q.x===clue.item.x&&q.y===clue.item.y))clue=null
   else{
    if(!clue.way||now-clue.at>=310&&separation(p,clue.way[0])>.32){
     const route=nearestPlane(field,p,[clue.item])
     clue.at=now
     clue.way=route?.way||[p,clue.item]
    }
    const q=clue.way.find((b,i)=>i>0&&separation(p,b)>.62)||clue.item
    if(!field.reaches(p,clue.item,2))angle=heading(p,q)
   }
  }else if(clue?.sector!=null)angle=clue.sector*Math.PI/4
  bearing.hidden=angle===null
  if(angle!==null)bearing.style.transform='translate(-50%,-50%) rotate('+(angle-p.yaw)+'rad)'
  let target=false
  if(state.phase==='planes')target=state.planes.some(q=>q&&field.reaches(p,q,2))
  else if(me.seeker)target=peers.some(q=>!q.seeker&&field.reaches(p,q.pose))
  hud.classList.toggle('aimed',target)
  if(state.team){
   text('.huntPing span',callAfter>now?'集合 '+Math.ceil((callAfter-now)/1000):'我在这')
   $('.huntPing').disabled=callAfter>now
   for(const [n,q] of calls)if(q.end<=now||!state.group.some(b=>b.n===n))calls.delete(n)
  }else{
   text('.huntDuck span',low?'站起':'蹲下')
   $('.huntDuck').setAttribute('aria-pressed',String(low))
  }
  text('.huntTag span',state.phase==='planes'?'捡起':'找到')
  const ability=state.team?'提示':state.solo?'提示 +5秒':me.seeker?'听脚步':'留脚步'
  const ok=state.phase==='planes'||state.phase==='seek'&&(me.seeker||left>14000)
  $('.huntAbility').disabled=!ok||now<next
  text('.huntAbility span',!ok?state.phase==='hide'?'铃响解锁':'末段停用':now<next?ability.split(' ')[0]+' '+Math.ceil((next-now)/1000):ability)
  let help=''
  if(now-since<5900)help=touch()?'左手移动，右手滑动转向':'WASD 移动，拖动或用方向键转向'
  else if(state.phase==='planes'){
   const nearest=Math.min(...state.planes.filter(Boolean).map(a=>separation(p,a)))
   help=target?'捡起这架飞机':nearest<3?'就在身边，转头找找':nearest<8?'附近有一架':'再往前找找'
   if(!target&&state.bonus)help+='　·　已加 '+state.bonus/1000+' 秒'
  }else if(me.seeker)help=target?'就在眼前！':left<14000?'现在听到的都是真脚步':'跟着小地图上的声音方向找'
  else if(state.phase==='hide')help='倒数结束前，寻找者看不到你'
  else if(now<echo)help='假脚步还在原地　'+Math.ceil((echo-now)/1000)+' 秒'
  else help=left<14000?'最后 14 秒，小心暴露方向':'小心头上有橙色标记的同学'
  text('.huntHelp',help)
  map(p,clue,now,calls)
 }
 hud.onclick=e=>{
  const b=e.target.closest('[data-hunt]')
  if(!b)return
  const k=b.dataset.hunt
  b.blur()
  if(k==='quit')return askToLeave()
  if(k==='sound'){
   const on=!motion.sound,ok=motion.audio(on)
   audioButton()
   flash(on?ok?'声音已打开，建议戴耳机':'浏览器暂时无法播放声音':'已静音',1750)
   return
  }
  if(k==='map'){
   const on=hud.classList.toggle('wide')
   b.setAttribute('aria-pressed',String(on));return
  }
  if(performance.now()<unlock)return
  unlock=performance.now()+110
  key(k)
 }
 function hide(){
  hud.hidden=true;hud.classList.remove('wide');map=null;state=null;clue=null
  hud.innerHTML=''
 }
 return {event,show,paint,hide,flash,askToLeave,get trail(){return clue?.item?clue:null}}
}
