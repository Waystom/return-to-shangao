import {atLetter} from '../../shared/letters.mjs'
import {momentName} from '../../shared/moment.mjs'
import {act,icon,esc} from './icons.mjs'
import {when,distance} from './session.mjs'
import {momentFields,formMoment} from './reading-view.mjs'

const $=k=>document.getElementById(k)
const hint=text=>'<p class="fine">'+text+'</p>'
const tools=(...a)=>'<div class="tools">'+a.join('')+'</div>'
const blank=()=>({inbox:[],outbox:[],paused:false})
const stamp=at=>'<span class="dateStamp" aria-hidden="true"><b>嘉　善</b><i>'+when(at).slice(2,10).replaceAll('-','.')+'</i><b>北校区</b></span>'
// A small linocut of the covered passage, the bell tower and the waterway.
const riverside=`<svg class="postPrint" viewBox="0 0 316 108" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
 <path fill="#f1d6a3" d="M0 0h316v108H0z"/>
 <circle cx="227" cy="42" r="23" fill="#f9f1d8"/>
 <path d="M65 70h99V50h12v-9h51v34h89v30H0V77z" fill="#be956a"/>
 <path d="M151 75V41h70v35m-89 0V53h22v23" fill="#a65a40"/>
 <path d="M151 44h70m-70 11h70m-70 10h70m-88-8h15m-15 8h15" fill="none" stroke="#fae6bd" stroke-width="3"/>
 <path d="M155 49h63m-63 11h63m-63 10h63" fill="none" stroke="#344d44" stroke-width="5" stroke-dasharray="4 3"/>
 <path d="M174 78V29h3V19h2v-3h10v3h2v10h3v49z" fill="#863d2e"/>
 <path d="M179 19l5-10 5 10m-13 10h16m-18 15h20m-14 3v25m8-25v25" fill="none" stroke="#ffe3b2" stroke-width="2"/>
 <path d="M184 1v11m-6 7h12" stroke="#4b6551" stroke-width="1.6"/>
 <circle cx="184" cy="36.5" r="5.7" fill="#feefc4"/>
 <path d="M184 32v5l3 1" stroke="#495645" fill="none"/>
 <path d="M0 73q35-5 81 3q-8-10 6-11q4-14 15-5q15-9 22 10q2-20 11-15q8 2 4 15q9-24 16 2q10-9 15 4q12-6 25-2q-5-25 8-14q1-16 9-9q10-32 22-13q9-10 15 5q21-17 38-7q8-16 29-19v70H0" fill="#577664"/>
 <path d="M0 75q50-7 94 6h121q12-13 40-14q25-3 61-16v57H0" fill="#286052"/>
 <path d="M0 76l127 8q50 0 69 11q17 8 120 9v5H0" fill="#8cb0a2"/>
 <path d="M18 83l76 3m-90 6 29 1m18 6h123m-31 6h80m-108-9h20m-62-4h47" stroke="#e9dcb7" stroke-width="1.4"/>
 <path d="M64 101v-14q51-28 106 0v14h-10q-27-34-84 0z" fill="#163e37"/>
 <path d="M63 85q53-29 108 0M64 79q53-29 106 0" stroke="#f8e3ba" stroke-width="2" fill="none"/>
 <path d="M67 83v-8m13 3v-8m14 4v-8m14 6v-8m14 8v-8m14 9v-8m14 12v-8m14 14v-8" stroke="#ffe6bf" stroke-width="2"/>
 <path d="M121 30q7-3 10 1q2-7 7-8m-31 1q4-2 7 1q1-5 5-5" stroke="#4f6151" stroke-width="1.6" fill="none"/>
</svg>`
const cover=`<section class="postCover">${riverside}<strong>善高邮局</strong><span>校园投递　·　北校区</span></section>`
export function campusPost(api,s,ui,motion,goTo,reading){
 let box=s.mailbox=blank(),requested='',sheet=null,owner='',pending=null,highlight=''
 // Deliberately tab-local. Private letters are never written to the story
 // draft store, shared URLs, the downloadable notebook, or the public atlas.
 const drafts=new Map()
 const find=id=>box.inbox.find(x=>x.id===id)
 const posted=id=>box.outbox.find(x=>x.id===id)
 const unread=()=>box.inbox.filter(x=>!x.opened)
 const buddy=id=>s.account.friends.find(f=>f.id===id&&f.status==='friend')
 function reset(){
  requested='';sheet=null;highlight=''
  if(reading.borrowed())reading.close()
 }
 function currentAddress(){return motion.getPose().place||'此处'}
 function setBox(next,page,announce=false){
  const fresh=announce&&next.inbox.some(a=>!find(a.id)&&!a.opened)
  box=s.mailbox=next
  if(highlight&&!find(highlight))highlight=''
  if(sheet&&!find(sheet.id)||requested&&!find(requested)){
   reset()
   if(page==='mailRead')ui.open('mailbox')
   if(announce&&page==='mailRead')ui.notice('这封信已从信箱移除')
  }
  if(fresh&&!ui.hunt.inGame&&!api.busy()&&!page)ui.notice('收到一封信　·　打开校园通 → 信箱',4500)
  api.invalidate()
 }
 function listPage(sent,here){
  const labels=[['mailbox','收信',box.inbox.length],['mailSent','已寄',box.outbox.length]]
  const nav='<div class="segments">'+labels.map(([k,t,n],i)=>act(k,t+'　'+n,'','','aria-pressed="'+(i===Number(sent))+'"')).join('')+'</div>'
  if(s.guest)return cover+'<h3>把信留在一个地方</h3>'+hint('在你坐过的座位、散步的桥头写一封信。互加好友后，对方下次来，可以到这里拆信。')+
   act('register','注册后寄信','major')+act('login','已有账号，去登录','soft')
  const list=sent?box.outbox:box.inbox.slice().sort((a,b)=>a.opened-b.opened)
  const items=list.map(m=>{
   const story=sent?s.stories.get(m.id):m
   if(!story)return ''
   const {pose,at}=story
   const close=atLetter(here,pose),d=distance(here,pose)
   const dest=pose.place||'校园一角'
   const title=sent?story.title:dest
   const tag=sent?'寄给 ':m.opened?'来自 ':'待拆 · '
   const action=sent?act('read','看原稿','soft',m.id)+act('recallMail','撤回','quiet',m.id)
    :act(m.opened||close?'openMail':'visitMail',m.opened?'重读':close?'在这里拆开':'去收信','soft',m.id)+
     act('hideMail','移除','quiet',m.id)
   return '<section class="letterStub'+(!sent&&!m.opened?' fresh':'')+'"><span>'+icon('mail')+tag+esc(m.name)+'</span>'+
    '<h3>'+esc(title)+'</h3><small>'+when(at)+'　·　'+(sent?esc(dest):close?'就在身旁':((d>=1000?(d/1000).toFixed(1)+' 公里':Math.max(1,Math.round(d))+' 米')+' 外'))+
    '</small><div>'+action+'</div></section>'
  }).join('')
  const empty=sent?'还没寄出过信，在上面选一位好友试试。':'还没有来信。你可以先寄一封，请好友回到这里拆开。'
  return cover+act('mailPick',icon('edit')+' 在这里寄信','major')+
   '<small class="mailAddress">'+icon('pin')+esc(currentAddress())+'</small>'+nav+
   (items||(sent&&box.outbox.length?'':hint(empty)))+
   (sent?hint('信的原稿在「校园故事 → 我写的」里。撤回后，好友无法再打开这封信，原稿保留。'):
     hint('第一次到达寄信的地方才能拆信，拆开后随时能重读。寄信人看不到已读状态。')+
     act('pauseMail',box.paused?'已暂停收信，点此恢复':'暂停接收新信','quiet','', 'aria-pressed="'+box.paused+'"'))
 }
 function choose(){
  const friends=s.account.friends.filter(a=>a.status==='friend')
  const row=a=>act('mailSend',icon('mail')+'<span><b>'+esc(a.name)+'</b><small>'+(drafts.has(a.id)?'有未寄出的草稿':s.players.has(a.id)?'在线':'下次上线就能收到')+'</small></span>'+icon('forward'),'tile',a.id)
  return '<div class="pillLocation">'+icon('pin')+' '+esc(currentAddress())+'</div>'+
   '<h3>想把这里的风景寄给谁？</h3>'+
   (friends.length?friends.map(row).join(''):hint('只可以寄给好友。先在同学列表找到对方，等对方接受申请后就能寄信了。'))+
   act('roster','打开同学列表','soft')
 }
 function compose(id){
  const peer=buddy(id)
  if(!peer)return hint('现在无法寄给这位同学。')+act('mailbox','回到信箱','quiet')
  const draft=drafts.get(id)||{},hold=pending?.id===id
  return '<form id="mailForm" autocomplete="off"><div class="postAddress"><small>寄给</small><b>'+esc(peer.name)+'</b>'+
   '<span id="postPlace">'+icon('pin')+' '+esc(currentAddress())+'</span></div>'+
   '<label>信题<input name="title" maxlength="40" required placeholder="比如，那天走过蒙子桥" value="'+esc(draft.title)+'"></label>'+
   '<label>正文<textarea name="text" rows="6" required maxlength="1500" placeholder="那年六月……">'+esc(draft.text)+'</textarea></label>'+
   momentFields(motion.weather,draft.moment)+
   hint('寄到你现在的位置，好友到这里才能第一次拆信。原稿计入你的 100 篇故事，只寄给这一位好友，不会公开。')+
   '<button type="submit" class="major"'+(hold||!s.ready?' disabled':'')+'>'+icon('mail')+' '+(hold?'正在寄出':'寄到这里')+'</button>'+
   '<small id="postState">草稿仅留在当前页面。信件由服务器保存，请勿写入敏感信息。撤回、删除原稿或解除好友关系后，对方无法再次打开。</small></form>'
 }
 function paper(id){
  const a=sheet
  if(!a||a.id!==id||!find(id))return hint('无法打开这封信。')+act('mailbox','回到信箱','quiet')
  const name=momentName(a.pose.moment)
  return '<article class="postPaper">'+stamp(a.at)+'<small>'+esc(a.pose.place)+'</small><h3>'+esc(a.title)+'</h3>'+
   '<p>'+esc(a.text)+'</p><footer>'+esc(a.name)+'<small>'+when(a.at)+'</small></footer></article>'+
   act('readMailHere',icon('view')+' 在现场读'+(name?'　'+name:''),'major',id)+
   tools(act('mailSend','回一封信','',a.owner),act('visitMail','去这里','',id),act('mailbox','放回信箱'))+
   tools(act('peer','查看寄信人','',a.owner),act('report','举报','',a.owner),act('block','屏蔽','',a.owner))
 }
 function pageHTML(page,id,here){
  if(page==='mailbox'||page==='mailSent')return listPage(page==='mailSent',here)
  if(page==='mailRead')return paper(id)
  if(page==='mailPick')return choose()
  if(page==='mailSend')return compose(id)
 }
 function storeDraft(form,id){
  const d={title:form.elements.title.value,text:form.elements.text.value,moment:formMoment(form)}
  drafts.set(id,d)
  return d
 }
 function updateForm(page,id){
  const f=$('mailForm')
  if(page!=='mailSend'||!f)return
  const sending=pending?.id===id
  f.querySelector('[type=submit]').disabled=!s.ready||sending||!buddy(id)
  f.elements.text.readOnly=f.elements.title.readOnly=sending
  for(const r of f.querySelectorAll('input[type=radio]'))r.disabled=sending
  $('postPlace').innerHTML=icon('pin')+' '+esc(currentAddress())
  $('postState').textContent=!buddy(id)?'暂时无法再寄给这位同学。':!s.ready?'正在重连。请保留这一页，重连后先检查已寄列表。':
   '草稿只在当前页面。信件由服务器保存，请勿写敏感信息。撤回、删除原稿或解除好友关系后，对方无法再次打开。'
 }
 function mount(page,id){
  if(page==='mailSend'&&$('mailForm')){
   $('mailForm').oninput=e=>storeDraft(e.currentTarget,id)
   updateForm(page,id)
  }
 }
 function submit(form,id){
  if(pending||!s.ready||!buddy(id))return
  const d=storeDraft(form,id)
  if(motion.getPose().action==='jump')return ui.notice('请落地后再寄信')
  motion.sendLocation(true,true)
  if(s.send({t:'mail',op:'send',id,...d})){
   pending={id,d}
   updateForm('mailSend',id)
  }
 }
 function read(id){
  if(!find(id)||requested)return
  motion.warmSound('fold')
  motion.sendLocation(true)
  if(s.send({t:'mail',op:'open',id}))requested=id
 }
 function action(k,v){
  const send=(op,id,more)=>s.send({t:'mail',op,id,...more})
  if(k==='openMail')read(v)
  else if(k==='visitMail'){
   const m=find(v)
   if(m&&goTo(m.pose,'letter')){
    if(!atLetter(motion.getPose(),m.pose))goTo(m.pose)
    if(!m.opened){
     highlight=v
     motion.warmSound('fold')
     if(!atLetter(motion.getPose(),m.pose))ui.notice('这里不好落脚。请走近 '+(m.pose.place||'信封')+' 再拆信',3900)
    }
   }
  }else if(k==='readMailHere'){
   if(sheet?.id===v&&find(v))reading.show(sheet,false,true)
  }else if(k==='hideMail'){
   if(confirm('从我的信箱永久移除这封信？寄信人的原稿会保留。'))send('discard',v)
  }else if(k==='recallMail'){
   if(confirm('撤回后，对方将无法再次打开这封信。你的原稿会保留。'))send('recall',v)
  }else if(k==='pauseMail')send('pause',null,{on:!box.paused})
  else return false
  return true
 }
 function event(m,page,id){
  if(m.t==='welcome'){
   if(owner!==s.id){drafts.clear();reset()}
   owner=s.id
   setBox(m.mailbox||blank(),page)
   updateForm(page,id)
   if(m.reconnect&&['mailbox','mailSent','mailPick'].includes(page))ui.open(page,id,false)
   return false
  }
  if(m.t==='ended'||m.t==='offline'){
   pending=null;reset()
   if(m.t==='ended'){owner='';drafts.clear();box=s.mailbox=blank()}
   if(page==='mailRead')ui.close()
   updateForm(page,id)
   return false
  }
  if(m.t==='account'){
   if(sheet&&(!buddy(sheet.owner)||s.blocked(sheet.owner))){reset();if(page==='mailRead')ui.open('mailbox')}
   if(page==='mailPick')ui.open(page,id,false)
   updateForm(page,id)
   return false
  }
  if(m.t==='error'&&m.request==='mail'){
   pending=null;requested='';updateForm(page,id);return false
  }
  if(m.t!=='mail')return false
  if(m.op==='paper'){
   const a=find(m.story.id)
   if(!a)return true
   a.opened=true;highlight=''
   if(requested!==a.id)return true
   requested=''
   if(!s.blocked(a.peer)&&buddy(a.peer)&&!ui.hunt.inGame&&!api.busy()&&(!page||page==='mailbox'||page==='near')){
    sheet=m.story
    motion.fx('fold')
    ui.open('mailRead',a.id)
   }else if(page==='mailbox')ui.open(page,id,false)
   return true
  }
  if(m.op==='sent'){
   s.stories.set(m.story.id,m.story)
   if(pending?.d===drafts.get(m.peer))drafts.delete(m.peer)
   pending=null
   setBox(m.box,page)
   if(page==='mailSend'&&id===m.peer)ui.open('mailSent')
   else if(['mailSent','mailPick','home'].includes(page))ui.open(page,id,false)
   ui.notice('已寄出，原稿收进了你的校园故事')
   motion.fx('fold')
   return true
  }
  if(m.op==='index'){
   setBox(m.box,page,true)
   if(['mailbox','mailSent','home','read'].includes(page)&&!reading.current())ui.open(page,id,false)
  }
  return true
 }
 function change(next,id){
  if(next!=='mailRead'||sheet?.id!==id)resetPaper()
  if(next!=='mailbox')requested=''
 }
 function resetPaper(){
  if(sheet){sheet=null;if(reading.borrowed())reading.close()}
 }
 function nearby(p,list){
  if(!s.ready)return
  for(const m of box.inbox){
   if(m.opened||!atLetter(p,m.pose))continue
   const d=distance(p,m.pose)
   list.push({id:m.id,t:'letter',label:'拆信 · '+m.name,d,score:m.id===highlight?-9:-2+d*.32})
  }
 }
 return {action,event,mount,submit,pageHTML,read,nearby,change,posted,
  count:()=>unread().length,
  back(page){if(page==='mailSend')ui.open('mailPick')
   else if(['mailRead','mailPick','mailSent'].includes(page))ui.open('mailbox')
   else return false
   return true
  }}
}
