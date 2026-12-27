import {filmCard,streetLine} from './film-print.mjs'
import {deliverPicture,dismissPicture} from './keep.mjs'
import {showNote} from './note.mjs'
import {act,esc,icon} from './icons.mjs'
import {streetCredit} from './framing.mjs'
import {asLens,momentName,periods,skies,validMoment} from '../../shared/moment.mjs'
const $=id=>document.getElementById(id)
export function momentFields(w,draft){
 const m=validMoment(draft)?draft:{time:w.mode,sky:w.skyMode}
 const options=(name,choices,active)=>'<div class="segments storySky">'+choices.map(([k,label])=>
  '<label><input name="'+name+'" value="'+k+'" type="radio"'+(k===active?' checked':'')+'><span>'+label+'</span></label>').join('')+'</div>'
 return '<fieldset id="storyMood"><legend>在现场读时的光照和天气</legend>'+
  options('period',periods.map((t,i)=>[i-1,t]),m.time)+options('sceneSky',skies.map(([id,t])=>[id,id==='live'?'随读者':t]),m.sky)+
  '<small>选择你记得的那一天。读者退出后会恢复原来的画面。</small></fieldset>'
}
export const formMoment=form=>({time:Number(form.elements.period.value),sky:form.elements.sceneSky.value})
export function sceneLink(a){
 const name=momentName(a.pose.moment)
 return '<div class="sceneLink">'+act('readHere',icon('view')+(asLens(a.pose.moment?.lens)?' 在取景里读':' 在现场读')+(name?'　'+name:''),'major',a.id)+
  act('relive',icon('pin')+' 去这里','soft',a.id)+'</div>'
}

// Paginate at a paragraph or Chinese punctuation where possible. Preserve
// punctuation, emoji sequences, interior spaces and the original reading order.
export function passages(text,limit=50){
 const rows=[]
 const seg=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh',{granularity:'grapheme'}):null
 for(const line of text.split(/\r?\n/)){
  if(!line.trim())continue
  const symbols=seg?Array.from(seg.segment(line),s=>s.segment):Array.from(line)
  for(let i=0;i<symbols.length;){
   let end=Math.min(i+limit,symbols.length)
   if(end<symbols.length){
    const low=i+Math.min(limit-1,Math.max(8,Math.floor(limit*.46)))
    const boundary=re=>{
     for(let j=end;j>=low;j--)if(re.test(symbols[j-1]))return j
    }
    end=boundary(/[。！？!?；…]/u)||boundary(/[，、,;：\s]/u)||end
    while(end<symbols.length&&/[!?。，、！？…：」』”）》]/u.test(symbols[end])&&end-i<limit+3)end++
   }
   const sentence=symbols.slice(i,end).join('')
   if(sentence.trim())rows.push(sentence)
   i=end
  }
 }
 return rows.length?rows:[text]
}

