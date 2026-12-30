import {icon,esc} from './icons.mjs'
import {best,hint} from './race-art.mjs'
import {raceName,limit,passesBaton,ranking,division,running,ms,bands,clamp,incoming,breeze} from '../../shared/track.mjs'

const touch=()=>matchMedia('(pointer:coarse)').matches
const $=id=>document.getElementById(id)
const txt=(id,t)=>{const p=$(id);if(p&&p.textContent!==t)p.textContent=t}
const lane=(i,mark)=>'<b class="rkBadge" style="--ink:'+bands[i]+'">'+(i+1)+mark+'</b>'
const who=(p,i,me)=>'<span class="rkNick">'+(p.retired?'已离场':p.away?'重连中':esc(p.name||'同学'))+(me===i?' <em>我</em>':'')+'</span>'
const act=(id,title,variant='',extra='')=>'<button type="button" data-rk="'+id+'" class="'+variant+'" '+extra+'>'+title+'</button>'
const exit=()=>act('exit',icon('x'),'rkCross','aria-label="回到跑道" title="回到跑道"')
const name=(mode,solo)=>mode===400&&solo?'单人 400 米':raceName(mode)
const header=(head,tail)=>'<header><section><small>'+tail+'</small><h2>'+head+'</h2></section>'+exit()+'</header>'
function rules(mode,toggle,n){
 const solo=mode===400&&n===1
 return '<ol class="rkInstructions"><li><i></i>看到「跑」'+(toggle?'点一下发力，再点松开':'按住发力，别抢跑')+'</li>'+
  '<li><i></i>到绿带'+(toggle?'点一下回气':'松手回气')+'，离开再加速</li>'+
  (mode===100||solo?'<li><i></i>还剩两米时按「压线」</li>':
   '<li><i></i>交接区按「交棒」，下一棒提前发力</li>')+'</ol>'
}
function options(toggle,sound){
 return '<div class="rkOptions">'+
  act('toggle',icon('gear')+'发力键 · '+(toggle?'点按切换':'长按'),'','aria-pressed="'+!!toggle+'"')+
  act('sound',icon('chime')+(sound?'声音开':'声音关'),'','aria-pressed="'+!!sound+'"')+'</div>'
}
export function brochure(mode,toggle,sound){
 const relay=mode===400,last=best(mode,1)
 return '<article class="rkSlip rkMenu"><div class="rkPost"><img src="assets/break/full/'+(relay?'relay':'race')+'.webp" alt="">'+
  '<div><small>北校区　/　田径场</small><h2>'+(relay?'一圈接力':'百米短跑')+'</h2><p>'+(relay?'一个人跑一圈，或约同学接棒。':'八条分道，谁先冲过去？')+'</p></div></div>'+
  '<section class="rkPaper">'+exit()+'<div class="rkTabs">'+
  [100,400].map(n=>act(n,n+' 米',n===mode?'rkActive':'','aria-pressed="'+(n===mode)+'"')).join('')+'</div>'+
  rules(mode,toggle)+options(toggle,sound)+
  '<div class="rkLine">'+act('solo','自己跑','rkSolid')+act('invite','约同学 · '+(relay?'2–4':'2–8')+' 人','rkLight')+'</div>'+
  '<p class="rkAfter">'+(last?'本机单人最好　'+(last.ms/1000).toFixed(3)+' 秒':relay?'两人各跑 200 米，三人时最后一棒跑 200 米。':'按「约同学」后发链接，也能去公开局等人。')+'</p></section></article>'
}
export function rollCall(a,toggle,sound){
 const relay=a.mode===400,boss=a.me===0,n=a.group.length
 const lengths=division(a.mode,n)
 const list=a.group.map((p,i)=>'<div>'+lane(i,relay?'棒':'道')+who(p,i,a.me)+(relay?'<small>'+lengths[i]+' 米</small>':'')+'</div>').join('')
 return '<article class="rkSlip rkLobby">'+
  header(name(a.mode)+'　'+n+' / '+limit(a.mode)+' 人','西直道　/　'+(a.open?'公开等人':'仅受邀同学'))+
  '<p class="rkMeta">'+(boss?'等同学到齐，你来发令':'等发起人按「开跑」')+'<time id="rkUntil"></time></p>'+
  '<div class="rkRoster">'+list+'</div>'+rules(a.mode,toggle,n)+options(toggle,sound)+
  '<div class="rkLine">'+act('card','邀同学 / 发卡','rkLight')+
  (boss?act('gun',n===1?'自己先跑':'开跑','rkSolid'):act('exit','离开','rkLight'))+'</div>'+
  (boss?'<p class="rkAfter">'+(a.open?'公开局仅显示场地和人数':'可以点名邀请，也能发链接')+act('list',a.open?'取消公开':'公开等人')+'</p>':'')+'</article>'
}
function delta(record){
 if(!record.prior)return record.saved?'首次完赛，已记在这台设备':'首次完赛'
 const gap=(record.ms-record.prior.ms)*.001
 return Math.abs(gap)<.00001?'追平本机最好':(gap<0?'比本机最好快 ':'距本机最好 ')+Math.abs(gap).toFixed(3)+' 秒'
}
export function timesheet(a,record,verified){
 const {me,h}=a,r=h.rows[me],relay=h.mode===400,n=h.rows.length,solo=n===1
 const many=relay&&!solo
 const rivals=a.group.filter(p=>!p.retired)
 const total=record.ms
 const order=relay?h.rows:ranking(h)
 const list=order.map(r=>{
  const i=r.lane,rank=order.findIndex(t=>t.finish===r.finish)
  return '<div class="'+(i===me?'rkYou':'')+'">'+(relay?'':'<small>'+(rank+1)+'</small>')+lane(i,relay?'棒':'道')+
   who(a.group[i],i,me)+(relay?'<small>'+r.length+' 米</small>':'')+
   '<b>'+((r.finish-r.started)*.001).toFixed(3)+' 秒</b></div>'
 }).join('')
 const place=order.findIndex(u=>u.finish===r.finish)+1
 const lead=solo?'单人练习':relay?n+' 人接力':'第 '+place+' 名　/　'+order.length+' 人'
 const repeat=a.group[me].again
 return '<article class="rkSlip rkScore">'+header(name(a.mode,solo),'终点　/　'+lead)+
  '<div class="rkBest"><strong>'+(total/1000).toFixed(3)+'</strong> 秒 <span>'+delta(record)+'</span></div>'+
  '<div class="rkRoster">'+(!solo?list:
   [0,1,2,3].map(k=>{
    const m=(k+1)*h.mode/100-1
    const full=r.marks[m],prev=r.marks[m-h.mode/100]||0
    return '<div><small>'+(k+1)*h.mode/4+' 米</small><b>'+((full-prev)/1000).toFixed(3)+' 秒</b></div>'
   }).join(''))+'</div><p class="rkNote">'+esc(hint(h,me))+'</p>'+
  '<div class="rkLine">'+(verified?act('film',icon('reverse')+(many?'慢看交接':'冲线慢放'),'rkLight'):'')+act('ticket',icon('ticket')+'成绩单','rkLight')+'</div>'+
  '<div class="rkLine">'+act('exit','回到操场')+
  act('again',repeat?'等同学 '+rivals.filter(p=>p.again).length+'/'+rivals.length:'再跑一次','rkSolid',repeat?'disabled':'')+
  '</div><p class="rkAfter">'+(many||!solo?'都选再跑一次就能出发':'按回车键再跑一次')+'<time id="rkUntil"></time></p></article>'
}
export function player(a){
 const n=a.group.length,relay=a.mode===400&&n>1
 const options=relay?a.group.map((p,i)=>act('play'+i,i===n-1?'冲线':(i+1)+' → '+(i+2))).join(''):''
 return '<nav class="rkFilm">'+act('back',icon('back')+'成绩')+'<div id="rkPoint"></div><time id="rkReplay"></time>'+
  act('lens',icon('camera')+'<span id="rkAngle">侧拍</span>')+'</nav>'+
  '<div class="rkTape">'+(options?'<section>'+options+'</section>':'')+
  '<input type="range" min="0" max="1000" value="0" id="rkBar" aria-label="慢放进度"><section>'+act('more','重播')+act('pause','暂停')+act('speed','0.4 ×')+'</section></div>'
}
function marks(h){
 const relay=h.mode===400
 let html=''
 for(let k=0;k<h.mode;k+=100){
  for(const x of [24,61])html+='<i style="left:'+(k+x)*100/h.mode+'%;width:'+1000/h.mode+'%"></i>'
 }
 if(relay)for(const r of h.rows.slice(1))html+='<em style="left:'+r.from/4+'%"></em>'
 if(!relay)for(const r of h.rows)html+='<u id="rkOther'+r.lane+'" style="--ink:'+bands[r.lane]+'"></u>'
 return html+'<b id="rkDot"></b>'
}
export function view(a,angle,toggle){
 const relay=a.mode===400,i=a.me,pass=passesBaton(a.h,i),next=pass?'交棒':'压线'
 return '<div class="rkTop"><section>'+act('quit',icon('x'),'','aria-label="离开跑道"')+
   act('lens',icon('camera')+'<b id="rkAngle">'+angle+'</b>','rkLens','title="换视角（V）"')+'</section>'+
   '<div class="rkDial"><div>'+lane(i,relay?'棒':'道')+'<span id="rkSpot"></span><b id="rkMetres"></b></div>'+
   '<div class="rkScale">'+marks(a.h)+'</div></div>'+
   '<div class="rkChron"><b id="rkSeconds">0.00</b> 秒</div></div>'+
   '<div class="rkInstructionsHUD" id="rkStart" aria-live="polite"></div>'+
   '<div class="rkDash"><div id="rkStatus"></div><section>'+
   '<div class="rkHold"><p id="rkAdvice"></p><div class="rkMeter"><i id="rkFuel"></i></div><small id="rkGas"></small></div>'+
   act('finish','<span>'+next+'</span>'+(touch()?'':'<kbd>F</kbd>'),'rkHand','id="rkHand"')+
   act('push','<span id="rkPress">'+(toggle?'点按发力':'按住发力')+'</span>'+(touch()?'':'<kbd>空格</kbd>'),'rkPush','id="rkPush" aria-pressed="false"')+
   '</section></div><div id="rkAsk" hidden></div>'
}
export function confirmExit(a){
 return '<h3>退出本场？</h3><p>'+(a.mode===400&&a.group.length>1?'接力会一起结束。':'本次不会记成绩。')+'比赛仍在计时。</p><div class="rkLine">'+act('stay','继续比赛','rkSolid')+act('exit','退出')+'</div>'
}
export function againIn(end){
 const left=Math.ceil(Math.max(0,end-performance.now())*.001)
 txt('rkUntil',Math.floor(left/60)+':'+String(left%60).padStart(2,'0')+' 后散场')
}
const action=(from,toggle)=>from?(toggle?'点一下发力':'按住发力'):(toggle?'点一下回气':'松手回气')
function guidance(r,pass,away,toggle,t){
 const left=r.length-r.d,pending=r.started==null
 if(r.finish!=null)return [pass?'棒已交出，跟着队友跑。':'跑完啦，等同学冲线。','完赛',0]
 if(pending){
  if(away>18)return [away<42?'准备接棒！':'跟着接力棒看','等上一棒',0]
  if(!r.push)return [away>11.5?'在黄线内接棒':action(true,toggle)+'接棒','准备接棒',away<=11.5?2:1]
  return ['继续发力，等交棒','准备好了',2]
 }
 if(t<0)return [r.early?'抢跑了，稍等一拍':'看到「跑」再发力',r.early?'抢跑 +0.71 秒':'各就位',r.early?3:0]
 if(r.early&&t<713)return ['抢跑，多等 0.71 秒','等一拍',3]
 if(pass&&left<=17)return [r.hand!=null?'保持速度，交给下一棒':left>11.4?'准备交棒':'现在交棒！',Math.ceil(left)+' 米',2]
 if(!pass&&left<=11)return [r.hand!=null?'冲过终点！':left>3.35?'还剩两米时压线':'压线！',left.toFixed(1)+' 米',2]
 if(r.winded)return [r.push?action(false,toggle):'回气中…','体力用完了',3]
 const x=r.d%100
 if(breeze(x))return [r.push?action(false,toggle):'快出绿带了，准备加速','绿带 · 回气',1]
 const d=x<24?24-x:x<61?61-x:Infinity
 if(d<7)return [r.push?(d<2?'现在':'进绿带就')+action(false,toggle):'保持松开','还有 '+Math.ceil(d)+' 米',0]
 if(!r.push)return [action(true,toggle),r.d<5?'起跑':'继续跑',0]
 if(r.bonus>.15)return ['接棒加速！','默契',2]
 if(r.fuel<19&&left>14)return ['体力不多了',action(false,toggle),3]
 return ['保持发力',r.v.toFixed(1)+' 米 / 秒',0]
}
export function pace(a,h,t,toggle,disconnected,deadline){
 const r=h.rows[a.me]
 const relay=a.mode===400,n=h.rows.length,c=running(h),i=relay?c<0?n-1:c:a.me
 const main=h.rows[i],name=(a.group[i].name||'').replace(/^访客\s*·\s*/, '')
 const pass=passesBaton(h,a.me)
 const heat=r.finish!=null||r.cut
 const paused=disconnected||a.paused
 const pos=main.from+(main.finish!=null?main.length:main.d)
 txt('rkSeconds',(Math.max(0,(relay?h.rows.at(-1):r).finish??t)/1000).toFixed(2))
 txt('rkMetres',Math.floor(main.finish!=null?main.from+main.length:pos)+' / '+a.mode+' 米')
 const remain=incoming(h,a.me),hold=relay&&n>1
 const place=hold?(i===a.me?'正在跑':'第 '+(i+1)+' 棒 · '+name):n>1?'第 '+(1+h.rows.filter(p=>!p.cut&&
    (p.finish!=null?r.finish==null||p.finish<r.finish:r.finish==null&&p.d>r.d)).length)+' 名':'单人练习'
 const q=$('rkDot'),color=Math.round(r.fuel)
 txt('rkSpot',place)
 q.style.left=clamp(pos/h.mode)*100+'%'
 if(!relay)for(const u of h.rows){
  const o=$('rkOther'+u.lane)
  o.style.left=clamp(u.d/h.mode)*100+'%'
  o.hidden=u.lane===a.me||u.cut
 }
 $('rkFuel').style.transform='scaleX('+color/100+')'
 $('rkFuel').className=(r.winded||color<19?'warn':'')
 const [what,desc,tint]=guidance(r,pass,remain,toggle,t)
 txt('rkAdvice',what)
 txt('rkGas',(r.started==null?(remain===Infinity?'等队友':'还有 '+Math.ceil(remain)+' 米'):heat?ms(r.finish-r.started):'体力 '+color)+'　·　'+desc)
 const hud=$('rkStart')
 const waiting=r.started==null&&remain>18,early=t<0
 const left=Math.max(0,Math.ceil((deadline-performance.now())/1000))
 const label=paused?(disconnected?'正在重连':'等同学回来　'+left+' 秒'):t<-3060?'预备':early?Math.ceil(-t/1000)+'':t<645?'跑':remain<18&&remain>11.5?'接棒准备':''
 txt('rkStart',label);hud.hidden=!label
 hud.classList.toggle('rkShort',label.length>2)
 hud.classList.toggle('rkGo',label==='跑'||label==='接棒准备')
 const zone=r.length-r.d,soon=pass?zone<=17:zone<=8
 const push=$('rkPush'),hand=$('rkHand')
 push.disabled=paused||heat||waiting
 push.setAttribute('aria-pressed',''+r.push)
 txt('rkPress',heat?'已完成':waiting?'等接棒':r.push?toggle?'点按松开':'发力中':toggle?'点按发力':'按住发力')
 hand.disabled=paused||heat||r.started==null||!soon||r.hand!=null
 hand.classList.toggle('ready',!hand.disabled&&(pass?zone<=11.4:zone<=3.6))
 const info=$('rkStatus')
 info.dataset.tone=tint
 const move=paused?'暂停计时':early?(r.early?'抢跑':'等信号'):r.finish!=null?(pass?'交棒完成':'已冲线'):waiting?'看队友跑':r.started==null?'接棒区':
  r.hand!=null&&pass?'伸手交棒':r.winded?'松开':breeze(r.d)?'回气':pass&&zone<=11.4?'交棒':!pass&&zone<=3.35?'压线':r.push?'加速':'发力'
 txt('rkStatus',move)
 return {i,move,label}
}
