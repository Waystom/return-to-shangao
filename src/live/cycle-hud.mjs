import {icon,esc} from './icons.mjs'
import {streetCredit} from './framing.mjs'
import {length,stage,stops,vicinity} from '../../shared/bike.mjs'

const $=id=>document.getElementById(id)
const button=(k,title,style='',attributes='')=>'<button type="button" data-cycle="'+k+'" class="'+style+'" '+attributes+'>'+title+'</button>'
const iconBtn=(k,key,title)=>button(k,icon(key),'cycleIcon','title="'+title+'" aria-label="'+title+'"')
export const meters=n=>n<1000?Math.round(n)+' 米':(n/1000).toFixed(2)+' 公里'
const title=(headline,travel)=>'<header class="huntHero" style="--shot:url(assets/break/bike.webp)"><div><small>'+travel+'</small><h2>'+headline+'</h2></div>'+
 button('close',icon('x'),'huntClose','aria-label="关闭"')+'</header>'
const foot=(buttons,hint='')=>'<footer><div role="status" class="huntAlert"></div><div class="huntBtns">'+buttons+'</div>'+(hint?'<p>'+hint+'</p>':'')+'</footer>'
export const viaLink=code=>location.origin+location.pathname+'#ride='+code

export function saddle({from,at,d,code},guest){
 const list=at!=null?[['along','沿途 · '+vicinity(at),at],...stops]:stops
 const nick='<label class="huntNick">访客昵称<input id="rideNick" maxlength="8" autocomplete="off" spellcheck="false" placeholder="选填，别用真实姓名"></label>'
 const stop=list.find(p=>p[0]===from)||stops[0]
 const text=stop[2]===length?'骑回学校':stop[2]===0?'从校门出发':'从这里上车'
 const rideFrom='<div class="cycleFrom"><label>上车地点<select id="rideStart">'+list.map(([id,name,x])=>'<option value="'+id+'"'+(id===from?' selected':'')+'>'+esc(name)+' · '+meters(x)+'</option>').join('')+'</select></label>'+
  '<label>方向<select id="rideDirection"'+(stop[2]===0||stop[2]===length?' disabled':'')+'><option value="1">去绝味</option><option value="-1"'+(d<0?' selected':'')+'>回校门</option></select></label></div>'
 return title(code?'同学在路上等你':'放学骑一程','北校门　/　人民大道　/　施家路')+
  '<div class="huntSheet">'+(code?'':rideFrom)+
  '<p class="huntIntro">'+(code?'两辆车并肩走，随时都能按铃和刹车。领骑的同学控制速度，也能把领骑交给你。':'全程约 1.8 公里，正常骑约六分钟。沿路自动转弯，随时能停下来拍照、写故事。上车后可以约一位同学并肩骑。')+'</p>'+
  (guest?nick:'')+'</div>'+
  foot((code?button('solo','自己骑','subtle'):'')+button('start',icon('bike')+(code?'加入同行':text),'main'),'校外部分街景、店面和站点按资料估建，欢迎校友指正。')
}

export function shareRide(code){
 return title('一起骑到哪儿？','放学骑一程　/　两人同行')+
  '<div class="huntSheet"><div class="huntLine"><b>发给一位同学</b>'+button('reset','换链接','small')+'</div>'+
  '<textarea id="rideURL" rows="3" aria-label="同行链接" readonly>'+esc(viaLink(code))+'</textarea><div class="directCall" data-call-list="play" hidden></div>'+
  '<p class="huntIntro">同学加入时会出现在你身边。邀请仅限一人使用，换链接、下车或对方加入后失效。骑行位置对沿途同学可见。</p></div>'+
  foot(button('card',icon('qr')+'邀请卡','subtle')+button('copy',icon('share')+'复制同行链接','main'))
}

