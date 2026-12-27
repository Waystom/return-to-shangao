import {footballMap} from './football-map.mjs'
import {invitationCard} from './postcard.mjs'
import {icon} from './icons.mjs'
import {footballArt} from './football-art.mjs'
import {activeBall,closeEnough,playingArea,watching,range,sideOf,goalArea,backLine,angleDiff,bearing,travel,ground,radius,north,
 speed,cx,cy,goalY,startSpot,powerAt} from '../../shared/football.mjs'

const $=id=>document.getElementById(id)
const tap=(k,name,title)=>'<button data-kick="'+k+'" aria-label="'+title+'" title="'+title+'">'+icon(name)+'</button>'
function display(){
 const hud=document.createElement('section')
 hud.id='kickHUD';hud.hidden=true;hud.setAttribute('aria-label','操场踢球')
 hud.innerHTML='<header><div id="kickScore"><span>南门 <b>0</b></span><i>'+icon('kick')+'</i><span><b>0</b> 北门</span></div><div id="kickLine"></div></header>'+
  '<div id="kickActions">'+tap('link','share','邀请同学踢球')+tap('chat','chat','附近聊天')+tap('view','view','切换视角 V')+tap('sound','sound','开关声音 B')+'<button data-kick="exit" title="离场 Esc">离场</button></div>'+
  '<div id="kickBanner" role="status" hidden><strong></strong><small></small></div>'+
  '<div id="kickHint"><span></span><div id="kickMeter" hidden><i></i><b></b></div></div>'+
  '<div id="kickPad"><button data-kick="serve"><span>点球</span><kbd>R</kbd></button><button data-kick="chase">追球<kbd>Z</kbd></button>'+
  '<button data-kick="pass"><span>短传</span><kbd>Q</kbd></button><button data-kick="shoot">射门<kbd>空格</kbd></button></div>'
 document.body.append(hud)
 return hud
}
const set=(e,v)=>{if(e.textContent!==v)e.textContent=v}
const ctrl={KeyM:'radar',KeyZ:'chase',KeyQ:'pass',KeyR:'serve',Space:'shoot',KeyB:'sound',Escape:'exit'}
export function football(api,s,ui,motion,goTo){
 const hud=display(),button=k=>hud.querySelector('[data-kick="'+k+'"]')
 const banner=$('kickBanner'),hint=$('kickHint').firstChild,meter=$('kickMeter'),score=hud.querySelectorAll('#kickScore b')
 const radar=footballMap(hud,s)
 const saves=new Map(),saved=s.saveActors=new Map()
 const strokes=new Map(),kicks=s.kickActors=new Map()
 let active=false,pending=false,st=null,now=0,local=null,scene,art,charge=null,last=0,lag=0,flash=0,seat=false
 let share,guarding=null,chasing=false,hold=false,reset=0,shown=false,rejoin=false
 const send=op=>s.send({t:'pitch',op})
 const linked=()=>location.hash==='#kick=field'
 function setup(root){scene=root}
 function join(){
  if(!s.ready||ui.hunt.inGame||ui.court.playing||ui.court.joining)return
  if(motion.seat)motion.stand(true)
  api.stop()
  motion.arrival();motion.sendLocation(true)
  pending=send('join')
 }
 function arrive(){
  if(!linked())return false
  history.replaceState(null,'',location.pathname+location.search)
  if(goTo(startSpot())){seat=true;join()}
  return true
 }
 function nearby(p,list){
  if(!active&&playingArea(p,.45))list.push({t:'pitch',id:'football',label:st?.n?'加入踢球 · '+st.n+' 人':'操场踢球',d:0,score:2.42})
 }
 function disarm(){
  charge=guarding=null;chasing=hold=false
  button('shoot').classList.remove('held');button('chase').classList.remove('held')
 }
 function show(on){
  if(on===shown)return
  shown=on;hud.hidden=!on
  document.body.toggleAttribute('data-kicking',on)
  if(!on)disarm()
 }
 function leave(){
  share?.();share=null
  if((active||pending)&&s.ready)send('leave')
  pending=active=seat=rejoin=false
  if(st)st.active=false
  show(false)
 }
 function say(title,small='',ms=1720){
  banner.hidden=false
  set(banner.firstChild,title);set(banner.lastChild,small)
  flash=performance.now()+ms
 }
 function launch(op){
  if(!active||!s.ready||hud.hidden)return
  const p=motion.getPose()
  if(op==='exit')return leave()
  if(op==='radar')return radar.toggle()
  if(op==='view')return motion.action('view')
  if(op==='sound'){const enabled=motion.audio(!motion.sound);ui.notice(enabled?'声音已开启':'声音已关闭');return}
  if(op==='chat'){api.stop();ui.open('chat');return}
  if(op==='link'){
   const url=location.origin+location.pathname+'#kick=field'
   api.stop();disarm()
   share?.();share=invitationCard(url)
   return
  }
  if(op==='chase'){
   guarding=null
   if(!local)return
   if(closeEnough(p,local)&&speed(local)<1){
    const dir=sideOf(local)
    api.faceKick(bearing(local,{x:cx,y:cy+dir*goalY}),-.234)
    return
   }
   hold=chasing=true;button('chase').classList.add('held');return
  }
  if(st.lock)return
  if(op==='serve'){
   if(st.n>1){
    if(guarding){guarding=null;return}
    disarm()
    guarding=backLine(sideOf(p))
    say('回到球门前','左右移动挡住来球',1670)
    return
   }
   if(performance.now()-reset<550)return
   reset=performance.now();disarm()
   const dir=sideOf(p)
   if(goTo(startSpot(dir)))send('serve')
   return
  }
  if(!local||!closeEnough(p,local)){
   say(local?.h>1.2?'等球落下来':'先到球边','按住追球，靠近再出脚',1060);return
  }
  guarding=null
  if(op==='shoot'&&charge==null){
   motion.sendLocation(true)
   if(send('prepare')){charge=performance.now();button(op).classList.add('held')}
  }else if(op==='pass'){
   motion.sendLocation(true);send('pass');disarm()
  }
 }
 function release(op){
  if(op==='shoot'&&charge!=null){
   charge=null;button('shoot').classList.remove('held')
   if(active&&!hud.hidden&&s.ready){motion.sendLocation(true);send('shoot')}
  }else if(op==='chase'){
   chasing=hold=false;button('chase').classList.remove('held')
  }
 }
 for(const el of hud.querySelectorAll('button')){
  const op=el.dataset.kick
  if(op==='shoot'||op==='chase'){
   el.onpointerdown=e=>{
    if(e.button!==0)return
    e.preventDefault();el.setPointerCapture(e.pointerId);launch(op)
   }
   el.onpointerup=()=>release(op)
   el.onpointercancel=disarm
   el.onlostpointercapture=()=>{if(el.matches('.held'))disarm()}
   el.onclick=e=>{if(e.detail===0&&charge==null){launch(op);release(op)}}
  }else el.onclick=()=>{el.blur();launch(op)}
 }
 $('render').addEventListener('webglcontextlost',disarm)
 addEventListener('blur',disarm)
 document.addEventListener('visibilitychange',()=>{if(document.hidden)disarm()})
 function key(e){
  if(!active||hud.hidden)return false
  if(e.target===hud.querySelector('header')&&['Enter','Space'].includes(e.code)){
   e.stopImmediatePropagation();e.preventDefault()
   if(!e.repeat)radar.toggle()
   return true
  }
  if(/^(Key[WASD]|Arrow)/.test(e.code))guarding=null
  const op=ctrl[e.code]
  if(!op&&!/^(Key[EMCGHJLPX]|Digit[1-5])$/.test(e.code))return false
  e.preventDefault();e.stopImmediatePropagation()
  if(op&&!e.repeat)launch(op)
  return true
 }
 addEventListener('keyup',e=>{if(ctrl[e.code])release(ctrl[e.code])},true)
 function event(m){
  if(m.t==='ended'||m.t==='offline'){
   share?.();share=null;radar.change(null)
   if(m.t==='ended'){rejoin=active=pending=seat=false;show(false);st=local=null;return}
   rejoin=active;pending=active=seat=false;show(false);st=local=null;return
  }
  if(m.t==='welcome'&&m.reconnect&&rejoin){
   rejoin=false
   if(api.opened()&&playingArea(motion.getPose()))queueMicrotask(join)
  }
  if(m.t==='error'&&m.request==='pitch'){
   pending=seat=false;disarm();ui.notice(m.message,1480);return true
  }
  if(m.t!=='pitch')return false
  if(m.op==='empty'||m.op==='left'){
   radar.change(null)
   if(m.op==='empty')st=local=null
   if(active&&m.op==='left')ui.notice('离开了草坪，在场边可以继续看球')
   if(st)st.active=false
   active=false;show(false);api.invalidate();return true
  }
  if(m.op!=='state')return true
  radar.change(m)
  now=performance.now()
  const first=!active&&m.active
  active=m.active
  if(active)pending=false
  const age=now-last;last=now
  if(m.hit||!local||age>450||Math.hypot(local.x-m.b.x,local.y-m.b.y,local.h-m.b.h)>1.6){
   local={...m.b};lag=0
  }else lag=.094
  st=m
  if(first){
   disarm();flash=0
   if(seat&&m.n>1){
    const p=startSpot()
    p.x+=(m.n%2?1:-1)*Math.ceil((m.n-1)/2)*2.35;p.y+=2.42
    p.yaw=bearing(p,m.b)
    goTo(p)
   }
   seat=false
   say(m.n>1?'草坪上有 '+m.n+' 个人':'瞄准金环','按住射门蓄力，在金色区间松手',2700)
  }
  const hit=m.hit
  if(hit){
   const p=motion.getPose(),d=range(p,m.b)
   const pan=Math.sin(bearing(p,m.b)-p.yaw)
   if(hit.who&&['shoot','pass','stop'].includes(hit.kind))strokes.set(hit.who,now)
   if(hit.kind==='save'&&hit.who)saves.set(hit.who,now)
   if((active||d<29)&&!ui.hunt.inGame&&!api.reading()){
    if(hit.kind==='save'||hit.kind==='catch')motion.fx('kick',pan,d+5)
    if(hit.kind==='post')motion.fx('post',pan,d)
    if(hit.kind==='shoot'||hit.kind==='pass'||hit.kind==='stop')motion.fx('kick',pan,d+(hit.kind==='shoot'?0:5))
    if(hit.kind==='goal')motion.fx('palm',pan)
   }
   if(active){
    if(hit.kind==='shoot'||hit.kind==='pass'||hit.kind==='stop'){charge=null;button('shoot').classList.remove('held')}
    if(hit.kind==='save'||hit.kind==='catch'){
     disarm()
     const you=hit.who===s.id
     say(hit.kind==='save'?(you?'扑救成功！':'球被扑出了！'):(you?'接住了':'球被拦下了'),you?'短传给同学，或自己射门':'',980)
    }
    if(hit.kind==='goal'||hit.kind==='out'){
     disarm()
     const player=hit.who===s.id?'你':s.players.get(hit.who)?.name||'同学'
     if(hit.kind==='goal')say(hit.bull?'正中金环！':north(hit.dir)+'进球！',player+'　·　'+hit.d.toFixed(1)+' 米　·　'+(m.n===1?'连进 '+m.streak+' 球':'中圈重新开球'),2180)
     else say('出界了',m.n===1?'稍后重新摆球':'从场边继续',1420)
    }else if(hit.kind==='post')say('打在门框上！','还能补射',1000)
    else if(hit.kind==='shoot'){flash=0;if(hit.who===s.id)say('出脚 '+Math.round(hit.speed*3.6)+' km/h','',560)}
   }
  }
  api.invalidate();return true
 }
 function drawHud(p,now,force){
  const d=range(p,local),near=closeEnough(p,local)
  set(score[0],String(st.score[0]));set(score[1],String(st.score[1]))
  const solo=st.n===1
  set($('kickLine'),solo?'单人练习　·　金环 '+st.aims+' 次':st.n+' 人在场　·　自由传接')
  set(button('serve').firstChild,solo?'点球':guarding?'取消':'回防')
  button('sound').setAttribute('aria-pressed',String(motion.sound))
  set(button('pass').firstChild,speed(local)>3.1||local.h>radius+.1?'停球':'短传')
  const label=near&&speed(local)<1?'对门':'追球'
  if(!hold&&button('chase').firstChild.nodeValue!==label)button('chase').firstChild.nodeValue=label
  if(now>=flash)banner.hidden=true
  const a=angleDiff(bearing(p,local),p.yaw)
  const toward=Math.abs(a)<.37?'↑':a<0?'←':'→'
  meter.hidden=force==null
  if(force!=null)meter.firstChild.style.transform='scaleX('+force+')'
  const target=radar.draw(p,local,near,st,now)
  const coarse=matchMedia('(pointer:coarse)').matches
  set(hint,st.lock?solo?'稍后继续练习':st.net?'回中圈开球':'场边继续':force!=null?
   Math.round(force*100)+'%  ·  '+(force<.59?'继续蓄力':force>.86?'小心打高':'松手射门'):
   guarding?'跑向球门　·　再按一次取消':!solo&&goalArea(p)&&!near?'左右移动拦球　·　'+Math.round(d)+' 米':
   near?speed(local)>3.1||local.h>radius+.1?'点停球键把球停下':target?(coarse?'短传给 ':'Q 短传给 ')+target:(coarse?'滑动瞄准 · 按住射门':'拖动瞄准 · 长按空格射门'):
   toward+'　球距 '+Math.round(d)+' 米　·　'+(coarse?'按住追球':'按住 Z 追球'))
 }
 function tick(dt,off){
  now=performance.now()
  for(const [id,at] of saves){
   const phase=(now-at)/655
   if(phase>1){saved.delete(id);saves.delete(id)}else saved.set(id,phase)
  }
  for(const [id,at] of strokes){
   const phase=(now-at)/490
   if(phase>1){kicks.delete(id);strokes.delete(id)}else kicks.set(id,phase)
  }
  if(!scene||!st&&!art)return false
  const p=motion.getPose()
  const live=st&&local&&s.ready&&!ui.hunt.inGame&&!ui.court.playing&&!off&&watching(p)
  if(active&&(!playingArea(p)||ui.hunt.inGame||ui.court.playing))leave()
  show(!!(active&&live&&!api.busy()&&!ui.on()&&!document.querySelector('dialog[open]')))
  if(!live){art?.show(null);return false}
  art??=footballArt(scene)
  if(lag>0){
   const alpha=Math.min(dt/lag,1);lag-=dt
   for(const k of ['x','y','h','vx','vy','vh'])local[k]+=alpha*(st.b[k]-local[k])
  }
  if(now-last<274&&(!st.lock||st.net)){
   travel(local,dt,st.net)
   if(lag>0)travel(st.b,dt,st.net)
  }
  if(hud.hidden&&(charge!=null||hold))disarm()
  if(guarding){
   if(!active||hud.hidden||st.n<2)guarding=null
   else if(range(p,guarding)<.22){api.faceKick(guarding.yaw,-.128);guarding=null}
   else api.seekBall(guarding,dt,.07)
  }
  if(chasing){
   api.seekBall(local,dt)
   if(range(p,local)<1.24&&speed(local)<.04)chasing=false
  }
  if(charge!=null&&now-charge>4230)disarm()
  const force=charge!=null?powerAt(now-charge):null
  art.show(local,st,p,force,now)
  if(!hud.hidden)drawHud(p,now,force)
  return active||activeBall(local)||lag>0||strokes.size>0||saves.size>0
 }
 return {event,arrive,linked,setup,nearby,join,leave,key,tick,get active(){return active},
  ...( __LOCAL_TEST__ ?{state:()=>({b:local,n:st?.n,lock:st?.lock,score:st?.score,force:charge,aims:st?.aims,shown})}:{} )}
}
