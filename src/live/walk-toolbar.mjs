import {icon} from './icons.mjs'
const $=id=>document.getElementById(id)
const template=(id,svg,label,short=false)=>'<button type="button" id="'+id+'" aria-label="'+label+'" title="'+label+'">'+
 icon(svg)+(short?'':'<span>'+label+'</span>')+'</button>'
export function walkToolbar(api,s,ui,motion,menu){
 const holder=$('ui'),nav=holder.querySelector('nav')
 nav.setAttribute('aria-label','探索校园')
 nav.id='walkingBar'
 nav.insertAdjacentHTML('beforeend',template('recessNow','sun','课间')+template('moreWalk','more','更多',true))
 const panel=document.createElement('div')
 panel.id='walkingTools';panel.className='glass';panel.hidden=true
 panel.setAttribute('aria-label','漫游工具');panel.setAttribute('role','group')
 holder.appendChild(panel)
 const more=$('moreWalk')
 more.setAttribute('aria-expanded','false');more.setAttribute('aria-controls',panel.id)
 for(const [id,key] of [['aerial','overlook'],['walk','walk'],['exteriorWalk','road'],['districtOpen','district'],
  ['photos','camera'],['help','info'],['full','full']]){
  const o=$(id)
  if(!o.querySelector('svg'))o.insertAdjacentHTML('afterbegin',icon(key))
 }
 for(const id of ['aerial','time','walk','exteriorWalk','districtOpen','photos','help','full'])panel.appendChild($(id))
 panel.insertAdjacentHTML('afterbegin',template('walkFilm','camera','随手拍')+template('walkRoll','roll','本机胶卷')+template('walkCycle','bike','放学骑行'))
 $('walkCycle').onclick=()=>ui.ride()
 $('walkFilm').onclick=()=>ui.film.open()
 $('walkRoll').onclick=()=>ui.film.open(true)
 panel.insertAdjacentHTML('beforeend',template('walkAudio','silent','环境音')+template('quietView','view','收起界面'))
 holder.insertAdjacentHTML('beforeend',template('restoreUI','layout','恢复界面'))
 const sound=$('walkAudio'),resume=$('restoreUI')
 let quiet=false
 function setQuiet(on){
  quiet=on;holder.classList.toggle('quietUI',quiet);api.invalidate()
 }
 function canFull(){return !!(document.fullscreenEnabled||document.webkitFullscreenEnabled)}
 function speak(){
  sound.innerHTML=icon(motion.sound?'sound':'silent')+'<span>环境音'+(motion.sound?'开':'关')+'</span>'
  sound.setAttribute('aria-pressed',String(motion.sound))
 }
 function toggle(on){
  if(on===!panel.hidden)return
  panel.hidden=!on;more.setAttribute('aria-expanded',String(on))
  if(!on)return
  api.stop()
  speak()
  const outside=$('exteriorWalk')
  if(!outside.querySelector('svg'))outside.insertAdjacentHTML('afterbegin',icon('road'))
  $('full').hidden=!canFull()
  $('walkingTools').scrollTop=0
 }
 function hide(){toggle(false)}
 more.onclick=()=>toggle(panel.hidden)
 $('recessNow').onclick=()=>{
  hide();api.stop();menu.show()
 }
 resume.onclick=()=>setQuiet(false)
 $('quietView').onclick=()=>setQuiet(true)
 sound.onclick=e=>{
  e.stopPropagation()
  const on=!motion.sound
  motion.audio(on);speak()
  if(on&&!motion.sound)ui.notice('当前浏览器未能播放声音')
 }
 panel.addEventListener('click',e=>{if(e.target.closest('button'))hide()})
 window.addEventListener('pointerdown',e=>{
  if(!panel.hidden&&!more.contains(e.target)&&!panel.contains(e.target))hide()
 },true)
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return
  if(quiet&&!/^(Key[WASD]|Arrow(Up|Down|Left|Right)|Shift(Left|Right))$/.test(e.code)){
   setQuiet(false)
   if(e.code==='Escape'||e.code==='KeyH'){e.preventDefault();e.stopImmediatePropagation();return}
  }
  if(panel.hidden)return
  if(e.code==='Escape'){
   hide();e.preventDefault();e.stopImmediatePropagation();more.focus()
   return
  }
  if(!['Tab','Enter','Space'].includes(e.code))hide()
 },true)
 function update(w){
  if(!s.active||!motion.loaded||!api.opened())return
  const q=motion.getPose(),campus=q.zone==='campus'
  const court=campus&&(q.x< -44&&q.x> -107&&q.y>123&&q.y<167||q.x>24&&q.x<82&&q.y>230)
  const classroom=campus&&!!ui.life.here()
  const wrap=$('bbQuick')
  wrap.classList.toggle('atCourt',court)
  wrap.classList.toggle('inRoom',classroom)
  const label=$('classQuick').textContent
  const shortcut=wrap.querySelector('.classQuick')
  if(label&&shortcut.title!==label)shortcut.title=label
  $('courtQuick').title='课间投篮'
  if((ui.on()||api.busy()||ui.hunt.inGame||ui.court.playing||!$('trailStatus').hidden||!s.ready)&&quiet)setQuiet(false)
  if(w)$('weatherLine').dataset.time=w.clock()
 }
 return {update,reset(){hide();setQuiet(false)},get quiet(){return quiet}}
}
