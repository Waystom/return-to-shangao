import {gliders} from './glide.mjs'
import {athletics} from './athletics.mjs'
import {stoneUI} from './stone.mjs'
import {playhouseUI} from './hall.mjs'
import {canteen} from './lunch.mjs'
import {companions} from './stroll.mjs'
import {football} from './football.mjs'
import {storyWalk} from './story-walk.mjs'
import {campusFilm} from './film.mjs'
import {asLens,momentName} from '../../shared/moment.mjs'
import {lensCaption,matchFooting} from './framing.mjs'
import {pictureKey,dismissPicture} from './keep.mjs'
import {campusPost} from './mail.mjs'
import {campusSigns} from './signs.mjs'
import {breaks} from './breaks.mjs'
import {classLife} from './room-life.mjs'
import {invitationCard} from './postcard.mjs'
import {readingView,sceneLink,momentFields,formMoment} from './reading-view.mjs'
import {storyLetter} from './story-letter.mjs'
import {frameLink} from '../../shared/camera-place.mjs'
import {directCalls} from './calls.mjs'
import {canDraw,lightVisit} from './light-visit.mjs'
import {routeCamera} from './route-camera.mjs'
import {campusRoute} from './route.mjs'
import {routeHash} from '../../shared/itinerary.mjs'
import {photoNotes} from './photo-note.mjs'
import {examPoint} from '../../shared/placards.mjs'
import {walkToolbar} from './walk-toolbar.mjs'
import {recess} from './recess.mjs'
import {findGame} from './find-game.mjs'
import {memories} from './memories.mjs'
import {hoopGame} from './hoops.mjs'
import {Session,store,distance,goods,currentClock,when} from './session.mjs'
import {seatCard,roomLabel} from './seats.mjs'
import {createMotion} from './motion.mjs'
import {wardrobe} from './wardrobe.mjs'
import {esc,act as btn,icon} from './icons.mjs'
import {weatherText,skies} from './weather.mjs'
import {comfortCard,tune} from './comfort.mjs'
import {byId,roomAt} from '../../shared/fixtures.mjs'
const $=k=>document.getElementById(k)
const names={stones:'桥边五子棋',lights:'星光接力',dinner:'善高食堂',comfort:'漫游手感',mailbox:'校园信箱',mailSent:'已寄出的信',mailPick:'选一位好友',mailRead:'拆信',mailSend:'从这里寄信',yearbook:'毕业合影',storyShare:'分享故事',guestLook:'选个进校形象',classPhoto:'同桌合影',rooms:'回到教室',homeroom:'我们班',chalk:'教室黑板',classInvite:'邀同学回班',hoops:'课间投篮',home:'校园通',roster:'在线同学',buddies:'我的好友',peer:'同学名片',weather:'时光与天气',shop:'校园超市',bag:'我的书包',chat:'附近聊天',journal:'校园故事',compose:'写在这里',read:'一页故事',near:'身边的互动',avatar:'我的形象',edit:'换个形象',settings:'我的校园',report:'举报',invite:'邀请同学',login:'欢迎回来',register:'新生报到',blocked:'已屏蔽',draft:'本机存档',auth:'我的账号',give:'送给同学',camera:'拍照与合影'}
const hd=t=>'<h3>'+t+'</h3>'
const tip=t=>'<p class="fine">'+t+'</p>'
const tile=(page,i,t,sub='',arg='')=>btn(page,icon(i)+'<span><b>'+t+'</b>'+(sub?'<small>'+sub+'</small>':'')+'</span>'+icon('forward'),'tile',arg)
const empty=(i,t,desc='')=>'<div class="blank">'+icon(i)+'<b>'+t+'</b>'+tip(desc)+'</div>'
const choice=(rows,key)=>'<div class="segments">'+rows.map(([t,label])=>btn(t,label,'','',t===key?'aria-pressed="true"':'')).join('')+'</div>'
const prefix=s=>Array.from(s).slice(0,1).join('')
const avatar=name=>'<span class="seal">'+esc(prefix(name))+'</span>'
const dstr=n=>n>=1000?(n/1000).toFixed(1)+' 公里':(n<10?n.toFixed(1):Math.round(n))+' 米'
const temp=w=>w?.temp!=null?Math.round(w.temp)+'°':''
const inv=(key,count)=>'<div class="invPair">'+icon(key==='book'?'book':'bag')+'<b>'+goods[key][0]+'</b><span>× '+count+'</span></div>'
const meeting=()=>new URLSearchParams(location.hash.slice(1)).get('meet')
export function campusPhone(api){
 // Keep the avatar independent of the name a visitor types.
 const defaults=[
  {hair:0,uniform:4,trim:0,bag:1},{hair:7,uniform:5,trim:0,shape:1,stature:2,face:1},
  {hair:0,uniform:0,trim:0,bag:1},{hair:1,uniform:1,trim:2,shape:1,stature:3,face:1},
  {hair:2,uniform:3,trim:3,glasses:2,tint:1},{hair:3,uniform:1,trim:1,glasses:1,brow:2,stature:4},
  {hair:4,uniform:0,trim:2,shape:2,stature:5,bag:4},{hair:7,uniform:0,trim:5,mark:3,face:2},
  {hair:8,uniform:3,trim:4,brow:1,mark:2},{hair:6,uniform:2,trim:1,tint:1,glasses:3}
 ]
 let visitorLook=store.get('look',defaults[Math.floor(Math.random()*defaults.length)])
 let page='',arg='',look={...visitorLook},dispose=null,sending='',noticeTimer,chat=[],unread=0,inviteTimer=0
 let startup=false,currentTarget,blockKey=false,sessionId='',previousPage='',switching=false,editorDirty=false
 let visitStory='',dismissLetter=null,dismissCard=null,trial=null,carry=false
 let port=location.origin
 const pendingReads=new Set(),failedReads=new Set()
 const touch=()=>matchMedia('(pointer:coarse)').matches
 const s=new Session(onData)
 const ui={pov,goTo,on:()=>page,open,close,notice,target,status,hideCard(){dismissCard?.();dismissCard=null}}
 ui.ride=()=>activity('ride',ui.hunt.nearbyRide())
 ui.bird=()=>activity('bird','bird=solo')
 const motion=createMotion(api,s,ui)
 const card=url=>{
  dismissCard?.()
  try{dismissCard=invitationCard(url);ui.calls.inCard(url)}catch{notice('可以先复制链接，发给同学。')}
 }
 const lunch=ui.lunch=canteen(api,s,ui,motion,()=>port,card)
 const flyer=ui.flyer=gliders(api,s,ui,motion,()=>port,card)
 const race=ui.race=athletics(api,s,ui,motion,()=>port,card)
 const stone=ui.stone=stoneUI(api,s,ui,motion,()=>port,card)
 const hall=ui.hall=playhouseUI(api,s,ui,motion,()=>port,card)
 const court=ui.court=hoopGame(api,s,ui,motion)
 const life=ui.life=classLife(api,s,ui,motion)
 const hunt=ui.hunt=breaks(api,s,ui,motion,()=>{
  if(!motion.loaded&&!canDraw($('render'))){hunt.discard();lite.show();return}
  if(s.active&&motion.loaded){api.enter();hunt.arrived();return}
  start()
 })
 const stroll=ui.stroll=companions(api,s,ui,motion,goTo)
 const pitch=ui.pitch=football(api,s,ui,motion,goTo)
 const signs=ui.signs=campusSigns(api,s,ui,motion)
 const memoriesUI=memories(api,s,ui,motion,life)
 ui.atSpot=memoriesUI.atSpot
 ui.roadStories=memoriesUI.roadStories
 const finder=findGame(api,activity,()=>api.opened()?life.here():null)
 let fromAlbum=null
 const notes=photoNotes(api,d=>{
  if(startup||court.playing||court.joining)return '等当前活动结束再进校，手记仍在。'
  if(!motion.loaded&&!canDraw($('render')))return '这个浏览器无法启动三维校园。仍可点「留一页」下载图片和全文。'
  if(trial?.text&&trial.text!==d.text&&!confirm('进校后会替换另一份未保存的校园试写。要继续吗？'))return '已取消进校，内容仍在本页。'
  return ()=>{
   if(page)close()
   fromAlbum=d
   history.replaceState(null,'',location.pathname+location.search+'#spot='+d.n+'&time='+d.day+'&write=1')
   api.followLink()
   if(s.active&&motion.loaded)writeHere()
  }
 },ids=>activity('route',routeHash(ids).slice(1)))
 const lens=routeCamera(api,s,motion,notice)
 const route=campusRoute(api,activity,(ids,back)=>notes.plan(ids,back),()=>{
  if(startup||court.playing||court.joining)return '本次活动结束后再去现场。'
  if(!motion.loaded&&!canDraw($('render')))return '设备暂时无法打开三维校园。仍可以看相册、打卡或写手记。'
  return (spot,rank)=>api.arrive(spot.n-1,spot.day,null,null,null,0,rank)
 },lens)
 const lite=lightVisit(api,finder,notes)
 function activity(key,hash,back){
  if(startup||court.playing||court.joining)return
  if(page)close()
  history.replaceState(null,'',location.pathname+location.search+'#'+hash)
  toolbar.reset()
  if(key==='fly'||key==='race'||key==='relay'||key==='stone'||key==='hall'||key==='dinner'||key==='stroll'||key==='kick'){start();return}
  if(key==='hide'||key==='planes'||key==='bird'||key==='ride'){hunt.offer();return}
  if(key==='quiz'||key==='radio'){finder.offer();return}
  if(key==='route'||key==='book'){
   if(api.opened())api.stop()
   if(key==='route')route.offer()
   else notes.offer()
   return
  }
  if(key==='note'){if(api.opened())api.stop();notes.offer(back);return}
  if(s.active&&motion.loaded){
   if(!api.opened())api.enter()
   if(!life.offer()&&!court.offer()){api.followLink();writeHere()}
  }else if(/^(?:spot|walk)=/.test(hash))api.followLink()
  else start()
 }
 const menu=recess(activity,()=>api.opened()?life.here():null,s,(option,host)=>{
  if(startup||court.playing||court.joining||hunt.inGame||hunt.pending)return
  if(page)close()
  history.replaceState(null,'',location.pathname+location.search)
  toolbar.reset()
  if(option.sport==='fly'){flyer.match(host);start();return}
  if(option.sport==='race'){race.match(option.mode,host);start();return}
  hunt.match(option,host)
 })
 function writeHere(){
  const p=new URLSearchParams(location.hash.slice(1))
  const spot=p.get('spot')
  if(p.get('write')!=='1'||!api.opened()||!api.album.some(r=>String(r[2])===spot))return false
  history.replaceState(null,'',location.pathname+location.search)
  const d=fromAlbum
  fromAlbum=null
  if(d&&String(d.n)===spot){
   trial={albumSpot:d.n,title:d.title,text:d.text,moment:{time:d.day,sky:'live'},pose:motion.getPose()}
   open('compose','trial')
  }else open('compose')
  return true
 }
 const reading=readingView(api,s,ui,motion,goTo)
 const walks=ui.pages=storyWalk(api,s,ui,reading,start,()=>motion.loaded)
 const film=ui.film=campusFilm(api,s,ui,motion,putFrame,goTo)
 const mail=ui.mail=campusPost(api,s,ui,motion,goTo,reading)
 const calls=ui.calls=directCalls(api,s,ui,goTo)
 const h=document.createElement('div'),modal=document.createElement('div'),toast=document.createElement('div')
 h.id='schoolHud';modal.id='liveModal';toast.id='liveToast'
 modal.hidden=toast.hidden=true;toast.setAttribute('role','status')
 $('ui').appendChild(h);document.body.append(modal,toast)
 function shortcut(k,i,t,hot=''){
  return btn(k,icon(i)+'<span>'+t+'</span>'+(hot?'<kbd>'+hot+'</kbd>':''),'shortcut','', 'title="'+t+(hot?' · '+hot:'')+'" aria-label="'+t+'"')
 }
 h.innerHTML='<div class="presence glass">'+btn('roster','<i class="dot"></i><strong id="onlineCount">在线</strong>','here')+btn('weather','<span id="weatherLine"></span>')+'</div>'+
 '<div id="chatNook"><div id="chatLines"></div>'+btn('chat',icon('chat')+'<span id="chatCall">和附近同学说话</span><kbd>Enter</kbd>','glass')+'</div>'+
 '<div id="socialDock" class="glass">'+shortcut('view','view','视角','V')+shortcut('signs','person','动作')+shortcut('journal','story','故事','Y')+shortcut('bag','bag','书包')+shortcut('home','phone','校园通','Tab')+'</div>'+
 '<div id="starBar" role="group" aria-label="星光接力" hidden></div>'+
 '<div id="tasteBar" class="glass" role="group" aria-label="我的餐盘" hidden></div>'+
 '<div id="operate"><button type="button" id="interact" data-do="use"><kbd>Q</kbd><span>附近互动</span></button>'+btn('near','···','expand','','title="所有附近互动" aria-label="附近互动列表"')+'</div>'+
 '<div id="actions">'+shortcut('jump','jump','跳跃')+shortcut('signs','person','动作')+'</div>'+
 '<div id="bbQuick">'+btn('starOpen',icon('glint')+'<span>星光接力</span>','','','id="hallQuick" hidden title="星光接力"')+btn('mealQuick',icon('bowl')+'<span>打饭</span>','','','id="dinnerQuick" hidden title="善高食堂"')+btn('roster','邀约','','','id="myCalls" hidden')+btn('myClass',icon('portal')+'<span id="classQuick">回到教室</span>','classQuick')+
 btn('hoops',icon('ball')+'<span>课间投篮</span><i id="bbNotice" hidden></i>','','','id="courtQuick"')+
 btn('chalk',icon('edit')+'<span id="boardQuick">写黑板</span>','','','id="inkQuick" hidden')+'</div>'+
 '<div id="lesson" hidden><b>第一次来善高？</b>'+btn('rooms','找教室，邀同桌')+btn('hideIntro',icon('x'),'','','aria-label="收起提示"')+'</div>'
 const toolbar=walkToolbar(api,s,ui,motion,menu)
 const $q=s=>modal.querySelector(s)
 function notice(t,d=2950){
  toast.textContent=t;toast.hidden=false;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>toast.hidden=true,d)
 }
 function pov(third){
  const b=h.querySelector('[data-do=view]');b.querySelector('span').textContent=third?'第三人称':'第一人称'
  b.title='切到'+(third?'第一人称':'第三人称')+' · V'
 }
 function target(list,chair){
  const a=list[0],o=$('operate');currentTarget=a
  o.hidden=!a;o.classList.toggle('isSeat',!!chair)
  const text=a?.label||''
  const label=$('interact').querySelector('span')
  if(label.textContent!==text)label.textContent=text
  api.rooms()?.focus?.(!api.photographing()&&a?.t==='use'?a.id:'')
 }
 function status(w){
  if(!w)return
  calls.tick();toolbar.update(w)
  $('onlineCount').textContent=s.ready?s.players.size+' 人在线':'重连中'
  h.classList.toggle('lost',!s.ready)
  const line=w.clock()+'　'+(w.skyMode==='live'?weatherText(w.data)+' '+temp(w.data):'预览 · '+weatherText(w.data))
  if($('weatherLine').textContent!==line)$('weatherLine').textContent=line
  $('hour').textContent=w.mode===-1?'同步':['课间','夕照','晚自习'][w.mode]+'预览'
  h.querySelector('[data-do=home]').classList.toggle('badge',mail.count()>0||s.account.friends.some(f=>f.status==='in'))
  if($q('.phoneTime'))$q('.phoneTime').textContent=w.clock()
  const link=$q('#connectionLine')
  if(link&&link.textContent!==networkLine())link.textContent=networkLine()
  if(page==='peer'&&s.players.has(arg)&&$q('.student small')){
   const p=s.players.get(arg).pose
   $q('.student small').textContent=s.players.get(arg).away?'课间游戏中':p.place+' · '+dstr(dist(p))
  }
  if(page==='chat'&&$q('.chatTray small'))$q('.chatTray small').textContent='附近 32 米 · '+others().filter(p=>dist(p.pose)<=32).length+' 位同学'
 }
 const networkLine=()=>!s.ready?'连接中断，正在重连':s.rtt?'往返延迟 '+s.rtt+' 毫秒'+(s.rtt>350?' · 网络较慢，操作可能稍有延迟':''):'已连接校园'
 const others=()=>[...s.players.values()].filter(p=>p.id!==s.id&&!s.blocked(p.id)).sort((a,b)=>dist(a.pose)-dist(b.pose))
 const friend=id=>s.account.friends.find(a=>a.id===id)
 const dist=p=>distance(p,motion.getPose())
 const peerLine=p=>{
  const f=friend(p.id),stat=f?.status==='in'?'请求加你为好友':f?.status==='friend'?'好友':p.guest?'访客':'同学'
  const tag=p.away?stat+' · 课间游戏中':[stat,p.pose?.place,p.pose?dstr(dist(p.pose)):'离线'].filter(Boolean).join(' · ')
  return btn('peer',avatar(p.name)+'<span><b>'+esc(p.name)+'</b><small>'+esc(tag)+'</small></span>'+icon('forward'),'tile',p.id)
 }
 const link=()=>port+'/#meet='+encodeURIComponent(s.id)
 const draftKey=()=>s.id+'.draft'
 const mySave=()=>s.id+'.save'
 let writingLens=null,writingAt=null,thumb=null,thumbUrl=''
 const trialDraft=()=>s.guest||arg==='trial'
 function fromLens(){
  return writingLens&&matchFooting(motion.getPose(),writingAt)?asLens(writingLens):null
 }
 function writingMoment(form){
  const lens=fromLens()
  return {...formMoment(form),...lunch.previewSpace(form),...(lens?{lens}:{})}
 }
 function dropUrl(){
  if(thumbUrl)URL.revokeObjectURL(thumbUrl)
  thumbUrl=''
 }
 function paintLens(){
  const box=$('draftFrame')
  if(!box)return
  dropUrl()
  const lens=fromLens()
  const place=trialDraft()?'trial':s.id
  if(lens&&thumb?.key===place&&matchFooting(writingAt,thumb.pose)&&
     JSON.stringify(lens)===JSON.stringify(asLens(thumb.pose.moment?.lens)))thumbUrl=URL.createObjectURL(thumb.thumb)
  box.dataset.lens=String(!!lens)
  box.innerHTML=(thumbUrl?'<img alt="本次取景" src="'+thumbUrl+'">':'')+
   '<div><b>'+(lens?'已保留构图 · '+lensCaption(lens):'故事里的视角')+'</b><small>'+
   (lens?'读者能看原构图。原图留在本机。':writingLens?'原来的站位变了，请重新取景。':'可以选好构图再写。')+'</small></div>'+
   btn('film',icon('camera')+(lens?' 重拍':' 取景'),'soft')+(lens?btn('detach','取消','quiet'):'')
 }
 function putFrame(photo){
  if(page!=='compose')open('compose')
  const form=$('postStory')
  if(!form||!matchFooting(motion.getPose(),photo.pose))return
  const m=photo.pose.moment
  writingLens=asLens(m.lens);writingAt=motion.getPose()
  thumb={key:trialDraft()?'trial':s.id,thumb:photo.thumb,pose:photo.pose}
  form.elements.period.value=String(m.time);form.elements.sceneSky.value=m.sky
  rememberDraft(form);paintLens()
  $('draftFrame').scrollIntoView({block:'nearest'})
  if(form.elements.text.value)notice('已更新取景，原稿文字已保留。')
 }
 function rememberDraft(form){
  const d={title:form.elements.title.value,text:form.elements.text.value,moment:writingMoment(form)}
  if(d.moment.lens)d.footing=writingAt
  if(s.guest||arg==='trial')trial={...d,albumSpot:trial?.albumSpot,pose:motion.getPose()}
  else store.set(draftKey(),d)
  return d
 }
 function previewDraft(form){
  const d=rememberDraft(form)
  if(!d.text.trim())return form.elements.text.focus()
  reading.show({id:'@draft',owner:s.id,name:'草稿预览',visibility:'private',
   title:d.title.trim()||'还没起名的回忆',text:d.text,
   pose:{...motion.getPose(),moment:{...d.moment,seated:!!motion.seat}}},true)
 }
 function chatHtml(m,full){
  return '<div class="message '+(s.id===m.id?'mine':'')+'"><b>'+esc(m.id===s.id?'我':m.name)+'</b> '+(full?'<time>'+currentClock(m.at)+'</time>':'')+'<span>'+esc(m.text)+'</span></div>'
 }
 function chatMessages(){
  const a=chat.filter(c=>!s.blocked(c.id))
  $('chatLines').innerHTML=a.filter(c=>Date.now()-c.got<9200).slice(-3).map(m=>chatHtml(m,false)).join('')
  $('chatCall').textContent=unread?'附近有 '+unread+' 条新消息':'和附近同学说话'
  if(page==='chat'&&$('conversation')){
   const area=$('conversation')
   area.innerHTML=a.map(m=>chatHtml(m,true)).join('')||empty('chat','听得见你的同学都在这里','消息只有附近 32 米内的玩家能看到。')
   area.scrollTop=area.scrollHeight
  }
 }
 function identity(){
  const me=s.me
  return '<div class="idCard"><div class="row"><small>嘉善高级中学　/　校园卡</small>'+icon('card')+'</div><div class="row"><b>'+esc(me?.name)+'</b><strong>¥ '+s.account.balance+'</strong></div><div class="row"><span>'+(s.guest?'访客 · 临时使用':'学生 · 北校区')+'</span><span>可用余额</span></div></div>'
 }
 function pageHTML(){
  const {account:a,me,guest}=s
  const w=motion.weather,wv=w?.local,here=motion.getPose()

  if(page==='stones')return stone.html()
  if(page==='lights')return hall.html()
  if(page==='dinner')return lunch.html()
  if(page.startsWith('mail'))return mail.pageHTML(page,arg,here)
  if(page==='login'||page==='register'){
   const fresh=page==='register'
   return choice([['register','注册'],['login','登录']],page)+
    '<form id="identify"><label>昵称<input name="name" required maxlength="16" autocomplete="username" placeholder="1 至 16 个字，不用真实姓名"></label>'+
    '<label>密码<input name="password" type="password" required minlength="8" maxlength="96" autocomplete="'+(fresh?'new-password':'current-password')+'" placeholder="至少 8 位"></label>'+
    '<p class="authErr" role="alert"></p><button class="major" type="submit">'+(fresh?'注册并进校':'登录进校')+'</button></form>'+
    tip((s.active&&guest?'切换为正式账号时，访客的临时余额和背包会清空。':'')+(fresh?'所有人都可以加入。在线同学能看见你的昵称、形象和校内位置。请用专用密码。':'在常用设备自动续登。共用电脑请在校园通退出。'))+
    (s.active?'':btn('guest','先以访客身份体验','quiet wide'))
  }
  const classPage=life.html(page)
  if(classPage!==undefined)return classPage
  if(page==='hoops')return court.menu(arg)
  if(page==='home'){
   const desk=byId.get(a.favorite)
   const requests=a.friends.filter(f=>f.status==='in').length
   const tiles=[['roster','people','同学',requests],['chat','chat','附近聊天',unread],['invite','share','邀请'],['near','portal','附近互动'],['journal','story','校园故事'],['bag','bag','书包'],['shop','card','校园卡'],['edit','person','形象'],['weather','sun','天气'],['camera','camera','拍照'],['map','pin','导览'],['settings','gear','设置']]
   return '<div class="student">'+avatar(me.name)+'<div><b>'+esc(me.name)+'</b><small>'+esc(here.place)+'</small></div>'+btn(guest?'register':'settings',guest?'注册账号':'账号','soft')+'</div>'+
    tile('mailbox','mail',mail.count()?('有 '+mail.count()+' 封信等你拆开'):'校园信箱','在这里给好友寄一封信')+
    tile('activities','sun','课间去哪儿？','挑一件事做，或者发给同学')+life.card()+court.card()+'<div class="apps">'+tiles.map(([k,i,title,n])=>btn(k,'<span>'+icon(i)+(n?'<i>'+n+'</i>':'')+'</span><b>'+title+'</b>')).join('')+'</div>'+
    '<div class="tools">'+btn('signs','动作 / 击掌')+btn('crouch','蹲下 / 站起')+btn('view','切换视角')+'</div>'+
    (desk?tile('mySeat','pin','我的座位　·　'+desk.label,roomLabel(desk.room)+(s.fixtures[desk.id]?'　有人':'　空闲')):'')+
    tile('fly','plane','西看台纸飞机','迎风试飞，或和同学一投一接')+
    tile('sports','race','操场开跑','百米冲线，或一起跑四百米接力')+
    tile('stones','stone','桥边五子棋','在蒙子桥边对弈、观棋或解残局')+
    tile('lights','glint','星光接力','去报告厅放一场灯光秀，可中途加入')+
    tile('dinner','bowl','食堂拼桌','打份饭，约六人桌，猜猜同学会怎么选')+
    tile('stroll','people',stroll.paired?'我的同伴':'结伴散步','一起走，指给对方看这里的风景')+
    tile('kick','kick','操场踢球','单人练点球，多人传接、回防和射门')+
    tile('bird','shuttle','课间羽毛球','在食堂前练落点、打接力或对打')+
    tile('ride','bike','放学骑一程','沿校门外的老路散心，约一人并肩骑')+
    tile('hunt','view','校园捉迷藏','同学接力找人，独自或合作找纸飞机')+
    tile('find','pin','看图找校园','认五处老地方，约同学比一局')+
    tile('class','portal','去三号楼试坐','点门、灯和风扇，选一张空座位')+
    tile('draft','book','我的存档','位置和故事草稿保存在这台设备')
  }
  if(page==='invite'){
   const local=location.hostname==='localhost'||location.hostname==='127.0.0.1'||location.hostname==='[::1]'
   return '<div class="invitePlate"><small>嘉善高级中学　·　北校区</small><strong>我们在善高见</strong><span>'+esc(me.name)+' 邀你一起走走</span></div>'+
    tip('同学打开链接进校时，若你在线，会先来到你身边。')+
    '<label>会合链接<input readonly id="meetingLink" value="'+esc(link())+'"></label>'+btn('copy','复制链接','major')+btn('postcard',icon('qr')+' 扫码与邀请卡','soft wide')+
    tip(local?'当前是本机地址，只能在这台电脑的其他浏览器使用。跨设备请用服务器的局域网或公网地址打开后再邀请。':'仅连接到本服务器的同学可以加入。请将链接发给想邀请的人。')
  }
  if(page==='roster'||page==='buddies'){
   let list=others()
   if(page==='buddies')list=a.friends.map(f=>s.players.get(f.id)||f).sort((x,y)=>+(y.status==='in')-+(x.status==='in'))
   return choice([['roster','在线 · '+s.players.size],['buddies','好友 · '+a.friends.length]],page)+'<p id="connectionLine" class="fine">'+networkLine()+'</p>'+calls.inbox()+btn('invite',icon('share')+' 邀请同学来身边','major')+
    (list.length?list.map(peerLine).join(''):empty('people',page==='roster'?'你是现在第一个到的':'还没有好友',page==='roster'?'把会合链接发给同学吧。':'从在线名单打开同学的名片，就能发送好友邀请。'))+
    (a.blocked?.length?tile('blocked','gear','已屏蔽',a.blocked.length+' 人'):'')
  }
  if(page==='blocked')return (a.blocked||[]).map(p=>'<div class="row line"><b>'+esc(p.name)+'</b>'+btn('unblock','取消屏蔽','soft',p.id)+'</div>').join('')||empty('person','没有屏蔽的同学')
  if(page==='peer'){
   const online=s.players.get(arg),f=friend(arg),p=online||f||memoriesUI.person(arg)||[...s.stories.values()].find(st=>st.owner===arg)
   if(!p)return empty('person','同学已离开')+btn('roster','回在线名单','major')
   return '<div class="student">'+avatar(p.name)+'<div><b>'+esc(p.name)+'</b><small>'+esc(online?.away?'课间游戏中':online?online.pose.place+' · '+dstr(dist(online.pose)):'已离线')+'</small></div></div>'+
    (online&&!online.away?btn('meet','走到同学旁边','major',arg)+'<div id="callPeer" data-id="'+esc(arg)+'">'+calls.meet(arg)+'</div>':'')+
    (f?.status==='friend'?btn('mailSend',icon('mail')+' 从这里寄信给好友','soft wide',arg):'')+
    (guest||p.guest?tip('双方注册后即可添加好友。'):!f?btn('addFriend','添加好友','soft wide',arg):
    (f.status==='in'?btn('accept','通过好友申请','major',arg):'')+btn('removeFriend',f.status==='in'?'忽略申请':f.status==='out'?'撤回好友申请':'解除好友关系','quiet wide',arg))+
    (online&&!online.away?'<div class="tools">'+btn('wave','挥手打招呼')+btn('five','邀请击掌','',arg)+'</div>'+tip('站到同学身旁。击掌后双方都可保存合照。'):'')+hd('隐私与安全')+
    btn('report','举报','quiet',arg)+btn('block','屏蔽同学','quiet',arg)+tip('屏蔽会移除好友关系，隐藏对方的角色、消息、故事和接写。访客的屏蔽只在本次生效。')
  }
  if(page==='report')return '<form id="reportForm"><label>请说明发生的情况<textarea name="reason" rows="7" required maxlength="500" placeholder="如有必要，可附上时间和当时的位置"></textarea></label>'+tip('仅服务器管理员可以处理。请避免提交个人联系方式。')+'<button type="submit" class="major">提交举报</button></form>'
  if(page==='chat')return '<div class="chatTray"><div class="row"><small>附近 32 米 · '+others().filter(p=>dist(p.pose)<=32).length+' 位同学</small>'+btn('invite','邀请同学','soft')+'</div><div id="conversation"></div><form id="sendChat"><input name="words" required maxlength="180" placeholder="说点什么…" autocomplete="off"><button type="submit" aria-label="发送">'+icon('share')+'</button></form></div>'
  if(page==='journal')return memoriesUI.journal()
  if(page==='storyShare')return memoriesUI.share(arg)
  if(page==='read'){
   const a=s.stories.get(arg)
   if(!a||s.blocked(a.owner))return empty('story','找不到这篇故事')
   if(a.text==null){
    if(failedReads.has(arg))return empty('story','暂时无法阅读')+btn('retryStory','重新读取','soft wide')
    return empty('story',esc(a.title),s.ready?'正在打开这篇故事…':'正在重连校园…')
   }
   return walks.strip(a.id)+'<article class="storySheet"><small>'+esc(a.pose.place)+'　'+(a.visibility==='private'?(mail.posted(a.id)?'原稿 · 已寄给 '+esc(mail.posted(a.id).name):'仅自己'):'公开')+'</small><h3>'+esc(a.title)+'</h3><p>'+esc(a.text)+'</p><footer>'+esc(a.name)+'　'+when(a.at)+'</footer></article>'+
    lunch.notePanel(a)+sceneLink(a)+(mail.posted(a.id)?btn('recallMail','撤回寄出的信，保留原稿','quiet',a.id):'')+memoriesUI.tail(a)
  }
  if(page==='compose'){
   const trying=guest||arg==='trial'
   const d=trying?trial||{}:store.get(draftKey(),{})
   writingLens=asLens(d?.moment?.lens);writingAt=d.footing||d.pose
   const onTable=!!lunch.table,heading=onTable?'给这顿饭取个名字':'给这段回忆取个名字'
   const start=onTable?'坐在这张桌子旁，我想起了……':'那天放学，我们在这里……'
   return '<div class="pillLocation">'+icon('pin')+' <span>'+esc(here.place)+'</span><small id="writeState" role="status" hidden></small></div><div id="draftFrame"></div><form id="postStory">'+lunch.storyPanel(d)+'<label>标题<input required name="title" maxlength="40" placeholder="'+heading+'" value="'+esc(d.title)+'"></label>'+
    '<label>正文<textarea name="text" rows="7" maxlength="1500" required placeholder="'+start+'">'+esc(d.text)+'</textarea></label>'+
    (guest?'':'<label>谁可以阅读<select name="visibility"><option value="private">仅自己</option><option value="public">全校可见</option></select></label>')+
    momentFields(w,d.moment)+tip(guest?'在现场预览时点「留一页」，可以存图和下载全文。试写只在本页，刷新会丢失。登录后可以继续编辑。':
     (trying?'这份试写只在当前页面，刷新会丢失。':'草稿保存在本设备。')+'提交时记录站位和视角。公开前请隐去他人姓名和联系方式。')+
    '<div class="storyActions">'+(guest?'<button class="major" type="submit">在现场预览</button>'+btn('carryDraft','登录并继续','soft'):
       '<button class="major" type="submit">保存故事</button>'+btn('previewDraft','在现场预览','soft'))+'</div>'+btn('saveInBook',icon('book')+' 把这段文字放进手记本','soft wide')+'</form>'
  }
  if(page==='bag'){
   const items=Object.entries(a.bag).filter(([,n])=>n>0)
   return tile('shop','card','校园卡 · ¥ '+a.balance,'去校园超市')+(items.length?items.map(([k,n])=>'<div class="inventory">'+inv(k,n)+'<div class="tools">'+
    btn('hold',me.held===k?'收回':'手持','',k)+(goods[k][2]?btn('consume',goods[k][2],'',k):'')+
    (guest?'':btn('drop','放下','',k)+btn('give','赠送','',k))+'</div></div>').join(''):empty('bag','书包还是空的','去校园超市挑点东西，或在附近捡起同学放下的物品。'))+
    tip(guest?'访客的背包和余额只在本次在线时保留。注册后可以赠送或放下物品。':'放在地上的物品可被其他人拾取。赠送时请站在同学身边。')
  }
  if(page==='give'){
   let list=others().filter(p=>dist(p.pose)<4.99)
   return hd('把'+goods[arg][0]+'送给谁？')+(list.map(p=>btn('sendGift',avatar(p.name)+esc(p.name),'tile',p.id)).join('')||tip('请靠近同学，距离 5 米以内就能赠送。'))
  }
  if(page==='shop')return identity()+tip('每天首次在线领 50 元生活费。仅在游戏内使用。')+
   Object.entries(goods).map(([k,[t,price]])=>'<div class="row line"><div><b>'+t+'</b><small>书包里还有 '+a.bag[k]+' 份</small></div>'+btn('buy','买一份　¥ '+price,'soft',k)+'</div>').join('')+
   btn('bag','打开书包','major')
  if(page==='near'){
   const nearby=motion.near(),plan=seatCard(here,motion,s,nearby)
   const switches=nearby.filter(o=>o.t==='use'&&o.kind!=='seat')
   const list=nearby.filter(o=>!plan?o.kind==='seat'||o.t!=='use':o.t!=='use'&&o.t!=='stand')
   const controls=switches.length?'<div class="tools">'+switches.map(o=>btn('interact',esc(o.label),'','use|'+o.id)).join('')+'</div>':''
   return controls+(plan?life.card():'')+plan+(list.length?list.map(o=>btn('interact',icon(o.kind==='door'?'portal':o.t==='read'?'story':o.t==='bird'?'shuttle':o.t==='letter'?'mail':o.t==='peer'?'person':'pin')+'<span><b>'+esc(o.label)+'</b><small>'+dstr(o.d)+'</small></span>'+icon('forward'),'tile',o.t+'|'+o.id)).join(''):plan||controls?'':empty('pin','四周很安静','走近教室的门、课桌或墙边开关，就可以在这里操作。'))+
    (plan?'':btn('class','去三号楼教室','major'))+btn('journal','阅读校园故事','quiet wide')
  }
  if(page==='weather'){
   const preview=w.skyMode!=='live'||w.mode!==-1
   const preset=(k,v,t,on)=>btn(k,t,'',v,'aria-pressed="'+on+'"')
   return '<div class="idCard skyNow"><small>浙江 · 嘉善　/　当地天气</small><div class="row"><b>'+weatherText(wv)+'</b><strong>'+temp(wv)+'</strong></div><div class="row"><span>日出 '+(wv?.sunrise?currentClock(wv.sunrise):'—')+'</span><span>日落 '+(wv?.sunset?currentClock(wv.sunset):'—')+'</span></div></div>'+
    tip(wv?.at?'风速 '+wv.wind+' km/h　·　'+when(wv.at)+'　<a href="https://open-meteo.com/" target="_blank" rel="noopener noreferrer">Open-Meteo ↗</a>':'暂时没有天气数据，光照按北京时间变化。')+
    hd('光照')+'<div class="segments">'+['同步','课间','夕照','晚自习'].map((t,i)=>preset('hour',i-1,t,i===w.mode+1)).join('')+'</div>'+
    hd('天气和时节')+'<div class="segments skyOptions">'+skies.map(([id,t])=>preset('sky',id,id==='bloom'?'樱花季<span>钟楼前 · 图书馆 · 内院</span>':id==='exam'?'高考日<span>校门前 · 七条红毯</span>':t,id===w.skyMode)).join('')+'</div>'+
    (w.skyMode==='bloom'||w.skyMode==='exam'?btn('goSeason',icon('pin')+(w.skyMode==='exam'?'去校门口举牌':'去泮池边赏樱'),'soft wide'):'')+
    tip(preview?'正在预览。只有你的画面和环境音会改变，其他同学的天气保持原样。':'试试雨中的长廊，或者晚自习时的第一场雪。只在你这边生效。')+
    '<div class="row skyEnd">'+btn('actual','恢复同步','quiet','',''+(preview?'':'disabled'))+btn('skyDone','去看看','major')+btn('camera',icon('camera')+' 拍照','soft')+'</div>'
  }
  if(page==='comfort')return comfortCard(api.controls)
  if(page==='settings'){
   return identity()+tile('comfort','walk','漫游手感','转身速度、镜头起伏和触屏奔跑')+tile('renderStyle','view',$('graphics').textContent,'本机记住选择，刷新后切换光影和标牌精度')+tile('audio','sound','环境音　·　'+(motion.sound?'已开启':'已关闭'),'脚步、门锁、吊扇和室外环境')+tile('edit','person','编辑形象')+tile('draft','book','本机存档')+tile('blocked','gear','已屏蔽的同学')+
    tile('help','pin','操作与画质')+btn('logout',guest?'结束访客体验':'退出登录','quiet wide')+
    tip('登录状态会保留在这台设备。共用电脑请在离开前退出。')
  }
  if(page==='draft'){
   const saved=store.get(mySave()),draft=store.get(draftKey())
   return tile('roll','roll','本机胶卷','只在这个浏览器查看和整理照片')+tile('notebook','book','我的手记本','初夏相册 · 读写、备份和排印')+(trial?hd('本页试写')+tile('compose','story',esc(trial.title)||'还没起名的回忆','继续写，刷新后会清除','trial')+btn('clearTrial','清除试写','quiet wide'):'')+hd('保存当前位置')+tip('可随时回到这个位置，公共教室和其他同学的状态会继续变化。')+
    btn('save','保存 · '+esc(here.place),'major')+(saved?tile('recall','pin','回到 '+esc(saved.pose.place),when(saved.at))+btn('clearSave','删除位置存档','quiet wide'):'')+
    (draft?hd('未完成的故事')+tile('compose','edit',esc(draft.title)||'未命名草稿','在当前位置继续写')+btn('clearDraft','丢弃草稿','quiet wide'):'')+
    (guest?tip('访客的临时存档在离线后失效。'):tip('账号位置、书包和已发布故事在服务器另存。清除浏览器数据会移除本机存档和草稿。'))
  }
  if(page==='camera')return tile('film','camera','随手拍　·　Shift + P','在这里取景，把这个视角留给故事的读者')+tile('roll','roll','本机胶卷','回到照片里的位置，制作明信片')+tile('weather','sun','挑时间和天气','夕照、雾、雨和雪，只改变你的画面')+hd('拍一张同学照')+tip('在开阔处并排站好，自动取景会让身边 4 米内最多 5 位站着的同学一起看镜头。只改变照片中的朝向，照片仅保存在本机。')+btn('photo','自动取景合影','major','-1')+hd('使用当前视角')+btn('photo','立刻拍一张','soft wide','0')+btn('photo','倒计时 5 秒','soft wide','5')+btn('photo','倒计时 10 秒','soft wide','10')+tip('倒计时时相机留在原地。站到镜头前，按 U 向镜头挥手。')
  if(page==='edit'||page==='guestLook')return '<div id="wardrobe"></div><div class="row editSave">'+btn('random','随机搭配','quiet')+btn('saveLook',page==='guestLook'?'就用这个':'保存形象','major')+'</div>'
  return ''
 }

 function clearPreview(){dispose?.();dispose=null}
 function open(next,data='',resetScroll=true){
  if(reading.current()&&(next!=='read'||data!==reading.current()))reading.close()
  if(!['login','register'].includes(next))carry=false
  if(!s.active&&!['register','login','guestLook'].includes(next))return
  if(page==='chalk')life.finish()
  if(page==='classPhoto'&&next!==page)life.resetPhoto()
  if(page==='yearbook'&&next!==page)life.leavePhoto()
  api.stop()
  if(next==='guestLook'&&page!==next)look={...visitorLook}
  if(next==='edit'&&page!=='edit')look={...s.me.look}
  dismissCard?.();dismissCard=null
  mail.change(next,data);memoriesUI.change(next,data)
  if(resetScroll)toast.hidden=true
  if(next!==page){calls.abandon();previousPage=page}
  const pos=resetScroll?0:$q('.phoneBody')?.scrollTop||0
  if(next==='hoops'&&page!=='hoops')court.select(data||'')
  dropUrl()
  walks.changing(next,data)
  page=next;arg=data
  clearPreview()
  const back=page!=='home'&&api.opened()
  modal.hidden=false
  modal.dataset.page=page
  modal.innerHTML='<section class="phoneSheet" role="dialog" aria-modal="true" aria-label="'+names[page]+'"><header>'+
   (back?btn('back',icon('back'),'round','','aria-label="返回"'):'')+'<h2>'+names[page]+'</h2><small class="phoneTime">'+(motion.weather?.clock()||'')+'</small>'+btn('close',icon('x'),'round','','aria-label="关闭"')+
   '</header><div class="phoneBody">'+pageHTML()+'</div></section>'
  $q('.phoneBody').scrollTop=pos
  if(page==='stones')stone.mount()
  if(page==='lights')hall.mount()
  if(page==='dinner')lunch.mount()
  if(page==='read'||page==='compose')lunch.paintCanvases()
  mail.mount(page,arg);life.mount(page);memoriesUI.mount(page,arg);calls.paintPickers()
  if(page==='chat'){unread=0;chatMessages();$('sendChat').elements.words.focus()}
  if(page==='edit'||page==='guestLook'){
   dispose=wardrobe($('wardrobe'),look,v=>{look=v},s.active&&!s.guest?s.id:'guest')
   if(!dispose){
    close()
    if(!s.active)lite.show()
    else notice('形象预览暂时无法开启，已保留当前形象。')
    return
   }
  }
  if($('identify'))$('identify').elements.name.focus()
  if(page==='compose'){
   const form=$('postStory')
   paintLens()
   form.oninput=()=>rememberDraft(form)
   if(!s.ready)writerConnection()
  }
  if(page==='read'){requestBody();walks.onPage(page,arg)}
  if(page==='hoops')$('bbCourts').onchange=e=>{court.select(e.target.value);open('hoops',e.target.value)}
  if(page==='invite')$('meetingLink').onclick=e=>e.target.select()
  if(!['login','register','chat','compose','report'].includes(page))$q('button').focus({preventScroll:true})
 }
 function writerConnection(){
  const field=$('writeState')
  if(page!=='compose'||!field)return false
  field.hidden=false
  field.textContent=!s.ready?'正在重连，可继续写':life.releasedSeat()?'已重连，原座已释放':'已重连，可继续写'
  if(!s.guest)$('postStory').querySelector('[type=submit]').disabled=!s.ready
  return true
 }
 function requestBody(){
  const a=s.stories.get(arg)
  if(s.ready&&a&&a.text==null&&!s.blocked(a.owner)&&!pendingReads.has(arg)&&!failedReads.has(arg)){
   pendingReads.add(arg)
   s.send({t:'read',id:arg})
  }
 }
 function refresh(){
  if(page==='journal'){memoriesUI.render();return}
  if(page==='read'&&$('echoForm')&&document.activeElement===$('echoForm').elements.words&&s.stories.get(arg)?.visibility==='public'&&!s.blocked(s.stories.get(arg).owner)&&!failedReads.has(arg)){
   requestBody()
   return
  }
  if(['home','roster','peer','buddies','blocked','bag','weather','shop','near','give','journal','read'].includes(page))open(page,arg,false)
 }
 function close(){
  dismissPicture();walks.dismiss();film.close();dropUrl();reading.close();lite.close();carry=false
  calls.abandon()
  dismissCard?.();dismissCard=null
  mail.change('','');memoriesUI.change('','')
  if(page==='chalk')life.finish()
  if(page==='classPhoto')life.resetPhoto()
  if(page==='yearbook')life.leavePhoto()
  if(page==='guestLook')look={...visitorLook}
  clearPreview();modal.hidden=true;modal.innerHTML='';page='';arg=''
  if(api.opened())$('render').focus({preventScroll:true})
 }
 function back(){
  if(!api.opened()||page==='home')return close()
  if(stone.back()||hall.back()||lunch.back()||mail.back(page)||life.back(page)||memoriesUI.back(page))return
  if((page==='compose'||page==='read')&&previousPage==='dinner'&&lunch.table)return lunch.open()
  if(page==='comfort')open('settings')
  else if(['read','compose'].includes(page))open('journal')
  else if(page==='report')open('peer',arg)
  else if(['peer','blocked'].includes(page))open('roster')
  else if(page==='give')open('bag')
  else if(court.playing)close()
  else open('home')
 }
 function entryLabel(){
  if(s.active)return '继续游戏'
  if(flyer.invite())return '去西看台'
  if(race.invite())return '去起跑线'
  if(stone.invite())return '去石桌旁'
  if(hall.linked())return '去报告厅'
  if(lunch.linked())return lunch.linked().id?'去同桌旁':'去食堂'
  if(stroll.linked())return '结伴散步'
  if(pitch.linked())return '去踢球'
  if(memoriesUI.link())return '读同学的故事'
  if(court.hasInvite())return '赴约打球'
  const destination=life.heading()
  if(destination)return destination
  if(court.linkedCourt())return '去投篮'
  return s.token?'回到校园':'走进校园'
 }
 function busy(yes){
  startup=yes
  $('lobbyLead').disabled=$('coverPlay').disabled=$('widePlay').disabled=yes
  $('start').disabled=yes;$('quickFind').disabled=yes;$('accounts').disabled=yes
  if($('identify')){const b=$q('[type=submit]');b.disabled=yes;b.dataset.title=b.dataset.title||b.textContent;b.textContent=yes?'正在进校…':b.dataset.title}
  $('load').textContent=yes?'正在进校…':entryLabel()
  $('guestLine').hidden=!!s.token||s.active
  $('guestNick').disabled=yes;$('guestLook').disabled=yes
  $('arrival').hidden=true
  $('intro').hidden=false
 }
 function connect(a){
  if(startup)return
  if(s.active&&a.t==='guest')return
  if(!s.active&&!canDraw($('render'))){if(page)close();lite.show();return}
  if(s.active){motion.leave();s.close(true);api.park()}
  if(store.get('audio',false))motion.audio(true)
  busy(true)
  $('entryHint').textContent='正在连接北校区…'
  s.open(a)
  if(a.t==='guest'||a.t==='resume')api.warmEntry?.()
 }
 function start(visitor=false){
  if(startup)return
  if(s.active&&motion.loaded){
   api.enter()
   if(!flyer.arrive()&&!race.arrive()&&!stone.arrive()&&!hall.arrive()&&!lunch.arrive()&&!stroll.arrive()&&!pitch.arrive()&&!life.offer()&&!memoriesUI.offer()&&!court.offer())meetingPoint()
   return
  }
  const stored=s.token&&!visitor
  $('guestNick').blur()
  connect(stored?{t:'resume',token:s.token}:{t:'guest',look,nick:$('guestNick').value.trim()})
 }
 function goTo(p,beside=false){
  if(!p)return notice('这位同学不在校内了')
  if(!beside)p=stone.fromStory(p)||hall.fromStory(p)||lunch.fromStory(p)||p
  if(!beside&&p.zone==='campus'){
   const id=roomAt(p.x,p.y,p.u)
   if(id)for(let j=1;j<=48;j++){
    const f=byId.get(id+':s'+j)
    if(f&&Math.hypot(f.x-p.x,f.y-p.y)<.15){p={...p,x:f.exitX,y:f.exitY};break}
   }
  }
  close();motion.stand(true);motion.arrival()
  if(!api.go(p,false,beside)){notice('这里暂时无法落脚，可以用导览去附近。');return false}
  motion.sendLocation(true);return true
 }
 function meetingPoint(){
  const id=meeting()
  if(!id||s.id===id)return false
  const p=s.players.get(id)
  if(p&&!s.blocked(id)){history.replaceState(null,'',location.pathname+location.search);goTo(p.pose,true);notice('已到 '+p.name+' 身边');return true}
  notice('邀请你的同学已离开，先逛逛校园吧。')
  return false
 }
 function authError(t){
  busy(false);$('entryHint').textContent=t
  if($q('.authErr'))$q('.authErr').textContent=t
  else notice(t,4100)
 }
 function onData(m){
  if(menu.event(m)||pitch.event(m)||stroll.event(m))return
  walks.event(m);film.event(m)
  if(hunt.event(m)||signs.event(m))return
  if(mail.event(m,page,arg))return
  if(lens.event(m)||m.t==='snap'||m.t==='error'&&m.request==='snap')return
  const released=m.t==='offline'&&motion.seat
  reading.event(m);motion.event(m);court.event(m);if(!hunt.inGame)life.event(m,released);memoriesUI.event(m);calls.event(m)
  if(flyer.event(m)||race.event(m)||stone.event(m)||hall.event(m)||lunch.event(m))return
  // Standing up on disconnect changes the actual writing location. Update the
  // label in place so neither the text selection nor a Chinese IME is reset.
  if(released&&page==='compose'){
   const field=$q('.pillLocation span')
   if(field)field.textContent=motion.getPose().place
   if((s.guest||arg==='trial')&&trial)trial.pose=motion.getPose()
   paintLens()
  }
  if(m.t==='chalk'||m.t==='thread'||m.t==='photo'||m.t==='call')return
  if(m.t==='welcome'){pendingReads.clear();failedReads.clear()}
  if(m.t==='reading'){
   pendingReads.delete(m.story.id)
   if(page==='read'&&arg===m.story.id)refresh()
   return
  }
  if(m.t==='error'&&m.request==='read'){
   const id=m.id||arg
   pendingReads.delete(id);failedReads.add(id)
   if(page==='read'&&arg===id)refresh()
  }
  if(m.t==='error'){notice(m.message);editorDirty=false;sending='';return}
  if(m.t==='denied'){authError(m.message);return}
  if(m.t==='ended'){
   motion.leave();api.home();close();authError(m.message);return
  }
  if(m.t==='offline'){
   if(!writerConnection())notice(m.message||'网络连接中断，正在尝试重连…')
   return
  }
  if(m.t==='welcome'){
   if(m.reconnect){
    if(sessionId!==s.id){sessionId=s.id;chat=[];unread=0;chatMessages()}
    $('accounts').textContent=s.me.name
    const desk=life.releasedSeat()
    if(!writerConnection())notice(!desk?'已重新连接北校区':s.fixtures[desk.id]?'已重连，原座位已有同学入座':'已重连，点「坐回原位」可以重新选座',4000)
    refresh();return
   }
   const justCreated=page==='register',restoreDraft=carry&&trial&&!s.guest
   carry=false
   if(s.guest){store.set('lastGuestNick',s.nick);store.set('look',s.me.look)}
   if(sessionId!==s.id){chat=[];unread=0;chatMessages();sessionId=s.id}
   look={...s.me.look}
   close()
   $('accounts').textContent=s.me.name
   $('entryHint').textContent='正在载入教学楼、操场和河岸…'
   api.activate().then((linked)=>{
    if(!s.active)return
    busy(false)
    $('entryHint').textContent=touch()?api.updateHint():'W A S D 行走　 ·　 V 切换视角　 ·　 Tab 校园通'
    if(flyer.arrive()||race.arrive()||stone.arrive()||hall.arrive()||lunch.arrive()||hunt.arrived()||walks.arrived()||stroll.arrive()||pitch.arrive())return
    if(restoreDraft){
     goTo(trial.pose)
     open('compose','trial')
     notice('试写还在。确认内容和地点后，点保存故事。')
     return
    }
    if(linked&&writeHere()){motion.sendLocation(true);return}
    const roomLink=life.offer()
    const landing=!roomLink&&visitStory===memoriesUI.link()&&s.stories.get(visitStory)
    visitStory=''
    if(landing&&landing.visibility==='public'&&!s.blocked(landing.owner)){
     history.replaceState(null,'',location.pathname+location.search)
     goTo(landing.pose)
     notice('到了「'+landing.title+'」的现场　·　故事里可以接写')
    }
    const story=!roomLink&&(landing?.visibility==='public'||memoriesUI.offer())
    const met=roomLink||story||meetingPoint()
    if(!met&&!linked){
     const spawn=s.me.pose,occupied=others().find(o=>distance(o.pose,spawn)<.58)
     if(occupied)goTo(occupied.pose,true)
     else if(!s.guest)goTo(spawn)
    }
    if(!linked&&!met&&film.arrive())return
    const enteringCourt=!!court.linkedCourt()
    if(!linked&&!met&&!enteringCourt&&mail.count())notice('你有 '+mail.count()+' 封信等着拆开　·　校园通 → 信箱',5000)
    else if(!linked&&!met&&!enteringCourt)notice((s.guest&&!s.nick?'欢迎回到善高':(justCreated?'欢迎你，':'你好，')+s.me.name)+(touch()?(api.controls.run?'　·　摇杆推到圈外能跑':'　·　点「课间」选游戏'):'　·　按 Tab 打开校园通'))
    if(justCreated&&!enteringCourt&&!roomLink&&!story)open('edit')
    else court.offer()
    $('lesson').hidden=!!(linked||met||court.playing||court.joining||page==='hoops'||store.get('hint')||life.here())
    motion.sendLocation(true)
   }).catch(e=>{
    console.error(e);hunt.discard();s.close();authError('校园载入中断，请检查网络或画质设置后刷新重试。')
    lite.show(true)
   })
   return
  }
  if(m.t==='chat'&&!s.blocked(m.id)){
   chat.push({...m,got:Date.now()});if(chat.length>90)chat.shift()
   if(page!=='chat'&&m.id!==s.id)unread++
   chatMessages();setTimeout(chatMessages,9400)
  }
  if(m.t==='account'){
   if(sending){notice(sending);sending=''}
   chatMessages();refresh()
  }
  if(m.t==='player'||m.t==='leave'){
   if(page==='roster'||page==='buddies'||page==='peer')refresh()
   if(m.player?.id===s.id&&page==='edit'&&editorDirty){
    editorDirty=false;close();if(!court.offer())notice('形象已更新')
   }
  }
  if(m.t==='reported'){open('home');notice('举报已提交给校园管理员')}
  if(m.t==='story'&&m.story.owner===s.id&&page==='compose'){
   thumb=null
   if(arg==='trial')trial=null;else store.set(draftKey(),null)
   open('read',m.story.id);notice('故事已留在这里')
  }else if(['story','delete'].includes(m.t)&&['journal','read'].includes(page)){
   if(m.t==='delete'&&page==='read'&&m.id===arg)open('journal')
   else refresh()
  }
  if(m.t==='fixture'&&page==='home'&&m.id===s.account.favorite||m.t==='weather'&&page==='weather'||['drop','pickup','fixture'].includes(m.t)&&page==='near')refresh()
  if(m.t==='fixture'&&m.value!==s.id&&byId.get(m.id)?.kind!=='seat'&&dist(byId.get(m.id))<3.6){
   const f=byId.get(m.id),on=!!m.value===(f.kind==='fan')
   notice(f.label+(on?'已打开':'已关闭'),1300)
  }
  api.invalidate()
 }
 async function copyLink(){
  try{await navigator.clipboard.writeText(link());notice('会合链接已复制')}
  catch{
   const field=$('meetingLink')
   if(!field)return
   field.select()
   notice(document.execCommand('copy')?'会合链接已复制':'请复制已选中的链接')
  }
 }
 function transact(t,item,id){
  motion.sendLocation(true)
  const g=goods[item]
  sending=t==='pickup'?'已拾取物品':t==='hold'?item?'已拿起'+g[0]:'已收回书包':({buy:'已购买',consume:'已使用',drop:'已放下',give:'已赠送'})[t]+g[0]
  if(!s.send({t,item,id}))sending=''
 }
 function handle(k,v){
  const a=s.account
  if(startup&&['login','register'].includes(page))return
  if(k==='fly')return flyer.open()
  if(k==='sports')return race.open(100)
  if(stone.action(k,v)||hall.action(k,v)||lunch.action(k,v))return
  if(k==='film'||k==='roll')return film.open(k==='roll',page==='compose'?writingMoment($('postStory')):null)
  if(k==='detach'&&page==='compose'){writingLens=thumb=null;paintLens();rememberDraft($('postStory'));return}
  if(k==='signs')return signs.open()
  if(k==='five')return signs.ask(v)
  if(k==='bird'){activity('bird','bird=solo');return}
  if(k==='ride')return ui.ride()
  if(k==='stroll'){stroll.open();return}
  if(k==='kick'){activity('kick','kick=field');return}
  if(k==='hunt'){activity('hide','hide');return}
  if(k==='notebook'){close();api.stop();notes.book();return}
  if(k==='activities'){close();menu.show();return}
  if(k==='find'){close();finder.open();return}
  if(walks.action(k,v)||mail.action(k,v)||calls.action(k,v)||life.action(k,v)||memoriesUI.action(k,v))return
  if(k?.startsWith('bb')&&court.interact(k,v))return
  if(k==='home'&&page==='home')return close()
  if(k==='edit'&&page==='edit')return
  if(names[k]&&k!=='map')return open(k,v)
  switch(k){
   case 'audio':{
    const on=!motion.sound,ok=motion.audio(on)
    open('settings')
    notice(ok?'已开启校园环境音':on?'当前浏览器无法播放声音':'已关闭校园环境音')
    break
   }
   case 'back':back();break
   case 'goSeason':{
    const exam=motion.weather.skyMode==='exam'
    goTo(exam?examPoint:
     {zone:'campus',x:-13.422,y:-35.144,yaw:.399,pitch:.287,u:0,z:.11})
    break
   }
   case 'skyDone':case 'close':close();break
   case 'guest':close();start(true);break
   case 'view':case 'wave':case 'crouch':case 'jump':close();motion.action(k);break
   case 'use':motion.interact(currentTarget);break
   case 'map':case 'help':close();$(k).click();break
   case 'hideIntro':$('lesson').hidden=true;store.set('hint',true);break
   case 'class':
    handle('hideIntro')
    {
     const peers=others(),base={u:0,z:.11,zone:'campus',pitch:-.08}
     const opts=[[-73.92,52.127,-.95],[-72,51.38,-.91],[-72.4,52.24,-.96],[-73.35,51.38,-.9],[-74.6,51.64,-.8]]
     const [x,y,yaw]=opts.find(([x,y])=>!peers.some(o=>distance(o.pose,{x,y,z:.11})<.66))||opts[0]
     goTo({...base,x,y,yaw})
    }
    notice(touch()?'点互动按钮旁的「···」选座或开关灯':'前门边有灯和吊扇开关 · Q 互动，按 X 查看附近全部',4700);break
   case 'markSeat':
    sending=v?'已记住座位，在校园通里可随时回来':'已取消常用座位'
    if(!s.send({t:'favorite',id:v}))sending=''
    break
   case 'mySeat':{
    const f=byId.get(a.favorite)
    if(!f)return
    if(motion.seat?.id!==f.id)goTo({...f,x:f.exitX,y:f.exitY,yaw:Math.atan2(f.x-f.exitX,f.y-f.exitY),pitch:-.29,zone:'campus'})
    open('near')
    if(s.fixtures[f.id]&&s.fixtures[f.id]!==s.id)notice('有人在这里，先在旁边坐坐吧')
    break
   }
   case 'interact':{
    const o=motion.near().find(a=>v===a.t+'|'+a.id)
    if(!o)return notice('已经离开这个位置')
    if(o.t==='use'&&o.kind!=='seat'||o.t==='stand')close()
    motion.interact(o);break
   }
   case 'postcard':{
    const box=$('storyURL')||$('classURL')||$('meetingLink')
    const a=$('storyURL')&&s.stories.get(arg)
    if(box&&(!$('storyURL')||a?.visibility==='public'&&!s.blocked(a.owner))){
     try{dismissCard=invitationCard(box.value,a)}
     catch{notice('生成邀请卡失败，还可以复制链接。')}
    }
    break
   }
   case 'copy':copyLink();break
   case 'meet':goTo(s.players.get(v)?.pose,true);break
   case 'block':if(confirm('要屏蔽这位同学，并移除好友关系吗？')){s.send({t:'block',id:v,on:true});open('roster')}break
   case 'unblock':s.send({t:'block',id:v,on:false});break
   case 'addFriend':case 'removeFriend':case 'accept':
    if(k==='removeFriend'&&friend(v)?.status==='friend'&&!confirm('要解除好友关系吗？'))break
    sending=k==='accept'?'你们已经是好友了':k==='addFriend'?'已发送好友申请':'已移除'
    s.send({t:'friend',op:k==='addFriend'?'add':k==='accept'?'accept':'remove',id:v});break
   case 'tune':if(page==='comfort'){tune(api.controls,v,modal);api.updateHint()}break
   case 'renderStyle':$('graphics').click();open('settings','',false);break
   case 'sky':case 'hour':case 'actual':{
    const w=motion.weather
    if(k==='sky')w.chooseSky(v)
    else if(k==='hour')w.choose(+v)
    else w.reset()
    status(w);refresh()
    $q('[data-do="'+k+'"][data-arg="'+v+'"]')?.focus({preventScroll:true})
    break
   }
   case 'retryStory':failedReads.delete(arg);refresh();break
   case 'saveInBook':{
    const form=$('postStory'),d=rememberDraft(form)
    if(!d.text.trim()){form.elements.text.focus();break}
    notes.book({n:s.guest||arg==='trial'?trial?.albumSpot:null,title:d.title,text:d.text});break
   }
   case 'carryDraft':rememberDraft($('postStory'));carry=true;open('login');break
   case 'previewDraft':previewDraft($('postStory'));break
   case 'clearTrial':if(confirm('清除当前页面的试写内容？')){trial=null;open('draft')}break
   case 'storyPrint':reading.postcard(s.stories.get(v));break
   case 'readHere':reading.show(s.stories.get(v));break
   case 'relive':goTo(s.stories.get(v)?.pose);break
   case 'delete':if(confirm(mail.posted(v)?'要删除原稿并撤回这封信吗？删除后无法恢复。':'要删除这篇故事和下面的接写吗？删除后无法恢复。'))s.send({t:'delete',id:v});break
   case 'buy':case 'consume':case 'drop':transact(k,v);break
   case 'hold':transact(k,v===a.held?'':v);break
   case 'sendGift':transact('give',arg,v);open('bag');break
   case 'logout':motion.leave();s.close(true);history.replaceState(null,'',location.pathname);location.reload();break
   case 'save':{
    const p=motion.getPose()
    if(p.action==='sit'||p.action==='jump')return notice('请站稳后再保存')
    notice(store.set(mySave(),{at:Date.now(),pose:p})?'已保存位置':'此浏览器无法写入本机存档')
    open('draft', '', false);break
   }
   case 'recall':goTo(store.get(mySave())?.pose);break
   case 'clearSave':store.set(mySave(),null);open('draft');break
   case 'clearDraft':if(confirm('丢弃本机草稿？')){store.set(draftKey(),null);open('draft')}break
   case 'random':dispose?.shuffle?.();break
   case 'saveLook':
    if(page==='guestLook'){
     visitorLook={...look};store.set('look',visitorLook);close()
     $('guestLook').textContent='换形象'
     $('start').focus({preventScroll:true})
     break
    }
    editorDirty=true;if(s.guest)store.set('look',look);s.send({t:'look',look});break
   case 'photo':close();api.photo(+v);break
  }
 }
 function onClick(e){
  const b=e.target.closest('button[data-do]')
  if(!b||b.disabled)return
  handle(b.dataset.do,b.dataset.arg)
 }
 modal.addEventListener('click',e=>{if(e.target===modal&&!startup)close();else onClick(e)})
 h.addEventListener('click',onClick)
 modal.addEventListener('submit',e=>{
  e.preventDefault()
  const form=e.target,values=Object.fromEntries(new FormData(form))
  if(form.id==='identify'){
   if(!values.name.trim())return authError('请填写昵称')
   connect({t:page,name:values.name.trim(),password:values.password,look})
  }
  if(form.id==='sendChat'){
   if(!values.words.trim())return
   motion.sendLocation(true)
   if(s.send({t:'chat',text:values.words.trim()})){form.reset();form.elements.words.focus()}
  }
  if(form.id==='giveAnswer'&&life.guess(values.answer)){form.reset();form.elements.answer.focus()}
  if(form.id==='echoForm')memoriesUI.send(values.words)
  if(form.id==='mailForm')return mail.submit(form,arg)
  if(form.id==='postStory'){
   if(s.guest)return previewDraft(form)
   if(motion.getPose().action==='jump')return notice('请落地后再记录位置。草稿已保存。')
   motion.sendLocation(true,true);s.send({t:'story',title:values.title,text:values.text,visibility:values.visibility,moment:writingMoment(form)})
  }
  if(form.id==='reportForm')s.send({t:'report',id:arg,...values})
 })
 function keyboard(e){
  if(pictureKey(e))return
  if(flyer.on()){
   if(!$('sendCard')?.open)flyer.key(e)
   e.stopImmediatePropagation();return
  }
  if(race.on()){
   if(!$('sendCard')?.open)race.key(e)
   e.stopImmediatePropagation();return
  }
  if(walks.key(e)||film.key(e)||reading.key(e)||hunt.keyboard(e)||signs.key(e)||stroll.key(e))return
  if(lite.open()||notes.opened()||route.open()||lens.open()){e.stopImmediatePropagation();return}
  if(menu.open()){
   menu.key(e)
   if(e.target.id==='recessNick'&&e.code==='Enter'&&!e.isComposing)e.target.blur()
   e.stopImmediatePropagation();return
  }
  if(finder.active())return
  if($('sendCard')?.open||$('storyLetter')?.open){e.stopImmediatePropagation();return}
  if(e.target===$('guestNick')){
   e.stopImmediatePropagation()
   if(e.code==='Enter'&&!e.isComposing)start()
   return
  }
  if(e.ctrlKey||e.metaKey||e.altKey)return
  if(page==='stones'&&stone.key(e))return
  if(page){
   e.stopImmediatePropagation()
   if(startup)return
   if(e.code==='Escape'){e.preventDefault();close();return}
   if(e.code==='Tab'&&!e.target.closest('input,textarea,form,select')){
    if(api.opened()){e.preventDefault();close()}
   }
   return
  }
  if(court.keyboard(e))return
  if(!api.opened()||api.busy()||e.target.closest('input,textarea,select'))return
  if(hall.key(e)||pitch.key(e)||lunch.key(e))return
  const k=({Tab:'home',KeyP:e.shiftKey?'film':null,KeyV:'view',KeyU:e.shiftKey?'signs':'wave',KeyY:'journal',KeyQ:'use',KeyX:'near',KeyZ:'crouch',Space:'jump',Enter:'chat',KeyT:'weather'})[e.code]
  if(k){
   e.preventDefault();e.stopImmediatePropagation()
   if(!e.repeat)handle(k,'')
  }else if(/^(Key[WASDLEJRGBK]|Digit[1-5])$/.test(e.code)){
   motion.turn()
   if(page){e.preventDefault();e.stopImmediatePropagation()}
  }
 }
 window.addEventListener('keydown',keyboard,true)
 $('accounts').onclick=()=>{if(s.active){api.enter();open('settings')}else open(s.token?'login':'register')}
 $('start').onclick=()=>start()
 $('time').onclick=()=>{if(s.active)open('weather')}
 $('guestLook').onclick=()=>{if(!startup&&!s.active)open('guestLook')}
 if(store.get('look'))$('guestLook').textContent='换形象'
 $('guestNick').value=store.get('lastGuestNick','')
 const defaultTag=$('coverLead').textContent,defaultLine=$('cover').querySelector('main p').textContent
 function updateCover(){
  const room=life.linked(),story=memoriesUI.link(),courtInvite=court.hasInvite()
  const frame=frameLink(location.hash)
  const buddy=stroll.linked(),kick=pitch.linked(),basket=court.linkedCourt()
  const lunchLink=lunch.linked()
  const seats=hall.linked()
  const match=stone.invite()
  const airLink=flyer.invite(),raceLink=race.invite()
  const pending=airLink||raceLink||match||seats||lunchLink||buddy||kick||frame||!s.active&&(story||room||basket)
  // Allow only fixed album art. Fragments can never supply a CSS value or a URL.
  const coverArt=airLink?'fly':raceLink?(raceLink.mode===100?'race':'relay'):match?'stone':seats?'stage':lunchLink?'dinner':kick?'kick':buddy?'river':''
  const cover=$('cover')
  if(coverArt&&!navigator.connection?.saveData){
   cover.dataset.arrival=coverArt
   cover.style.setProperty('--activityArt','url("assets/break/full/'+coverArt+'.webp")')
  }else{
   delete cover.dataset.arrival
   cover.style.removeProperty('--activityArt')
  }
  // Keep the actual button and its handler across invitations and back navigation.
  $('coverPlay').hidden=!!pending
  $('coverLead').textContent=!pending?defaultTag:airLink?'田径场　/　西看台':raceLink?'田径场　/　'+(raceLink.mode===100?'百米短跑':'一圈接力'):match?'蒙子桥　/　东岸石桌':seats?'体艺馆　/　'+(seats.label||'报告厅'):lunchLink?'善高食堂　/　'+(lunchLink.label||'窗口打饭'):buddy?'下课了　/　结伴散步':kick?'田径场　/　操场踢球':frame?'同一机位　/　'+momentName(frame.moment):story?'一封来自善高的回忆':
   room?'同学邀约　/　'+roomLabel(room.id):'课间投篮　/　'+basket.name
  $('cover').querySelector('main p').textContent=!pending?defaultLine:airLink?(airLink.code?'接住这架纸飞机。':'趁风正好，试飞一次。'):raceLink?(raceLink.mode===100?'看谁先冲过终点。':'下一棒，交给你。'):match?'桥边等你，来下一盘。':seats?'灯要暗了，来坐我旁边。':lunchLink?(lunchLink.id?'过来坐，这边有位置。':'放学别走，一起吃饭。'):buddy?'等你，一起走一段。':kick?'走，上操场踢两脚。':frame?'来拍一张同样角度的善高。':story?'那天，你还记得吗？':
   !room?(courtInvite?'球场上，有同学在等你。':'下楼吧，先投三球。'):room.photo?'同学们，来拍张毕业照。':room.seat?'同桌，回来坐一会儿吧。':room.board?'黑板前，有同学在等你。':'下课了，我们班里见。'
  if(!s.active)$('entryHint').textContent=airLink?(airLink.code?'同学在西看台等你。进校后，左右跑动接纸飞机。':'调一次方向，看看这张练习纸能飞多远。'):raceLink?(raceLink.code?'同学留了一条跑道，进校就能加入。':'进校可以自己跑，也能约同学一起。'):match?'两人对弈，坐到对面就能开局。也可以在旁边观棋或独自解残局。':seats?'进校后选座。你可以当观众，也可以举灯，和同学一起点亮钟楼。':lunchLink?(lunchLink.id?'直接到这张桌旁，选一个空位就能加入。':'进校后选餐，端去跟同学坐一桌。'):buddy?'进校后确认结伴，彼此可见方向和距离。':kick?'进校来到点球点。同学共用一颗球，最多 16 人在场。':frame?'进校后先看同学的取景。不会自动挪动你的位置。':story?'进校就能阅读，登录后还可以接写。':room?'点进来就到班里，可以用访客昵称。':courtInvite?'进校直接上场。按住投篮键，绿区松手。':basket?'进校后可单练，也可以约同学对战。':meeting()?'同学约你在善高见。进校后会来到对方身边。':s.token?'已记住上次的账号，进入后继续。':touch()?api.updateHint():'可以直接以访客身份体验，注册后保留进度。'
  busy(false)
 }
 updateCover()
 function openLetter(){
  dismissLetter?.()
  const id=memoriesUI.link()
  if(!id||s.active||startup||location.protocol==='file:')return
  dismissLetter=storyLetter(id,s.token,k=>{if(k==='visit')visitStory=id;start()})
 }
 openLetter()
 queueMicrotask(()=>{
  if(startup||memoriesUI.link()||court.playing)return
  if(walks.offer()||hunt.offer())return
  if(menu.linked())menu.show();else if(!notes.offer()&&!route.offer())finder.offer()
 })
 addEventListener('hashchange',()=>{
  if(hunt.inGame||hunt.pending)return
  if(hunt.showing)hunt.discard()
  walks.navigating()
  dismissPicture();film.close();reading.close();lite.close();notes.close(false);route.close(false);fromAlbum=null
  if(finder.active())finder.close(false)
  if(menu.open())menu.close(false)
  if(!startup&&!api.opened())updateCover()
  if(!startup&&motion.loaded&&api.opened()&&!page&&!court.playing&&!court.joining&&(flyer.arrive()||race.arrive()||stone.arrive()||hall.arrive()||lunch.arrive()||stroll.arrive()||pitch.arrive()||film.arrive()))return
  if(!startup&&!court.playing&&!court.joining&&(walks.offer()||hunt.offer()))return
  if(!startup&&!court.playing&&!court.joining&&(notes.offer()||route.offer())){
   if(page)close()
   if(api.opened())api.stop()
   return
  }
  if(!startup&&menu.linked()&&!court.playing&&!court.joining){
   if(page)close()
   if(api.opened())api.stop()
   menu.show();return
  }
  if(!startup&&motion.loaded&&api.opened()&&!court.playing&&new URLSearchParams(location.hash.slice(1)).get('write')==='1')queueMicrotask(writeHere)
  openLetter()
  if(!startup&&!memoriesUI.link()&&!court.playing&&finder.offer())return
  if(motion.loaded&&api.opened()&&!court.playing&&!life.offer()&&!memoriesUI.offer()&&!court.offer())meetingPoint()})
 return {motion,hunt,pitch,hall,stone,race,flyer,lunch,stroll,signs,start,open,close,notice,notes,session:s,get playing(){return court.playing},get page(){return page},get active(){return s.active},get ready(){return s.ready},onHome(){race.leave();stroll.home();pitch.leave();walks.leave();toolbar.reset();signs.cancel();signs.remove(true);if(hunt.inGame)hunt.leave();route.close();if(court.playing)court.exit();motion.leave();life.pause();close();updateCover()}}
}