export function parking(p,offline,best){
 const n=meters(Math.max(0,p.meters-p.start))
 return title('在这里下车？',esc(vicinity(p.s))+'　/　已骑 '+n)+
  '<div class="huntSheet">'+
  '<div class="huntLine"><b>本次 '+n+'</b><span>本机最远 '+meters(Math.max(best,p.meters-p.start))+'</span></div>'+
  (offline?'<p class="huntIntro">暂时离线，已为你停车。可以等候重连，或在这里返回步行。</p>':
    '<div class="huntBtns">'+button('film',icon('camera')+'下车拍照','subtle')+button('story',icon('story')+'下车写故事','subtle')+'</div>'+
    button('read',icon('book')+'下车看沿街故事','subtle mileExit')+
    '<p class="huntIntro">下车后，打开「更多」里的「放学骑行」可以从沿途继续。'+(p.people.length>1?'同行会结束，同学可以自己继续骑。':'')+'</p>')+'</div>'+
  foot(button('close','留在车上','subtle')+button('leave',icon('walk')+'就地下车','main'))
}
const gears=[['slow','慢骑','1'],['ride','巡航','2'],['rush','快骑','3'],['stop','刹车','空格']]
const strip='<div id="cycleTrack" aria-hidden="true"><i></i>'+stops.map(t=>'<b style="left:'+t[2]*100/length+'%"></b>').join('')+'<span></span></div>'
const update=(el,value)=>{if(el.textContent!==value)el.textContent=value}
export function handlebars(action,look,motion){
 const hud=document.createElement('div')
 hud.id='cycleHUD';hud.hidden=true
 hud.innerHTML='<div id="cycleDrag"></div>'+
  '<div id="cycleStatus"><div id="cycleNext"><span></span><strong></strong></div>'+strip+'<div id="cycleTotal"><b>北校门</b><span></span><b>绝味</b></div></div>'+
  '<div id="cycleTools">'+iconBtn('audio','sound','环境音 · B')+iconBtn('view','view','切换视角 · V')+
  button('invite',icon('share')+'约同学')+button('pass','换领骑')+button('park','下车')+'</div>'+
  '<output id="cycleFlash" role="status" hidden></output><div id="cycleSeat"></div>'+
  '<div id="cycleBar"><div id="cycleSpeed"><strong>0</strong><span>km/h</span></div>'+
  button('turn',icon('reverse')+'<span>掉头</span>','','aria-label="停稳掉头" title="停稳掉头 · R"')+
  '<div id="cycleGears">'+gears.map(([k,label,key])=>button(k,label+'<kbd>'+key+'</kbd>')).join('')+'</div>'+
  button('ring',icon('chime')+'<span>车铃</span>','','title="按铃 · E" aria-label="按响车铃"')+'</div>'+
  '<div id="cycleCredit">'+streetCredit+'</div>'
 document.body.append(hud)
 const next=$('cycleNext'),line=$('cycleTrack'),sum=$('cycleTotal').querySelector('span'),speed=$('cycleSpeed').querySelector('strong')
 const status=$('cycleSeat'),toast=$('cycleFlash')
 const buttons=Object.fromEntries([...hud.querySelectorAll('[data-cycle]')].map(b=>[b.dataset.cycle,b]))
 let timer=0,ptr=null,flashUntil=0,prev=-1
 function flash(txt,ms=2370){
  clearTimeout(timer)
  toast.textContent=txt;toast.hidden=!txt
  timer=setTimeout(()=>toast.hidden=true,ms)
 }
 const area=$('cycleDrag')
 area.onpointerdown=e=>{
  if(ptr||e.button!==0)return
  area.setPointerCapture(e.pointerId);ptr={x:e.clientX,y:e.clientY,id:e.pointerId}
 }
 area.onpointermove=e=>{
  if(ptr?.id!==e.pointerId)return
  look((e.clientX-ptr.x)/Math.min(630,innerWidth),(e.clientY-ptr.y)/Math.min(630,innerHeight))
  ptr.x=e.clientX;ptr.y=e.clientY
 }
 area.onlostpointercapture=()=>ptr=null
 hud.onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)action(b.dataset.cycle)}
 function sound(){
  buttons.audio.setAttribute('aria-pressed',String(motion.sound))
  buttons.audio.innerHTML=icon(motion.sound?'sound':'silent')
 }
 function show(on){
  prev=-1;hud.hidden=!on
  if(on)sound()
  else{ptr=null;flash('')}
 }
 function draw(p,waiting,force=false){
  const now=performance.now()
  if(!force&&prev>0&&now-prev<93)return
  prev=now
  const dest=stage(p.s,p.d),left=Math.abs(p.s-dest[2]),end=(p.d===1?length-p.s:p.s)<.01
  update(next.firstElementChild,end?'已抵达':p.d===1?'下一站':'回程')
  update(next.lastElementChild,dest[1]+(end?'':' · '+meters(left)))
  update(speed,(p.v*3.6).toFixed(p.v>=2.78?0:1))
  update(sum,'已骑 '+meters(Math.max(0,p.meters-p.start)))
  line.style.setProperty('--p',(p.s*100/length).toFixed(3)+'%')
  line.dataset.reverse=p.d===-1?'yes':'no'
  const leading=p.lead===p.me,other=p.people.find(o=>o.lane!==p.me),away=other?.away,rest=p.v<.001&&p.gear==='stop'
  buttons.invite.hidden=!!other
  buttons.pass.hidden=!leading||!other
  buttons.pass.disabled=buttons.invite.disabled=!!waiting||!!away
  buttons.turn.disabled=!leading||!rest||waiting||!!away
  for(const [k] of gears){
   const b=buttons[k]
   b.disabled=waiting||!!away||k!=='stop'&&(!leading||end)
   const state=String(p.gear===k)
   if(b.getAttribute('aria-pressed')!==state)b.setAttribute('aria-pressed',state)
  }
  const pair=other?(leading?'与 '+other.name+' 同行':'由 '+other.name+' 领骑'):''
  const help=waiting?'网络中断，已停车等候重连':away?'同学离线，已停车等候重连':
   end?(leading?'到站了，可以掉头或下车':'已到站 · '+pair):
   rest&&leading?(pair?pair+' · 选速度出发':'选速度出发 · 拖动画面看沿途'):pair
  update(status,help);status.hidden=!help
  buttons.ring.classList.toggle('ringing',now<flashUntil)
 }
 return {flash,sound,show,draw,get drag(){return !!ptr},ring(){flashUntil=performance.now()+485}}
}
