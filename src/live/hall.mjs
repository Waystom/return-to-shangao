import {audience,hallSeat,hallEntry,inHall,boxSeat,pickSeat,playhouse} from '../../shared/auditorium.mjs'
import {programs,styleOk,laneOk,total,duration,prelude,openMs,closeMs,routes,grade,cueAt,constellation} from '../../shared/starlight.mjs'
import {stageDisplay} from './led.mjs'
import {hallHTML,hs,startButton} from './hall-panel.mjs'
import {hallTicket} from './star-art.mjs'
import {raiseWeight} from './student-glow.mjs'
import {deliverPicture} from './keep.mjs'
import {store} from './session.mjs'
import {icon} from './icons.mjs'

const $=id=>document.getElementById(id)
const now=()=>performance.now()
const hotKeys=['Digit1','Digit2','Digit3','Numpad1','Numpad2','Numpad3','KeyJ','KeyK','KeyL']
const emptyState={best:0,mine:0,perfect:0,hits:[],locked:-1}
const glint='<svg viewBox="0 0 32 32" focusable="false" aria-hidden="true"><path d="m16 0 4.2 10.6L32 12l-8.7 8.1L26 32l-10-6.6L6 32l2.7-11.9L0 12l11.8-1.4Z"/></svg>'


export function playhouseUI(api,s,ui,motion,origin,card){
 let gl,display,quick,bar,hud,stamp='',lastCode='',style=store.get('showColor',0)
 if(!styleOk(style))style=0
 let round=null,at=0,watching=false,panel='',selected=null,invite=null,waiting=null,last=null
 let pop='',popUntil=0,flash=-1e6,changed=true,checkAt=0
 let best=Math.min(total,Number(store.get('showBest',0))||0)
 const soft=matchMedia('(prefers-reduced-motion:reduce)')
 const occupied=new Map(),pending=new Map()
 const audienceById=s.hallSeats=new Map(),sticks=s.hallWands=new Map()
 const present=()=>motion.seat?.kind==='hall'?motion.seat:null
 const current=()=>ui.on()==='lights'
 const elapsed=()=>round?now()-at:0
 const net=()=>Math.min(175,(s.rtt||0)*.5)
 const send=(op,data)=>s.send({t:'hall',op,...data})
 const link=()=>origin()+'/#hall='+((present()||selected)?.link||'1')
 const show=(mode,reset=true)=>{panel=mode;ui.open('lights',mode,reset)}
 const refresh=()=>{if(current()&&panel!=='share')show(panel,false)}
 function setup(world){
  gl=world;display=stageDisplay(gl)
  quick=$('hallQuick');hud=$('schoolHud');bar=$('starBar')
  bar.addEventListener('pointerdown',e=>{
   const lane=e.target.closest('[data-do="starHit"]')
   if(!lane||e.button!==0)return
   e.preventDefault();e.stopPropagation()
   lane.dataset.down='1';hit(+lane.dataset.arg)
  })
  fit()
 }
 function linked(){
  const raw=new URLSearchParams(location.hash.slice(1)).get('hall')
  if(raw===null)return null
  return raw===''||raw==='1'?hallEntry:hallSeat(raw)||null
 }
 function arrive(){
  const to=linked()
  if(!to||!motion.loaded||!s.ready)return false
  history.replaceState(null,'',location.pathname+location.search)
  open(to)
  return true
 }
 function open(dest){
  invite=dest?.id?dest:null
  const seat=present()
  if(seat&&!dest){selected=seat;return show('play')}
  if(dest||!inHall(motion.getPose())){
   if(!ui.goTo(invite?.exit||hallEntry))return
   selected=pickSeat(occupied,null,invite)
  }else selected=pickSeat(occupied,motion.getPose(),null)
  show('choose')
  if(!watching)send('watch')
 }
 function nearby(p,list,chair){
  if(!inHall(p))return
  if(chair&&chair.kind!=='hall')return
  const label=chair?'星光接力 · '+chair.label:'星光接力 · 选座'
  list.push({t:'hall',id:chair?.id||'hall',label,d:0,score:chair?-12:1.89})
 }
 function fromStory(p){
  if(!inHall(p))return
  const foot=boxSeat(p.x,p.y)
  if(foot&&Math.abs(p.z-foot.z)<.26)return {...foot.exit,yaw:foot.eyeToScreen,pitch:foot.pitch}
 }
 function fit(){
  audienceById.clear()
  for(const [id,owner] of occupied)if(owner)audienceById.set(owner,id)
  gl?.furnish?.hall(occupied.keys())
  gl?.invalidate()
  if(current()&&panel==='choose'&&(!selected||occupied.has(selected.id)&&present()?.id!==selected.id)){
   selected=pickSeat(occupied,null,invite||selected)
  }
 }
 function choose(row=8,block=2){
  // Preserve the column whenever possible after a row change.
  const idx=((row+19)%20)*40+block*10
  const choices=playhouse.slice(idx,idx+10).filter(q=>!occupied.has(q.id)||q.id===present()?.id)
  const col=selected?(selected.number-1)%10:0
  if(!choices.length){ui.notice('这十个位置已坐满');return}
  selected=choices.sort((a,b)=>Math.abs((a.number-1)%10-col)-Math.abs((b.number-1)%10-col))[0]
  invite=null
  refresh()
 }
 function sit(to){
  if(!to||!watching||waiting)return
  if(to.id===present()?.id)return ui.close()
  if(occupied.has(to.id)){ui.notice('这个位置有人了，请重新选择');return}
  if(!ui.goTo(to.exit))return
  waiting=to
  if(!motion.sitHall(to.id)){waiting=null;ui.notice('请等座位确认后再试')}
 }
 function html(){
  return hallHTML({panel,seat:present(),selected,invite,url:link(),style,occupied,watching,round,best,last,elapsed:elapsed()})
 }
 function mount(){
  const rows=$('stageRows')
  if(rows)rows.onchange=()=>choose(+rows.value,selected.block)
  const url=$('stageURL')
  if(url)url.onclick=()=>url.select()
 }
 function back(){
  if(!current())return false
  if(panel==='share'||panel==='choose'&&present())show(present()?'play':'choose')
  else ui.close()
  return true
 }
 async function copy(){
  const target=$('stageURL')
  if(!target)return
  try{
   await navigator.clipboard.writeText(target.value)
   ui.notice('座位链接已复制')
  }catch{
   target.focus();target.select()
   let ok=false
   try{ok=document.execCommand('copy')}catch{}
   ui.notice(ok?'座位链接已复制':'已选中链接，复制后发给同学')
  }
 }
 function print(){
  if(!last)return
  const image=hallTicket(last)
  image.toBlob(blob=>deliverPicture(blob,'重返善高_星光接力.png',ui.notice,{title:'星光接力 · 纪念票根',preview:true}),'image/png')
 }
 function centre(){
  const q=present()
  if(q){api.stop();api.go({...q,yaw:q.eyeToScreen,pitch:q.pitch-.061},true)}
 }
 function action(k,v){
  if(k==='lights'){open();return true}
  if(!/^star[A-Z]/.test(k))return false
  switch(k.slice(4)){
   case 'Open':open();break
   case 'Sit':sit(hallSeat(v));break
   case 'Row':if(selected)choose(selected.row+(+v),selected.block);break
   case 'Section':if(selected)choose(selected.row,+v);break
   case 'Chair':if(hallSeat(v)){selected=hallSeat(v);invite=null;refresh()}break
   case 'Share':show('share');break
   case 'Copy':copy();break
   case 'Card':card(link());break
   case 'Print':print();break
   case 'Choose':selected=present();invite=null;show('choose');break
   case 'Color':if(styleOk(+v)){style=+v;store.set('showColor',style);refresh()}break
   case 'Centre':centre();ui.close();break
   case 'Back':ui.close();break
   case 'Start':if(present()){ui.close();centre();send('start',{style})}break
   case 'Join':if(round&&present()){ui.close();centre();send('join',{round:round.id})}break
   case 'Out':if(round){send('out',{round:round.id});ui.close()}break
   case 'Rise':ui.close();motion.stand();break
   case 'Hit':{
    const el=bar.querySelector('[data-do="starHit"][data-arg="'+v+'"]')
    if(el?.dataset.down)delete el.dataset.down
    else hit(+v)
    break
   }
  }
  return true
 }


 function say(text,length=693){
  pop=text;popUntil=now()+length
 }
 function tuneSync(value,first=false){
  const edge=now()-value-net()
  // Damp network jitter without letting a suspended tab drift on return.
  at=first||Math.abs(at-edge)>216?edge:at+(edge-at)*.126
 }
 function setStage(r){
  const reset=round?.id!==r?.id
  if(reset){
   sticks.clear();pending.clear();stamp='';flash=-1e6;popUntil=0;lastCode=''
  }
  round=r;changed=true
  if(!r){display?.blank();return}
  tuneSync(r.elapsed,reset)
  r.sky=constellation(r.seed)
  for(const id of sticks.keys())if(!r.actors.includes(id))sticks.delete(id)
  for(const id of r.actors){
   if(!sticks.has(id))sticks.set(id,{style:r.style,offset:sticks.size*1.883,
    at:[-1e6,-1e6,-1e6],raises:[0,0,0],finish:false})
  }
  checkAt=r.finished?duration+2460:duration-1100
  refresh()
 }
 function finish(){
  const r=round
  if(!r)return
  if(!soft.matches||r.joined)motion.fx('clap',0,r.ready)
  const q=present()
  if(!r.joined||!r.you||!q)return
  const {mine,perfect}=r.you
  last={style:r.style,mine,perfect,date:Date.now(),seat:q.label,score:r.score,ready:r.ready}
  best=Math.max(best,mine)
  store.set('showBest',best)
  refresh()
 }
 function clear(){
  occupied.clear();waiting=null;watching=false
  audienceById.clear();sticks.clear();pending.clear()
  setStage(null);fit();stamp=''
  if(current())ui.close()
  if(bar)hide()
 }
 function event(m){
  if(m.t==='welcome'||m.t==='ended'||m.t==='offline')clear()
  if(m.t==='error'&&m.request==='hall'){
   if(waiting){
    waiting=null
    if(inHall(motion.getPose()))open()
   }
   ui.notice(m.message)
   return true
  }
  if(m.t!=='hall')return false
  const op=m.op
  if(op==='out'){clear();return true}
  if(op==='watch'){
   watching=true;occupied.clear()
   for(const [seat,id] of m.seats)occupied.set(seat,id)
   fit();setStage(m.round);if(!round)refresh()
   return true
  }
  if(op==='seat'||op==='rise'){
   if(m.old)occupied.delete(m.old)
   if(m.seat)occupied.set(m.seat,m.id)
   if(m.id===s.id){
    waiting=null
    if(op==='seat'&&present()){
     selected=present();invite=null
     ui.notice(selected.label+'　·　空格起身',2100)
     motion.fx('fold')
    }
   }
   fit();refresh()
   return true
  }
  if(op==='cue'||op==='finish'){
   setStage(m.round)
   if(op==='finish')finish()
   if(!m.round)refresh()
   return true
  }
  if(round?.id!==m.round)return true
  if(op==='pulse'){
   tuneSync(m.elapsed)
   round.score=m.score;round.caught=m.caught
   changed=true;flash=now()
   for(const [id,,lane] of m.lights){
    const stick=sticks.get(id)
    if(stick&&(id!==s.id||now()-stick.at[lane]>700))stick.at[lane]=now()
   }
   return true
  }
  if(m.you)round.you=m.you
  if(op==='wrong'){say('方向反了，等下一颗');motion.fx('slip')}
  if(op==='miss'){pending.delete(m.cue);say(m.early?'早了一点，再按一次':'慢了一点，等下一颗')}
  if(op==='got'){
   const second=round.you.hits[m.cue]!==1<<m.lane
   say((second?'双星':m.mark===2?'正中':'接住了')+(m.earned?'  +'+(m.mark===2?125:100):'  ·  同一颗星'))
   motion.fx('catchStar',(m.lane-1)*.68,m.mark)
  }
  return true
 }
 function hit(lane){
  if(!laneOk(lane)||!round?.joined||round.finished||!present()||!s.ready||ui.on())return
  const t=elapsed()+net(),q=cueAt(round.sky,t)
  if(!q)return
  const you=round.you||emptyState,bit=1<<lane
  if(you.locked===q.i||((pending.get(q.i)|you.hits[q.i])&bit))return
  if(!grade(q,t)){say('等星星落入圈中',410);return}
  if(send('catch',{round:round.id,cue:q.i,lane})){
   pending.set(q.i,(pending.get(q.i)||0)|bit)
   const lamp=sticks.get(s.id)
   if(lamp)lamp.at[lane]=now()
   changed=true
  }
 }
 function key(e){
  if(!bar||bar.hidden||e.isComposing||e.shiftKey)return false
  const i=hotKeys.indexOf(e.code)
  if(i<0||!round?.joined||round.finished)return false
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)hit(i%3)
  return true
 }


 function hide(){
  if(!bar.hidden){bar.hidden=true;hud.classList.remove('inSeats','hasLights')}
  stamp=''
 }
 function renderBar(q,r,ms,playing){
  const startReady=r?.finished&&ms>=duration+2460
  const joinedLate=r&&!r.finished&&ms>=duration-1100
  const id=[q.id,r?.id,r?.joined,r?.finished,r?.ready,!!last,startReady,!!joinedLate].join(':')
  if(stamp===id)return
  stamp=id;lastCode=''
  bar.hidden=false
  hud.classList.add('inSeats')
  hud.classList.toggle('hasLights',!!playing)
  bar.classList.toggle('game',!!playing)
  bar.style.setProperty('--lamp','#'+programs[r?.style??style][2])
  if(playing){
   bar.innerHTML='<div class="hl-live">'+hs('Open','<span id="hlProgress"></span>'+icon('more'),'','hl-round')+
    '<strong id="hlWord" role="status" aria-live="polite"></strong><b id="hlCount"></b></div>'+
    '<div class="hl-lanes">'+routes.map((t,i)=>hs('Hit','<i>'+glint+'</i><kbd>'+(i+1)+'</kbd><span>'+t+'</span>',i,'hl-lane','aria-label="向'+t+'举灯"')).join('')+'</div>'
   return
  }
  const finish=r?.finished&&r.joined&&last
  bar.innerHTML='<div class="hl-wait"><b>'+(finish?'接住 '+last.mine+' 颗，正中 '+last.perfect+' 次':r&&!r.finished?
   r.ready+' 人正在接力':q.label)+'</b><small>'+(r?.finished?'全场 '+r.score.points+' 分　·　点亮 '+r.score.stars+' 扇窗':r?'一起点亮 '+total+' 扇窗':programs[style][0]+'　/　约 '+Math.round(duration/1000)+' 秒')+'</small></div>'+
   '<div class="hl-buttons">'+startButton(r,ms,false)+(finish?hs('Print','存票根'):hs('Share','邀同学'))+hs('Open','选项')+hs('Rise','起身')+'</div>'
 }
 function live(ms){
  const r=round,frame=ms+net(),q=cueAt(r.sky,frame),you=r.you||emptyState
  const open=q&&grade(q,frame)>0
  const mask=q?q.mask:0,got=q?you.hits[q.i]:0,locked=q&&q.i===you.locked
  const active=q&&frame>q.t-1320
  const same=q&&(mask&got)===mask
  const tip=now()<popUntil?pop:!q?'等待谢幕':locked?'等下一颗':same?'接住了':
   ms<prelude-1470?'星落入圈时，按对应方向':open?((mask&~got)===mask&&q.other!==-1?'双星 · 接两边':'现在举灯'):active?'准备'+(q.other!==-1?' · 双星':''):'下一颗…'
  const pts=r.score.points
  const key=[q?.i,got,!!open,!!active,tip,you.mine,pts,r.score.stars].join(':')
  if(key!==lastCode){
   lastCode=key
   $('hlWord').textContent=tip
   $('hlProgress').textContent='全场 '+r.score.stars+' / '+total
   $('hlCount').textContent='我 '+you.mine+' 颗'
   let n=0
   for(const item of bar.querySelectorAll('.hl-lane')){
    const bit=1<<n++,act=!!(mask&bit&&active&&!locked)
    item.classList.toggle('ready',act)
    item.classList.toggle('open',!!(act&&open))
    item.classList.toggle('hit',!!(got&bit))
   }
  }
  if(!soft.matches&&q){
   const pct=Math.max(0,Math.min(1,(q.t-frame)/1270))
   bar.style.setProperty('--drop',(-Math.round(54*pct))+'px')
  }
 }
 function tick(off){
  if(!bar)return false
  const inside=!off&&s.ready&&!ui.hunt?.inGame&&inHall(motion.getPose())
  const seated=inside&&present(),r=round,t=now(),ms=elapsed()
  const visible=inside&&!api.reading()&&!api.photographing()&&!api.busy()
  const btn=!!(visible&&!seated)
  if(quick.hidden===btn)quick.hidden=!btn
  if(inside&&r&&checkAt&&ms>checkAt){checkAt=0;refresh()}
  if(seated&&visible&&!ui.on()){
   const playing=r&&r.joined&&!r.finished
   renderBar(seated,r,ms,playing)
   if(playing)live(ms)
  }else hide()
  if(!inside||!watching||!r){display.blank();return false}
  if(sticks.size){
   if(ms>duration+3730)sticks.clear()
   for(const lamp of sticks.values()){
    lamp.finish=!!r.finished
    for(let i=0;i<3;i++)lamp.raises[i]=raiseWeight(t-lamp.at[i])
   }
  }
  const redraw=display.update(r,ms,Math.exp((flash-t)*.0036),changed,seated)
  changed=false
  return redraw
 }
 return {setup,nearby,event,action,key,fromStory,linked,arrive,open,html,back,mount,tick,
  get round(){return round},get seats(){return occupied},get last(){return last},get time(){return elapsed()}}
}
