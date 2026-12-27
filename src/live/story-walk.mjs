import {maxPages,minPages,parsePages,pageHash,pageId,pageOrder} from '../../shared/pages.mjs'
import {invitationCard} from './postcard.mjs'
import {editionReader} from './edition-reader.mjs'
import {store} from './session.mjs'
import {placeLabel} from './story-atlas.mjs'
import {act,esc,icon} from './icons.mjs'

const $=id=>document.getElementById(id)
const number=i=>String(i+1).padStart(2,'0')
const b=(k,label,n='',disabled=false,labelled='')=>'<button type="button" data-spine="'+k+'"'+(n!==''?' data-i="'+esc(n)+'"':'')+
 (disabled?' disabled':'')+(labelled?' aria-label="'+esc(labelled)+'" title="'+esc(labelled)+'"':'')+'>'+label+'</button>'
const norm=t=>t.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
const batch=36
const bookTitle='<div><small>重返善高　 /　 沿路读回忆</small><h2>故事散步</h2></div>'

// The saved draft is a local list of public ids only. Playing a link never
// overwrites this list. Each new reader resolves the same ids against their
// own visibility rules. A deleted story is not copied into another record.
export function storyWalk(api,s,ui,reading,start,has3D){
 let reader,editor,card,fromLink=false,pending=null,journey=[],nextScene=''
 let selection=[],mine=false,offset=0,catalog=[],timer,revision=0
 const publicStory=id=>{
  const a=s.stories.get(id)
  return a?.visibility==='public'&&pageId(a.id)&&!s.blocked(a.owner)?a:null
 }
 const keyName=()=>s.guest?'visitor.pages':s.id+'.pages'
 const clean=ids=>Array.isArray(ids)?[...new Set(ids.filter(publicStory))].slice(0,maxPages):[]
 function load(){
  return clean(store.get(keyName(),[]))
 }
 function notify(t){
  const out=$('spineHint')
  if(!out)return
  clearTimeout(timer)
  out.textContent=t
  timer=setTimeout(()=>{out.textContent=''},4300)
 }
 function shut(){
  if(!editor)return
  revision++;clearTimeout(timer)
  card?.();card=null
  editor.close();editor.remove();editor=null
  catalog=[];selection=[]
 }
 function dismiss(){
  shut()
  reader?.close(false);reader=null
 }
 function reset(){pending=null;journey=[];nextScene=''}
 function leave(){dismiss();reset()}
 function pick(ids,id){
  journey=clean(ids)
  if(!journey.length){
   ui.open('journal');ui.notice('这条路上的故事现在都无法查看。')
   return
  }
  const first=journey.includes(id)?id:journey[0]
  go(first,true)
 }
 function offer(){
  const ids=parsePages(location.hash)
  if(!ids)return false
  const blank=()=>{if(parsePages(location.hash))history.replaceState(null,'',location.pathname+location.search)}
  dismiss();reset()
  if(s.active&&has3D()){
   blank()
   if(!api.opened())api.enter()
   const filtered=clean(ids)
   if(!filtered.length){ui.open('journal');ui.notice('暂时没有可读的篇目。');return true}
   journey=filtered
   directory();return true
  }
  reader=editionReader(ids,s.token,(ids,id)=>{
   pending={ids,id}
   start()
  },()=>{reader=null;blank()})
  return true
 }
 function arrived(){
  if(pending){
   const {ids,id}=pending
   pending=null
   pick(ids,id);return true
  }
  return offer()
 }
 function go(id,auto=false){
  const a=publicStory(id)
  if(!a){
   notify('这篇故事暂时无法查看。')
   if(!editor)ui.notice('这篇故事暂时无法查看。')
   return
  }
  shut();reading.close()
  nextScene=auto?id:''
  ui.open('read',id)
 }
 function onPage(page,id){
  if(page!=='read'||nextScene!==id||!publicStory(id)?.text)return
  // ui.open finishes binding/positioning the sheet before the dialog opens.
  queueMicrotask(()=>{
   const article=publicStory(id)
   if(nextScene!==id||!article?.text||ui.on()!=='read')return
   nextScene='';reading.show(article)
  })
 }
 function position(id){
  const ids=clean(journey),i=ids.indexOf(id)
  return i<0?null:{i,n:ids.length,next:ids[i+1],previous:ids[i-1]}
 }
 function strip(id){
  const ways=position(id)
  if(!ways)return ''
  const {i,n,previous,next}=ways
  return '<div class="walkRibbon">'+act('walkContents',icon('book')+' 故事散步　'+(i+1)+' / '+n,'quiet')+
   (previous?act('walkEarlier',icon('back'),'soft',previous,'aria-label="上一篇"'):'')+
   (next?act('walkLater','下一篇 '+icon('forward'),'soft',next):act('walkEnd','读完了','soft',id))+'</div>'
 }
 function available(id){
  return publicStory(id)?act('walkPick',icon('book')+' '+(load().includes(id)?'编辑故事散步':'加入故事散步'),'quiet wide',id):''
 }
 function action(k,id){
  if(k==='walkContents')directory()
  else if(k==='walkPick'||k==='walkEdit')edit(k==='walkPick'?id:'')
  else if((k==='walkEarlier'||k==='walkLater')&&journey.includes(id))go(id)
  else if(k==='walkEnd'){journey=[];ui.open('journal')}
  else return false
  return true
 }
 function fields(startHere){
  if(fromLink)return
  const filter=norm($('spineSearch').value)
  const list=$('spineCatalog')
  if(startHere)offset=0
  const candidates=catalog.filter(a=>(!mine||a.owner===s.id)&&(!filter||a.match.includes(filter)))
  const size=candidates.length
  if(size<=offset)offset=0
  const pager=size<=batch?'':'<div class="spinePager">'+b('upPage','上一页','',offset<=0)+
   '<small>'+(1+offset/batch)+' / '+Math.ceil(size/batch)+'</small>'+b('downPage','下一页','',offset+batch>=size)+'</div>'
  const empty=!catalog.length?'<div class="noSpine">'+icon('edit')+'<b>从第一处回忆开始</b><p>这里还没有公开故事。站在想留念的地方写一篇，选「全校可见」就能收进来。</p>'+
   b('write','在这里写')+'</div>':'<div class="noSpine"><b>没找到匹配的故事</b><p>试试其他标题、同学或地点。</p>'+b('all','显示全校')+'</div>'
  list.innerHTML=size?'<div class="spinePages">'+candidates.slice(offset,offset+batch).map(a=>{
   const picked=selection.includes(a.id)
   return '<button type="button" data-spine="pick" data-i="'+esc(a.id)+'" aria-pressed="'+picked+'">'+
    '<span><b>'+esc(a.title)+'</b><small>'+esc(a.place)+'　/　'+esc(a.name)+'</small></span><i>'+(picked?'✓':icon('plus'))+'</i></button>'
  }).join('')+'</div>'+pager:empty
  if(startHere)list.scrollTop=0
  $('mineToggle')?.setAttribute('aria-pressed',String(mine))
 }
 function drawQueue(scroll=false){
  const rows=selection.map(publicStory).filter(Boolean)
  const n=rows.length
  $('spineCount').textContent=fromLink?n+' 篇':n+' / '+maxPages+' 篇'
  const list=$('spineLine')
  list.innerHTML=n?rows.map((a,i)=>{
   const item='<em>'+number(i)+'</em><span><b>'+esc(a.title)+'</b><small>'+esc(placeLabel(a))+'</small></span>'
   return '<div>'+b('view',item,i,false,'去第 '+(i+1)+' 处，'+a.title)+
    (!fromLink?b('up',icon('forward'),i,!i,'前移第 '+(i+1)+' 篇')+b('down',icon('back'),i,i===n-1,'后移第 '+(i+1)+' 篇')+
    b('remove',icon('x'),i,false,'移除第 '+(i+1)+' 篇'):'')+'</div>'
  }).join(''):'<p class="noSpine">从公开故事里挑选两到八篇，<br>第一次选择的篇目会作为起点。</p>'
  if(scroll)list.lastElementChild?.scrollIntoView({block:'nearest'})
  $('spineLink').hidden=true
  for(const q of ['copy','card']){
   const a=editor.querySelector('[data-spine='+q+']')
   if(a)a.disabled=!pageOrder(selection)
  }
  editor.querySelector('[data-spine=start]').disabled=!n
 }
 function rebuild(){
  if(!editor)return
  revision++
  selection=clean(selection)
  if(!fromLink){
   catalog=[...s.stories.keys()].map(publicStory).filter(Boolean).map(a=>{
    const place=placeLabel(a)
    return {id:a.id,title:a.title,owner:a.owner,name:a.name,at:a.at,place,match:norm([a.title,a.name,place,a.pose.place].join(' '))}
   }).sort((a,b)=>b.at-a.at)
   fields()
  }
  drawQueue()
 }
 function update(scroll=false){
  revision++
  selection=clean(selection)
  if(!fromLink&&!store.set(keyName(),selection))notify('浏览器没有保存目录，只在这里暂时保留。')
  const picker=$('spineCatalog'),y=picker?.scrollTop
  fields();drawQueue(scroll)
  if(picker)picker.scrollTop=y
 }

 function open(){
  api.stop()
  editor=document.createElement('dialog')
  editor.id='spine';editor.dataset.dir=String(fromLink);editor.setAttribute('aria-label',fromLink?'沿路读':'编排故事')
  const picker='<section class="spineFind"><div><input type="search" id="spineSearch" maxlength="44" placeholder="搜地点、同学、标题" aria-label="搜索公开故事">'+
   (s.guest?'':'<button id="mineToggle" data-spine="mine">我写的</button>')+
   '</div><div id="spineCatalog"></div></section>'
  const chosen='<section class="spineChosen"><h3>'+(fromLink?'沿着这条路读下去':'我选的故事')+'<small id="spineCount"></small></h3><div id="spineLine"></div></section>'
  editor.innerHTML='<header>'+bookTitle+b('close',icon('x'),'',false,'关闭')+'</header>'+
   '<div class="spineBody">'+(fromLink?'':picker)+chosen+'</div>'+
   '<footer><div id="spineNote"><small>'+(fromLink?'点篇目进现场，退出阅读仍在原地。':'选公开故事，目录只在本机保存。')+
   '</small><span id="spineHint" role="status"></span></div><div class="spineButtons">'+b('copy','复制链接')+b('card',icon('qr')+' 邀请卡')+
   b('start','在现场读')+'</div><input id="spineLink" aria-label="故事散步链接" hidden readonly></footer>'
  editor.onclick=e=>{
   if(e.target===editor)return shut()
   const t=e.target.closest('[data-spine]')
   if(t&&!t.disabled)change(t.dataset.spine,t.dataset.i)
  }
  editor.oncancel=e=>{e.preventDefault();shut()}
  document.body.appendChild(editor)
  if(!fromLink)$('spineSearch').oninput=()=>fields(true)
  rebuild()
  editor.showModal()
 }
 function directory(){
  shut();fromLink=true;selection=clean(journey)
  if(!selection.length){ui.open('journal');ui.notice('沿路的故事暂时都无法读。');return}
  open()
 }
 function edit(id){
  shut();fromLink=false;mine=false;offset=0
  selection=load()
  const newId=publicStory(id)&&!selection.includes(id)
  if(newId&&selection.length<maxPages)selection.push(id)
  open()
  if(newId){
   update(true)
   notify(selection.includes(id)?'已放进这条路':'目录已满，先移除一篇。')
  }
 }
 async function share(k){
  const current=clean(selection)
  if(!pageOrder(current)){rebuild();notify('要有两篇以上的公开故事才能分享。');return}
  const link=location.origin+location.pathname+pageHash(current)
  if(k==='card'){
   try{card=invitationCard(link)}catch{notify('未能生成二维码，可以复制链接。')}
   return
  }
  const v=++revision
  try{
   await navigator.clipboard.writeText(link)
   if(v===revision)notify(['127.0.0.1','localhost','[::1]'].includes(location.hostname)?'已复制本机链接，跨设备请从公网进校。':'已复制这 '+current.length+' 篇故事的链接。')
  }catch{
   if(v!==revision)return
   const input=$('spineLink')
   input.value=link;input.hidden=false;input.focus();input.select()
   notify('请复制选中的链接。')
  }
 }
 function change(k,value){
  if(k==='close')return shut()
  if(k==='copy'||k==='card')return share(k)
  if(k==='start'||k==='view'){
   const target=selection[k==='view'?+value:0]
   if(!publicStory(target))return rebuild()
   journey=clean(selection)
   go(target,true)
   return
  }
  if(fromLink)return
  if(k==='mine'||k==='all'){
   mine=k==='mine'&&!mine
   if(k==='all')$('spineSearch').value=''
   fields(true);return
  }
  if(k==='write'){shut();ui.open('compose');return}
  if(k==='upPage'||k==='downPage'){offset+=k==='upPage'?-batch:batch;fields();$('spineCatalog').scrollTop=0;return}
  if(k==='pick'){
   if(!publicStory(value))return rebuild()
   const chosen=selection.includes(value)
   if(chosen)selection=selection.filter(id=>id!==value)
   else if(selection.length===maxPages)return notify('一条路最多有八篇。')
   else selection.push(value)
   update(!chosen)
   editor.querySelector('[data-spine=pick][data-i="'+value+'"]')?.focus({preventScroll:true})
   return
  }
  const i=+value
  if(!selection[i])return
  let dest=i
  if(k==='remove')selection.splice(i,1)
  else if(k==='up'||k==='down'){
   dest=i+(k==='up'?-1:1)
   if(!selection[dest])return
   ;[selection[i],selection[dest]]=[selection[dest],selection[i]]
  }else return
  update()
  const target=$('spineLine').children[dest]
  target?.scrollIntoView({block:'nearest'})
  target?.querySelector('button')?.focus({preventScroll:true})
 }
 function event(m){
  if(m.t==='ended')return leave()
  if(m.t==='offline'){nextScene='';return}
  if(m.t==='welcome'&&!m.reconnect){journey=[];nextScene='';shut();return}
  if(['delete','story','account','welcome'].includes(m.t)){
   journey=clean(journey)
   if(editor){
    if(card&&clean(selection).length!==selection.length){card();card=null}
    rebuild()
   }
  }
 }
 function key(e){
  if($('sendCard')?.open||$('keepPic')?.open)return false
  if(reader)return reader.key(e)
  if(!editor)return false
  e.stopImmediatePropagation()
  if(!e.isComposing&&e.code==='Escape'){e.preventDefault();shut()}
  if(e.target.id==='spineSearch'&&e.code==='Enter'&&!e.isComposing)e.target.blur()
  return true
 }
 return {key,event,offer,arrived,action,available,position,go,onPage,strip,leave,dismiss,
  navigating:()=>{nextScene='';pending=null;dismiss()},
  changing(page,id){
   if(page!=='read'||id!==nextScene)nextScene=''
   if(page==='read'&&journey.length&&!journey.includes(id))journey=[]
  }}
}
