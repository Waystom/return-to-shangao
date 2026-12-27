import {rooms,roomOf,pairOf,roomStart,deskExit} from '../../shared/rooms.mjs'
import {byId} from '../../shared/fixtures.mjs'
import {act,icon,esc} from './icons.mjs'
import {roomLabel,seatCard} from './seats.mjs'
import {store} from './session.mjs'
import {yearbook} from './yearbook.mjs'
import {deskPhoto} from './deskmates.mjs'
import {blackboard} from './blackboard.mjs'

const $=id=>document.getElementById(id)
const linked=()=>{
 const query=new URLSearchParams(location.hash.slice(1))
 const id=query.get('room')
 if(!rooms.has(id))return null
 const seat=byId.get(id+':s'+query.get('seat'))
 return {id,seat:seat?.kind==='seat'?seat:null,board:query.get('board')==='1',photo:query.get('photo')==='1'}
}
const tabs=(items,n,k)=>'<div class="segments">'+items.map((label,i)=>act(k,label,'',i+1,'aria-pressed="'+(n===i+1)+'"')).join('')+'</div>'
const selectButton=(id,label,style='soft wide')=>act('chooseRoom',label,style,id)
const tip=t=>'<p class="fine">'+t+'</p>'
const initials=['一','二','三','四']
export function classLife(api,s,ui,motion){
 const board=blackboard(api,s,ui),photo=deskPhoto(api,s,ui,motion),album=yearbook(api,s,ui,motion)
 let last='',offeredDesk=null,lastJoin=0,lastCheck=0,gameList=new Map(),lastCount='',lastHint='',pending='',nextList=0
 let wing=3,floor=1,shareView=null,returnDesk=null
 const here=()=>motion.loaded?roomOf(motion.getPose()):''
 const nameOf=id=>id===s.id?'我':s.blocked(id)?'同学':s.players.get(id)?.name||'同学'
 const people=id=>[...s.players.values()].filter(p=>!p.away&&!s.blocked(p.id)&&p.id!==s.id&&roomOf(p.pose)===id)
 const homeKey=()=>s.guest?'lastRoom':s.id+'.lastRoom'
 const seatHome=()=>byId.get(s.account.favorite)
 function pick(id){
  if(!rooms.has(id))id='3-1-2'
  const r=rooms.get(id);wing=r.k;floor=r.u+1
 }
 function browse(){
  pick(here()||store.get(homeKey())||seatHome()?.room)
  ui.open('rooms')
  query()
 }
 function query(){
  if(s.ready){s.send({t:'chalk',op:'list'});nextList=performance.now()+6000}
 }
 function enter(id,options={}){
  if(!rooms.has(id))return
  const {seat,board:openBoard=false}=options
  if(here()!==id){
   if(board.game?.players?.includes(s.id)&&!confirm('离开这间教室会退出你画我猜，继续吗？'))return
   motion.stand(true);motion.arrival()
   const p=roomStart(id,people(id).map(p=>p.pose))
   if(!api.go(p)||here()!==id)return ui.notice('这里暂时无法落脚，请试试别的教室')
   motion.sendLocation(true)
  }
  pick(id);offeredDesk=seat||null
  store.set(homeKey(),id);store.set('hint',true)
  $('lesson').hidden=true
  board.connect(id,true)
  if(options.photo)return album.show(id)
  ui.open(openBoard?'chalk':'homeroom',id)
 }
 function offer(){
  const dest=linked()
  if(!dest||!api.opened())return false
  history.replaceState(null,'',location.pathname+location.search)
  enter(dest.id,dest)
  return true
 }
 function releasedSeat(){
  return returnDesk&&returnDesk.room===here()&&!motion.seat?returnDesk:null
 }
 function seatGo(f){
  if(!s.ready)return ui.notice('正在重连。恢复后可以重新选座。')
  if(!f||f.room!==here()||f.kind!=='seat'||pending&&performance.now()-lastJoin<4000)return
  if(s.fixtures[f.id]){
   if(motion.seat?.id===f.id){motion.stand();ui.open('homeroom',f.room,false);return}
   return ui.notice('这里已经有人了，请另选一个位置')
  }
  motion.stand(true);motion.arrival()
  if(!api.go(deskExit(f)))return ui.notice('这一侧的过道暂时进不去')
  const found=motion.near().find(n=>n.id===f.id)
  if(!found)return ui.notice('请走近课桌再试')
  offeredDesk=null;pending=f.id;lastJoin=performance.now()
  motion.interact(found)
 }
 function overview(){
  const favorite=seatHome(),lastRoom=store.get(homeKey())
  const shortcut=favorite?act('classSeat',icon('pin')+' 回到我的座位　·　'+favorite.label,'soft wide',favorite.id):
   rooms.has(lastRoom)?selectButton(lastRoom,icon('portal')+' 回到 '+roomLabel(lastRoom)):''
  const ids=Array.from({length:4},(_,i)=>[wing,floor,i+1].join('-')).filter(id=>rooms.has(id))
  const list=ids.map(id=>{
   const no=Number(id.at(-1)),count=people(id).length+(here()===id?1:0),g=gameList.get(id)
   const tag=g?g[0]==='lobby'?'猜画等人':'猜画中':count?count+' 人在教室':no===1?'靠长廊':no===4?'靠楼梯间':'空教室'
   return selectButton(id,'<i>0'+no+'</i><b>第'+initials[no-1]+'间</b><small>'+tag+'</small>'+icon('forward'),'doorCard '+((count||g)?'lit':''))
  }).join('')
  const active=[...gameList].filter(([id])=>!ids.includes(id)).map(([id,[phase,count]])=>act('boardVisit',icon('edit')+'<span><b>'+roomLabel(id)+'</b><small>你画我猜　·　'+count+' 人'+(phase==='lobby'?'　等你来':'　观战')+'</small></span>'+icon('forward'),'tile',id)).join('')
  return '<div class="classHero"><small>北校区　/　教学楼</small><strong>回到那间教室</strong><p>选一个熟悉的位置，叫同桌一起回来。</p></div>'+
   shortcut+tabs(['一号楼','二号楼','三号楼'],wing,'classWing')+tabs(['1 层','2 层','3 层','4 层','5 层'],floor,'classFloor')+
   '<div class="classDoors">'+list+'</div>'+tip('从长廊往河边数，只列出可入座的普通教室。教室序号仅供游戏定位。')+
   (active?'<h3>这些班在玩你画我猜</h3>'+active:'')
 }
 function classCard(){
  const f=motion.seat
  if(f){
   const pair=pairOf(f),uid=s.fixtures[pair.id]
   return '<div class="pairing"><small>我的同桌</small><b>'+esc(uid?nameOf(uid):'空着，等人来')+'</b>'+
    (uid?(photo.ready()?act('takePair',icon('camera')+' 拍张照','soft'):''):act('classInvite',icon('share')+' 邀同桌','soft','pair'))+'</div>'
  }
  if(offeredDesk&&offeredDesk.room===here()){
   const f=offeredDesk
   return s.fixtures[f.id]?tip('同学旁边的位置刚被选走了，可以换张桌子。'):
    act('classSeat','坐到同桌旁边　·　'+f.label,'major',f.id)
  }
  const previous=releasedSeat()
  if(previous){
   if(!s.ready)return tip('已离开原座位。重连后可以重新选座。')
   if(s.fixtures[previous.id])return tip('断线前的'+previous.label+'已有同学入座。可以另选一个空位。')
   return act('classSeat','坐回刚才的座位　·　'+previous.label,'major',previous.id)
  }
  return ''
 }
 function homeroom(){
  const id=here()
  if(!id)return act('rooms','去选一间教室','major')
  const list=people(id)
  const plan=seatCard(motion.getPose(),motion,s,[],true)
  const game=board.game
  const boardSub=game?(game.phase==='lobby'?'猜画正在等你':'查看猜画'):'一起写，或玩你画我猜'
  return '<div class="classTitle"><b>'+roomLabel(id)+'</b>'+act('rooms','换教室','quiet')+'</div>'+
   '<div class="classActions">'+act('chalk',icon('edit')+'<span><b>黑板</b><small>'+boardSub+'</small></span>','inkShortcut')+act('classInvite',icon('share')+' 邀请','soft')+'</div>'+
   classCard()+plan+
   act('classGroup',icon('camera')+' 毕业合影　·　邀全班一起拍','soft wide')+
   '<div class="tools">'+act('close','看看教室')+act('roomJournal','本班故事')+act('near','教室设施')+'</div>'+
   (list.length?'<div class="classFaces">'+list.map(p=>act('peer',esc(p.name),'quiet',p.id)).join('')+'</div>':'')
 }
 function invite(type){
  const id=here(),other=type==='pair'?pairOf(motion.seat):null
  if(!id)return
  const hash='#room='+id+(other?'&seat='+other.id.split(':s')[1]:type==='board'?'&board=1':'')
  shareView={url:location.origin+'/'+hash,room:id,other,type}
  ui.open('classInvite',id)
 }
 function invitePage(){
  const {url,room:id,other,type}=shareView
  const local=['localhost','127.0.0.1','[::1]'].includes(location.hostname)
  return '<div class="classHero"><small>'+roomLabel(id)+'</small><strong>'+(other?'还做同桌吗？':type==='board'?'黑板前见！':'下课别急着走。')+'</strong><p>'+
   (other?'我旁边是'+other.label+'，来坐吧。':type==='board'?'进校打开黑板，一起画画猜词。':'我们回班里坐一会儿。')+'</p></div>'+
   '<label>教室链接<input readonly id="classURL" value="'+esc(url)+'"></label>'+act('classCopy',icon('share')+' 复制邀请链接','major')+
   act('postcard',icon('qr')+' 扫码与邀请卡','soft wide')+ui.calls.picker(type==='board'?'board':other?'pair':'room')+
   (navigator.share?act('classShare','分享给同学','soft wide'):'')+
   tip('同学用访客昵称就能进来。链接长期指向这间公共教室。'+(other?'座位先到先坐。':'')+'即使你先下线，同学也能找到这里。')+
   (local?tip('这是本机地址。跨设备请先从双方都能访问的网址进校。'):'')+
   act(type==='board'?'chalk':'homeroom',type==='board'?'回到黑板':'回到教室','quiet wide')
 }
 function html(page){
  if(page==='yearbook')return album.html()
  if(page==='classPhoto')return photo.html()
  if(page==='rooms')return overview()
  if(page==='classInvite')return invitePage()
  if(page==='homeroom')return homeroom()
  if(page==='chalk')return board.html()
 }
 function card(){
  const id=here(),label=id?roomLabel(id):'回到教室'
  return act('myClass',icon('portal')+'<span><b>'+label+'</b><small>'+(id?'找座位　·　黑板　·　邀请同桌':'选教室，邀同桌，玩你画我猜')+'</small></span>'+icon('forward'),'tile classTile')
 }
 function action(k,v){
  if(k==='classGroup'){if(here())album.show(here());else browse();return true}
  if(album.action(k,v)||photo.action(k,v))return true
  if(k?.startsWith('bbd-')){board.action(k.slice(4),v);return true}
  if(k==='rooms')browse()
  else if(k==='myClass'||k==='homeroom'){if(here())enter(here(),{seat:offeredDesk});else browse()}
  else if(k==='classWing'||k==='classFloor'){
   if(k==='classWing')wing=+v
   else floor=+v
   ui.open('rooms','',false)
  }else if(k==='chooseRoom')enter(v)
  else if(k==='classSeat'){
   const f=byId.get(v)
   if(f&&here()!==f.room)enter(f.room)
   if(f?.id===motion.seat?.id&&s.account.favorite===v&&ui.on()==='rooms')ui.open('homeroom',f.room)
   else seatGo(f)
  }else if(k==='boardVisit')enter(v,{board:true})
  else if(k==='chalk'){
   const id=here()
   if(id){board.connect(id,true);ui.open('chalk',id)}
   else browse()
  }else if(k==='classInvite')invite(v)
  else if(k==='classShare')navigator.share({title:'重返善高',text:'我们在'+roomLabel(shareView.room)+'见！',url:shareView.url}).catch(()=>{})
  else if(k==='classCopy'){
   const input=$('classURL')
   const manual=()=>{if(input&&input.isConnected){input.select();ui.notice(document.execCommand('copy')?'邀请链接已复制':'请复制选中的链接')}}
   if(navigator.clipboard)navigator.clipboard.writeText(input.value).then(()=>ui.notice('邀请链接已复制')).catch(manual)
   else manual()
  }else return false
  return true
 }
 function back(page){
  if(page==='homeroom'){browse();return true}
  if(page==='chalk'||page==='classInvite'||page==='classPhoto'||page==='yearbook'){ui.open(page==='classInvite'&&shareView?.type==='board'?'chalk':'homeroom',here());return true}
  return false
 }
 function mount(page){
  if(page==='classInvite')$('classURL').onclick=e=>e.target.select()
  if(page==='yearbook')album.mount()
  if(page==='classPhoto')photo.mount()
  if(page==='chalk')board.mount()
 }
 function event(m,released){
  if(m.t==='offline'&&released)returnDesk=released
  if(m.t==='ended'||m.t==='welcome'&&!m.reconnect||m.t==='fixture'&&m.value===s.id&&motion.seat)returnDesk=null
  album.event(m);board.event(m)
  const page=ui.on()
  if(m.t==='chalk'&&m.op==='list'){
   const next=new Map(m.games.map(([id,phase,n])=>[id,[phase,n]]))
   const changed=JSON.stringify([...gameList])!==JSON.stringify([...next])
   gameList=next
   if(page==='rooms'&&changed)ui.open('rooms','',false)
  }
  if(m.t==='welcome'||m.t==='ended'||m.t==='offline'){
   pending='';last='';offeredDesk=null;gameList.clear()
   if(m.t!=='welcome'&&page==='chalk')ui.close()
   if(page==='homeroom'&&(m.t==='offline'||m.t==='welcome'&&m.reconnect))ui.open(page,here(),false)
   if(m.t==='welcome'&&m.reconnect&&motion.loaded){motion.sendLocation(true);board.connect(here(),true)}
  }
  if(m.t==='error'&&m.request==='use')pending=''
  if(m.t==='fixture'&&m.id===pending&&m.value===s.id)pending=''
  if(page==='homeroom'&&(
   m.t==='fixture'&&byId.get(m.id)?.room===here()||
   m.t==='chalk'&&['sync','state'].includes(m.op)||['account','leave','player'].includes(m.t)))ui.open(page,here(),false)
 }
 function tick(day,off){
  if(!s.ready||!motion.loaded)return
  const id=here(),now=performance.now()
  if(id!==last||board.room!==id){
   if(id!==last){
    last=id
    if(offeredDesk?.room!==id)offeredDesk=null
    if(returnDesk?.room!==id)returnDesk=null
   }
   motion.sendLocation(true);board.connect(id)
  }
  if(id&&pending&&now-lastJoin>4000)pending=''
  board.tick(day)
  if(now<lastCheck)return
  lastCheck=now+350
  const page=ui.on()
  if(page==='rooms'&&now>=nextList)query()
  if(page==='rooms'||page==='homeroom'){
   const count=[...s.players.values()].filter(p=>p.id!==s.id).map(p=>roomOf(p.pose)).join('/')
   if(lastCount!==count)ui.open(page,id,false)
   lastCount=count
  }
  const tag=board.game?.phase
  const back=!!returnDesk&&id===returnDesk.room&&!s.fixtures[returnDesk.id]&&!offeredDesk
  const hint=id+(tag||'')+(off?1:0)+(back?'seat':'')
  if(lastHint===hint)return
  lastHint=hint
  if($('classQuick')){
   $('classQuick').textContent=back?'坐回原位':id?'班级座位':'回到教室'
   $('inkQuick').hidden=!id
   $('courtQuick').hidden=!!id
   $('boardQuick').textContent=tag==='lobby'?'猜画等人':tag?'你画我猜':'写黑板'
   if(id)$('lesson').hidden=true
  }
 }
 function pause(){
  if(board.room&&s.ready)s.send({t:'chalk',op:'unwatch',room:board.room})
  album.leave();board.reset()
  last='';lastHint='';pending='';offeredDesk=returnDesk=null
 }
 return {action,card,html,event,enter,releasedSeat,photoLine:album.members,mount,back,pause,resetPhoto:photo.reset,leavePhoto:album.leave,setup:board.setup,tick,finish:board.finish,guess:board.guess,offer,here,linked,
  heading:()=>{const dest=linked();return dest?dest.photo?'去拍毕业照':dest.board?'去黑板前':dest.seat?'去找同桌':'回到教室':''}}
}
