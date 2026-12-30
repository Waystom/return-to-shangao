import {act,icon,esc} from './icons.mjs'
import {chairs,turn,coord,legal,stones,undoCount} from '../../shared/stone.mjs'
import {exercises} from './stone-study.mjs'
import {conclusion,why} from './stone-print.mjs'

const btn=(k,label,cls='',a='',off=false,attrs='')=>act('qi'+k,label,cls,a,(off?'disabled ':'')+attrs)
const row=(...items)=>'<div class="qi-flex">'+items.join('')+'</div>'
const hint=text=>'<p class="qi-hint">'+text+'</p>'
const pip=c=>'<i class="qi-pip" data-ink="'+c+'"></i>'
const digit=n=>String(n).padStart(2,'0')
const time=()=>'<span id="qiTime" role="timer"></span>'
const seats=['路边','桥边','河边','树下']
const seal='<b class="qi-seal">善<br>高</b>'
const copy=()=>btn('Share',icon('share')+' 约同学','qi-pale')
const goBack=()=>btn('Return',icon('back')+' 回石桌')
const gaps=(code)=>exercises.reduce((n,_,i)=>n+(code>>i&1),0)
const short=(k,x='')=>btn(k,icon(x||'forward'),'qi-small','',false,'aria-label="'+(x?'前一手':'后一手')+'"')
const tag=(line,kind,tail='')=>'<div class="qi-tag"><div><small>'+kind+'</small><b>'+line+'</b></div>'+tail+'</div>'
const full=(m,label,disabled=false)=>btn(m,label,'qi-main','',disabled)
const exits=(m)=>btn('Rise',m?'离席':'起身','qi-light')
const numLabel=n=>digit(n+1)+' / '+digit(exercises.length)
const vs=(v,round)=>{
 const {color,bySeat,mode}=v
 const next=round&&!round.end?turn(round.moves):-1
 return '<div class="qi-vs">'+[0,1].map((n)=>{
  const i=round?(n===0?round.black:2-round.black):v.first===0?n*2:2-n*2
  const name=mode==='table'?bySeat(i):stones[n]
  const yours=round?color===n:v.seat===i
  return '<div class="'+(next===n?'qi-go':'')+'">'+pip(n)+'<span>'+esc(name)+'</span>'+(yours?'<em>你</em>':'')+'</div>'
 }).join('<span>对</span>')+'</div>'
}
function chairsAt(v){
 const {spots,seat,online,watching,bySeat,waiting,round,mine}=v
 if(!online||!watching)return hint(online?'正在查看石桌…':'重新连接中，可先解题或摆棋。')
 if(mine>=0&&spots[mine]?.away)return full('BackSeat','回到保留的座位',waiting)
 if(seat!=null)return ''
 const group=(a,label)=>a.map(i=>{
  const o=spots[i]
  const name=o?bySeat(i):seats[i]+' · '+label
  return btn('Seat',o?'<span>'+esc(name)+'</span>':'<span>'+name+'</span>',
    'qi-seat '+(i%2?'qi-spec':'qi-play'),i,!!o||waiting,'aria-label="'+esc(chairs[i].label+(o?' · 已有人':''))+'"')
 })
 const gap=[0,2].some(i=>!spots[i])
 return (gap?row(...group([0,2],'对弈')):'')+row(...group([1,3],'观棋'))+
  (gap&&!round?hint('先坐下的同学执黑，对面入座即开局。'):!gap&&round?hint('可以站着看，也可以挑个空位坐下。'):'')
}
function play(v){
 const {round:r,seat,color,online,waiting,watching,spots,mine}=v
 if(!r){
  const lonely=seat===0||seat===2
  const side=lonely?'等对面入座':spots[2]||spots[0]?'对面有人等你':'找张石凳，坐一会儿'
  const head=(online&&watching)?side:online?'去桥边看看':'等网络恢复'
  return tag(head,'砖桥港   /   蒙子桥东岸',seat==null?seal:time())+vs(v,null)
 }
 const ended=!!r.end,local=v.mode==='solo',me=color>=0
 const meTitle=me?(color===turn(r.moves)?'轮到你了':'等对方落子'):(local?'执'+stones[turn(r.moves)]:stones[turn(r.moves)]+'落子')
 const title=ended?conclusion(r.end)+' · '+why(r.end):r.paused?'等待重连':meTitle
 const kind=local?'本机摆棋   /   黑白交替':me?'执'+stones[color]+(ended?'   /   再来一局':r.paused?'   /   保留座位':'   /   每手 90 秒'):v.mode==='archive'?'棋谱   /   仅在本机':'观棋   /   蒙子桥东岸'
 return tag(title,kind,local||v.mode==='archive'?seal:time())+vs(v,r)
}
function reviewing(v){
 const {step,round:r,autoRun}=v
 return '<div class="qi-review">'+row(short('Prev','back'),
 '<input id="qiSeek" aria-label="复盘到第几手" type="range" min="0" max="'+r.moves.length+'" value="'+step+'">',short('Next'))+
 row(btn('Run',autoRun?'暂停':'自动复盘'),btn('Live',v.mode==='table'&&!r.end?'看当前局面':'回到末手'))+'</div>'
}
function studyHeader(v){
 const {study,answer,done}=v,ex=exercises[study],c=turn(ex.moves)
 const title=answer?.ok?'解开了 · '+ex.title:ex.label
 return tag(title,'桥头残局   /   '+numLabel(study)+'　'+ex.title,seal)+
 '<div class="qi-task">'+pip(c)+' 执'+stones[c]+'<span>已解 '+gaps(done)+' / 12</span></div>'
}
function studyTools(v){
 const {answer,study,done,showHint}=v,ex=exercises[study]
 const status=answer?.message||[
  '在空点落一子，横、竖或斜向连成五枚。',
  '对方下一手就能赢。找到唯一能防住的点。',
  '落一子，让下一手至少有两个位置能直接成五。'
 ][ex.task]
 return '<p aria-live="polite" class="qi-tip'+(answer?answer.ok?' qi-solved':' qi-retry':'')+'">'+status+'</p>'+
 (showHint&&!answer?.ok?hint(ex.hint):'')+
 row(btn('PrevQ','上一题'),answer?.ok?btn('Retry','再解一次'):btn('Hint',showHint?'收起提示':'看提示'),btn('NextQ','下一题','qi-main'))+
 '<div class="qi-tabs">'+exercises.map((e,i)=>btn('Lesson',digit(i+1),(i===study?'qi-chosen':done>>i&1?'qi-stamped':''),i,false,'aria-label="'+e.label+' '+e.title+'"')).join('')+'</div>'+
 row(goBack(),btn('Solo','自由摆棋'))
}
const bottom=v=>row(btn('Solo','本机摆棋'),btn('Study','解残局'+(v.done?' · '+gaps(v.done)+'/12':'')))+
 (v.last?btn('Archive',icon('roll')+' 复盘上局','qi-link'):'')
