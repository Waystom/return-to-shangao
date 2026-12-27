import {pickupBoard} from './pickup.mjs'
import {invitationCard} from './postcard.mjs'
import {radioIcon} from './radio.mjs'
import {icon} from './icons.mjs'
import {roomLabel} from './seats.mjs'
import {defaultRoom,meetingRoom,meetingHash,chooseClassroom} from './meeting-room.mjs'

const lists=[
 ['all','全部',null],
 ['live','公开局',null],
 ['alone','一个人','planes bird ride kick quiz ball route book story walk snow'],
 ['friends','约同学','bird hide planes stroll ride kick ball quiz route room chalk group'],
 ['stroll','逛和写','ride stroll route story walk book snow']
]
const pictures={stroll:'river',ride:'bike',hide:'hide',bird:'bird',planes:'planes',quiz:'gate',walk:'gate',story:'letter',route:'river'}
const choices=(id,team)=>[
 ['hide','校园捉迷藏','分头躲，找到的人一起追','view','hide','2–16 人'],
 ['bird','课间羽毛球',team?'两个人来接力，也能对打':'练落点，也能双人对打','shuttle',team?'bird=rally':'bird=solo','1–2 人'],
 ['planes',team?'一起找纸飞机':'找纸飞机',team?'分头找齐八架，给队友指路':'两分钟收齐，每天换位置','share',team?'planes=shelf&team=1':'planes=shelf',team?'2–6 人':'1–6 人'],
 ['ride','放学骑一程','从校门沿旧路骑到绝味鸭脖','bike','ride=gate','1–2 人'],
 ['kick','操场踢球','练点球，一起传接和射门','kick','kick=field','1–16 人'],
 ['stroll','结伴散步','一起走，把风景指给同学看','people','stroll','2 人'],
 ['quiz','看图找校园','不用进校，先认五张照片','pin','quiz=today','每日'],
 ['room','回去做同桌',roomLabel(id)+'，选座合照','portal','room='+id,'1–48 人'],
 ['chalk','去黑板前','一起写板书，或来局你画我猜','edit','room='+id+'&board=1','猜画 2–8 人'],
 ['group','毕业合影','站到钟楼前，留一张纪念照','camera','room='+id+'&photo=1','1–48 人'],
 ['ball','下楼投三球','去食堂前练手，邀同学对决','ball','court=c1','1–2 人'],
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
 function update(){
  revision++
  const all=choices(room,filter==='friends')
  const keys=lists.find(o=>o[0]===filter)?.[2]
  options=keys?keys.split(' ').map(id=>all.find(o=>o[0]===id)):all
  const list=popup.querySelector('.recessList')
  for(const b of popup.querySelectorAll('[data-picks]'))b.setAttribute('aria-pressed',String(filter===b.dataset.picks))
  list.innerHTML=options.map(([id,title,detail,symbol,hash,count],i)=>{
   const pic=i<3&&pictures[id],cls=pic?' class="recessPhoto" style="--art:url(assets/break/'+pic+'.webp)"':''
   return '<div'+cls+'><a data-choice="'+id+'" href="#'+hash+'"><span>'+icon(symbol)+'</span><div><b>'+title+'<em>'+count+'</em></b><small>'+detail+'</small></div></a>'+
    '<button data-copy-choice="'+id+'" aria-label="复制'+title+'链接" title="复制链接">'+icon('share')+'</button></div>'
  }).join('')
  list.scrollTop=0
  const change=popup.querySelector('[data-choice=place]')
  change.setAttribute('aria-label','集合地，'+roomLabel(room)+'，换教室')
  change.innerHTML='<b>'+roomLabel(room)+'</b><i>换教室 ›</i>'
  $('recessAddress').hidden=true
  $('recessStatus').textContent=''
  board.display()
 }
 function keepTop(){
  // Keep the tabs steady while a shorter list replaces the original one.
  if(!popup.open)return
  const top=Math.min(Math.max(0,(innerHeight-popup.offsetHeight)/2),+popup.dataset.homeTop||0)
  popup.style.marginTop=filter==='all'?'':'min('+top+'px,max(1dvh, (100dvh - 880px)/2))'
 }
 function show(which){
  if(popup.open)return
  filter=which==='live'||board.linked()?'live':'all';room=linked()||room
  popup.innerHTML='<header><div><small>重返善高　/　北校区</small><h2>课间去哪儿？</h2></div>'+
   ($('guestLine').hidden?'':'<input id="recessNick" aria-label="可选访客昵称" autocomplete="off" enterkeyhint="done" placeholder="昵称（选填）" maxlength="8" spellcheck="false">')+
   '<button data-choice="back" aria-label="关闭">'+icon('x')+'</button></header>'+
   '<div role="group" aria-label="按玩法筛选" class="recessTabs">'+lists.map(([k,label])=>'<button data-picks="'+k+'">'+label+'</button>').join('')+'</div>'+
   '<div class="recessList"></div><section id="pickupBoard" aria-label="公开局" hidden><div id="pickupRows"></div><div id="offerPublic" hidden></div></section>'+
   '<footer><button data-choice="place" aria-haspopup="dialog"></button><button data-choice="radio" aria-label="课间广播，听声猜校园">'+radioIcon+'<strong>课间广播 · </strong>听声<em>猜校园</em></button>'+
   '<div class="recessShare"><button data-copy-choice="all" aria-label="复制活动单">复制<i>活动单</i></button><button data-choice="card">'+icon('qr')+'邀请卡</button></div>'+
   '<input id="recessAddress" readonly hidden aria-label="活动链接"><div role="status" id="recessStatus"></div></footer>'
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
  if(choice){filter=choice.dataset.picks;update();keepTop();return}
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
 popup.oncancel=e=>{e.preventDefault();if(board.deciding)board.clearSelection();else close()}
 $('coverPlay').onclick=$('widePlay').onclick=show
 return {show,close,linked,event:board.event,open:()=>popup.open}
}
