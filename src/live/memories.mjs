import {act,icon,esc} from './icons.mjs'
import {when} from './session.mjs'
import {atlas,placeLabel} from './story-atlas.mjs'
const $=id=>document.getElementById(id)
const fine=t=>'<p class="fine">'+t+'</p>'
const storyLink=()=>{
 const id=new URLSearchParams(location.hash.slice(1)).get('story')
 return id&&/^[\w:-]{1,64}$/.test(id)?id:''
}
const shareURL=id=>location.origin+location.pathname+'#story='+encodeURIComponent(id)

export function memories(api,s,ui,motion,life){
 const book=atlas(api,s,ui,motion,life)
 let thread='',view=null,sent='',draft='',authorCard=null,afterAuth='',ticket='',reading=''
 const find=id=>{
  const a=s.stories.get(id)
  return a&&!s.blocked(a.owner)?a:null
 }
 function offer(){
  const id=storyLink()||afterAuth
  afterAuth=''
  if(!id||!api.opened())return false
  history.replaceState(null,'',location.pathname+location.search)
  const a=find(id)
  if(!a||a.visibility!=='public'){
   ui.open('journal');ui.notice('这篇故事暂时无法查看，可以看看别的故事。',3700)
  }else ui.open('read',id)
  return true
 }
 function leave(){
  const id=thread
  thread='';view=null;sent='';draft=''
  if(id&&s.ready)s.send({t:'thread',op:'close',id})
 }
 function change(next,id){
  if(next!=='read'||id!==thread||find(id)?.visibility!=='public')leave()
  if(!['journal','read','storyShare','compose','peer','report'].includes(next))book.reset()
  if(next==='read')reading=id
  if(!['read','storyShare','peer','report'].includes(next)){authorCard=null;reading=''}
  if(!['login','register'].includes(next)&&!(next===''&&s.active&&!s.guest))afterAuth=''
 }
 function tail(a){
  const pub=a.visibility==='public'
  return '<div class="storyActions">'+act('starStory',book.starTitle(a.id),'quiet',a.id,'id="starStory"')+
    (pub?act('storyShare',icon('share')+' 分享故事','soft',a.id):'')+
    (s.id===a.owner?act('delete','删除故事','quiet',a.id):act('storyPeer','查看作者','quiet',a.owner))+'</div>'+
    (pub?ui.pages.available(a.id):'')+
    (pub?'<section id="storyEchoes"><div class="row"><h3>我也记得</h3><small id="echoCount"></small></div><div id="echoList" aria-live="polite"></div><div id="echoSend"></div></section>':'')
 }
 function paint(){
  const host=$('echoList'),box=$('echoSend'),a=find(thread)
  if(!host||!box||!a)return
  if(!view){
   host.innerHTML=fine(s.ready?'在找同学的接写…':'正在重新连接…')
   if($('echoForm')){
    $('echoForm').querySelector('button').disabled=true
    $('echoForm').elements.words.readOnly=false
   }
   return
  }
  if(view.gone||view.failed){
   host.innerHTML=view.gone?fine('这篇故事已无法查看。'):act('echoAgain','重试读取接写','quiet wide')
   box.innerHTML='';box.dataset.mode=''
   return
  }
  const lines=view.items.filter(e=>!s.blocked(e.owner))
  $('echoCount').textContent=lines.length+' 段'
  host.innerHTML=lines.map(e=>{
   const self=e.owner===s.id,poster=e.owner===a.owner
   return '<article class="echo"><div class="row">'+(self?'<b>我</b>':act('storyPeer',esc(e.name),'echoWriter',e.owner))+
     '<small>'+(poster?'作者　':'')+when(e.at)+'</small></div><p>'+esc(e.text)+'</p>'+
     '<div class="echoTools">'+(!self?act('echoReport','举报','',e.id):'')+
     (self||s.id===a.owner?act('echoRemove','撤下','',e.id):'')+'</div></article>'
  }).join('')||fine('那天你也在吗？写下你还记得的那一幕。')
  const mode=s.guest?'guest':view.writable?'form':'read'
  if(mode!==box.dataset.mode){
   box.dataset.mode=mode
   box.innerHTML=mode==='guest'?act('echoLogin','登录后接写','soft wide'):
    mode==='read'?fine('目前只可以阅读这篇故事。'):
    '<form id="echoForm"><textarea rows="3" name="words" maxlength="240" aria-label="接写这篇故事" placeholder="我还记得……" required>'+esc(draft)+'</textarea>'+
    '<div class="row"><small>接写会公开，别写真实姓名或联系方式。</small><button class="major" type="submit">公开接写</button></div></form>'
   if($('echoForm'))$('echoForm').oninput=e=>{draft=e.target.value}
  }
  if($('echoForm')){
   $('echoForm').querySelector('button').disabled=!!sent
   $('echoForm').querySelector('textarea').readOnly=!!sent
  }
 }
 function mount(page,id){
  $('liveModal').dataset.atlas=page==='journal'&&book.map?'on':'off'
  if(page==='journal')book.mount()
  if(page==='storyShare'&&$('storyURL'))$('storyURL').onclick=e=>e.target.select()
  if(page==='report'&&ticket){
   $('reportForm').elements.reason.value=ticket
   ticket=''
  }
  if(page!=='read'||!$('storyEchoes'))return
  const a=find(id)
  if(!a||a.visibility!=='public')return
  if(thread!==id){
   thread=id
   if(s.ready)s.send({t:'thread',op:'open',id})
  }
  paint()
 }
 function send(words){
  if(!thread||sent||!view?.writable||!words.trim())return ui.notice('写下你记得的事，再接写。')
  if(s.send({t:'thread',id:thread,op:'reply',text:words})){sent=thread;paint()}
 }
 function event(m){
  if(m.t==='welcome'){
   book.load()
   view=null;sent=''
   // Subscriptions belong to a single socket. Only resume the current public
   // story if the fresh index still authorizes it. Never auto-send the draft.
   if(m.reconnect&&thread&&ui.on()==='read'&&find(thread)?.visibility==='public'){
    s.send({t:'thread',op:'open',id:thread})
    paint()
   }else{
    thread='';draft=''
   }
  }
  if(m.t==='offline'){view=null;sent='';paint()}
  if(m.t==='thread'&&m.id===thread){
   view=m
   if(m.ack==='reply'){
    sent='';draft=''
    if($('echoForm'))$('echoForm').elements.words.value=''
    ui.notice('你的回忆已经接在后面了')
   }
   if(m.ack==='remove')ui.notice('这段接写已撤下')
   if(m.gone){s.stories.delete(m.id);ui.open('journal');ui.notice('这篇故事暂时无法查看。')}
   else paint()
  }
  if(m.t==='error'&&m.request==='thread'&&m.id===thread){
   sent='';if(!view)view={failed:true}
   paint()
  }
  if(m.t==='delete'&&m.id===reading&&ui.on()==='storyShare'){ui.open('journal');ui.notice('这篇故事已被删除')}
 }
 function share(id){
  const a=find(id)
  if(!a||a.visibility!=='public')return fine('没有找到可以分享的故事。')
  return '<div class="invitePlate"><small>重返善高　·　校园故事</small><strong>'+esc(a.title)+'</strong><span>'+esc(placeLabel(a))+'</span></div>'+
   fine('同学打开链接就可以读，进校后还能去你写下这段故事的位置。')+
   '<label>公开故事链接<input readonly id="storyURL" value="'+esc(shareURL(id))+'"></label>'+
   act('storyCopy','复制故事链接','major',id)+
   (a.owner===s.id?act('storyPrint',icon('camera')+' 做一张现场明信片','soft wide',id):'')+
   act('postcard',icon('qr')+' 扫码与邀请卡','soft wide')+(navigator.share?act('sendStory','分享给同学','soft wide',id):'')
 }
 async function copy(id){
  const a=find(id)
  if(!a||a.visibility!=='public')return
  try{await navigator.clipboard.writeText(shareURL(id));ui.notice('故事链接已复制')}
  catch{
   const input=$('storyURL')
   if(!input)return
   input.select()
   ui.notice(document.execCommand('copy')?'故事链接已复制':'请复制选中的链接')
  }
 }
 function action(k,v){
  if(book.action(k,v))return true
  if(k==='storyCopy')copy(v)
  else if(k==='sendStory'){
   const a=find(v)
   if(a?.visibility==='public')navigator.share?.({url:shareURL(v),title:'重返善高',text:a.title}).catch(()=>{})
  }else if(k==='storyPeer'){
   authorCard=view?.items?.find(e=>e.owner===v)||find(thread)
   ui.open('peer',v)
  }else if(k==='echoReport'){
   const r=view?.items.find(e=>e.id===v)
   if(r){
    authorCard=r
    ticket='接写编号 '+v+'\n情况说明　'
    ui.open('report',r.owner)
   }
  }else if(k==='echoLogin'){
   afterAuth=thread
   ui.open('login')
  }else if(k==='echoAgain'){
   view=null;paint();s.send({t:'thread',id:thread,op:'open'})
  }else if(k==='echoRemove'){
   if(thread&&confirm('撤下这段公开接写？撤下后无法恢复。'))s.send({t:'thread',op:'remove',id:thread,response:v})
  }else return false
  return true
 }
 function back(page){
  if(reading&&(page==='storyShare'||(page==='peer'||page==='report')&&authorCard)){ui.open('read',reading);return true}
  return false
 }
 return {change,tail,share,offer,mount,event,action,back,send,link:storyLink,
  atSpot:book.spot,roadStories:book.roadStories,journal:book.html,render:book.render,person:id=>authorCard?.owner===id?authorCard:null}
}
