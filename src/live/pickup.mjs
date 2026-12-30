import {pickupGames,gameOption} from '../../shared/pickup-games.mjs'
import {icon} from './icons.mjs'

const $=id=>document.getElementById(id)
const total=a=>a.reduce((n,o)=>n+o.count,0)
const art=v=>'assets/break/'+v.art+'.webp'
const linked=()=>location.hash==='#play=open'
const region=(v,present)=>'<article data-pickup-row="'+v.id+'">'+
 '<img width="88" height="68" alt="" src="'+art(v)+'"><div><small>'+v.place+'</small><b>'+v.name+'</b>'+
 '<span>'+(present?present.largest+' / '+v.max+' 人 · '+present.count+' 局在等':(v.max===2?'双人':'2–'+v.max+' 人')+' · '+(v.sport==='race'?(v.mode===400?'接棒':'竞速'):v.team||v.sport==='fly'?'合作':v.sport==='bird'?'挥拍':'接力找人'))+'</span></div>'+
 '<button type="button" '+(present?'data-public-join':'data-public-new')+'="'+v.id+'" aria-label="'+(present?'加入':'公开发起')+v.place+'的'+v.name+'">'+
 (present?'加入':'发起')+icon('forward')+'</button></article>'

// Those waiting opt in to a public pick-up game. Keep public counts and
// game actions separate. No auto-hosting when a joining visitor is too late.
export function pickupBoard(popup,session,tab,open,close,play){
 let timer,request=0,online=null,sets=[],last='',owner='',pending=null,busy=false,oldCount=-1
 const teaser=$('lobbyLead')
 function allowed(){
  return !document.hidden&&(popup.open||!$('cover').hidden&&!$('arrival').offsetWidth)
 }
 const here=()=>tab()==='live'&&popup.open
 function signal(){
  const n=online?total(sets):0
  let el=popup.querySelector('[data-picks=live]')
  if(el){
   el.textContent=n?'拼局 '+n:'公开局'
   el.classList.toggle('withGames',n>0)
  }
  if(online)$('occupants').textContent=online.online+' / '+(online.capacity||64)+' 在线'
  if(oldCount!==n){
   oldCount=n
   teaser.hidden=!n
   if(n)teaser.textContent=n+' 局等人'
  }
 }
 function clearSelection(){
  pending=null
  const old=$('offerPublic')
  if(old)old.hidden=true
  if($('pickupRows'))$('pickupRows').hidden=false
 }
 function confirmHost(v){
  pending=v
  const msg=$('offerPublic')
  msg.innerHTML='<img src="'+art(v)+'" alt=""><h3>'+v.name+'</h3><b>'+v.place+'</b><p>'+v.detail+'</p>'+
   '<p class="publicNote">进校后，若已有同学在这里等人，会直接加入。否则发起公开局，任何人都能看到场地和人数，加入后可见游戏昵称。可在等候室取消公开。</p>'+
   '<div><button data-public-back>再看看</button><button data-public-yes="'+v.id+'">加入或公开等人</button></div>'
  $('pickupRows').hidden=true;msg.hidden=false
  $('pickupBoard').scrollTop=0
  msg.querySelector('[data-public-back]').focus({preventScroll:true})
 }
 function content(force=false){
  const box=$('pickupRows')
  if(!box||tab()!=='live')return
  const state=JSON.stringify([!!online,sets])
  if(!force&&last===state)return
  last=state
  const group=$('pickupBoard'),focus=document.activeElement
  const button=box.contains(focus)?focus.dataset.publicNew||focus.dataset.publicJoin:null
  const scroll=group.scrollTop
  const queue=pickupGames.filter(v=>sets.some(row=>row.id===v.id)),rest=pickupGames.filter(v=>!queue.includes(v))
  const h=!online?'正在查看公开局':queue.length?'同学正在等人':'还没有公开局'
  const p='只有主动公开的局会在这里出现。'
  box.innerHTML='<div class="pickupIntro"><div><h3>'+h+'</h3><p>'+(!online?'连接后点加入，或稍后再来。':queue.length?'进校后优先加入同场地人数较多的一局。':p)+'</p></div><button type="button" data-public-refresh>刷新</button></div>'+
   (queue.length?'<div class="pickupGrid publicQueue">'+queue.map(v=>region(v,sets.find(row=>row.id===v.id))).join('')+'</div>':'')+
   (rest.length?'<h4>发起公开局</h4><div class="pickupGrid">'+rest.map(v=>region(v,null)).join('')+'</div>':'')
  if(!force){
   group.scrollTop=scroll
   if(button)box.querySelector('[data-pickup-row="'+button+'"] button')?.focus({preventScroll:true})
  }else group.scrollTop=0
 }
 function receive(data){
  if(!Array.isArray(data.games))return
  online={online:data.online,capacity:data.capacity||online?.capacity}
  sets=data.games.filter(q=>gameOption(q.id)&&Number.isInteger(q.count)&&q.count>0)
  signal();content()
 }
 function reset(){
  sets=[];online=null;signal();content()
 }
 const current=()=>session.active?session.id:''
 async function refresh(){
  clearTimeout(timer)
  timer=setTimeout(refresh,here()?4600:popup.open?9800:18500)
  if(!allowed())return
  if(owner!==current()){request++;owner=current();reset()}
  if(session.active){
   if(!session.ready||!popup.open)return
   session.send({t:'play'})
   return
  }
  if(busy)return
  const req=++request
  const controller=new AbortController()
  const limit=setTimeout(()=>controller.abort(),7400)
  try{
   busy=true
   const r=await fetch('/play',{signal:controller.signal,cache:'no-store'})
   const q=await r.json()
   if(req===request&&!session.active&&q.ok)receive(q)
  }catch{
   if(req===request&&!session.active){reset();$('occupants').textContent='服务器未连接'}
  }finally{clearTimeout(limit);busy=false}
 }
 function event(m){
  if(m.t==='play'){if(session.active&&popup.open)receive(m);return true}
  if(m.t==='offline'||m.t==='ended'||m.t==='welcome'){request++;reset();owner=current()}
  if(m.t==='error'&&m.request==='play')return true
  return false
 }
 function display(){
  const visible=tab()==='live'
  popup.dataset.tab=tab()
  const copy=popup.querySelector('[data-copy-choice=all]')
  if(copy)copy.textContent=visible?'复制公开局':'复制活动单'
  popup.querySelector('.recessList').hidden=visible
  $('pickupBoard').hidden=!visible
  clearSelection()
  signal();content(true)
  if(here())refresh()
 }
 function visibility(){
  if(document.hidden){clearTimeout(timer);return}
  refresh()
 }
 document.addEventListener('visibilitychange',visibility)
 teaser.onclick=()=>open('live')
 popup.addEventListener('click',e=>{
  const b=e.target.closest('#pickupBoard button')
  if(!b||!here()||b.disabled)return
  const d=b.dataset
  if(d.publicRefresh!==undefined){b.disabled=true;refresh();setTimeout(()=>{b.disabled=false},1360);return}
  if(d.publicBack!==undefined){clearSelection();return}
  if(d.publicNew)return confirmHost(gameOption(d.publicNew))
  const v=gameOption(d.publicJoin||d.publicYes)
  if(!v||d.publicYes&&v!==pending)return
  if(d.publicJoin&&!sets.some(o=>o.id===d.publicJoin)){refresh();return}
  close();play(v,!!d.publicYes)
 })
 queueMicrotask(refresh)
 return {event,display,refresh,linked,get deciding(){return !!pending},clearSelection}
}
