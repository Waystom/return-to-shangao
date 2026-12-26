import {invitationCard} from './postcard.mjs'
import {icon} from './icons.mjs'
const options=[
 ['quiz','看图找校园','不用进校，先认五张照片','pin','quiz=today','每日'],
 ['room','回去做同桌','回三号楼，选座位、拍同桌照','portal','room=3-1-2','1–48 人'],
 ['chalk','去黑板前','一起写板书，或来局你画我猜','edit','room=3-1-2&board=1','猜画 2–8 人'],
 ['group','毕业合影','站到钟楼前，留一张纪念照','camera','room=3-1-2&photo=1','1–48 人'],
 ['ball','下楼投三球','去食堂前练手，邀同学对决','ball','court=c1','1–2 人'],
 ['story','在泮池边试写','写一段回忆，站在故事里读','story','spot=2&time=1&sky=rain&write=1','访客可写'],
 ['walk','沿着走廊走','从教师办公室走到河边窗台','book','walk=14&time=0','自动漫游'],
 ['snow','晚自习的第一场雪','从泮池看亮着灯的钟楼','sun','spot=2&time=2&sky=snow','天气预览']
]
const $=id=>document.getElementById(id)
export function recess(run){
 const popup=document.createElement('dialog')
 popup.id='recess';popup.setAttribute('aria-label','课间去哪儿')
 let chosen='',hideCard
 document.body.appendChild(popup)
 const url=hash=>location.origin+location.pathname+'#'+hash
 function show(){
  if(popup.open)return
  chosen=''
  popup.innerHTML='<header><div><small>重返善高　/　北校区</small><h2>课间去哪儿？</h2></div>'+
   ($('guestLine').hidden?'':'<input id="recessNick" aria-label="可选访客昵称" autocomplete="off" enterkeyhint="done" placeholder="昵称（选填）" maxlength="8" spellcheck="false">')+
   '<button data-choice="back" aria-label="关闭">'+icon('x')+'</button></header>'+
   '<div class="recessList">'+options.map(([id,title,detail,symbol,hash,count])=>
    '<div><a data-choice="'+id+'" href="#'+hash+'"><span>'+icon(symbol)+'</span><div><b>'+title+'<em>'+count+'</em></b><small>'+detail+'</small></div></a>'+
    '<button data-copy-choice="'+id+'" aria-label="复制'+title+'链接" title="复制链接">'+icon('share')+'</button></div>').join('')+'</div>'+
   '<footer><span role="status">点一项出发，点纸飞机复制链接发给同学。</span><input id="recessAddress" readonly hidden aria-label="活动链接"><div class="recessShare"><button data-copy-choice="all">复制活动单</button><button data-choice="card">'+icon('qr')+' 邀请卡</button></div></footer>'
  const nick=$('recessNick')
  if(nick){
   nick.value=$('guestNick').value
   nick.oninput=()=>{$('guestNick').value=nick.value}
  }
  // Focusing the optional field would summon a phone keyboard over the choices.
  popup.querySelector('[data-choice=back]').autofocus=true
  popup.showModal()
 }
 function close(clear=true){
  hideCard?.();hideCard=null
  if(popup.open)popup.close()
  popup.innerHTML=''
  if(clear&&location.hash==='#play')history.replaceState(null,'',location.pathname+location.search)
 }
 async function copy(id){
  const info=options.find(o=>o[0]===id)
  if(id!=='all'&&!info)return
  const address=url(info?info[4]:'play'),box=$('recessAddress')
  const status=popup.querySelector('footer span')
  chosen=id
  const done=()=>{
   if(!box.isConnected||chosen!==id)return
   box.hidden=true
   status.textContent=['localhost','127.0.0.1','[::1]'].includes(location.hostname)?'已复制本机链接，跨设备请用公网地址。':
      '已复制「'+(info?info[1]:'课间活动单')+'」链接。'
  }
  try{await navigator.clipboard.writeText(address);done()}
  catch{
   if(!box.isConnected||chosen!==id)return
   box.value=address;box.hidden=false;box.focus();box.select()
   status.textContent='请复制下面的链接。'
   try{if(document.execCommand('copy'))done()}catch{}
  }
 }
 popup.onclick=e=>{
  const copyId=e.target.closest('[data-copy-choice]')?.dataset.copyChoice
  if(copyId)return copy(copyId)
  if(e.target===popup)return close()
  const option=e.target.closest('[data-choice]')
  if(!option)return
  if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
  e.preventDefault()
  const id=option.dataset.choice
  if(id==='card'){hideCard=invitationCard(url('play'));return}
  close()
  const item=options.find(it=>it[0]===id)
  if(item)run(id,item[4])
 }
 popup.oncancel=e=>{e.preventDefault();close()}
 $('coverPlay').onclick=$('widePlay').onclick=show
 return {show,close,open:()=>popup.open}
}
