import {icon,esc} from './icons.mjs'
import {folds,styles,task,statusFor,catchTip,powerFor,handOpen,late,sideReach,limit,Y} from '../../shared/glider.mjs'

export const action=(k,label,style='',tag='')=>'<button type="button" data-air="'+k+'" class="'+style+'" '+tag+'>'+label+'</button>'
const label=(k,t)=>action(k,icon('x'),'glX','aria-label="'+t+'" title="'+t+'"')
const leave=()=>label('exit','离开试飞')
const pad=(v,d=2)=>String(v).padStart(d,'0')
const $=id=>document.getElementById(id)
const txt=(id,v)=>{const a=$(id);if(a&&a.textContent!==v)a.textContent=v}
const nick=(g,i)=>esc(g.group[i]?.name||'同学')
const m=n=>Number(n).toFixed(1)+' 米'
const cue=(w)=>{
 const x=w.east,y=w.north
 return Math.hypot(x,y)<.2?'微风':(y<-.26?'向右':y>.26?'向左':x<0?'逆风':'顺风')+'　'+Math.hypot(x,y).toFixed(1)+' m/s'
}
const titles=['跟着飞','侧面看','留在看台']
const step=(key,t,hint)=>action(key,t,'glNudge','aria-label="'+hint+'" title="'+hint+'"')
function top(g,view){
 const w=task(g.course),one=g.group.length===1,ch=g.phase==='flight'
 const ctr=''+pad(g.course+1)+' / 06'
 const a=g.me===0
 return '<header><div class="glHome">'+icon('plane')+
  '<span><b>'+w.name+'</b><small>'+ctr+'　'+cue(w)+'</small></span></div>'+
  '<div class="glBtns">'+(one?(!ch?action('invite',icon('share')+'约同学'):''):ch?'':a?action('swap',icon('reverse')+'换位'):'')+
  (a?action('angle',icon('camera')+'<span id="glView">'+titles[view]+'</span>'):'')+leave()+'</div></header>'
}
function choose(p){
 return '<aside id="glFold"><div>'+folds.map((n,i)=>action('fold'+i,n,'','aria-pressed="'+(p.fold===i)+'"')).join('')+'</div>'+
  '<div class="glSwatches">'+styles.map((n,i)=>action('style'+i,'<i></i>','glColor'+i,'aria-label="'+n+'" title="'+n+'" aria-pressed="'+(i===p.style)+'"')).join('')+'</div></aside>'
}
function adjust(){
 return '<div class="glTuner"><div>'+step('left','‹','向左 1°')+'<span>方向<b id="glYaw">正前</b></span>'+step('right','›','向右 1°')+
  '</div><div>'+step('down','−','压低 1°')+'<span>仰角<b id="glRise"></b></span>'+step('up','+','抬高 1°')+'</div></div>'
}
function throwing(g){
 const duo=g.group.length>1
 return '<div class="glCast">'+adjust()+'<div class="glPower"><div class="glScale"><i id="glForce"></i><em></em></div>'+
  '<b id="glPercent">0%</b></div>'+action('cast',icon('plane')+'<span id="glHold">按住蓄力，松手飞</span>','glSolid glFling')+'</div>'+
  '<small class="glTip">'+(duo?'场下有 '+nick(g,1)+' 在等你。':'')+
   (matchMedia('(pointer:coarse)').matches?'拖动画面瞄准。轻点两次也能投。':'拖动或方向键瞄准，按住空格蓄力，松开出手。')+'</small>'
}
function catching(g,live){
 let ready=live?'让白点靠近黄标，亮绿灯时伸手':'等 '+nick(g,0)+' 出手'
 return '<div class="glCatch"><div class="glTell"><b id="glCue">'+ready+'</b><span id="glETA"></span></div>'+
 '<div id="glLane" aria-label="点选接机位置"><em></em><i id="glGoal"></i><i id="glSelf"></i></div>'+
 '<div class="glFeet">'+step('west','←','向左跑')+action('reach','伸手','glSolid',live?'':'disabled')+step('east','→','向右跑')+
 '</div></div><small class="glTip">'+(matchMedia('(pointer:coarse)').matches?'点击横条或按住方向键跑动，前后自动跟进。':'按住 A / D 左右跑，空格伸手。也可直接点横条。')+'</small>'
}
export function headsUp(g,p,view){
 const ch=g.phase==='flight',receiver=!!g.me
 const goal=g.course===0?'白点穿金环，试试一半力道':'白点穿金环，落到橙色圈里'
 const hint=g.open?'已公开等人，等一位同学来接飞机':ch?'':receiver?'你在草坪上接飞机':goal
 const first=top(g,view)
 if(g.open)return first+'<div class="glQuestion"><b>'+hint+'</b>'+action('private','取消公开，自己试飞','glSolid')+'</div>'
 if(g.paused)return first+'<div class="glQuestion"><b id="glRejoin">等同学重新连接</b>'+action('exit','先离开')+'</div>'
 if(ch){
  const flight=receiver&&g.pair?catching(g,true):'<div class="glStats"><b id="glFlight">准备出手</b><span id="glBand"></span></div>'
  return first+'<footer>'+flight+'</footer>'
 }
 return first+'<div id="glAim" class="glAim"></div>'+
  (receiver?'':choose(p))+'<footer><b class="glGoalText">'+hint+'</b>'+
  (receiver?catching(g,false):throwing(g))+'</footer>'
}
export function replayControls(g,view,slow){
 return '<header><div class="glHome">'+icon('plane')+'<b>飞行回放</b></div><div class="glBtns">'+
  action('angle',icon('camera')+'<span id="glView">'+titles[view]+'</span>')+action('back','回成绩单')+
  '</div></header><footer><div class="glPlayback">'+action('pause','暂停')+
  '<input type="range" aria-label="飞行进度" id="glScrub" value="0" min="0" max="1000" step="1">'+
  action('slow',slow?'0.5 ×':'1 ×')+'</div></footer>'
}
export function summary(g,best){
 const r=g.result,w=task(g.course),pair=g.group.length>1
 const hit=r.pass&&r.goal,catching=!!r.outcome,details=g.pair?catchTip(r.outcome):''
 const badge=catching?(r.outcome==='caught'?'glSuccess':''):hit?'glSuccess':''
 const recommend=hit?'':(r.goal?'落得很准，再找找空中的金环。':r.pass?'穿过金环了，下一次试着落进橙圈。':'')
 return '<section class="glSheet"><header><div class="glHeading"><small>西看台　/　'+pad(g.course+1)+'　'+w.name+'</small><h2>'+statusFor(r)+'</h2></div>'+leave()+'</header>'+
 '<div class="glRecord '+badge+'"><div><strong>'+r.points+'</strong><b> / 100</b><small>本机最高 '+best+' 分</small></div>'+
 '<div><span>滑翔距离　'+m(r.dist/10)+'</span><span>距靶心　'+m(r.miss/100)+'</span><span>在空中　'+(r.air/100).toFixed(2)+' 秒</span></div></div>'+
 '<div class="glStamps"><b class="'+(r.pass?'glOk':'')+'">穿环 '+(r.pass?'✓':'—')+'</b>'+
 '<b class="'+(r.goal?'glOk':'')+'">落圈 '+(r.goal?'✓':'—')+'</b>'+
 (catching?'<b class="'+(r.outcome==='caught'?'glOk':'')+'">连着接住 '+g.streak+' 次</b>':'<b>'+folds[g.p.fold]+'　'+g.p.power+'%</b>')+'</div>'+
 '<p id="glAdvice">'+(details?details+'。':'')+(g.pair&&r.outcome==='caught'?'接住后按原轨迹的预计落点计分。':recommend)+' </p>'+
 '<div class="glPair">'+action('retry',pair?'换位重试':'再飞一次')+
 action('next',pair?'换位，下一阵风':'下一阵风 '+icon('forward'),'glSolid')+'</div>'+
 '<div class="glRow">'+action('replay','看回放')+(pair?'':action('invite','约同学'))+action('land','去落点写故事')+'</div>'+
 '<button type="button" data-air="save" class="glSlip">'+icon('download')+'　保存飞行卡</button></section>'
}
export function displayAim(p,hold,age,latched){
 txt('glRise',(p.tilt>0?'+':'')+p.tilt+'°')
 txt('glYaw',p.angle?(p.angle<0?'左 ':'右 ')+Math.abs(p.angle)+'°':'正前')
 txt('glHold',hold?(latched?'再点一次起飞':'松手起飞'):'按住蓄力，松手飞')
 if(!$('glForce'))return
 const v=hold?powerFor(age):0
 $('glForce').style.width=v+'%'
 txt('glPercent',v+'%')

}
export function displayFlight(g,f,v,t){
 if(!$('glFlight')){
  const self=$('glSelf')
  if(!self||!v.receiver)return
  const delta=f.grabAt-t,want=f.goal.y,y=v.receiver.y
  const ready=Math.abs(want-y)<=sideReach
  const bright=ready&&delta<handOpen&&delta>=-late
  const x=a=>limit(50+(a-Y)*1.57,2,98)+'%'
  self.style.left=x(y)
  $('glGoal').style.left=x(want)
  const grip=document.querySelector('#airfield [data-air=reach]')
  if(!grip)return
  grip.classList.toggle('glGreen',bright)
  grip.disabled=delta>1.74||g.press!=null||delta< -late
  grip.textContent=g.press!=null?'伸手中':bright?'现在接！':'伸手'
  const hint=delta<0?(v.success?'接到了！':'看它落下'):g.press!=null?'手已伸出':ready?(bright?'伸手！':'位置对了，等绿灯'):(want<y?'往左跑 ←':'往右跑 →')
  txt('glCue',hint)
  txt('glETA',delta>=0?'还有 '+Math.max(0,delta).toFixed(1)+' 秒':'')
  return
 }
 const d=Math.hypot(v.plane.x-v.lead.x,v.plane.y-v.lead.y)
 txt('glFlight',t<0?'准备出手':m(d)+'　'+minSec(f.t,t))
 txt('glBand',t>=f.grabAt&&v.success?'接到了！':t>=f.enterAt?(f.hit?'穿过金环 ✓':'再靠近一点'):'')
}
function minSec(a,b){return Math.min(a,b).toFixed(1)+' 秒'}
export function aimHint(w,f){
 const dx=f.stop.x-w.x,dy=f.stop.y-w.y
 const side=Math.abs(dy)>w.ring*.521
 const x=Math.abs(dx)>w.ring*.521
 if(f.landed)return ''
 return '下次'+(side?(dy<0?'偏左一点':'偏右一点'):'')+(x?(side?'，':'')+(dx>0?'少用点力':'多用点力'):'试试不同角度')+'。'
}
export const toolNames=titles
