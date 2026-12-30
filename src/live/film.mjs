import {sameView} from './same-view.mjs'
import {reference,referencePicker,slider} from './old-photo.mjs'
import {frameLink} from '../../shared/camera-place.mjs'
import {icon,esc} from './icons.mjs'
import {asLens,periods,skies,filmSizes,momentName,validMoment} from '../../shared/moment.mjs'
import {deliverPicture,dismissPicture} from './keep.mjs'
import {rainAmount} from './weather.mjs'
import {pointLens,fovFor,formats,angle,lensCaption,matchFooting,streetCredit} from './framing.mjs'
import {filmCard,negatives,dateLabel} from './film-print.mjs'
import {listFilm,openFilm,saveFilm,removeFilm,rollOwner,rollLimit,nextFrame} from './film-store.mjs'

const $=id=>document.getElementById(id)
const button=(k,t,a='',attr='')=>'<button type="button" data-film="'+k+'" '+(a?'aria-label="'+a+'" title="'+a+'" ':'')+attr+'>'+t+'</button>'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const options=(k,choices)=>choices.map(([id,label])=>button(k,esc(label),'','data-value="'+id+'"')).join('')
const subhead=(label,name)=>'<div class="filmMark"><strong>'+esc(label)+'</strong><span>'+esc(name)+'</span></div>'
const fallback='这个浏览器无法使用本机胶卷，仍可以下载照片。'
const groups=skies.slice(1)
const backdrop=zone=>zone==='street'?streetCredit:''
export const skyFor=w=>{
 const c=w?.code??0
 if(c>=71&&c<=77||c===85||c===86)return 'snow'
 if(c>=51)return rainAmount(c)>.75?'pour':'rain'
 return c>=45?'mist':'clear'
}
const left=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

