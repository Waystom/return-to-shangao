import {act,esc,icon} from './icons.mjs'
import {when} from './session.mjs'
import {roomLabel} from './seats.mjs'
import {inspectPicture} from './keep.mjs'
import {saveImage} from './slate.mjs'
import {rooms} from '../../shared/rooms.mjs'
import {gestures,venues,photoMax} from '../../shared/graduation.mjs'

const $=id=>document.getElementById(id)
const defaultWords='好久不见，欢迎回班。'
const serif='"STKaiti","KaiTi","Noto Serif CJK SC",serif'
const hint=t=>'<p class="fine">'+t+'</p>'
const choose=(list,sel,op)=>'<div class="segments">'+list.map((v,i)=>act('year-'+op,v,'',i,'aria-pressed="'+(i===sel)+'"')).join('')+'</div>'
const capture=(room,where,n)=>roomLabel(room)+'　·　'+venues[where]+'　·　'+n+' 人'
function print(canvas,shot,data,caption){
 const {at,room,where,students}=data
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 g.fillStyle='#fcf8eb';g.fillRect(0,0,w,h)
 g.drawImage(shot,62,62)
 g.fillStyle='#123c34';g.textBaseline='middle'
 g.font='bold 73px '+serif
 g.fillText(caption.trim()||defaultWords,70,1418,1550)
 g.font='36px sans-serif';g.fillStyle='#4a675a'
 g.fillText('嘉善高级中学　／　'+capture(room,where,students.length)+'　／　'+when(at).slice(0,10).replaceAll('-','.'),73,1533,1650)
 g.save()
 g.translate(1927,1462);g.rotate(-.073)
 g.strokeStyle=g.fillStyle='#9c412b';g.lineWidth=4
 g.strokeRect(-153,-83,306,166);g.lineWidth=1.5;g.strokeRect(-145,-75,290,150)
 g.font='bold 53px '+serif;g.textAlign='center'
 g.fillText('留 影',0,-18)
 g.font='24px sans-serif';g.fillText('重 返 善 高',0,39)
 g.restore()
}
export function yearbook(api,s,ui,motion){
 let room='',state=null,chosen=0,readyAt=0,timer,work=0,photo=null,shot=null,caption='',busy=false
 const active=()=>ui.on()==='yearbook'&&room
 const link=()=>location.origin+'/#room='+room+'&photo=1'
 const self=()=>state?.members?.find(a=>a[0]===s.id)
 const send=(op,rest)=>room&&s.send({t:'photo',op,room,...rest})
 function leave(){
  if(!room)return
  if(s.ready)send('close')
  room='';state=photo=shot=null;work++;caption='';busy=false;clearInterval(timer)
 }
 function show(id){
  if(!rooms.has(id))return
  leave();room=id;chosen=0
  motion.sendLocation(true);ui.open('yearbook',room)
  send('watch')
 }
 function lobby(){
  if(!state)return hint('正在摆好相机…')
  if(state.unavailable)return hint('这一组合影暂时不能加入。可以稍后再试，或换一间教室。')+act('rooms','换一间教室','major')
  const {where,members,until}=state
  const mine=self(),host=members[0]?.[0]===s.id,n=members.length
  const here=roomLabel(room),title=until?'看镜头，准备拍照！':host?'人齐了就按快门。':mine?'站好啦，等大家到齐。':n?'同学在等你入镜。':'在善高，再拍一张。'
  const roster=members.map(([id,j],i)=>{
   const name=id===s.id?'我':s.players.get(id)?.name||'同学'
   return '<span class="'+(id===s.id?'self':'')+'"><b>'+(i?'':'✦ ')+esc(name)+'</b> '+gestures[j]+'</span>'
  }).join('')
  return '<div class="yearHero frame'+where+'"><small>'+here+'　/　'+venues[where]+'</small><strong>'+title+'</strong>'+
   (until?'<b id="yearTimer" aria-live="polite"></b>':'')+'</div>'+
   (!until&&host?choose(venues,where,'scene'):'')+
   '<div class="yearHeading"><b>这次入镜</b><small>'+n+' / '+photoMax+' 人</small></div>'+
   (roster?'<div class="yearRoster">'+roster+'</div>':'')+
   (!until?'<div class="yearHeading"><b>我的动作</b></div>'+choose(gestures,mine?mine[1]:chosen,'pose'):'')+
   (mine?
    (host?act(until?'year-cancel':'year-snap',until?'暂停倒数':icon('camera')+(n>1?' 开始倒数':' 先拍一张个人照'),'major'):hint(until?'相机已架好，照片稍后会出现在这里。':'等 ✦ 发起人按快门，拍好以后每个人都能保存。'))+
     act('year-out','我先退出这张','quiet wide'):
    (until?hint('这次已经开始倒数了，可以参加下一张。'):n>=photoMax?hint('这张人齐了，稍等下一张。'):act('year-join',n?'我也入镜':'发起合影，我先入镜','major')))+
   (!until?'<div class="yearInvite"><input aria-label="合影链接" id="classURL" readonly value="'+esc(link())+'">'+
    act('classCopy','复制链接','soft')+act('postcard',icon('qr'),'soft','','aria-label="扫码与邀请卡"')+'</div>':'')+
   (mine&&!until?ui.calls.picker('photo'):'')+hint('只拍主动入镜的虚拟形象。参与者都可以保存照片，照片不含昵称。关闭此页即退出拍摄。')
 }
 function finished(){
  return '<canvas width="2172" height="1610" id="yearPrint" aria-label="毕业合影"></canvas>'+
   '<label>你想在照片上写什么？<input id="yearNote" maxlength="26" value="'+esc(caption)+'" placeholder="'+defaultWords+'" autocomplete="off"></label>'+
   '<div class="yearSave">'+act('year-save',icon('camera')+' 保存纪念照','major')+act('year-plain','只存原片','soft')+'</div>'+
   act('year-again','再拍一张','quiet wide')+
   hint('题字和照片只在这台设备上生成。分享前，请先征得同学的同意。')
 }
 function refresh(){
  if(!active())return
  const el=$('yearPage')
  if(!el)return
  const page=$('liveModal')
  page.classList.toggle('yearResult',!!shot)
  el.innerHTML=shot?finished():busy?'<div class="yearHero frame'+photo.where+'"><small>'+capture(room,photo.where,photo.students.length)+'</small><strong id="yearStatus">正在准备合影…</strong></div>'+hint('请稍等片刻，切换页面将中止生成。'):lobby()
  clearInterval(timer)
  const c=$('yearTimer')
  if(c){
   const tick=()=>{
    const n=Math.ceil((readyAt-performance.now())/1000)
    c.textContent=n>4?'准备':n>0?n:'茄子！'
   }
   tick();timer=setInterval(tick,95)
  }
  if($('classURL'))$('classURL').onclick=e=>e.target.select()
  ui.calls.paintPickers()
  if(shot){
   const input=$('yearNote')
   input.oninput=()=>{caption=input.value;print($('yearPrint'),shot,photo,caption)}
   input.oninput()
   inspectPicture($('yearPrint'),'毕业合影')
  }
 }
 async function expose(data){
  const seq=++work
  busy=true;photo=data;shot=null;refresh()
  const okay=()=>work===seq&&active()&&data.room===room
  try{
   const out=await api.graduationFrame(data,(n,count)=>{
    if(!okay())return false
    const status=$('yearStatus')
    if(status)status.textContent=n===count?'正在冲印…':'同学就位　'+n+' / '+count
    return true
   })
   if(!okay())return
   if(!out)throw Error('相机正在使用')
   shot=out
  }catch{
   if(okay())ui.notice('这张照片没有生成，可以再试一次。')
  }finally{
   if(okay()){
    busy=false;refresh()
    const body=$('yearPage')?.closest('.phoneBody')
    if(body)body.scrollTop=0
   }
  }
 }
 function event(m){
  if(!active())return
  if(m.t==='offline'||m.t==='ended'){
   if(!busy&&!shot)ui.close()
   return
  }
  if(m.t==='error'&&m.request==='photo'&&!state){ui.close();return}
  if(m.t!=='photo'||m.room!==room)return
  if(m.op==='shot'){
   if(self()&&!busy&&!shot)expose(m)
   return
  }
  if(m.op!=='state')return
  if(m.until&&!state?.until){
   ui.hideCard()
   const body=$('yearPage')?.closest('.phoneBody')
   if(body)body.scrollTop=0
  }
  state=m;readyAt=performance.now()+Math.max(0,m.until-m.now)
  if(!busy&&!shot)refresh()
 }
 function action(k,v){
  if(!k?.startsWith('year-'))return false
  const op=k.slice(5)
  if(op==='save'&&shot)saveImage($('yearPrint'),'毕业合影',ui.notice)
  else if(op==='plain'&&shot)saveImage(shot,'毕业合影原片',ui.notice)
  else if(op==='again'&&shot)show(room)
  else if(op==='pose'){
   chosen=+v
   if(self())send(op,{pose:chosen})
   else refresh()
  }else if(op==='join')send(op,{pose:chosen})
  else if(op==='scene')send(op,{where:+v})
  else if(['out','snap','cancel'].includes(op))send(op)
  return true
 }
 return {members:()=>state?.members?.map(a=>a[0])||[],html:()=>'<section id="yearPage"></section>',show,leave,event,action,mount:refresh}
}
