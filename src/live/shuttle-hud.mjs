import {icon} from './icons.mjs'
import {gameNames} from './shuttle-menu.mjs'
import {judge,responds,windowMs,perfect,green,steady,trainingBalls} from '../../shared/shuttle.mjs'
const directions=['左','中','右'],depths=['轻吊','平抽','高远']
const kind={smash:'扣杀',drive:'平抽',drop:'轻吊',clear:'高远',out:'出界',loft:'高球',serve:'发球',feed:'发球'}
const grade={clean:'精准',good:'接住了',edge:'偏拍'}
const number=n=>String(n).padStart(2,'0')
const time=ms=>Math.max(0,Math.ceil(ms*.001))
const coopTime=g=>g.style==='rally'?100000:180000
const stamp=ms=>number(Math.floor(time(ms)/60))+'∶'+number(time(ms)%60)
const percent=ms=>100*(1-ms/windowMs)+'%'
const set=(el,t)=>{if(el.textContent!==t)el.textContent=t}
export function gameHUD(act,motion){
 const root=document.createElement('section')
 root.id='birdHUD';root.hidden=true
 root.setAttribute('aria-label','课间羽毛球')
 root.innerHTML=`<div class="birdCorner">
 <button data-cue="leave" aria-label="离开球局">${icon('back')}<span>离开</span></button>
 <button data-cue="audio" aria-label="开关声音"></button></div>
 <div class="birdBoard"><div><small></small><b></b></div><em></em><div><small></small><b></b></div></div>
 <div class="birdClock"><span></span><b></b></div>
 <div class="birdBubble" role="status" hidden></div>
 <div class="birdDeck"><div class="birdPad">
 <div class="birdAim"><span>选落点</span><b>方向键</b></div>
 <div class="birdCells">${Array.from({length:9},(_,i)=>{
  const lane=i%3-1,depth=2-Math.floor(i/3)
  return '<button data-lane="'+lane+'" data-depth="'+depth+'" aria-label="'+directions[lane+1]+depths[depth]+'"><i></i></button>'+(lane===1?'<span>'+depths[depth]+'</span>':'')
 }).join('')}</div></div>
 <div class="birdTiming"><b role="status"></b><div class="birdScale"><i></i></div><small></small></div>
 <button class="birdSwing" data-cue="swing"><b>挥拍</b><span>空格</span></button></div>
 <div class="birdConfirm" hidden><b>离开这场球？</b><button data-cue="stay">继续</button><button data-cue="confirm">离开</button></div>`
 document.body.appendChild(root)
 const el=k=>root.querySelector(k)
 const volume=el('[data-cue=audio]'),pad=el('.birdPad')
 const bubble=el('.birdBubble'),board=el('.birdBoard'),clock=el('.birdClock')
 const timing=el('.birdTiming'),bar=el('.birdScale i'),swing=el('.birdSwing'),confirm=el('.birdConfirm')
 const left=board.children[0],right=board.children[2],mid=board.children[1]
 const cells=[...root.querySelectorAll('[data-lane]')]
 const aim=el('.birdAim span')
 let until=0,last=0,barPos=-1,attempt='',scoreAt=-1
 const audio=()=>{volume.innerHTML=icon(motion.sound?'sound':'silent');volume.setAttribute('aria-pressed',String(motion.sound))}
 function active(on){
  root.hidden=!on;confirm.hidden=true;bubble.hidden=true
  if(on){audio();last=-1;scoreAt=-1;until=0;attempt=''}
 }
 function flash(text,ms=1060){
  set(bubble,text);bubble.hidden=false;until=performance.now()+ms
 }
 function prompt(){confirm.hidden=!confirm.hidden}
 function select(a,g){
  for(const b of cells){
   const {lane:x,depth:y}=b.dataset
   b.setAttribute('aria-pressed',String(+x===a.lane&&+y===a.depth))
   b.classList.toggle('star',g.goal?.lane===+x&&g.goal?.depth===+y)
  }
  set(aim,directions[a.lane+1]+' · '+depths[a.depth])
 }
 function score(g){
  const solo=g.style==='solo',coop=g.style==='rally',me=g.me
  set(left.firstElementChild,solo?'练习得分':coop?'共同得分':'我')
  set(left.lastElementChild,String(solo||coop?g.total:g.score[me]))
  set(right.firstElementChild,solo?'击中目标':coop?'连拍':'对方')
  set(right.lastElementChild,solo?g.spots+' / 9':coop?String(g.chain):String(g.score[1-me]))
  set(mid,coop?'● '.repeat(g.lives).trim():solo?'★':'∶')
  set(clock.firstElementChild,gameNames[g.style])
  if(scoreAt!==g.result?.at&&g.result){
   const r=g.result
   if(g.now-r.at<700){
    flash(solo?r.kind==='spot'?'命中星标  +30':r.kind==='back'?'打回去了':'没接到':
     coop?'这次连了 '+r.chain+' 拍，剩 '+g.lives+' 次机会':
     (r.kind==='out'?'出界，':'')+(r.won===me?'你得 1 分':'对方得 1 分'),solo?935:1220)
   }
  }
  scoreAt=g.result?.at
 }
 function draw(g,v,now,lead,connected){
  const solo=g.style==='solo',myTurn=responds(g.style,v)&&g.me!==v.from
  const queued=g.next&&g.next!==v
  const start=v.at-now
  const eta=v.hitAt-now-lead
  const phase=judge(eta)
  const paused=!connected||g.freeze||g.resumeAt>now
  if(!bubble.hidden&&performance.now()>=until)bubble.hidden=true
  set(clock.lastElementChild,solo?'第 '+g.turn+' / '+trainingBalls+' 球':stamp(Math.min(coopTime(g),g.until-now)))
  let text='',hint='',state='wait'
  if(paused){
   text=!connected?'重连中':g.freeze?'等同学重连':'继续 · '+time(g.resumeAt-now)
   hint='球和计时都已暂停'
  }else if(start>0){
   text=(v.kind==='feed'?'发球器就绪':g.me===v.from?'我方发球':'对方发球')+' · '+time(start)
   hint=solo?'在左下方选中 ★ 的位置':'先选落点，角色会自动跑位'
  }else if(!myTurn||queued){
   const newest=queued?g.next:v
   const self=newest.from===g.me
   text=self&&newest.grade!=='serve'?grade[newest.grade]+' · '+kind[newest.kind]:v.kind==='out'?'界外球':'等对方回球'
   hint=solo?'看球落在哪里':'可以提前选好下一拍'
   if(newest.grade==='clean'&&self)state='clean'
  }else if(phase==='late'){
   text='晚了一点';hint='下个球再试'
  }else{
   text=eta>windowMs?'来球 · '+kind[v.kind]:phase==='early'?'准备挥拍':phase==='clean'?'就是现在！':eta<perfect-steady?'快挥拍！':'看准绿区'
   state=eta>windowMs?'wait':phase
   hint=g.style==='duel'?'太早或太晚会出界':'白线进绿区时挥拍'
  }
  if(last!==v.n&&start<=0&&!paused){
   last=v.n
   if(now-v.at<380)motion.fx('racket',v.from===g.me?.18:-.24,v.kind==='smash'?2:v.from===g.me?1:0)
  }
  if(attempt!==state){
   attempt=state;timing.dataset.step=state;swing.dataset.step=state
   bar.hidden=state==='wait'||queued||!myTurn
  }
  bar.hidden=!!(paused||start>0||!myTurn||queued||eta>windowMs||phase==='late')
  const bp=Math.min(windowMs,Math.max(0,Math.floor(eta)))
  if(barPos!==bp&&!bar.hidden){barPos=bp;bar.style.left=percent(bp)}
  set(timing.firstElementChild,text)
  set(timing.lastElementChild,hint)
  set(swing.lastElementChild,paused?'暂停':queued?'已出拍':myTurn?'空格':'待接')
  swing.setAttribute('aria-disabled',String(!!(paused||queued||!myTurn)))
 }
 function choose(b){
  if(b.dataset.lane!=null)return act('select',+b.dataset.lane,+b.dataset.depth)
  switch(b.dataset.cue){
   case 'leave':case 'stay':prompt();return
   case 'confirm':act('leave');return
   case 'audio':act('audio');audio();return
   case 'swing':act('swing');return
  }
 }
 root.addEventListener('pointerdown',e=>{
  const b=e.target.closest('button')
  if(!b||e.button!==0)return
  if(!confirm.hidden&&!confirm.contains(b))return
  if(pad.contains(b)||b===swing){e.preventDefault();choose(b)}
 })
 root.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||!confirm.hidden&&!confirm.contains(b))return
  if(!e.detail||!pad.contains(b)&&b!==swing)choose(b)
 })
 return {active,select,score,draw,flash,prompt,audio,confirming:()=>!confirm.hidden}
}