// Separate private landscape camera. Borrow the journal render pass: parked
// avatars, no shared chalk/markers, no position updates from the viewfinder.
// The only permanent writes here are explicit local IndexedDB transactions.
export function campusFilm(api,s,ui,motion,compose,visit){
 let el,lens,subject,before,home,variant,owner,phase,shot,observer,step=0
 let remote=false,returnPrint=null
 let timer,working=false,grid=true,tools=false,prints=[],thumbs=[],previewUrl=''
 const fingers=new Map(),plate=reference()
 const weather=()=>motion.weather
 const active=()=>el?.open&&owner===rollOwner(s)
 const moment=()=>({time:weather().mode,sky:weather().skyMode,lens:asLens(lens)})
 function say(message,ms=3600){
  const bar=$('filmStatus');clearTimeout(timer)
  if(!bar)return
  bar.textContent=message;bar.hidden=!message
  timer=setTimeout(()=>{bar.hidden=true},ms)
 }
 function clearViews(){
  fingers.clear()
  observer?.disconnect();observer=null
  for(const u of thumbs)URL.revokeObjectURL(u)
  thumbs=[]
  if(previewUrl)URL.revokeObjectURL(previewUrl)
  previewUrl=''
  clearTimeout(timer)
 }
 function close(){
  if(!el)return
  const root=el
  step++;working=false
  if($('keepPic')?.open)dismissPicture()
  returnPrint?.();returnPrint=null
  plate.clear()
  el=null;clearViews();prints=[];shot=null;subject=null
  root.close();root.remove()
  api.endReading()
  const w=weather()
  w.choose(before.mode);w.chooseSky(before.sky);ui.status(w)
  api.invalidate()
 }
 function page(id,content){
  clearViews()
  step++;phase=id;working=false
  el.dataset.sheet=id
  el.innerHTML=content+'<p id="filmStatus" hidden role="status"></p>'
  el.scrollTop=0
  el.querySelector('button')?.focus({preventScroll:true})
 }
 function arrive(){
  const p=frameLink(location.hash)
  if(!p||!motion.loaded||!api.opened()||api.busy())return false
  p.place=api.cameraName(p)
  history.replaceState(null,'',location.pathname+location.search)
  $('lesson').hidden=true
  open(false,p.moment,p)
  if(!active())return false
  say('同学分享的机位 · 你的站位没变')
  return true
 }
 function open(album=false,draft=null,target=null){
  if(el||!api.opened()||!s.active||!motion.loaded||api.reading()||api.busy()||ui.court.playing||
     ui.hunt.inGame||api.photographing()||ui.signs.active)return ui.notice('结束当前活动后就可以拍照。')
  const p=target||motion.getPose()
  if(p.action==='jump')return ui.notice('先站稳，再取景。')
  const w=weather()
  subject={...p};remote=!!target
  const preset=asLens(draft?.lens)
  home=(target||draft?.viewfinder)&&preset?{...preset}:pointLens(p,innerWidth<innerHeight?1:0)
  lens=preset||{...home}
  before={mode:w.mode,sky:w.skyMode}
  owner=rollOwner(s)
  if(!api.beginReading({...p,moment:{lens,seated:p.action==='sit'}}))return ui.notice('暂时不能打开相机，试着换个地方。')
  api.stop()
  w.choose(validMoment(draft)&&draft.time>=0?draft.time:api.day())
  w.chooseSky(draft?.sky&&draft.sky!=='live'?draft.sky:w.skyMode==='live'?skyFor(w.data):w.skyMode)
  variant={...moment()}
  tools=false
  el=document.createElement('dialog');el.id='sgFilm'
  el.setAttribute('aria-label','善高随手拍')
  el.oncancel=e=>{e.preventDefault();back()}
  el.onclick=e=>{
   const b=e.target.closest('[data-film]')
   if(b&&!b.disabled)action(b.dataset.film,b.dataset.value,b)
  }
  document.body.appendChild(el);el.showModal()
  finder()
  if(album)roll()
 }
 function update(){
  if(!active()||phase!=='take')return
  const w=weather(),slot=$('filmHole')
  api.setReadingLens(lens,slot)
  el.dataset.tools=tools?'on':'off'
  el.dataset.grid=grid?'on':'off'
  const [width,height]=filmSizes[lens.frame]
  $('filmInfo').textContent=width+' × '+height
  const activeIn=(k,value)=>{
   for(const b of el.querySelectorAll('[data-film='+k+']'))b.setAttribute('aria-pressed',String(String(value)===b.dataset.value))
  }
  const tool=el.querySelector('[data-film=settings]')
  tool.setAttribute('aria-expanded',String(tools))
  tool.querySelector('span').textContent=periods[w.mode+1]+' · '+(groups.find(([k])=>k===w.skyMode)?.[1]||'晴天')
  el.querySelector('[data-film=grid]').setAttribute('aria-pressed',String(grid))
  el.querySelector('[data-film=format]').textContent=formats[lens.frame]
  $('filmFocal').textContent=(lens.zoom/100).toFixed(lens.zoom%10===0?1:2)+'×'
  activeIn('zoom',lens.zoom);activeIn('day',w.mode);activeIn('sky',w.skyMode)
 }
 function zoom(n){
  const z=clamp(Math.round(n/5)*5,70,300)
  if(lens.zoom!==z){lens.zoom=z;update()}
 }
 function rotate(dx,dy){
  const box=el.querySelector('.filmFace').getBoundingClientRect()
  const scale=2*Math.tan(fovFor(lens)*Math.PI/360)/Math.max(60,box.height)
  lens.yaw=angle(lens.yaw-dx*scale)
  lens.pitch=clamp(lens.pitch+dy*scale,-1.46,1.46)
  api.setReadingLens(lens,$('filmHole'))
 }
 function finder(){
  shot=null
  page('take','<header>'+button('close',icon('x'),'收起相机')+
   subhead(remote?'同一机位':'随手拍',subject.place)+'<div class="filmOptions">'+referencePicker+button('reset',icon('back'),'还原取景')+
   button('grid',icon('grid'),'三分线')+button('format',formats[lens.frame],'切换画幅')+'</div></header>'+
   '<div id="filmHole"><div class="filmFace"><div class="oldLayer" aria-hidden="true"></div><div class="filmLines"></div><b></b><small id="filmInfo"></small>'+backdrop(subject.zone)+'</div></div>'+
   '<div class="filmBottom">'+slider+'<div class="filmZoom">'+options('zoom',[[70,'0.7'],[100,'1'],[150,'1.5'],[200,'2'],[300,'3']])+
   '<span id="filmFocal"></span></div><div class="filmRelease">'+button('settings',icon('sun')+'<span></span>','选择光照和天气')+
   button('shutter','<b></b>','拍照，空格')+(remote?button('step',icon('pin')+'走到这里'):button('album',icon('roll')+'本机胶卷'))+'</div>'+
   '<small class="filmTip">只拍风景　·　拖动画面，双指或滚轮变焦</small><small class="oldTip">旧照仅供对位　·　快门只拍游戏画面</small></div>'+
   '<aside class="filmLight"><div>'+options('day',periods.slice(1).map((n,i)=>[i,n]))+'</div><div>'+options('sky',groups)+'</div></aside>')
  const slot=$('filmHole'),session=step
  plate.mount(el,()=>active()&&step===session,say,i=>{lens.frame=i;update()})
  slot.onpointerdown=e=>{
   if(working||e.button!==0||e.target.closest('a'))return
   if(tools){tools=false;update();return}
   if(fingers.size>=2)return
   fingers.set(e.pointerId,[e.clientX,e.clientY])
   slot.setPointerCapture(e.pointerId)
   if(fingers.size===2){
    slot.initial=left(...fingers.values())
    slot.zoom=lens.zoom
   }
  }
  slot.onpointermove=e=>{
   const prior=fingers.get(e.pointerId)
   if(!prior||working)return
   fingers.set(e.pointerId,[e.clientX,e.clientY])
   if(fingers.size===1)rotate(e.clientX-prior[0],e.clientY-prior[1])
   else if(slot.initial>4)zoom(slot.zoom*left(...fingers.values())/slot.initial)
  }
  slot.onpointerup=slot.onpointercancel=slot.onlostpointercapture=e=>fingers.delete(e.pointerId)
  slot.onwheel=e=>{e.preventDefault();if(!working)zoom(lens.zoom*Math.exp(clamp(-e.deltaY*(e.deltaMode?.043:.00174),-.34,.34)))}
  update()
  if(typeof ResizeObserver==='function'){
   observer=new ResizeObserver(()=>{if(active()&&phase==='take')api.resize()})
   observer.observe(slot)
  }
 }
 async function take(){
  if(working||!active()||phase!=='take')return
  working=true;fingers.clear();tools=false;update()
  const here=step,pose={...subject,moment:{...moment(),seated:subject.action==='sit'}}
  el.dataset.exposing='yes'
  try{
   await new Promise(requestAnimationFrame)
   if(!active()||here!==step)return
   const date=Date.now(),frame=api.readingFrame(true)
   const pixels=await negatives(frame,pose)
   if(!active()||here!==step)return
   preview({...pixels,pose,aligned:!!plate.image,id:nextFrame(),date,saved:false})
  }catch(error){if(__LOCAL_TEST__)console.warn('exposure failed',String(error));if(here===step)say('这次取景没完成，试试降低画质或重拍。')}
  finally{if(el)delete el.dataset.exposing;if(here===step)working=false}
 }

 function preview(photo){
  shot=photo;prints=[]
  const {pose,date,saved}=photo
  const write=matchFooting(motion.getPose(),pose)
  const size=filmSizes[pose.moment.lens.frame]
  page('print','<header>'+button('back',icon('back'),saved?'回到胶卷':'重拍')+subhead(pose.place,dateLabel(date)+'　/　'+momentName(pose.moment))+
   button('same',icon('compare')+(photo.aligned?'对照卡':'机位卡'))+button('close',icon('x'),'收起相机')+'</header>'+
   '<figure><img id="filmPrint" alt="'+esc(pose.place)+'的取景" width="'+size[0]+'" height="'+size[1]+'"></figure>'+
   '<footer><div class="filmCap"><span>'+lensCaption(pose.moment.lens)+'</span>'+
   (saved?button('remove','删除'):button('save',icon('roll')+' 存入胶卷'))+button('download',icon('download')+' 存原图')+'</div>'+
   '<div class="filmWord"><input id="filmWish" aria-label="明信片寄语" maxlength="32" placeholder="明信片上想写的话（选填）" autocomplete="off">'+button('make','制明信片')+'</div>'+
   '<div class="filmWrite">'+(saved?button('back','回胶卷'):button('take','再拍一张'))+
    (write?button('write',icon('edit')+' 在这里写故事'):button('visit',icon('pin')+' 去这里取景'))+'</div>'+
   '<small>'+(!saved&&s.guest?'访客共用这台设备的访客胶卷，勿在公用电脑留存。':saved?'照片仅存于此浏览器，清除网站数据会丢失。':'照片只存本机。故事可以保留视角，不上传图片。')+'</small></footer>')
  previewUrl=URL.createObjectURL(photo.blob)
  $('filmPrint').src=previewUrl
  $('filmPrint').onclick=()=>action('download')
 }
 async function roll(){
  shot=null;prints=[]
  page('album','<header>'+button('take',icon('camera'),'去取景')+
   subhead('本机胶卷',s.guest?'访客共用 · 仅此浏览器':'我的留影 · 仅此浏览器')+
   '<span id="rollCount">…</span>'+button('close',icon('x'),'关闭胶卷')+'</header>'+
   '<div class="rollGrid" aria-label="本机保存的照片">正在翻找照片…</div>'+
   '<footer>清除浏览器数据会丢失照片，可以先存原图。'+button('take','随手拍')+'</footer>')
  const here=step,grid=el.querySelector('.rollGrid')
  try{
   const rows=await listFilm(owner)
   if(!active()||here!==step)return
   prints=rows
   $('rollCount').textContent=rows.length+' / '+rollLimit
   grid.innerHTML=rows.map(({pose,thumb,date},i)=>{
    const url=URL.createObjectURL(thumb);thumbs.push(url)
    return button('frame','<img loading="lazy" src="'+url+'" alt=""><strong>'+esc(pose.place)+'</strong><span>'+dateLabel(date)+'</span>','','data-value="'+i+'"')
   }).join('')||'<div class="noFilm">'+icon('roll')+'<b>胶卷里还没有照片</b><p>拍下喜欢的地方，再点「存入胶卷」。</p></div>'
  }catch{if(here===step)grid.textContent=fallback}
 }
 async function frame(i){
  const here=step,entry=prints[i]
  if(!entry)return
  working=true
  try{
   const blob=await openFilm(owner,entry.id)
   if(!active()||here!==step)return
   if(!blob){await roll();say('照片已经在另一页删除。');return}
   preview({...entry,saved:true,blob})
  }catch{if(here===step)say(fallback)}
  finally{if(here===step)working=false}
 }
 async function keep(btn){
  const here=step
  working=true;btn.disabled=true
  try{
   const ok=await saveFilm(owner,shot)
   if(!active()||here!==step)return
   if(!ok)return say('胶卷已满。请先下载这张照片，再整理之前的留影。',6000)
   shot.saved=true
   btn.dataset.film='album';btn.innerHTML=icon('roll')+' 已存 · 查看'
   say('已保存到本机胶卷')
  }catch{if(here===step)say(fallback,5400)}
  finally{if(here===step){working=false;btn.disabled=false}}
 }
 async function remove(){
  if(!shot.saved||!confirm('从本机胶卷删除这张照片？不会删除已写下的故事。'))return
  const here=step
  working=true
  try{await removeFilm(owner,shot.id);if(active()&&here===step)await roll()}
  catch{if(here===step)say('删除未完成，照片可能仍在。')}
  finally{if(here===step)working=false}
 }
 async function souvenir(b){
  const here=step
  working=b.disabled=true
  try{
   await $('filmPrint').decode()
   if(here!==step)return
   const pic=await filmCard($('filmPrint'),$('filmWish').value,shot.pose,shot.date)
   if(!active()||here!==step)return
   deliverPicture(pic,'重返善高_随手拍明信片.png',()=>{},{preview:true,title:'善高明信片',tip:'寄语只印在这张明信片上。'})
  }catch{if(here===step)say('制卡未完成，可以先保存原图。')}
  finally{if(here===step)working=b.disabled=false}
 }
 function back(){
  if(phase==='take'&&tools){tools=false;update();return}
  if(phase==='album')return finder()
  if(phase==='print')return shot.saved?roll():finder()
  close()
 }
 function action(k,n,b){
  if(!active())return
  if(k==='close')return close()
  if(working)return
  if(k==='back')return back()
  if(k==='take')return finder()
  if(k==='album')return roll()
  if(k==='frame')return frame(+n)
  if(phase==='print'){
   if(k==='same'){
    returnPrint=sameView(shot,$('filmPrint'),shot.aligned?plate.image:null,()=>{returnPrint=null})
    if(!returnPrint)say('这个机位暂时无法分享。')
    return
   }
   if(k==='make')return souvenir(b)
   if(k==='remove')return remove()
   if(k==='save')return keep(b)
   if(k==='download'){
    deliverPicture(shot.blob,'重返善高_随手拍_'+dateLabel(shot.date)+'_'+new Date(shot.date).toISOString().slice(11,19).replaceAll(':','')+'.jpg',say,
     {title:'随手拍原图',tip:'照片只保存在本机。'})
   }
   if(k==='write'){
    if(!matchFooting(motion.getPose(),shot.pose)){
     say('站位已改变，请回到这里再取景。')
     b.textContent='去这里取景';b.dataset.film='visit'
     return
    }
    const p=shot
    close();compose(p)
   }
   if(k==='visit'){
    const {pose}=shot
    close()
    if(visit(pose))open(false,pose.moment)
   }
   return
  }
  if(phase!=='take')return
  if(plate.action(el,k))return
  if(k==='step'&&remote){
   const dest={...subject,yaw:lens.yaw,pitch:lens.pitch},view=moment()
   close()
   if(visit(dest))open(false,view)
   return
  }
  if(k==='shutter')return take()
  if(k==='format')lens.frame=(lens.frame+1)%formats.length
  if(k==='grid')grid=!grid
  if(k==='settings')tools=!tools
  if(k==='zoom')return zoom(+n)
  if(k==='day')weather().choose(+n)
  if(k==='sky')weather().chooseSky(n)
  if(k==='reset'){
   lens={...home}
   weather().choose(variant.time);weather().chooseSky(variant.sky)
  }
  update()
 }
 function key(e){
  if(!el)return false
  e.stopImmediatePropagation()
  if(returnPrint)return true
  if(e.isComposing||e.ctrlKey||e.metaKey||e.altKey)return true
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat)back();return true}
  if(phase!=='take'||e.target.closest('input,textarea,select'))return true
  const k=({Space:'shutter',KeyG:'grid',KeyR:'format',KeyT:'settings'})[e.code]
  if(k){e.preventDefault();if(!e.repeat)action(k)}
  if(working)return true
  if(e.code==='Equal'||e.code==='Minus'){e.preventDefault();zoom(lens.zoom+(e.code==='Equal'?10:-10))}
  const pair=({ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[1,0],ArrowRight:[-1,0]})[e.code]
  if(pair){e.preventDefault();rotate(pair[0]*16,pair[1]*16)}
  return true
 }
 function event(m){
  if(!el)return
  if(m.t==='ended'||m.t==='welcome'&&(!m.reconnect||owner!==rollOwner(s)))close()
 }
 return {open,close,key,event,arrive,opened:()=>!!el}
}
