import {entrance,venue,here,heat,position,passesBaton,running,codeOK} from '../../shared/track.mjs'
import {raceField,cameraRig} from './race-field.mjs'
import {shift} from './race-shift.mjs'
import {store} from './session.mjs'
import {keep,ticket} from './race-art.mjs'
import {deliverPicture} from './keep.mjs'
import {brochure,rollCall,timesheet,player,view,confirmExit,againIn,pace} from './race-slip.mjs'

const $=id=>document.getElementById(id),now=()=>performance.now()
function invite(){
 const match=/^(100|400)(?:-([a-f0-9]{16}))?$/.exec(new URLSearchParams(location.hash.slice(1)).get('race')||'')
 if(match)return {mode:Number(match[1]),code:match[2]}
}
export function athletics(api,s,ui,motion,origin,card){
 const dial=shift(),field=raceField(),cam=cameraRig()
 const dlg=document.createElement('dialog')
 dlg.id='meet';dlg.setAttribute('aria-label','重返善高 · 田径场')
 document.body.append(dlg)
 let game=null,queued=null,pending=false,down=false,deadline=0
 let modal='',mode=100,toggle=store.get('tapRun')===true,timeout=0,joinAt=0
 let result,stamp,offline=false,resumeID,closing=false,pose,frame,t=0
 let lastCue='',lastStep='',pressed=null,clip=null,finishedAt=0,frozen=0
 const on=()=>dlg.open
 const send=(op,data)=>s.send({t:'race',op,game:game?.game,...data})
 function show(next,html){
  const changed=modal!==next
  modal=next
  const scroll=dlg.firstElementChild?.scrollTop||0
  const item=dlg.contains(document.activeElement)?document.activeElement.dataset.rk:null
  dlg.dataset.kind=next
  dlg.innerHTML=html
  if(!on())dlg.showModal()
  if(!changed&&dlg.firstElementChild)dlg.firstElementChild.scrollTop=scroll
  if(next==='run'||next==='pending'){
   dlg.focus({preventScroll:true})
  }else if(!changed&&item){
   const b=Array.from(dlg.querySelectorAll('button')).find(x=>x.dataset.rk===item)
   if(b&&!b.disabled)b.focus({preventScroll:true})
  }else dlg.querySelector('.rkSolid')?.focus({preventScroll:true})
 }
 function notice(msg){
  if(!on())return ui.notice(msg)
  let note=dlg.querySelector('.rkNotice')
  if(!note){note=document.createElement('div');note.className='rkNotice';note.setAttribute('role','status');dlg.append(note)}
  note.textContent=msg
  clearTimeout(timeout);timeout=setTimeout(()=>note.remove(),3370)
 }
 function menu(){
  show('menu',brochure(mode,toggle,motion.sound))
 }
 function open(n=100){
  if(game||pending)return false
  if(!motion.loaded||!s.ready){ui.notice('校园连接恢复后再来跑。');return false}
  mode=n===400?400:100
  if(!venue(motion.getPose())||motion.seat){
   if(!ui.goTo(entrance(mode)))return false
  }else{
   if(ui.on())ui.close()
   api.stop()
  }
  closing=false
  menu()
  return true
 }
 function nearby(p,list,chair){
  if(!chair&&venue(p))list.push({t:'race',id:here(p),label:'百米短跑 · 一圈接力',d:0,score:1.73})
 }
 function begin(op,extra){
  if(!s.ready||pending||game)return
  pending=true;joinAt=now()
  show('pending','<div class="rkWait">正在去起跑线…</div>')
  if(!send(op,{mode,...extra})){pending=false;menu()}
 }
 function visit(id,n){
  if(open(n))begin('visit',{id})
 }
 function match(mode,host){queued={mode,host}}
 function arrive(){
  const plan=queued||invite()
  if(!plan||!motion.loaded||!s.ready||on())return false
  queued=null
  history.replaceState(null,'',location.pathname+location.search)
  if(open(plan.mode)){
   if('host' in plan)begin('match',{host:plan.host})
   else if(codeOK(plan.code))begin('join',{code:plan.code})
  }
  return true
 }
 function clear(){
  if(on()){ui.hideCard();dlg.close()}
  field.set(0);s.runActors=null;dial.clear();cam.reset()
  clearTimeout(resumeID)
  dlg.innerHTML='';modal='';game=null;pose=frame=clip=null
  pending=closing=offline=down=false;pressed=null;queued=null;lastCue=lastStep=''
  api.invalidate()
 }
 function left(p,message){
  clear()
  if(p&&motion.loaded){
   if(!api.go(p,false))api.go(entrance(mode),true)
   motion.sendLocation(true)
  }
  if(message)ui.notice(message,3800)
 }
 function leave(){
  queued=null
  if(game||pending){
   if(!s.ready)return left(entrance(mode))
   closing=true
   if(game)send('leave')
   return
  }
  if(on())clear()
 }
 function halt(){
  const ask=$('rkAsk')
  if(!ask||!game)return
  if(ask.hidden){release();ask.innerHTML=confirmExit(game);ask.hidden=false}
  else {ask.hidden=true;ask.innerHTML='';dlg.focus({preventScroll:true})}
 }
 function anchor(){
  if(!frame)return null
  const i=frame.mode===400?running(frame):-1
  const lane=i>=0?i:frame.mode===400?frame.rows.length-1:game.me
  return s.runActors?.get(game.group[lane]?.id)||position(frame,lane,t)
 }
 function setup(gl){field.setup(gl)}
 function roster(){
  show('lobby',rollCall(game,toggle,motion.sound))
 }
 function results(){
  clip=null
  show('done',timesheet(game,result,dial.verified))
 }
 function state(m){
  const fresh=game?.game!==m.game
  const warm=game?.phase==='run'&&!m.paused&&m.phase==='run'&&!game.paused
  if(!game&&motion.loaded){
   if(ui.on())ui.close()
   motion.stand(true);api.stop()
   api.go(entrance(m.mode),true)
  }
  clearTimeout(resumeID)
  if(fresh){
   cam.reset();clip=null;lastCue=lastStep=''
   finishedAt=0;result=null;stamp=null
  }
  if(m.phase==='run'&&(!warm||fresh)){pressed=null;down=false}
  pending=offline=false
  dial.reset(m,s.rtt,true);game=m;mode=m.mode
  if(closing){send('leave');return}
  const h=m.h||heat(m.mode,m.group.length)
  const when=now()
  field.set(m.mode,m.me,h.rows)
  deadline=when+(m.paused?m.left:m.until)
  if(m.phase==='lobby')roster()
  if(m.phase==='run'){
   if(modal!=='run'||fresh){
    ui.hideCard()
    show('run',view(m,cam.name,toggle))
   }
  }
  if(m.phase==='done'){
   if(!result){
    result=keep(m.h,m.me);stamp=new Date()
    finishedAt=when+595;pressed=null;down=false
    motion.fx('clap',.1,Math.min(4,m.group.length))
   }
   if(modal==='done')results()
  }
  if(!s.runActors)s.runActors=new Map()
  tick(false)
 }
 function event(m){
  if(m.t==='offline'){
   if(game?.phase==='run'){
    frozen=dial.clock();offline=true;pressed=null;down=false
   }else if(on())clear()
   return false
  }
  if(m.t==='ended'||m.t==='denied'){if(on()||game)clear();return false}
  if(m.t==='welcome'&&game&&offline){
   clearTimeout(resumeID)
   resumeID=setTimeout(()=>{if(game&&offline&&s.ready)left(entrance(mode),'本轮保留时间已过')},3600)
  }
  if(m.t==='error'&&m.request==='race'){
   if(game&&offline){left(entrance(mode),m.message);return true}
   if(!game&&pending){pending=false;if(!closing)menu();else clear()}
   closing=false;notice(m.message);return true
  }
  if(m.t!=='race')return false
  if(m.op==='probe'){send('echo',{n:m.n});return true}
  if(m.op==='resume'){
   if(offline&&game?.game===m.game)send('resume',{game:m.game})
   return true
  }
  if(m.op==='state')state(m)
  else if(m.op==='out')left(m.pose,m.message)
  else if(game&&m.game===game.game){
   if(m.op==='sync'||m.op==='clock')dial.reset(m,s.rtt,false)
   if(m.op==='press')dial.edge(m)
  }
  return true
 }
 // A replay is reconstructed from accepted edges in memory. It never
 // sends a movement packet, overwrites a result or creates an NPC.
 function replay(i){
  if(game?.phase!=='done'||!dial.verified)return
  const row=game.h.rows[i]
  if(!row)return
  const end=row.finish
  const from=Math.max(0,end-2680)
  const speed=clip?.speed||.4
  if(!clip){cam.reset();cam.next();cam.next()}
  clip={i,from,to:end+1260,end,speed,at:from,stamp:now(),hold:false}
  show('film',player(game))
  $('rkAngle').textContent=cam.name
  $('rkPoint').textContent=passesBaton(game.h,i)?(i+1)+' → '+(i+2)+' 棒':'终点慢放'
  dlg.querySelector('[data-rk=speed]').textContent=speed+' ×'
  dlg.querySelector('[data-rk=play'+i+']')?.classList.add('rkBright')
 }
 function playTime(){
  const q=clip,time=now()
  if(!q.hold)q.at=Math.min(q.to,q.at+Math.min(160,time-q.stamp)*q.speed)
  q.stamp=time
  if(q.at===q.to&&!q.hold)paused(true)
  $('rkBar').value=(q.at-q.from)*1000/(q.to-q.from)
  $('rkReplay').textContent=(q.at/1000).toFixed(3)+' 秒'
  return q.at
 }
 function paused(b){
  if(!clip)return
  clip.hold=b;clip.stamp=now()
  if(!b&&clip.at>=clip.to)clip.at=clip.from
  dlg.querySelector('[data-rk=pause]').textContent=b?'播放':'暂停'
 }
 function tick(off){
  if(pending&&now()-joinAt>9100&&modal==='pending'){
   notice('连接还没回应，按 Esc 返回。')
   joinAt=now()
  }
  if(!game||off)return false
  if(closing&&game.phase==='lobby'&&modal!=='lobby')return true
  if(game.phase==='done'&&modal!=='done'&&!clip&&now()>=finishedAt)results()
  t=clip?playTime():offline?frozen:dial.clock()
  frame=clip?dial.film(t):dial.predict(t)
  const all=s.runActors||(s.runActors=new Map())
  all.clear()
  for(const [i,p] of game.group.entries())if(p.id&&!p.retired)all.set(p.id,position(frame,i,t))
  pose=anchor()
  field.update(frame,t,game.phase!=='lobby')
  if(modal==='lobby'||modal==='done')againIn(deadline)
  if(modal==='run'){
   const feedback=pace(game,frame,t,toggle,offline,deadline)
   if(!offline&&!game.paused){
    if(feedback.label!==lastCue){
     if(feedback.label==='跑')motion.fx('gun')
     else if(/^[123]$/.test(feedback.label))motion.fx('ready')
     lastCue=feedback.label
    }
    if(feedback.move!==lastStep){
     if(feedback.move==='回气')motion.fx('breeze')
     else if(feedback.move==='接棒区'||feedback.move==='交棒'||feedback.move==='压线')motion.fx('catchStar')
     lastStep=feedback.move
    }
   }
  }
  return true
 }
 function camera(c){
  return cam.draw(c,frame,game.me,t,modal==='lobby'||modal==='done',!!clip)
 }
 function input(value){
  if(offline||!s.ready||modal!=='run'||game?.phase!=='run'||game.paused||closing)return false
  const request=dial.input(value)
  if(!request)return false
  if(value!==2)down=value
  send(request.op,request)
  api.invalidate()
  return true
 }
 function push(){
  if($('rkPush')?.disabled)return
  input(toggle?!down:true)
 }
 function release(){
  pressed=null
  if(down)input(false)
  down=false
 }
 function back(){
  if(modal==='film')return results()
  if(modal==='run'&&game?.phase==='run')return halt()
  if(modal==='pending'){closing=true;dlg.close();return}
  leave()
 }
 function lens(){
  if(modal!=='film'&&modal!=='run')return
  $('rkAngle').textContent=cam.next()
  api.invalidate()
 }
 function key(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return
  const code=e.code
  if(code==='Escape'){e.preventDefault();if(!e.repeat)back();return}
  if((modal==='run'||modal==='film')&&['Space','KeyV','KeyF','KeyR'].includes(code)){
   e.preventDefault()
   if(e.repeat)return
   if(code==='KeyV')return lens()
   if(modal==='film'){
    if(code==='Space')paused(!clip.hold)
    if(code==='KeyR')replay(clip.i)
   }else if(code==='Space')push()
   else if(code==='KeyF')input(2)
   return
  }
  if(modal==='done'&&code==='Enter'&&!e.repeat&&e.target===dlg){
   e.preventDefault();action('again')
  }
 }
 function action(k){
  if(!on())return
  if(k==='lens')return lens()
  if(k==='exit')return leave()
  if(k==='quit'||k==='stay')return halt()
  if(k==='toggle'||k==='sound'){
   if(k==='toggle'){toggle=!toggle;store.set('tapRun',toggle)}
   else if(motion.audio(!motion.sound))motion.fx('ready')
   return game?roster():menu()
  }
  if(!game){
   if(k==='100'||k==='400'){mode=Number(k);menu()}
   if(k==='solo')begin('practice')
   if(k==='invite')begin('create')
   return
  }
  if(k==='card'&&game.code)return card(origin()+'/#race='+mode+'-'+game.code)
  if(k==='list'&&game.phase==='lobby'&&game.me===0){
   if(game.open||confirm('向公开局展示场地和人数？任何同学都能加入，加入后彼此可见昵称。'))send('list',{open:!game.open})
   return
  }
  if(k==='gun'&&game.phase==='lobby')return send('gun')
  if(k==='finish')return input(2)
  if(k==='again'&&game.phase==='done'&&!game.group[game.me].again)return send('again')
  if(k==='ticket'&&result){
   const canvas=ticket(game.h,game.me,result,stamp)
   canvas.toBlob(blob=>deliverPicture(blob,'重返善高_田径场_'+mode+'米.png',()=>{},{preview:true,
    title:'田径场 · 成绩单',tip:'按每 25 米的分段计时生成，图中没有同学昵称。'}),'image/png')
  }
  if(k==='film')return replay(mode===400&&game.group.length>1?Math.min(game.group.length-2,game.me):game.me)
  if(!clip)return
  if(k==='more')replay(clip.i)
  if(/^play[0-3]$/.test(k))replay(Number(k.at(-1)))
  if(k==='pause')paused(!clip.hold)
  if(k==='back')results()
  if(k==='speed'){
   clip.speed=clip.speed===1?.25:clip.speed===.25?.4:1
   dlg.querySelector('[data-rk=speed]').textContent=clip.speed+' ×'
  }
 }
 dlg.addEventListener('input',e=>{
  if(clip&&e.target.id==='rkBar'){
   paused(true)
   clip.at=clip.from+(clip.to-clip.from)*Number(e.target.value)*.001
  }
 })
 dlg.addEventListener('click',e=>{
  const b=e.target.closest('[data-rk]')
  if(!b||b.disabled)return
  if(b.dataset.rk==='push'){
   if(e.detail===0)input(!down)
   return
  }
  action(b.dataset.rk)
 })
 dlg.addEventListener('pointerdown',e=>{
  const b=e.target.closest('#rkPush')
  if(e.button!==0||!b||b.disabled||pressed!=null)return
  e.preventDefault()
  b.setPointerCapture(e.pointerId);pressed=e.pointerId
  push()
 })
 function up(e){
  if(pressed!==e.pointerId)return
  pressed=null
  if(!toggle||e.type==='pointercancel')release()
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])dlg.addEventListener(type,up)
 function blur(){if(on())release()}
 addEventListener('blur',blur)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
 addEventListener('keyup',e=>{
  if(!on()||e.code!=='Space')return
  if(!toggle&&modal==='run')release()
 },true)
 dlg.addEventListener('cancel',e=>{e.preventDefault();back()})
 return {on,key,arrive,invite,nearby,open,match,visit,setup,tick,event,camera,leave,
  get active(){return !!game},get anchor(){return pose},
  get phase(){return game?.phase},get state(){return game},get frame(){return frame},get time(){return t}}
}
