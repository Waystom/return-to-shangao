import {gestures} from '../../shared/graduation.mjs'
import {atStation} from '../../shared/snapshot.mjs'
import {esc,icon} from './icons.mjs'
import {deliverPicture,dismissPicture} from './keep.mjs'

const btn=(k,text,cls='',more='')=>'<button type="button" class="'+cls+'" data-lens="'+k+'" '+more+'>'+text+'</button>'
const imageOf=canvas=>new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('Empty photo')),'image/jpeg',.96))

// Kept outside of all profile, story and album state. The only network actions
// in this panel are one-shot opt-in, withdraw, and release of a shared shutter.
export function routeCamera(api,s,motion,notice){
 let box,station,choose,fresh,sequence=0,line,waiting=false,pending=false,clock=0,gesture=0
 const open=()=>!!box?.open
 const $=sel=>box?.querySelector(sel)
 const say=text=>{const el=$('.snapStatus');if(el)el.textContent=text}
 const status=()=>{const p=motion.getPose();return atStation(station.n,p)&&!motion.seat&&!['jump','crouch'].includes(p.action)}
 function withdraw(){
  const send=waiting&&s.ready
  line=null;waiting=false;pending=false
  if(send)s.send({t:'snap',op:'out'})
 }
 function close(){
  if(!box)return
  clearInterval(clock);sequence++;withdraw()
  dismissPicture()
  if(box.open)box.close()
  box.remove();box=null
  fresh=null;station=null;choose=null
  if(api.opened())document.getElementById('render').focus({preventScroll:true})
 }
 function countdown(){
  const field=$('.snapLobby time')
  if(!waiting||!line||!field)return
  const left=Math.max(0,Math.ceil((line.expires-performance.now())/1000))
  field.textContent=left+' 秒'
  if(left===0){
   withdraw();buttons();say('这次等待已结束，可以重新入镜。')
  }
 }
 function buttons(){
  clearInterval(clock)
  if(!box)return
  for(const k of ['put','download'])$('[data-lens='+k+']').disabled=!fresh||waiting||pending
  for(const k of ['scene','me','group'])$('[data-lens='+k+']').setAttribute('aria-pressed',String(waiting?k==='group':k===fresh?.kind))
  for(const b of box.querySelectorAll('[data-pose]')){
   b.disabled=waiting
   b.setAttribute('aria-pressed',String(gesture===+b.dataset.pose))
  }
  box.toggleAttribute('data-waiting',waiting)
  const lobby=$('.snapLobby')
  lobby.hidden=!waiting
  $('[data-lens=group]').disabled=waiting
  if(!waiting){lobby.replaceChildren();return}
  const ids=line?.ids||[]
  const can=ids.length>1&&!pending
  lobby.innerHTML='<div><b>'+(pending?'正在拍摄…':ids.length?'已就位 '+ids.length+' / 8':'正在加入…')+'</b><time></time><small>'+ids.map(id=>'<span'+(id===s.id?' aria-current="true"':'')+'>'+esc(s.players.get(id)?.name||'同学')+'</span>').join('')+'</small></div>'+
   btn('out','退出入镜','',pending?'disabled':'')+btn('shoot','一起拍','snapMajor',can?'':'disabled')
  if(line&&!pending){clock=setInterval(countdown,500);countdown()}
 }
 function render(kind,party){
  const mode=kind==='group'?'同学合影':kind==='me'?'自拍':'风景'
  let result=null
  try{result=api.stationPhoto(party)}catch{}
  if(!result){
   buttons()
   say('这处空间太窄或有同学离开了。可以换个位置再拍，或只拍风景。')
   return
  }
  sequence++
  const {frame,day}=result
  fresh={kind,frame,day,mode,people:party?.length||0}
  frame.setAttribute('aria-label',mode+'预览')
  $('.snapFrame').replaceChildren(frame)
  $('.snapFrame').dataset.people=fresh.people
  $('.snapFrame').dataset.mode=kind
  const label=document.createElement('span')
  label.textContent=mode+'　/　1440 × 810'
  $('.snapFrame').appendChild(label)
  buttons()
  say(kind==='group'?'已拍好 '+fresh.people+' 人合影。分享照片前记得问问大家。':'只在这一页保留。每站可以放一张，新图会替换先前的随拍。')
 }
 function show(place,attach){
  if(box||!api.opened())return
  if(!atStation(place.n,motion.getPose(),12)){
   notice('已经走远了。点「路线」回到这一站再拍。');return
  }
  station=place;choose=attach
  api.stop()
  box=document.createElement('dialog')
  box.id='sgLens';box.setAttribute('aria-label','本站随拍')
  box.innerHTML='<header><h2>'+icon('camera')+' 本站随拍</h2><span>'+esc(place.name)+'</span>'+btn('close',icon('x'),'','aria-label="收起相机"')+'</header>'+
   '<div class="snapPanel"><div class="snapFrame"></div><section><div class="snapModes">'+btn('scene','风景')+btn('me','自拍')+btn('group','我也入镜')+'</div>'+
   '<div class="snapGestures" role="group" aria-label="选择拍照动作">'+gestures.map((v,i)=>btn('pose',v,'','data-pose="'+i+'"')).join('')+'</div>'+
   '<p>选好动作，在同一站各自点「我也入镜」。同站入镜的人都能按快门。仅限一次，最多等 90 秒。</p>'+
   '<div class="snapLobby" hidden></div><p class="snapStatus" role="status"></p>'+
   '<div class="snapBtns">'+btn('download','存原图')+btn('put','放进路线','snapMajor')+'</div></section></div>'
  document.body.append(box)
  box.oncancel=e=>{e.preventDefault();close()}
  box.onclick=e=>{
   const b=e.target.closest('[data-lens]')
   if(b&&!b.disabled)act(b)
  }
  box.showModal()
  render('scene')
  $('[data-lens=close]').focus({preventScroll:true})
 }
 async function act(b){
  let k=b.dataset.lens
  if(k==='pose'){
   if(waiting)return
   gesture=+b.dataset.pose;k='me'
  }
  if(k==='close')return close()
  if(k==='out'){withdraw();buttons();say('已退出入镜，可以重新加入。');return}
  if(k==='group'){
   if(!s.ready){say('重新连上校园后再邀请同学。');return}
   if(!status()){say('请回到本站三米内，同一层站好后再加入。');return}
   motion.sendLocation(true)
   waiting=true;buttons()
   say('附近主动入镜的人都能看到名单。每人各自选要不要留照片。')
   s.send({t:'snap',op:'join',n:station.n,gesture})
   return
  }
  if(k==='shoot'){
   if(!waiting||!line||line.ids.length<2||pending)return
   pending=true;buttons()
   s.send({t:'snap',op:'shoot',n:station.n,rev:line.rev})
   return
  }
  if(k==='scene'||k==='me'){
   withdraw()
   const owns=[{...motion.getPose(),id:s.id,gesture}]
   if(k==='me'&&['sit','jump','crouch'].includes(owns[0].action)){buttons();say('请先在开阔处站好，再自拍。');return}
   return render(k,k==='me'?owns:null)
  }
  if(!fresh||pending||waiting)return
  const token=++sequence
  b.disabled=true
  try{
   const blob=await imageOf(fresh.frame)
   if(!box||token!==sequence||waiting)return
   if(k==='download'){
    deliverPicture(blob,'重返善高_'+station.name.replaceAll(' ','')+'_'+fresh.mode+'.jpg',say,
     {title:'本站随拍',tip:'照片只在本机生成，分享前请先征得同学同意。'})
    return
   }
   if(k==='put'){
    const attach=choose,shot={day:fresh.day,mode:fresh.mode,people:fresh.people,blob,src:URL.createObjectURL(blob)}
    close();attach(shot)
   }
  }catch{if(token===sequence)say('生成照片时遇到问题，可以再试一次。')}
  finally{if(b.isConnected)buttons()}
 }
 function event(m){
  if(!box)return
  if(m.t==='offline'&&waiting){
   withdraw();buttons();say('连接中断，本次入镜已取消。重连后请重新加入。')
  }
  if(m.t==='error'&&m.request==='snap'){
   if(waiting){withdraw();buttons();say(m.message+' 请重新加入。')}
   return true
  }
  if(m.t!=='snap'||m.n!==station.n||!waiting)return
  if(m.op==='left'){
   waiting=false;line=null;pending=false;buttons();say(m.message);return
  }
  if(m.op==='line'){
   line={...m,expires:performance.now()+m.ms};buttons()
   say(m.ids.length>1?'请确认入镜名单。每人都能按快门，拍完自动退出。':'等同学点「我也入镜」。想换动作，先退出入镜。')
   return
  }
  if(m.op==='take'){
   waiting=false;line=null;pending=false
   render('group',m.party)
  }
 }
 return {show,open,close,event}
}