function extras(v){
 const {mode:m,round:r,waiting,seat,color,confirm,spots,mine,step}=v
 if(confirm){
  const exit=confirm==='Leave',lose=confirm==='Give'
  const text=exit?'这局还没结束，离席算输。':lose?'确定认输吗？':'清空本机棋盘，重新开始？'
  return hint(text)+row(btn('Cancel','继续下'),btn(confirm,exit?'确认离席':lose?'确认认输':'清空棋盘','qi-red'))
 }
 if(m==='study')return studyTools(v)
 const replay=step>=0?reviewing(v):''
 const print=btn('Save',icon('download')+' 存谱')
 const revisit=r?.moves.length?row(step>=0?'':btn('Review',icon('reverse')+' 复盘'),print):''
 if(m==='archive')return replay+revisit+hint('上一次对局的棋谱，只保留黑白落子和结果。')+goBack()
 if(m==='solo')return replay+(step<0?row(btn('LocalUndo','撤一手','','',!r.moves.length),btn('Clear','重新开始','','',!r.moves.length)):'')+revisit+
  hint('同一台设备轮流落子。进度留在本机，不占石桌。')+row(goBack(),btn('Study','解残局'))
 if(!r)return chairsAt(v)+(seat==null?row(copy(),btn('Look','看桌边')):row(copy(),btn('Look','看桌边'),exits()))+
   (seat==null?bottom(v):hint('点右上角关闭也会保留座位。三分钟无人应战会自动起身。'))
 const active=color>=0,bit=1<<color
 const light=btn('Look','看桌边')
 const leave=seat==null?'':exits(active&&!r.end)
 const chairTools=chairsAt(v)
 if(r.end){
  const both=spots[0]&&spots[2]&&!spots[0].away&&!spots[2].away
  const redo=active&&both?full('Again',r.ready&bit?'已约再来，等对面':r.ready?'对面约你再来一局':'换先手再来一局',waiting||!!(r.ready&bit)):''
  return replay+redo+revisit+chairTools+row(light,copy(),leave)+(seat==null?bottom(v):'')
 }
 if(!active)return replay+chairTools+revisit+row(light,copy(),leave)+(seat==null?bottom(v):'')
 if(r.paused)return hint('有人掉线，思考时间已暂停。座位保留 25 秒。')+row(light,leave)
 const offer=r.offer
 const ask=offer?
  (offer.by===color?hint('提出悔棋，等待答复 · <span id="qiAsk"></span>'):
   '<div class="qi-offer">'+hint('同学想退回 '+offer.take+' 手 · <span id="qiAsk"></span>')+row(btn('Decline','不退'),full('Accept','同意悔棋'))+'</div>'):
  row(btn('Undo',r.spent&bit?'已用悔棋':'请求悔棋','','',waiting||!!(r.spent&bit)||r.moves.length<undoCount(r.moves,color)),btn('Resign','认输'))
 return ask+hint('五子或更多相连即胜。每局可请求一次悔棋，继续落子会取消请求。')+row(light,copy(),leave)
}
export function headerHTML(v){return v.mode==='study'?studyHeader(v):play(v)}
export function toolsHTML(v){return extras(v)}
export function heroHTML(v){
 const waiting=v.seat===0||v.seat===2
 return '<div class="qi-hero">'+
 '<img src="/assets/break/full/stone.webp" alt="夜色里，蒙子桥边的两位同学在灯下对弈">'+
 '<div><span>蒙 子 桥　 /　 东 岸</span><strong>'+(waiting?'等你来，刚好一盏灯。':'桥那头见。')+'</strong><p>两个人下棋，旁边还有两个座位。<br>一个人来，也可以解开十二道残局。</p></div></div>'
}
export function boardHTML(v){
 return '<div class="qi-board"><canvas id="qiBoard" width="1152" height="1152" role="application" tabindex="0" aria-label="十五路五子棋，用方向键选点，回车确认"></canvas></div>'+
  '<div class="qi-under"><span id="qiLabel" aria-live="polite"></span>'+btn('Number','手数','','',false,'id="qiNum" aria-pressed="'+v.numbers+'"')+'</div>'
}
export function rightHTML(v){
 const help=v.touch?'点选交叉点，再点一次落子':'单击落子，方向键选点，回车确认'
 return '<div class="qi-message" id="qiSlot">'+hint(help)+'</div><section id="qiTools">'+toolsHTML(v)+'</section>'
}
export function shareHTML(link){
 return '<div class="qi-share">'+tag('桥边见','邀同学   /   蒙子桥东岸',seal)+
 hint('链接会把同学带到这张石桌旁。对弈位已满时也能观棋。')+
 '<input id="qiURL" readonly aria-label="石桌邀请链接" value="'+esc(link)+'">'+
 row(full('Card','邀在线同学 / 存卡'),btn('Copy','复制链接'))+btn('Return','回棋桌')+'</div>'
}
