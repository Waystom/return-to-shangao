import {isRoom,chart,findDeck,dailyCode,evaluatePin,sumPoints,limit,jerseys,inks} from '../../shared/find.mjs'
import {evaluatePick,validPick} from '../../shared/listen.mjs'
import {broadcast,makePlayer,startingNotice,todaysNotice,radioIcon,station,listening,soundTitle} from './radio.mjs'
import {chooseClassroom,defaultRoom} from './meeting-room.mjs'
import {roomLabel} from './seats.mjs'
import {icon,esc} from './icons.mjs'
import {invitationCode,invitationCard} from './postcard.mjs'
import {pictureKey} from './keep.mjs'
import {saveImage} from './slate.mjs'
import {store} from './session.mjs'

const $=id=>document.getElementById(id)
const b=(cmd,label,cls='',extra='')=>'<button type="button" class="'+cls+'" data-find="'+cmd+'" '+extra+'>'+label+'</button>'
const xbutton=b('close',icon('x'),'findX','aria-label="关闭游戏"')
const num=n=>String(n).padStart(2,'0')
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const color=i=>'<span class="findChip" style="--team:'+inks[i]+'">'+jerseys[i]+'</span>'
const toMap=(x,y)=>[(x-chart.left)*100/chart.width,(chart.top-y)*100/chart.height]
const clean=s=>s.replaceAll('＊','')
const randomCode=()=>[...crypto.getRandomValues(new Uint8Array(8))].map(x=>x.toString(16).padStart(2,'0')).join('')
const local=()=>['127.0.0.1','[::1]','localhost'].includes(location.hostname)
const svg='<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/></svg>'
const label=(u,v,s,cls='')=>'<span class="'+cls+'" style="left:'+u+'%;top:'+v+'%">'+s+'</span>'
function link(){
 const p=new URLSearchParams(location.hash.slice(1)),radio=p.has('radio'),value=p.get(radio?'radio':'quiz')
 if(radio&&!value)return 'snd'
 if(!value||!(/^(?:today|\d{8}|[a-f0-9]{16})$/.test(value)))return ''
 return (radio?'snd':'')+value
}
const jerseyText=n=>n===0?'未作答':n===5?'已完成':n+' / 5'
const finalTitle=n=>n>=460?'闭着眼也能回班。':n>=365?'那条路，你还记得。':n>=240?'好几个地方，还和记忆里一样。':'沿着照片，再走一遍吧。'

