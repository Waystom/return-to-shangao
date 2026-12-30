import {matches,controls,empty} from './activity-find.mjs'
import {pickupBoard} from './pickup.mjs'
import {invitationCard} from './postcard.mjs'
import {radioIcon} from './radio.mjs'
import {icon} from './icons.mjs'
import {roomLabel} from './seats.mjs'
import {defaultRoom,meetingRoom,meetingHash,chooseClassroom} from './meeting-room.mjs'

const lists=[
 ['all','全部',null],
 ['live','公开局',null],
 ['alone','一个人','dinner fly race hall relay stone planes bird ride kick quiz ball spring exam fountain route book story walk snow'],
 ['friends','约同学','dinner fly race hall relay stone bird hide planes stroll ride kick ball fountain exam spring quiz route room chalk group'],
 ['stroll','逛和写','story history spring sill exam fountain route book walk ride stroll snow']
]
const pictures={history:'history',sill:'sill',fly:'fly',exam:'exam',spring:'spring',fountain:'fountain',race:'race',relay:'relay',stone:'stone',hall:'stage',dinner:'dinner',stroll:'river',ride:'bike',hide:'hide',bird:'bird',planes:'planes',quiz:'gate',walk:'gate',story:'letter',route:'river'}
const choices=(id,team)=>[
 ['dinner','食堂拼桌','端饭找座，出道题让同桌猜','bowl','dinner=1','1–6 人'],
 ['fly','西看台纸飞机','从看台出手，和同学一投一接','plane','fly=1','单人或双人'],
 ['race','百米短跑','按住发力，跟着绿带调整节奏','race','race=100','1–8 人'],
 ['stone','桥边五子棋',team?'来蒙子桥边，输的人请吃饭':'桥边对弈，自己解十二道残局','stone','stone=1','单人或双人'],
 ['hall','星光接力','去报告厅举灯，点亮钟楼','glint','hall=1','单人或合作'],
 ['relay','一圈接力','一个人跑一圈，或等同学递来接力棒','race','race=400','1–4 人'],
 ['hide','校园捉迷藏','分头躲，找到的人一起追','view','hide','2–16 人'],
 ['bird','课间羽毛球',team?'两个人来接力，也能对打':'练落点，也能双人对打','shuttle',team?'bird=rally':'bird=solo','1–2 人'],
 ['planes',team?'一起找纸飞机':'找纸飞机',team?'分头找齐八架，给队友指路':'两分钟收齐，每天换位置','share',team?'planes=shelf&team=1':'planes=shelf',team?'2–6 人':'1–6 人'],
 ['ride','放学骑一程','从校门沿旧路骑到绝味鸭脖','bike','ride=gate','1–2 人'],
 ['kick','操场踢球','练点球，一起传接和射门','kick','kick=field','1–16 人'],
 ['exam','高考那天','跨过红毯，和校门合张影','camera','spot=116&time=0&sky=exam','2025 年 6 月'],
 ['spring','樱花季','看钟楼，去图书馆门前赏花','camera','spot=113&time=1&sky=bloom','可拍照'],
 ['fountain','泮池挥手','向水面挥手，等对岸同学回应','sun','spot=114&time=1&sky=clear&pair=1','单人或合作'],
 ['stroll','结伴散步','一起走，把风景指给同学看','people','stroll','2 人'],
 ['quiz','看图找校园','不用进校，先认五张照片','pin','quiz=today','每日'],
 ['room','回去做同桌',roomLabel(id)+'，选座合照','portal','room='+id,'1–48 人'],
 ['chalk','去黑板前','一起写板书，或来局你画我猜','edit','room='+id+'&board=1','猜画 2–8 人'],
 ['group','毕业合影','站到钟楼前，留一张纪念照','camera','room='+id+'&photo=1','1–48 人'],
 ['ball','下楼投三球','去食堂前练手，邀同学对决','ball','court=c1','1–2 人'],
 ['history','校史长廊','到一楼展板前写一页回忆','story','spot=97&time=0&write=1','访客可写'],
 ['sill','走廊尽头的窗台','看看河对岸，写下那年放学的事','book','spot=83&time=1&write=1','访客可写'],
 ['story','在泮池边试写','写一段回忆，站在故事里读','story','spot=2&time=1&sky=rain&write=1','访客可写'],
 ['route','一起逛校园','球场、窗台、蒙子桥，沿途集章','ticket','route=15.83.74','1–8 人'],
 ['book','我的手记本','从相册写起，自己选页装订','story','book','61 处'],
 ['walk','沿着走廊走','从教师办公室走到河边窗台','book','walk=14&time=0','自动漫游'],
 ['snow','晚自习的第一场雪','从泮池看亮着灯的钟楼','sun','spot=2&time=2&sky=snow','天气预览']
]
const $=id=>document.getElementById(id)
export function recess(run,here,session,play){
 const popup=document.createElement('dialog')
 popup.id='recess';popup.setAttribute('aria-label','课间去哪儿')
 let filter='all',options,room=defaultRoom,revision=0,hideCard,hidePicker,timer
 document.body.appendChild(popup)
 const url=hash=>location.origin+location.pathname+'#'+hash
 const board=pickupBoard(popup,session,()=>filter,show,close,play)
 const linked=()=>meetingRoom(location.hash)||(board.linked()?defaultRoom:'')
 let finding=false
 function find(on){
  finding=on
  const box=$('activityQuery')
  popup.toggleAttribute('data-finding',on)
  box.parentElement.hidden=!on
  box.value=''
  if(on)box.focus()
  update()
  keepTop()
  if(!on)$('activityFind').focus()
 }
 function update(){
  revision++
  const all=choices(room,filter==='friends')
  const keys=lists.find(o=>o[0]===filter)?.[2]
  const query=$('activityQuery').value
  options=finding?all.filter(item=>matches(item,query)):keys?keys.split(' ').map(id=>all.find(o=>o[0]===id)):all
  const list=popup.querySelector('.recessList')
  $('activityHits').textContent=finding?options.length+' 项':''
  list.toggleAttribute('data-query',finding&&!!query)
  for(const b of popup.querySelectorAll('[data-picks]'))b.setAttribute('aria-pressed',String(filter===b.dataset.picks))
  list.innerHTML=options.map(([id,title,detail,symbol,hash,count],i)=>{
   const pic=i<3&&(!query||!finding)&&pictures[id],cls=pic?' class="recessPhoto" style="--art:url(assets/break/'+pic+'.webp)"':''
   return '<div'+cls+'><a data-choice="'+id+'" href="#'+hash+'"><span>'+icon(symbol)+'</span><div><b>'+title+'<em>'+count+'</em></b><small>'+detail+'</small></div></a>'+
    '<button data-copy-choice="'+id+'" aria-label="复制'+title+'链接" title="复制链接">'+icon('share')+'</button></div>'
  }).join('')
  if(!options.length)list.innerHTML=empty
  list.scrollTop=0
  const change=popup.querySelector('[data-choice=place]')
  change.setAttribute('aria-label','集合地，'+roomLabel(room)+'，换教室')
  change.innerHTML='<b>'+roomLabel(room)+'</b><i>换教室 ›</i>'
  $('recessAddress').hidden=true
  $('recessStatus').textContent=''
  if(!finding)board.display()
 }
 function keepTop(){
  // Keep the tabs steady while a shorter list replaces the original one.
  if(!popup.open)return
  const top=Math.min(Math.max(0,(innerHeight-popup.offsetHeight)/2),+popup.dataset.homeTop||0)
  popup.style.marginTop=filter==='all'&&!finding?'':'min('+top+'px,max(1dvh, (100dvh - 880px)/2))'
 }
 function show(which){
  if(popup.open)return
  finding=false;popup.removeAttribute('data-finding')
  filter=which==='live'||board.linked()?'live':'all';room=linked()||room
  popup.innerHTML='<header><div><small>重返善高　/　北校区</small><h2>课间去哪儿？</h2></div>'+
   ($('guestLine').hidden?'':'<input id="recessNick" aria-label="可选访客昵称" autocomplete="off" enterkeyhint="done" placeholder="昵称（选填）" maxlength="8" spellcheck="false">')+
   '<button data-choice="back" aria-label="关闭">'+icon('x')+'</button></header>'+
   '<div role="group" aria-label="按玩法筛选" class="recessTabs">'+lists.map(([k,label])=>'<button data-picks="'+k+'">'+label+'</button>').join('')+controls()+'</div>'+
   '<div class="recessList"></div><section id="pickupBoard" aria-label="公开局" hidden><div id="pickupRows"></div><div id="offerPublic" hidden></div></section>'+
   '<footer><button data-choice="place" aria-haspopup="dialog"></button><button data-choice="radio" aria-label="课间广播，听声猜校园">'+radioIcon+'<strong>课间广播 · </strong>听声<em>猜校园</em></button>'+
   '<div class="recessShare"><button data-copy-choice="all" aria-label="复制活动单">复制<i>活动单</i></button><button data-choice="card">'+icon('qr')+'邀请卡</button></div>'+
   '<input id="recessAddress" readonly hidden aria-label="活动链接"><div role="status" id="recessStatus"></div></footer>'
  const box=$('activityQuery')
  $('activityFind').hidden=filter==='live'
  $('activityFind').onclick=()=>find(true)
  $('activityReset').onclick=()=>find(false)
  box.oninput=()=>{update();keepTop()}
  update()
  const nick=$('recessNick')
  if(nick){
   nick.value=$('guestNick').value
   nick.oninput=()=>{$('guestNick').value=nick.value}
  }
  // A nickname is optional. Do not summon the on-screen keyboard.
  popup.querySelector('[data-choice=back]').autofocus=true
  popup.style.marginTop=''
  popup.showModal();board.refresh()
  popup.dataset.homeTop=popup.getBoundingClientRect().top
 }
 function close(clear=true){
  revision++;board.clearSelection()
  hideCard?.();hideCard=null
  hidePicker?.();hidePicker=null
  clearTimeout(timer)
  if(popup.open)popup.close()
  popup.innerHTML=''
  if(clear&&linked())history.replaceState(null,'',location.pathname+location.search)
 }
 function notify(message){
  const status=$('recessStatus')
  clearTimeout(timer)
  status.textContent=message
  timer=setTimeout(()=>status.textContent='',3000)
 }
 async function copy(id){
  const info=options.find(o=>o[0]===id)
  if(id!=='all'&&!info)return
  const address=url(info?info[4]:filter==='live'?'play=open':meetingHash(room)),box=$('recessAddress')
  const turn=++revision
  const done=()=>{
   if(!box.isConnected||turn!==revision)return
   box.hidden=true
   notify(['localhost','127.0.0.1','[::1]'].includes(location.hostname)?'已复制本机链接，跨设备请用公网地址。':
    '已复制「'+(info?info[1]:roomLabel(room)+'活动单')+'」链接。')
  }
  try{await navigator.clipboard.writeText(address);done()}
  catch{
   if(!box.isConnected||turn!==revision)return
   box.value=address;box.hidden=false;box.focus();box.select()
   notify('请复制下方的链接。')
   try{if(document.execCommand('copy'))done()}catch{}
  }
 }
 popup.onclick=e=>{
  const choice=e.target.closest('[data-picks]')
  if(choice){filter=choice.dataset.picks;$('activityFind').hidden=filter==='live';update();keepTop();return}
  const word=e.target.closest('button[data-query]')?.dataset.query
  if(word){$('activityQuery').value=word;update();keepTop();return}
  const copyId=e.target.closest('[data-copy-choice]')?.dataset.copyChoice
  if(copyId)return copy(copyId)
  if(e.target===popup)return close()
  const option=e.target.closest('[data-choice]')
  if(!option)return
  if(option.tagName==='A'&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return
  e.preventDefault()
  const id=option.dataset.choice
  if(id==='card'){hideCard=invitationCard(url(filter==='live'?'play=open':meetingHash(room)));return}
  if(id==='place'){
   hidePicker=chooseClassroom(room,here?.(),next=>{
    room=next
    if(linked())history.replaceState(null,'',location.pathname+location.search+'#'+meetingHash(room))
    update()
   })
   return
  }
  close()
  if(id==='radio'){run('radio','radio');return}
  const item=options.find(it=>it[0]===id)
  if(item)run(id,item[4])
 }
 window.addEventListener("resize",keepTop)
 popup.oncancel=e=>{e.preventDefault();if(board.deciding)board.clearSelection();else if(finding)find(false);else close()}
 $('coverPlay').onclick=$('widePlay').onclick=show
 function key(e){
  if(!finding||e.isComposing||!popup.contains(e.target))return
  if(e.key==='Enter'&&e.target.id==='activityQuery'){
   e.preventDefault()
   popup.querySelector('.recessList a')?.focus()
  }
  if(e.key==='Escape'){e.preventDefault();find(false)}
 }
 return {show,close,linked,key,event:board.event,open:()=>popup.open}
}
