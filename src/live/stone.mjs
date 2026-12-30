import {headerHTML,rightHTML,boardHTML,heroHTML,shareHTML} from './stone-panel.mjs'
import {act,esc} from './icons.mjs'
import {diagram,record,conclusion} from './stone-print.mjs'
import {exercises,attempt} from './stone-study.mjs'
import {deliverPicture} from './keep.mjs'
import {store} from './session.mjs'
import {stoneArt} from './stone-art.mjs'
import {casting} from './student-stone.mjs'
import {atTable,chairs,foot,stoneEntry,mark,turn,coord,stones,outcome,legal,intersection} from '../../shared/stone.mjs'

const now=()=>performance.now()
const $=id=>document.getElementById(id)
const reset=()=>({round:null,mine:-1,spots:[null,null,null,null]})
const number=i=>i===0||i===2

// Only our own diagrams, with no names. A saved local practice game may be
// truncated at the first win. No locally restored input goes to the server.
function valid(moves){
 if(!Array.isArray(moves)||moves.length>225||!moves.every(legal)||new Set(moves).size!==moves.length)return []
 const view=[]
 for(const n of moves){view.push(n);if(outcome(view))break}
 return view
}
function restore(){
 const r=store.get('bridgeLast')
 const moves=valid(r?.moves)
 if(!moves.length)return null
 const end=outcome(moves)
 if(end)return {moves,end}
 if(![0,1].includes(r.end?.winner)||!['lost','clock','rise','resign'].includes(r.end?.reason))return null
 return {moves,end:{winner:r.end.winner,reason:r.end.reason,line:[]}}
}

