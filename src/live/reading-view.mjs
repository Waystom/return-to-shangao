import {dismissPicture} from './keep.mjs'
import {showNote} from './note.mjs'
import {act,esc,icon} from './icons.mjs'
import {momentName,periods,skies,validMoment} from '../../shared/moment.mjs'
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
 return '<div class="sceneLink">'+act('readHere',icon('view')+' 在现场读'+(name?'　'+name:''),'major',a.id)+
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
 let proof
 const own=()=>proof||s.stories.get(openId)
 function close(next=''){
  if(!el)return
  const a=own(),w=motion.weather
  const visible=a&&!s.blocked(a.owner)
  const visit=visible&&next==='visit'
  const source=el
  if($('keepPic')?.open)dismissPicture()
  el=null;openId='';drag=null;lines=[];proof=null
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
 function show(a,trial=false){
  if(!a?.text||s.blocked(a.owner)||el)return
  const w=motion.weather,m=a.pose.moment
  if(!api.beginReading(a.pose))return ui.notice('暂时不能展开现场视角，可以先去这里看看。')
  ui.hideCard()
  openId=a.id;index=0;proof=trial?a:null
  prior={mode:w.mode,sky:w.skyMode}
  if(validMoment(m)){
   if(m.time>=0)w.choose(m.time)
   if(m.sky!=='live')w.chooseSky(m.sky)
  }
  ui.status(w)
  lines=passages(a.text)
  el=document.createElement('dialog')
  el.id='readScene';el.setAttribute('aria-label','在故事现场阅读')
  const name=momentName(m)
  el.innerHTML='<div class="sceneSight" aria-hidden="true"></div>'+
   '<header><div><small>'+esc(a.pose.place)+(name?'　/　'+name:'')+'</small><h1>'+esc(a.title)+'</h1></div>'+
   '<button data-read="return" title="回到故事" aria-label="退出现场阅读">'+icon('x')+'</button></header>'+
   '<div class="sceneLook"><button data-read="reset">'+icon('view')+' 原视角</button><button data-read="quiet">只看风景</button>'+
   (trial||a.owner===s.id?'<button data-read="print" title="把这段文字和眼前的校园存成手记">'+icon('camera')+' 留一页</button>':'')+'</div>'+
   '<div class="sceneText"><div class="sceneBy"><span>'+esc(a.name)+'</span><span id="scenePage"></span></div>'+
   '<p id="sceneParagraph" aria-live="polite"></p><div class="sceneFoot">'+
   (trial?'<button data-read="return">继续写</button>':'<button data-read="visit">'+icon('pin')+' 到这里</button>')+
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
  prev.disabled=index===0;prev.hidden=lines.length===1
  next.textContent=index<lines.length-1?'下一段　›':own()?.visibility==='public'?'我也记得':proof?'结束预览':'读完了'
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
 function action(k){
  if(k==='print')return print()
  if(k==='return')return close()
  if(k==='visit')return close('visit')
  if(k==='reset')return api.panReading(0,0,true)
  if(k==='quiet'){
   el.classList.toggle('landscape')
   el.querySelector(el.classList.contains('landscape')?'.sceneReturn':'[data-read=next]').focus({preventScroll:true})
   return
  }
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
  // A local preview and its camera are independent of the live connection.
  // An ephemeral guest gets a new id on resume. Never carry a server story
  // into a different session, even if that story used to be readable here.
  if(proof&&m.t==='offline')return
  if(proof&&m.t==='welcome'&&m.reconnect){proof.owner=s.id;return}
  if(m.t==='welcome'||m.t==='offline'||m.t==='ended'||!own()||s.blocked(own().owner))close()
 }
 return {show,close,key,event,current:()=>openId}
}