// The board can be played before entering the campus, even without WebGL.
// Only a friends' table opens its own WebSocket. No profile or chat is sent.
export function findGame(api,activity,here){
 const album=new Map(api.album.map(row=>[row[2],row]))
 const el=document.createElement('dialog')
 el.id='findGame';el.setAttribute('aria-label','看图找校园')
 document.body.appendChild(el)
 $('quickFind').innerHTML=svg+'<span>看图找校园</span>'
 $('quickFind').onclick=()=>open()
 let code='',deck=[],rows=[],me=-1,people=[],hint=false,pin=null,phase='menu',overlay='',pointer=null
 let ws=null,timer=0,deadline=0,retries=0,net='',pending=false,openInvite=false,revealed=-1,sessionKey=''
 let info='',loaded=false,drawCount=0
 const sharing=()=>isRoom(code)
 const player=makePlayer()
 let radio=false,notice=0,showText=false,meeting=null,hideChoice,hideCard
 const prefix=()=>radio?'snd':''
 const day=()=>prefix()+dailyCode()
 const route=()=>radio?'#radio='+code.slice(3):'#quiz='+code
 const address=()=>location.origin+'/'+route()
 const iNow=()=>phase==='reveal'?revealed:rows.length
 const title=()=>sharing()?'同学局':code===day()?(radio?'今日五段':'今日五张'):'换一组'
 const savedKey=()=>radio?'listen.daily':'find.daily'
 const heading=()=>radio?'听声猜校园':'看图找校园'
 const verdict=n=>radio?soundTitle(n):finalTitle(n)
 const story=card=>album.get(card.spot)
 const image=card=>story(card)?.[1]
 const savePin=value=>{
  try{
   const key='sg123.find.'+code
   if(value)sessionStorage.setItem(key,value);else sessionStorage.removeItem(key)
  }catch{}
 }
 const getKey=()=>{try{return sessionStorage.getItem('sg123.find.'+code)||''}catch{return ''}}
 const active=()=>el.open
 function stop(){
  player.stop()
  clearTimeout(timer);clearTimeout(deadline)
  const socket=ws;ws=null
  if(socket&&socket.readyState<2)socket.close()
  pending=false
 }
 function close(clear=true){
  hideCard?.();hideCard=null;hideChoice?.();hideChoice=null;overlay='';stop()
  drawCount++;if(el.open)el.close()
  el.innerHTML=''
  if(clear&&link())history.replaceState(null,'',location.pathname+location.search)
  if(api.opened())$('render').focus({preventScroll:true})
 }
 function open(){
  if(el.open)return
  if(api.opened())api.stop()
  const k=link()
  radio=k.startsWith('snd')
  notice=startingNotice()
  el.classList.toggle('onAir',radio)
  el.setAttribute('aria-label',radio?'课间广播 · 听声猜校园':'看图找校园')
  el.showModal()
  if(k===prefix()+'today'||/^\d{8}$/.test(k.slice(prefix().length)))return launch(k===prefix()+'today'?day():k)
  reset(isRoom(k)?k:'')
  phase=code?'join':'menu'
  draw()
 }
 function reset(id){
  stop();showText=false;meeting=null;code=id;deck=code?findDeck(id):[];rows=[];me=-1;people=[];hint=false;pin=null;info='';overlay='';pointer=null
  retries=0;net='';openInvite=false;revealed=-1;sessionKey=isRoom(id)?getKey():''
 }
 function launch(id,invite=false){
  reset(id)
  if(sharing()){
   history.replaceState(null,'',location.pathname+location.search+route())
   openInvite=invite;phase='connecting';connect();draw()
  }else{
   if(radio&&link()==='snd'&&id===day())history.replaceState(null,'',location.pathname+location.search+'#radio=today')
   else if(link()&&!(link()===prefix()+'today'&&id===day())&&link()!==id)history.replaceState(null,'',location.pathname+location.search)
   phase='pin'
   const saved=store.get(savedKey())
   if(id===day()&&saved?.day===id&&Array.isArray(saved.rows)&&saved.rows.length<limit&&saved.rows.every(r=>r&&(radio?validPick(r.pick):Number.isFinite(r.x)&&Number.isFinite(r.y)))){
    rows=saved.rows.map((r,i)=>radio?evaluatePick(deck[i],r.pick,!!r.hint):evaluatePin(deck[i],r.x,r.y,!!r.hint))
    hint=!!saved.hint
   }
   draw()
  }
 }
 function send(op,data={}){
  if(net!=='ok'||ws?.readyState!==1||pending)return
  pending=true
  ws.send(JSON.stringify({t:'find',op,round:rows.length,...data}))
  clearTimeout(deadline);deadline=setTimeout(()=>ws?.close(),11000)
  buttons()
 }
 function connect(){
  stop();net='wait'
  const u=new URL('/live',location.href)
  u.protocol=location.protocol==='https:'?'wss:':'ws:'
  const socket=ws=new WebSocket(u)
  deadline=setTimeout(()=>socket.close(),14000)
  socket.onopen=()=>{
   if(socket!==ws)return
   socket.send(JSON.stringify({t:'find',op:'join',code,...(sessionKey?{key:sessionKey}:{})}))
  }
  socket.onerror=()=>{}
  socket.onclose=()=>{
   if(ws!==socket||!el.open)return
   pending=false;net='wait';clearTimeout(deadline)
   if(++retries>=5){net='error';info='没有连上同学局。确认联网后可以再试。';phase='error';overlay='';draw();return}
   buttons();ranking()
   timer=setTimeout(connect,Math.min(5200,900*retries))
  }
  socket.onmessage=e=>{
   if(ws!==socket||!el.open)return
   const m=JSON.parse(e.data)
   if(m.t==='error'){
    stop();info=m.message;phase='error';net='error';overlay='';draw()
    return
   }
   if(m.t!=='find'||m.code!==code)return
   people=m.people
   meeting=m.gather||null
   if(meeting||m.op==='welcome'){hideChoice?.();hideChoice=null}
   if(m.op==='peers'){ranking();gather();return}
   pending=false;net='ok';retries=0;clearTimeout(deadline)
   const old=rows.length,oldKey=sessionKey
   if(m.key){sessionKey=m.key;savePin(m.key)}
   rows=m.rows;hint=m.hint;me=m.me
   if(m.op==='welcome'){
    if(oldKey&&oldKey!==sessionKey){info='上次的成绩已过期。现在是同一组题的新一局。';pin=null}
    if(phase==='connecting'||phase==='error'||rows.length<old){
     phase=rows.length===limit?'finish':'pin';pin=null
    }else if(rows.length>old){
     revealed=rows.length-1;phase='reveal';pin=rows[revealed]
    }
    if(openInvite){openInvite=false;overlay='invite'}
    draw()
   }else if(m.op==='pin'||m.op==='pick'){
    revealed=rows.length-1;phase='reveal';pin=rows.at(-1);overlay='';draw()
   }else{draw()}
  }
 }
 function save(){
  if(code!==day())return
  const saved=store.get(savedKey())
  const best=Math.max(saved?.day===code&&Number.isFinite(saved.best)?saved.best:0,rows.length===limit?sumPoints(rows):0)
  store.set(savedKey(),{day:code,rows,hint,best})
 }
 function submit(){
  if(!pin||phase!=='pin'||pending||!loaded)return
  if(sharing())return radio?send('pick',{pick:pin.pick}):send('pin',{x:pin.x,y:pin.y})
  revealed=rows.length
  rows.push(radio?evaluatePick(deck[revealed],pin.pick,hint):evaluatePin(deck[revealed],pin.x,pin.y,hint))
  hint=false;save();phase='reveal';draw()
 }
 function useClue(){
  if(hint||phase!=='pin'||pending)return
  if(sharing())return send('hint')
  hint=true;save();draw()
 }
 function top(){
  const group=sharing()&&me>=0
  return '<header class="findHead"><h2>'+(radio?radioIcon+(['join','menu'].includes(phase)?' 课间广播':' 听声猜校园'):svg+' 看图找校园')+'</h2>'+
   (phase==='pin'||phase==='reveal'?'<span class="findRound">'+num(iNow()+1)+' / 05</span><b class="findScore">'+sumPoints(rows)+' 分</b>':'<span class="findSpace"></span>')+
   (group?b('invite',icon('share')+'<span> 邀同学</span>','findJoin','aria-label="邀请同学"'):phase==='menu'?b('card',icon('qr')+'<span> 邀请卡</span>','findJoin','aria-label="保存邀请卡"'):'')+xbutton+'</header>'
 }
 function intro(){
  const invited=phase==='join',saved=store.get(savedKey())
  const record=saved?.day===day()&&Number.isFinite(saved.best)&&saved.best>0?'今日最高 '+saved.best+' 分':'每天一组新题'
  const again=saved?.day===day()&&saved.rows?.length>0&&saved.rows.length<limit
  if(radio)return station(notice,invited,again,record)
  return '<section class="findWelcome"><div class="findPanorama"><span>嘉善高级中学　／　北校区</span></div>'+
    '<div class="findIntro"><h3>'+(invited?'和同学一起，认认老地方。':'这张照片，站在哪儿拍的？')+'</h3>'+
    '<p>看校园模型里的五个画面，在地图上点出拍摄位置。离得越近，分数越高。每张满分 100，10 米内算全对。</p>'+
    (invited?b('join','加入同学局','findPrimary')+'<p>最多 8 人，各答各的。只显示颜色、进度和分数。即使同学先离开，也可以继续答题。</p>':
    '<div class="findOptions">'+b('today','<b>'+(again?'继续今天的题':'今日五张')+'</b><small>'+record+'</small>','findPrimary')+b('create','<b>约同学比一局</b><small>发链接　·　最多 8 人</small>','findFriend')+'</div>')+
    '<small>不需要注册或下载三维校园。答案以模型中的机位为准。</small>'+(invited?'':b('switch',radioIcon+' 去广播站听声猜校园','airSub'))+'</div></section>'
 }
 function ranking(){
  const panel=$('findRank')
  if(!panel)return
  const sorted=people.slice().sort((a,b)=>b.score-a.score||a.i-b.i)
  panel.innerHTML=sorted.map(p=>'<span class="'+(p.i===me?'self':'')+'">'+color(p.i)+(p.i===me?'<b>我</b>':'')+
   '<strong>'+p.score+' 分</strong><small>'+(!p.online&&p.n<limit?'已离开':jerseyText(p.n))+'</small></span>').join('')
 }
 function invitation(){
  return '<header class="findHead"><h2>同学局</h2>'+color(me)+b('dismiss',icon('x'),'findX','aria-label="回到本局"')+'</header>'+
    '<section class="findInvite"><h3>同一片校园，谁记得更准？</h3><p>大家各自作答，'+(radio?'五段声音':'五张图')+'都一样。你是'+jerseys[me]+'，可以先开始。</p>'+
    '<div id="findQR"></div>'+
    '<input readonly aria-label="同学局邀请链接" id="findURL" value="'+esc(address())+'">'+
    '<div class="findOptions">'+b('copy','复制链接','findFriend')+b('card','邀请卡','findFriend')+b('dismiss',rows.length?'返回本局':'我先开始','findPrimary')+'</div>'+
    '<p id="findCopyTip">'+(local()?'当前是本机地址。跨设备请先使用公网或局域网地址。':'分享给想邀请的人。')+'成绩在全员离开两小时后或服务器重启时清空。</p>'+
    '<div id="findRank"></div></section>'
 }
 function gather(){
  const row=$('findClass')
  if(!row)return
  const waiting=net!=='ok'||pending
  const state=meeting?meeting.room:waiting?'waiting':'choose'
  if(row.dataset.for===state)return
  row.dataset.for=state
  row.innerHTML=meeting?
   '<div><b>'+roomLabel(meeting.room)+'</b><small>'+(meeting.i===me?'你':jerseys[meeting.i])+'约大家来这里。教室对全校开放。</small></div>'+b('gatherGo','进教室','findPrimary'):
   '<div><b>答完了，回班见？</b><small>选一间教室，和同学一起回去选座。</small></div>'+
    b('gather',waiting?(pending?'确认中…':'重连中…'):'约大家回班','findPrimary',waiting?'disabled':'')
 }
 function results(){
  const score=sumPoints(rows)
  return '<section class="findEnd"><div class="findStamp"><small>'+title()+'　/　完成</small><div><strong>'+score+'</strong> / 500</div><h3>'+verdict(score)+'</h3></div>'+
   (sharing()?'<div id="findRank"></div><div id="findClass" aria-live="polite"></div>':'')+
   '<p>点「写手记」给那天留一句话，或去现场看看。</p>'+
   '<div class="findPlaces">'+rows.map((r,i)=>{
    const card=deck[i],photo=story(card)
    if(radio)return '<div><img alt="" src="'+photo[1]+'"><div><b>'+card.name+'</b><small>'+(r.correct?'答对':'错过')+' · '+r.points+' 分</small></div>'+
     b('note'+i,'写手记','airStory')+b('go'+i,'去现场','findFriend')+'</div>'
    return '<div><img alt="" src="'+photo[1]+'"><div><b>'+esc(clean(photo[0]))+'</b><small>相差 '+r.metres+' 米　·　'+r.points+' 分'+(r.hint?'　用过提示':'')+'</small></div>'+
    b('note'+i,'写手记','airStory')+b('go'+i,'去现场','findFriend')+'</div>'
   }).join('')+'</div><div class="findOptions">'+b('keep','保存纪念图','findPrimary')+b(sharing()?'create':'another',sharing()?'新开同学局':radio?'再听五段':'再来五张','findFriend')+'</div>'+
    (!sharing()?b('create','约同学比一局','findWide'):'')+
    '<small>使用模型机位，部分教室和建筑内部为估建。</small></section>'
 }
 function showMap(){
  const map=$('findPinLayer')
  if(!map)return
  const show=phase==='reveal'
  let html=''
  if(pin){
   const [x,y]=toMap(pin.x,pin.y)
   if(show){
    const [a,c]=toMap(...deck[revealed].point)
    html='<svg class="findLine" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><line vector-effect="non-scaling-stroke" x1="'+x+'" y1="'+y+'" x2="'+a+'" y2="'+c+'"/></svg>'
    html+=label(a,c,'','findActual')
   }
   html+=label(x,y,'','findMark'+(show?' tiny':''))
  }
  map.innerHTML=html
  buttons()
 }
 function buttons(){
  gather()
  const button=$('findConfirm'),sync=net==='wait'||pending
  if(button){
   button.disabled=!pin||sync||!loaded
   button.textContent=sync?(pending?'正在确认…':'等候重连…'):!loaded?'等图片载入…':pin?'就选这里':radio?'先选一个地点':'先在图上点一下'
  }
  const clue=$('findHint')
  if(clue)clue.disabled=sync
 }
 function game(){
  const index=iNow(),card=deck[index],photo=story(card),show=phase==='reveal',r=rows[index]
  if(radio)return listening(card,index,image,{shared:sharing(),hint,pick:pin?.pick,row:r})
  const guide=show?'<div class="findVerdict"><div><b>'+esc(clean(photo[0]))+'</b><p>距离机位 '+r.metres+' 米'+(r.hint?'　·　用过提示':'')+'</p></div><strong>+'+r.points+'</strong></div>':
   '<div class="findPrompt"><b>'+(hint?'线索':'拍照的人站在哪儿？')+'</b><p>'+(hint?esc(card.hint):'点一下地图放置标记，拖动可微调。')+'</p></div>'
  const action=show?b('next',index===4?'看成绩单':'下一张　→','findPrimary'):(hint?'':b('hint','提示 · 八折','findFriend','id="findHint"'))+
   b('pin','先在图上点一下','findPrimary','id="findConfirm" disabled')
  const note=show?'<span><i class="mapRed"></i>你的选择　<i class="mapYellow"></i>实际机位</span>':'<span>上方宿舍　·　下方人民大道</span>'
  return '<section class="findPlay"><div class="findPhotoCol"><button class="findPhoto" data-find="zoom" aria-label="放大照片"><img draggable="false" id="findImage" alt="待辨认的校园画面" src="'+image(card)+'">'+
   '<span>'+icon('plus')+' 放大</span></button>'+
   guide+'<div class="findCommands">'+action+'</div>'+
   (sharing()?'<div id="findRank"></div>':'<small class="findHelp">'+(show?'答案是镜头的位置。部分场景细节为估建。':hint?'使用提示后，本题最高 80 分。':'拍摄位置以北校区三维场景为准。')+'</small>')+
   '</div><div class="findMapCol"><div class="findBoard" id="findBoard" tabindex="0" role="group" aria-label="校园地图，点击选点或用方向键调整"><img draggable="false" id="findPlan" alt="北校区平面图" src="assets/campus.jpg">'+
   '<div id="findPinLayer"></div></div><div class="findLegend">'+note+'</div></div></section>'
 }
 function point(e){
  if(phase!=='pin'||pending||overlay||!loaded)return
  const box=$('findBoard').getBoundingClientRect()
  pin={x:chart.left+chart.width*clamp((e.clientX-box.left)/box.width,0,1),y:chart.top-chart.height*clamp((e.clientY-box.top)/box.height,0,1)}
  showMap()
 }
 function bindGame(){
  if(radio){
   loaded=true
   const sub=$('tuneSub')
   if(sub&&showText){sub.setAttribute('aria-expanded','true');$('tuneText').hidden=false}
   buttons()
   return
  }
  const map=$('findBoard'),photo=$('findImage'),base=$('findPlan')
  const current=drawCount
  loaded=false
  const check=()=>{
   if(current!==drawCount)return
   loaded=!!(photo.naturalWidth&&base.naturalWidth)
   buttons()
  }
  const retry=()=>{
   if(current!==drawCount)return
   const p=el.querySelector('.findCommands')
   if(p)p.innerHTML=b('retryPic','图片没载好，重试','findPrimary')
  }
  for(const img of [photo,base]){
   img.onload=check;img.onerror=retry
   if(img.complete&&!img.naturalWidth)retry()
  }
  check()
  map.onpointerdown=e=>{
   if(e.button!==0||pointer!==null||phase!=='pin')return
   pointer=e.pointerId;map.setPointerCapture(pointer);point(e)
  }
  map.onpointermove=e=>{if(e.pointerId===pointer)point(e)}
  map.onlostpointercapture=map.onpointercancel=map.onpointerup=e=>{if(e.pointerId===pointer)pointer=null}
  map.onkeydown=e=>{
   if(phase!=='pin'||pending)return
   const m=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]})[e.code]
   if(!m)return
   e.preventDefault();const d=e.shiftKey?12:3
   if(!pin)pin={x:-64,y:100}
   pin={x:clamp(pin.x+d*m[0],chart.left,chart.left+chart.width),y:clamp(pin.y+d*m[1],chart.top-chart.height,chart.top)}
   showMap()
  }
  showMap()
 }

 function draw(){
  if(!el.open)return
  player.stop();pointer=null;drawCount++
  const panel=el.dataset.phase=overlay||phase
  if(panel==='zoom'){
   el.innerHTML='<button class="findZoom" data-find="dismiss" aria-label="返回地图"><img alt="放大的校园画面" src="'+image(deck[iNow()])+'"><span>点一下回到地图</span></button>'
   return
  }
  if(panel==='invite'){
   el.innerHTML=invitation()
   $('findQR').append(invitationCode(address()))
   $('findURL').onclick=e=>e.target.select()
  }else if(panel==='pin'||panel==='reveal'){
   el.innerHTML=top()+(info?'<div class="findNotice">'+esc(info)+'</div>':'')+game()
   bindGame()
  }else if(panel==='connecting'||panel==='error'){
   const fail=panel==='error'
   el.innerHTML=top()+'<div class="findStatus" role="status"><h3>'+(fail?'还没连上同学局':'正在和同学碰头…')+'</h3>'+
    (fail?'<p>'+esc(info)+'</p><div class="findOptions">'+b('retry','重试','findPrimary')+b('today',radio?'先玩今日五段':'先玩今日五张','findFriend')+'</div>':'<p>正在同步这一局的成绩。</p>')+'</div>'
  }else el.innerHTML=top()+(panel==='finish'?results():intro())
  el.scrollTop=0;ranking();gather()
 }
 // The souvenir deliberately omits the five place names and map pins. A
 // classmate can play the same set of pictures without seeing the answers.
 async function keep(btn){
  if(phase!=='finish'||rows.length!==limit||btn.disabled)return
  btn.disabled=true;btn.textContent='正在印制…'
  const seq=drawCount,link=address()
  try{
   const shots=Array.from(el.querySelectorAll('.findPlaces img'))
   await Promise.all(shots.map(a=>a.decode()))
   if(!el.open||seq!==drawCount)return
   const card=Object.assign(document.createElement('canvas'),{width:1080,height:1620})
   const g=card.getContext('2d'),ink='#133e37',rust='#ad472b',muted='#546a5f'
   const serif='"STSong","Source Han Serif CN","Noto Serif CJK SC",serif'
   function type(s,x,y,size,col=ink,bold=false,font='sans-serif',width=990){
    g.fillStyle=col;g.font=(bold?'bold ':'')+size+'px '+font;g.fillText(s,x,y,width)
   }
   function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
   g.textBaseline='middle'
   rect(0,0,1080,1620,'#f9f6e9')
   rect(0,0,1080,240,ink)
   type('重返善高',55,62,38,'#fbe7b6',true,serif)
   type('嘉善高级中学　／　北校区',278,63,26,'#c8d6c7')
   type(heading(),55,157,66,'#fff9ea',true,serif)
   type(sumPoints(rows),720,140,99,'#fbe7b6',true)
   type('/ 500',924,158,34,'#fbe7b6')
   type(verdict(sumPoints(rows)),53,303,46,ink,true,serif,695)
   type(title(),817,303,30,rust,true)
   shots.forEach((a,i)=>{
    const y=366+i*188,r=rows[i]
    rect(53,y-14,970,2,'#d7ddcd')
    if(radio){
     // Do not give the answers away on the card that invites the next player.
     rect(55,y,282,159,'#17483e')
     type('第 '+num(i+1)+' 段',104,y+76,46,'#feebb9',true,serif)
    }else g.drawImage(a,55,y,282,159)
    type(num(i+1),384,y+40,30,muted,true)
    type(radio?(r.correct?'听出来了':'再听一听'):'相差 '+r.metres+' 米',384,y+94,39,ink,true)
    type(r.hint?'看过提示':'独立作答',645,y+95,24,muted)
    type('+'+r.points,821,y+68,57,rust,true)
    rect(385,y+138,615,8,'#e3e4d8')
    rect(385,y+138,Math.round(615*r.points/100),8,r.points===100?rust:ink)
   })
   rect(53,1300,970,2,'#c6d0bc')
   type('换你来认认这五个地方。',56,1380,47,ink,true,serif)
   type(sharing()?'扫码加入这局，看看谁记得更准。':'扫一下，试试我做过的这组题。',56,1460,31,muted)
   type(local()?'本地测试　·　仅这台设备可用':radio?'校园拟音　·　手机也能玩':'三维校园里的机位　·　手机也能玩',56,1534,25,muted)
   const qr=invitationCode(link)
   g.imageSmoothingEnabled=false
   g.drawImage(qr,765,1336,252,252)
   saveImage(card,heading(),s=>{
    if(!btn.isConnected)return
    btn.textContent=s.includes('重试')?'再试一次':'再看成绩卡'
    btn.disabled=false
   })
  }catch{btn.disabled=false;btn.textContent='重新生成'}
 }
 async function copy(){
  const box=$('findURL'),note=$('findCopyTip')
  try{await navigator.clipboard.writeText(box.value);note.textContent='已复制这局的邀请链接。'}
  catch{box.focus();box.select();note.textContent='已选中上方链接，请长按或按 Ctrl+C 复制。'}
 }
 function dismiss(){overlay='';draw()}
 function act(cmd,btn){
  if(cmd==='close')return close()
  if(cmd==='dismiss')return dismiss()
  if(cmd==='copy')return copy()
  if(cmd==='card'){
   player.stop()
   const url=sharing()?address():location.origin+(radio?'/#radio':'/#quiz=today')
   hideCard=invitationCard(url);return
  }
  if(cmd==='invite'){overlay='invite';draw();return}
  if(cmd==='today')return launch(day())
  if(cmd==='create')return launch(prefix()+randomCode(),true)
  if(cmd==='join'||cmd==='retry')return launch(code)
  if(cmd==='retryPic')return draw()
  if(cmd==='another')return launch(prefix()+String(10000000+Math.floor(Math.random()*9000000)))
  if(cmd==='switch'){close(false);activity('radio','radio');return}
  if(cmd==='gather'&&phase==='finish'&&sharing()&&!meeting){
   hideChoice=chooseClassroom(here()||defaultRoom,here(),room=>send('gather',{room}),true)
   return
  }
  if(cmd==='gatherGo'&&phase==='finish'&&meeting){
   const room=meeting.room
   close(false);activity('room','room='+room);return
  }
  if(cmd==='listen')return player.play(phase==='pin'?deck[iNow()].sound:'bell')
  if(cmd==='tuneNext'){$('airBulletin').innerHTML=broadcast(++notice);return}
  if(cmd==='tuneGo'){
   const [,,,hash,k]=todaysNotice(notice)
   close(false);activity(k,hash);return
  }
  if(cmd==='caption'){
   showText=$('tuneText').hidden
   $('tuneText').hidden=!showText;btn.setAttribute('aria-expanded',String(showText))
   return
  }
  if(/^pick[0-2]$/.test(cmd)&&phase==='pin'&&radio&&!pending){
   pin={pick:Number(cmd.at(-1))}
   for(const a of el.querySelectorAll('.airChoice'))a.setAttribute('aria-pressed',String(a===btn))
   buttons()
   return
  }
  if(/^note[0-4]$/.test(cmd)&&phase==='finish'){
   const card=deck[Number(cmd.at(-1))]
   activity('note','note='+card.spot,{hash:location.hash,memory:card.memory,leave:()=>close(false)});return
  }
  if(cmd==='hint')return useClue()
  if(cmd==='pin')return submit()
  if(cmd==='zoom'){overlay='zoom';draw();return}
  if(cmd==='keep')return keep(btn)
  if(cmd==='next'&&phase==='reveal'){
   phase=rows.length===limit?'finish':'pin'
   info='';pin=null;hint=false;draw()
   return
  }
  if(/^go[0-4]$/.test(cmd)&&phase==='finish'){
   const card=deck[Number(cmd.slice(2))]
   const [,,n,,,clock]=story(card)
   close(false);history.replaceState(null,'',location.pathname+location.search);api.arrive(n-1,clock||0)
  }
 }
 el.onclick=e=>{
  const btn=e.target.closest('[data-find]')
  if(btn&&!btn.disabled)act(btn.dataset.find,btn)
 }
 el.oncancel=e=>{e.preventDefault();overlay?dismiss():close()}
 window.addEventListener('keydown',e=>{
  if(!el.open||$('photoNote')?.open||$('sgBook')?.open||pictureKey(e))return
  e.stopImmediatePropagation()
  if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
  if(!overlay&&e.code.startsWith('Arrow'))$('findBoard')?.onkeydown?.(e)
  if(!overlay&&e.code==='Enter'&&!e.repeat&&!e.target.closest('button,input')){
   if(phase==='pin'){e.preventDefault();submit()}
   else if(phase==='reveal'){e.preventDefault();act('next')}
  }
 },true)
 addEventListener('pagehide',stop)
 addEventListener('pageshow',e=>{if(e.persisted&&el.open&&sharing()&&me>=0){connect();buttons()}})
 function offer(){
  if(!link())return false
  if(!el.open)open()
  return true
 }
 return {open,close,active,offer}
}