export function stoneUI(api,s,ui,motion,origin,card){
 const art=stoneArt(),players=s.stoneAt=new Map(),quiet=matchMedia('(prefers-reduced-motion:reduce)')
 let state=reset(),watching=false,stamp=0,askAt=0,waiting=false,auto=false
 const present=()=>motion.seat?.kind==='stone'?motion.seat:null
 const current=()=>ui.on()==='stones'
 const link=()=>origin()+'/#stone=1'
 const send=(op,data)=>s.send({t:'stone',op,...data})
 const color=()=>state.round&&number(present()?.i)?(state.round.black===present().i?0:1):-1
 const playing=()=>color()!==-1&&!state.round.end
 const invite=()=>new URLSearchParams(location.hash.slice(1)).get('stone')==='1'
 function arrive(){
  if(!invite()||!motion.loaded||!s.ready)return false
  history.replaceState(null,'',location.pathname+location.search)
  open()
  return true
 }
 function nearby(p,list,chair){
  if(!atTable(p)||chair&&chair.kind!=='stone')return
  const colorName=playing()?turn(state.round.moves)===color()?'轮到你了':'等对方落子':''
  const tail=chair?(colorName||chair.label):state.round?'观棋':'坐一坐'
  list.push({t:'stone',id:chair?.id||'stone',label:'桥边五子棋 · '+tail,d:0,score:chair?-12:1.4})
 }
 function fromStory(p){return foot(p)?.exit}
 function place(){
  if(!atTable(motion.getPose())&&!ui.goTo(stoneEntry))return false
  if(!watching&&s.ready){motion.sendLocation(true);send('watch')}
  return true
 }
 function clear(){
  watching=false;players.clear();state=reset();art.apply(false);waiting=auto=false;launched=null
  if(mode==='table'){resetReview();redraw()}
 }
 function event(m){
  if(['welcome','offline','ended'].includes(m.t)){clear();return}
  if(m.t==='error'&&m.request==='stone'){waiting=false;redraw();return false}
  if(m.t!=='stone')return
  if(m.op==='out'){clear();return true}
  const prev=state.round,r=m.round
  const fresh=r&&prev?.id===r.id&&r.moves.length===prev.moves.length+1&&m.why==='put'
  const launch=fresh?(turn(r.moves)?r.black:2-r.black):null
  const target=r?.moves.length?mark(r.moves.at(-1)):{x:0,y:0}
  const t=now(),old=new Map(players)
  players.clear()
  for(const [i,o] of m.spots.entries())if(o?.id&&!o.away){
   const a=i*Math.PI/2
   const start=launch===i&&!quiet.matches?t:old.get(o.id)?.start??-1e6
   players.set(o.id,{i,yaw:chairs[i].yaw,cast:0,start,focus:(target.x*Math.sin(a)-target.y*Math.cos(a))*.538})
  }
  const wasPlayer=playing()
  state=m;stamp=t-Math.min(235,(s.rtt||0)*.5);watching=true
  if(m.op==='sat'||r?.rev!==prev?.rev||r?.id!==prev?.id||r?.ready!==prev?.ready||r?.spent!==prev?.spent||!!r?.offer!==!!prev?.offer)waiting=false
  art.apply(!!(m.spots[0]||m.spots[2]),r,launch);api.invalidate()
  if(!auto&&m.mine>=0&&m.spots[m.mine]?.away&&motion.loaded&&s.ready&&atTable(motion.getPose())){
   auto=motion.sitStone(chairs[m.mine].id)
  }
  if(m.op==='sat')auto=false
  update(m,prev,wasPlayer,fresh)
  return true
 }
 function tick(off){
  if(off)return false
  const t=now()
  let castingNow=false
  for(const state of players.values()){
   state.cast=casting(t-state.start);if(state.cast>0)castingNow=true
  }
  if(waiting&&t>askAt+3700){
   waiting=false
   if(s.ready&&atTable(motion.getPose()))send('watch')
   redraw()
  }
  clock(t)
  return art.tick(api.day())||castingNow
 }

 const local=valid(store.get('bridgeMoves'))
 let last=restore(),done=store.get('bridgeStudy',0)&4095,study=0,answer=null,showHint=false
 let mode='table',confirm='',share=false,step=-1,autoRun=false,replayAt=0
 let ghost=-1,selected=-1,numbers=false,softTouch=false,keyPoint=-1,activeKey=false,hold=null
 let atTime=0,signal='',until=0,launched=null
 let width=0
 const touch=()=>softTouch||matchMedia('(pointer:coarse)').matches
 const lesson=()=>exercises[study]
 const show=()=>ui.open('stones')
 const say=(msg,ms=2400)=>{signal=msg;until=now()+ms}
 function view(){
  if(mode==='solo')return {moves:local,end:outcome(local)}
  if(mode==='archive')return last
  if(mode==='study'){
   const a=lesson().moves
   return {moves:answer?.ok?[...a,answer.cell]:a}
  }
  return state.round
 }
 function tools(){
  const {spots,mine}=state
  const first=spots[2]&&!spots[0]?2:0
  const bySeat=i=>{
   const o=spots[i]
   if(!o)return '空位'
   if(o.away)return '重连中'
   if(!o.id)return '已入座'
   if(o.id===s.id)return s.me?.name||'自己'
   return s.players.get(o.id)?.name||'同学'
  }
  return {mode,round:view(),waiting,first,bySeat,spots,mine,watching,online:s.ready,
   seat:present()?.i,color:mode==='table'?color():-1,study,answer,done,showHint,
   step,autoRun,last,numbers,confirm,touch:touch()}
 }
 function resetAim(){
  selected=ghost=keyPoint=-1;activeKey=false;hold=null
 }
 function resetReview(){step=-1;autoRun=false;confirm='';resetAim()}
 function open(){
  if(!place())return
  mode='table';share=false;resetReview();show()
 }
 function promptRise(){
  if(!playing())return false
  mode='table';share=false;confirm='Leave';resetAim();show()
  return true
 }
 function swap(to){
  if(to!=='table'&&present()){
   if(playing())return
   motion.stand(true)
  }
  share=false;mode=to;resetReview()
  if(to==='study')nextLesson(Math.max(0,exercises.findIndex((_,i)=>!(done>>i&1))),false)
  if(to==='archive')step=0
  signal='';redraw()
 }
 function nextLesson(k,update=true){
  study=(k+exercises.length)%exercises.length
  showHint=false;answer=null;resetAim()
  if(update)redraw()
 }
 function html(){
  const v=tools(),hero=!v.round
  return '<div class="qi-shell'+(hero?' qi-home':'')+'" data-mode="'+mode+'">'+
   '<div class="qi-mat">'+(hero?heroHTML(v):boardHTML(v))+'</div>'+
   '<section class="qi-rail">'+(share?shareHTML(link()):'<div id="qiHead">'+headerHTML(v)+'</div><div class="qi-act" id="qiFoot">'+rightHTML(v)+'</div>')+'</section></div>'
 }
 function back(){
  if(!current())return false
  if(share||confirm){share=false;confirm='';redraw();return true}
  if(step>=0&&mode!=='archive'){resetReview();redraw();return true}
  if(mode!=='table'){swap('table');return true}
  return false
 }
 function redraw(){
  if(!current())return
  const puzzle=document.querySelector('#liveModal .qi-shell')
  const focus=document.activeElement
  if(!puzzle||puzzle.dataset.mode!==mode||!!$('qiBoard')!==!!view()||share!==!!$('qiURL')){
   ui.open('stones','',false)
   return
  }
  // Leave the canvas, focus, card and capture intact when a spectator joins.
  if(!share){
   const v=tools()
   $('qiHead').innerHTML=headerHTML(v)
   $('qiFoot').innerHTML=rightHTML(v)
   if(!v.round)puzzle.querySelector('.qi-mat').innerHTML=heroHTML(v)
   if(focus?.id==='qiSeek')$('qiSeek')?.focus({preventScroll:true})
  }
  mount()
 }
 function mount(){
  if($('qiURL'))$('qiURL').onclick=()=>$('qiURL').select()
  const canvas=$('qiBoard')
  if(canvas){
   canvas.onpointerdown=e=>{
    if(e.button!==0||!e.isPrimary||!canPut())return
    e.preventDefault()
    softTouch=e.pointerType!=='mouse'
    canvas.focus({preventScroll:true});canvas.setPointerCapture(e.pointerId)
    hold={id:e.pointerId,start:pick(canvas,e)}
    ghost=hold.start;activeKey=false
    paint()
   }
   canvas.onpointermove=e=>{
    if(!e.isPrimary||!canPut()||!hold&&e.pointerType!=='mouse')return
    const n=pick(canvas,e)
    if(n===ghost)return
    if(!hold){activeKey=false;selected=-1}
    ghost=n;paint()
   }
   canvas.onpointerup=e=>{
    if(!hold||hold.id!==e.pointerId)return
    const n=pick(canvas,e),moved=hold.start!==n
    hold=null
    if(!legal(n)){ghost=-1;paint();return}
    if(moved||softTouch&&selected!==n)chooseCell(n)
    else put(n)
   }
   canvas.onpointercancel=()=>{hold=null;ghost=-1;paint()}
   canvas.onpointerleave=()=>{if(!hold&&ghost!==-1){ghost=-1;paint()}}
  }
  const bar=$('qiSeek')
  if(bar)bar.oninput=()=>{autoRun=false;seek(+bar.value);toggleRun()}
  atTime=0;paint();clock(now())
 }
 function pick(canvas,e){
  const b=canvas.getBoundingClientRect()
  return intersection((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)
 }
 function canPut(){
  if(share||confirm||step>=0)return false
  if(mode==='solo')return !outcome(local)
  if(mode==='study')return !answer?.ok
  const r=state.round
  return mode==='table'&&s.ready&&watching&&!waiting&&playing()&&!r.paused&&turn(r.moves)===color()
 }
 function paint(){
  if(!current())return
  const canvas=$('qiBoard'),r=view()
  if(canvas&&r){
   width=canvas.clientWidth
   const live=canPut(),moves=r.moves,end=r.end
   const count=step>=0?step:moves.length
   const lesson=mode==='study'
   const candidate=live?(hold?ghost:legal(selected)?selected:ghost):-1
   const missed=lesson&&answer&&!answer.ok?answer.cell:-1
   const visual=keyPoint!==-1&&activeKey?keyPoint:candidate
   diagram(canvas,{moves,step:count,numbers,line:lesson?answer?.line:end?.line,
    ghost:visual,selected:!hold&&live?selected:-1,hideLast:lesson&&!answer?.ok,
    forks:lesson&&answer?.forks,failed:missed})
   canvas.classList.toggle('qi-can',live)
   const label=$('qiLabel')
   const caption=count?'第 '+count+' 手　'+stones[(count-1)%2]+' '+coord(moves[count-1]):'空盘'
   label.textContent=step>=0?'复盘　'+count+' / '+moves.length+(count?'　'+coord(moves[count-1]):''):
    legal(visual)?'选点　'+coord(visual)+(moves.includes(visual)?' · 已有棋子':''):lesson?'第 '+(study+1)+' 题　/　'+exercises[study].label:caption
   $('qiNum').setAttribute('aria-pressed',String(numbers))
  }
  message()
 }
 function message(){
  const slot=$('qiSlot')
  if(!slot)return
  const t=now()
  const validMove=legal(selected)&&!view()?.moves.includes(selected)&&canPut()
  let msg=''
  if(signal&&t<until)msg='<div class="qi-note" role="status">'+esc(signal)+'</div>'
  else if(validMove)msg=act('qiPlace','落子　'+coord(selected),'qi-main','', 'aria-label="确认落子 '+coord(selected)+'"')
  else if(canPut())msg='<p class="qi-hint">'+(touch()?'点选交叉点，再点一次落子':'单击落子，方向键选点，回车确认')+'</p>'
  else if(playing()&&mode==='table'&&waiting)msg='<p class="qi-hint">等候棋桌确认…</p>'
  if(slot._last!==msg){slot.innerHTML=msg;slot._last=msg}
  slot.hidden=!msg
 }
 function clock(t){
  if(launched&&t>=launched.at){
   if(t-launched.at<530&&mode==='table'&&atTable(motion.getPose()))motion.fx('stone',launched.pan,launched.c)
   launched=null
  }
  if(!current()){autoRun=false;return}
  if(autoRun&&t>=replayAt){
   replayAt=t+792;seek(step+1)
   if(step>=view().moves.length){autoRun=false;toggleRun()}
  }
  if(t<atTime)return
  atTime=t+149
  if($('qiBoard')&&$('qiBoard').clientWidth!==width)paint()
  if(signal&&t>=until){signal='';message()}
  const clock=$('qiTime')
  if(!clock)return
  const r=state.round
  const sec=ms=>Math.max(0,Math.ceil((ms-(t-stamp))/1e3))
  const slot=state.spots[state.mine]
  const left=r?.paused?Math.min(...state.spots.filter(o=>o?.away).map(o=>o.left)):r?.left??slot?.left
  if(left==null||!Number.isFinite(left)){clock.textContent='';return}
  const n=sec(left),txt=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
  if(clock.textContent!==txt){
   clock.textContent=txt;clock.classList.toggle('qi-soon',n<=10)
   clock.setAttribute('aria-label',(r?.paused?'重连':r?.end?'再来一局':r?'落子':'等座')+'剩余 '+n+' 秒')
  }
  const ask=$('qiAsk')
  if(ask&&r?.offer)ask.textContent=sec(r.offer.left)+' 秒'
 }
 function update(m,prev,wasPlayer,fresh){
  const r=m.round,same=r&&r.id===prev?.id
  if(fresh)launched={at:now()+(current()?0:458),pan:(r.moves.at(-1)%15-7)*.066,c:1-turn(r.moves)}
  if(r?.end&&!prev?.end&&color()>=0){
   last={moves:r.moves.slice(),end:r.end}
   if(last.moves.length)store.set('bridgeLast',last)
   else last=restore()
  }
  if(!current()&&present()){
   if(r?.end&&!prev?.end)ui.notice(conclusion(r.end)+' · 回棋桌复盘')
   else if(!same&&playing())ui.notice('开局了，你执'+stones[color()]+'，点棋桌进入')
   else if(r?.offer&&r.offer.by!==color()&&!prev?.offer&&playing())ui.notice('对面想悔棋，回棋桌答复')
   else if(fresh&&playing()&&turn(r.moves)===color())ui.notice('轮到你了 · 回棋桌落子')
  }
  if(mode!=='table')return
  if(!same){
   resetReview()
   if(r&&playing()){share=false;say('开局了，你执'+stones[color()])}
  }else if(r.rev!==prev.rev||r.paused!==prev.paused){
   resetAim();confirm=''
   if(step>=0)step=Math.min(step,r.moves.length)
  }
  if(m.why==='accept')say('双方同意退回，重新落子')
  if(m.why==='decline')say('悔棋请求已结束')
  if(m.why==='back'&&m.op==='sat')say('回到座位了，继续下')
  if(m.why==='pause')say('同学掉线了，棋钟暂停')
  if(m.op==='sat'&&m.why==='sit')motion.fx('fold')
  if(m.op==='out'||!r&&wasPlayer)confirm=''
  redraw()
 }
 function request(fn){
  if(waiting||!s.ready||!watching)return
  waiting=fn()
  askAt=now()
  if(!waiting)ui.notice('还没有连上棋桌，请稍后再试。')
  redraw()
 }
 function commit(op,cell){
  const r=state.round
  if(!r||!present()||color()===-1||mode!=='table')return
  confirm=''
  request(()=>send(op,{game:r.id,rev:r.rev,cell}))
 }
 function sit(i){
  if(mode!=='table'||!chairs[i]||present())return
  if(state.spots[i]&&state.mine!==i)return ui.notice('这张石凳有人了')
  request(()=>motion.sitStone(chairs[i].id))
 }
 function rise(){
  confirm=''
  if(present()){motion.stand(true);motion.sendLocation(true)}
  redraw()
 }
 function chooseCell(n){
  signal=''
  if(!canPut()||!legal(n))return
  ghost=-1;selected=n
  if(view().moves.includes(n))say('这里已经有棋子了',1340)
  paint()
 }
 function put(n){
  if(!canPut()||!legal(n))return
  if(view().moves.includes(n))return chooseCell(n)
  signal='';resetAim()
  if(mode==='table'){commit('put',n);return}
  motion.fx('stone',(n%15-7)*.066,turn(view().moves))
  if(mode==='study'){
   answer={...attempt(lesson(),n),cell:n}
   if(answer.ok){done|=1<<study;store.set('bridgeStudy',done)}
  }else if(mode==='solo'){
   local.push(n)
   if(!store.set('bridgeMoves',local))say('浏览器未能保存进度')
  }
  redraw()
 }
 function toggleRun(){
  const btn=document.querySelector('#qiTools [data-do="qiRun"]')
  if(btn)btn.textContent=autoRun?'暂停':'自动复盘'
 }
 function seek(i){
  const r=view()
  if(!r||!r.moves.length||playing()&&mode==='table')return
  const prev=step
  step=Math.max(0,Math.min(r.moves.length,i))
  if(step===prev+1&&step)motion.fx('stone',0,1-step%2)
  if($('qiSeek')){$('qiSeek').value=step;paint()}
  else{resetAim();redraw()}
 }
 async function copy(){
  try{await navigator.clipboard.writeText(link());ui.notice('已复制石桌邀请链接')}
  catch{
   const field=$('qiURL')
   if(!field)return
   field.select()
   let ok=false
   try{ok=document.execCommand('copy')}catch{}
   ui.notice(ok?'已复制石桌邀请链接':'请复制已选中的链接')
  }
 }
 function save(){
  const r=view()
  if(!r?.moves.length||mode==='study')return
  const image=record(r,mode==='solo'?'自由摆棋':'蒙子桥东岸')
  image.toBlob(blob=>deliverPicture(blob,'重返善高_桥边五子棋.png',ui.notice,{title:'桥边五子棋 · 棋谱',preview:true,tip:'按落子顺序编号，图片里不含玩家昵称。'}),'image/png')
 }
 function action(k,v){
  if(k==='stones'){open();return true}
  if(!k.startsWith('qi')||!current())return false
  switch(k.slice(2)){
   case 'Seat':sit(+v);break
   case 'BackSeat':sit(state.mine);break
   case 'Look':ui.close();break
   case 'Share':share=true;resetAim();redraw();break
   case 'Copy':copy();break
   case 'Card':card(link());break
   case 'Save':save();break
   case 'Return':swap('table');break
   case 'Solo':swap('solo');break
   case 'Study':swap('study');break
   case 'Archive':if(last)swap('archive');break
   case 'Rise':if(!promptRise())rise();break
   case 'Leave':rise();break
   case 'Place':put(selected);break
   case 'Number':numbers=!numbers;paint();break
   case 'Undo':commit('undo');break
   case 'Accept':commit('accept');break
   case 'Decline':commit('decline');break
   case 'Resign':confirm='Give';resetAim();redraw();break
   case 'Give':commit('resign');break
   case 'Again':commit('again');break
   case 'LocalUndo':local.pop();resetAim();store.set('bridgeMoves',local);redraw();break
   case 'Clear':confirm='Empty';resetAim();redraw();break
   case 'Empty':local.length=0;store.set('bridgeMoves',null);resetReview();redraw();break
   case 'Cancel':confirm='';redraw();break
   case 'Review':seek(0);break
   case 'Run':
    if(step>=view().moves.length)seek(0)
    autoRun=!autoRun;replayAt=now()+290;toggleRun()
    break
   case 'Prev':case 'Next':autoRun=false;seek(step+(k==='qiPrev'?-1:1));toggleRun();break
   case 'Live':resetReview();redraw();break
   case 'Lesson':nextLesson(+v);break
   case 'Hint':showHint=!showHint;redraw();break
   case 'Retry':nextLesson(study);break
   case 'PrevQ':case 'NextQ':nextLesson(study+(k==='qiPrevQ'?-1:1));break
   default:return false
  }
  return true
 }
 function key(e){
  if(!current()||e.isComposing||e.target.closest('input,select,textarea'))return false
  const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.code]
  if(e.code==='Escape'&&(confirm||share))back()
  else if(!share&&step>=0&&dir){
   autoRun=false;seek(step+(dir[0]||dir[1]*5));toggleRun()
  }else if(canPut()&&dir){
   const n=legal(keyPoint)?keyPoint:legal(selected)?selected:112
   const clamp=x=>Math.max(0,Math.min(14,x))
   const x=clamp(n%15+dir[0]),y=clamp(Math.floor(n/15)+dir[1])
   keyPoint=15*y+x;activeKey=true
   $('qiBoard')?.focus({preventScroll:true});chooseCell(keyPoint)
  }else if(canPut()&&(e.code==='Space'||e.code==='Enter')&&!e.target.closest('button')){
   if(!e.repeat){
    if(legal(selected))put(selected)
    else {keyPoint=112;activeKey=true;chooseCell(keyPoint)}
   }
  }else if(e.code==='Tab'){e.stopImmediatePropagation();return true}
  else return false
  e.preventDefault();e.stopImmediatePropagation();return true
 }
 return {setup:art.setup,tick,event,arrive,fromStory,nearby,open,invite,promptRise,html,mount,back,action,key,
  get round(){return state.round},get state(){return state},get board(){return art.board}}
}