// A private, movable camera, independent of player movement. Only an explicit
// visit changes the player's location or releases their seat.
export function readingView(api,s,ui,motion,goTo){
 let openId='',el,index=0,lines=[],prior,drag
 let proof,letter=false
 const own=()=>proof||s.stories.get(openId)
 const way=()=>!proof&&ui.pages?.position(openId)
 function close(next=''){
  if(!el)return
  const a=own(),w=motion.weather
  const visible=a&&!s.blocked(a.owner)
  const visit=visible&&next==='visit'
  const source=el
  if($('keepPic')?.open)dismissPicture()
  el=null;openId='';drag=null;lines=[];proof=null;letter=false
  if(source.open)source.close()
  source.remove()
  api.endReading()
  if(!visit){w.choose(prior.mode);w.chooseSky(prior.sky)}
  ui.status(w)
  if(visit){
   if(!goTo(a.pose)){w.choose(prior.mode);w.chooseSky(prior.sky);ui.status(w)}
  }else if(visible&&next==='reply'){
   const target=$('echoForm')?.elements.words||$('echoSend')?.querySelector('button')
   if(target){target.focus({preventScroll:true});target.scrollIntoView({block:'nearest'})}
  }
 }
 function show(a,trial=false,mail=false){
  if(!a?.text||s.blocked(a.owner)||el)return
  const w=motion.weather,m=a.pose.moment
  if(!api.beginReading(a.pose))return ui.notice('暂时不能展开现场视角，可以先去这里看看。')
  ui.hideCard()
  openId=a.id;index=0;letter=mail;proof=trial||mail?a:null
  prior={mode:w.mode,sky:w.skyMode}
  if(validMoment(m)){
   if(m.time>=0)w.choose(m.time)
   if(m.sky!=='live')w.chooseSky(m.sky)
  }
  ui.status(w)
  lines=passages(a.text)
  el=document.createElement('dialog')
  el.id='readScene';el.setAttribute('aria-label','在故事现场阅读')
  const name=momentName(m),framed=!!asLens(m?.lens),stop=way()
  if(framed)el.dataset.framed='yes'
  el.innerHTML='<div class="sceneSight" aria-hidden="true"></div>'+(a.pose.zone==='street'?streetCredit:'')+
   '<header><div><small>'+(stop?'第 '+(stop.i+1)+' 处　·　':'')+esc(a.pose.place)+(name?'　/　'+name:'')+'</small><h1>'+esc(a.title)+'</h1></div>'+
   '<button data-read="return" title="回到故事" aria-label="退出现场阅读">'+icon('x')+'</button></header>'+
   '<div class="sceneLook"><button data-read="reset">'+icon('view')+' 原视角</button><button data-read="quiet">'+(framed?'看原构图':'只看风景')+'</button>'+
   (trial||a.owner===s.id?'<button data-read="print" title="把这段文字和眼前的校园存成手记">'+icon('camera')+' 留一页</button>':'')+'</div>'+
   '<div class="sceneText"><div class="sceneBy"><span>'+esc(a.name)+'</span><span id="scenePage"></span></div>'+
   '<p id="sceneParagraph" aria-live="polite"></p><div class="sceneFoot">'+
   (mail?'<button data-read="return">回到信纸</button>':trial?'<button data-read="return">继续写</button>':'<button data-read="visit">'+icon('pin')+' 到这里</button>')+
   '<button data-read="prev" aria-label="上一段">'+icon('back')+'</button><button data-read="next"></button></div></div>'+
   '<button class="sceneReturn" data-read="quiet">继续读</button><div class="sceneHint">拖动画面环顾四周　·　退出仍在原处</div>'
  el.addEventListener('cancel',e=>{e.preventDefault();close()})
  el.onclick=e=>{
   const k=e.target.closest('[data-read]')?.dataset.read
   if(k)action(k)
  }
  const sight=el.querySelector('.sceneSight')
  sight.onpointerdown=e=>{
   if(drag||!e.isPrimary||e.button!==0)return
   drag=[e.pointerId,e.clientX,e.clientY]
   sight.setPointerCapture(e.pointerId)
  }
  sight.onpointermove=e=>{
   if(drag?.[0]!==e.pointerId)return
   const dx=e.clientX-drag[1],dy=e.clientY-drag[2]
   api.panReading(dx,dy);drag[1]=e.clientX;drag[2]=e.clientY
  }
  sight.onpointerup=sight.onpointercancel=sight.onlostpointercapture=e=>{if(drag?.[0]===e.pointerId)drag=null}
  document.body.append(el);el.showModal()
  render()
 }
 function render(){
  $('sceneParagraph').textContent=lines[index]
  $('sceneParagraph').scrollTop=0
  $('scenePage').textContent=(index+1)+' / '+lines.length
  const prev=el.querySelector('[data-read=prev]'),next=el.querySelector('[data-read=next]')
  const route=way()
  prev.disabled=index===0&&!route?.previous
  prev.hidden=lines.length===1&&!route?.previous
  prev.setAttribute('aria-label',index?'上一段':'上一篇')
  next.textContent=index<lines.length-1?'下一段　›':route?.next?'下一处　›':own()?.visibility==='public'?'我也记得':proof&&!letter?'结束预览':'读完了'
 }
 async function print(){
  const story=own(),view=el,button=view?.querySelector('[data-read=print]')
  if(!button||button.disabled||!story||story.owner!==s.id||s.blocked(story.owner))return
  const pageIndex=index
  const current=()=>view===el&&index===pageIndex&&own()?.owner===s.id
  button.disabled=true;button.textContent='取景中…'
  try{
   await new Promise(requestAnimationFrame)
   if(!current())return
   await showNote({frame:api.readingFrame(),story,lines,index,day:api.day(),weather:motion.weather.data},current)
  }catch{
   if(current()){
    const hint=el.querySelector('.sceneHint')
    hint.style.animation='none'
    hint.textContent='这次取景未完成，回到编辑页后仍能查看原文。'
   }
  }finally{
   button.disabled=false;button.innerHTML=icon('camera')+' 留一页'
  }
 }
 async function postcard(story){
  if(!story||story.owner!==s.id||story.visibility!=='public'||!story.text||el)return
  // Match the shared viewpoint even if the writer has walked away. The
  // public URL contains only the existing story id, never the text or pose.
  show(story)
  const session=el
  if(!session)return
  const fresh=()=>el===session&&own()?.visibility==='public'&&own().owner===s.id
  try{
   for(let i=0;i<2;i++)await new Promise(requestAnimationFrame)
   if(!fresh())return
   api.panReading(0,0,true)
   const image=api.readingFrame(true)
   if(story.pose.zone==='street')streetLine(image)
   const blob=await filmCard(image,story.title,story.pose,story.at,story.id)
   if(!fresh())return
   deliverPicture(blob,'重返善高_故事明信片.png',()=>{},{title:'故事明信片',preview:true,
    tip:location.hostname==='localhost'||location.hostname==='127.0.0.1'?'仅本机可扫码访问，邀请同学请用公网地址。':'扫码可读这篇公开故事，图片仅在本机生成。'})
  }catch{
   if(fresh()){close();ui.notice('这次制卡未完成，仍可以使用普通邀请卡。')}
  }
 }
 function action(k){
  if(k==='print')return print()
  if(k==='return')return close()
  if(k==='visit')return close('visit')
  if(k==='reset')return api.panReading(0,0,true)
  if(k==='quiet'){
   el.classList.toggle('landscape')
   if(el.dataset.framed)api.matte(el.classList.contains('landscape')?el.querySelector('.sceneSight'):null)
   el.querySelector(el.classList.contains('landscape')?'.sceneReturn':'[data-read=next]').focus({preventScroll:true})
   return
  }
  const route=way()
  if(k==='prev'&&!index&&route?.previous)return ui.pages.go(route.previous,true)
  if(k==='next'&&index===lines.length-1&&route?.next)return ui.pages.go(route.next,true)
  if(k==='next'&&index===lines.length-1)return close(own()?.visibility==='public'?'reply':'')
  if(k==='next'){index++;render()}
  else if(k==='prev'&&index){index--;render()}
 }
 function key(e){
  if(!el)return false
  e.stopImmediatePropagation()
  if(e.code==='Tab'||e.ctrlKey||e.metaKey||e.altKey)return true
  const quiet=el.classList.contains('landscape')
  const k=e.code==='Escape'?'return':e.code==='KeyH'?'quiet':quiet?'':({ArrowLeft:'prev',ArrowRight:'next',Space:'next'})[e.code]
  if(k){e.preventDefault();if(!e.repeat)action(k)}
  return true
 }
 function event(m){
  if(!el)return
  if(!proof&&(m.t==='delete'||m.t==='account')&&own())render()
  // A local preview and its camera are independent of the live connection.
  // An ephemeral guest gets a new id on resume. Never carry a server story
  // into a different session, even if that story used to be readable here.
  if(letter&&(m.t==='offline'||m.t==='welcome')){close();return}
  if(proof&&m.t==='offline')return
  if(proof&&m.t==='welcome'&&m.reconnect){proof.owner=s.id;return}
  if(m.t==='welcome'||m.t==='offline'||m.t==='ended'||!own()||s.blocked(own().owner))close()
 }
 return {show,close,key,event,postcard,borrowed:()=>letter,current:()=>openId}
}
