// All codes are made in this tab. Nothing is sent to a third-party QR endpoint.
import qrcode from 'qrcode-generator'
import {inspectPicture} from './keep.mjs'
import {saveImage} from './slate.mjs'
import {icon} from './icons.mjs'
import {roomLabel} from './seats.mjs'
import {meetingRoom} from './meeting-room.mjs'
import {when} from './session.mjs'
const green='#123f38',rust='#9f4026',ivory='#fbf7e9'
const stock={shelf:'47',wing:'30d1',meal:'27',school:'02d1',room:'69',floor:'76d1',night:'29d2',hall:'83d1',bridge:'74',hoops:'15'}
const illustrations={fly:'fly',exam:'exam',spring:'spring',fountain:'fountain',relay:'relay',race:'race',stone:'stone',stars:'stage',dinner:'dinner',pitch:'kick',cycle:'bike',bird:'bird',hide:'hide',planes:'planes',walk:'river',gate:'gate'}
const scene=k=>illustrations[k]?'assets/break/full/'+illustrations[k]+'.webp':'assets/photos/'+stock[k]+'.jpg'
const canvas=(x,y)=>Object.assign(document.createElement('canvas'),{width:x,height:y})
const serif='"STSong","Source Han Serif CN","Noto Serif CJK SC",serif'
const local=()=>['localhost','127.0.0.1','[::1]'].includes(location.hostname)
export function invitationCode(url){
 const link=new URL(url)
 if(link.origin!==location.origin||link.username||link.password||url.length>430||!link.hash)throw Error('Invalid invitation')
 const qr=qrcode(0,'M')
 qr.addData(link.href,'Byte');qr.make()
 const n=qr.getModuleCount(),size=n+8,scale=10
 const out=canvas(size*scale,size*scale),g=out.getContext('2d')
 g.fillStyle='white';g.fillRect(0,0,out.width,out.height)
 g.fillStyle='#102622'
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  if(qr.isDark(y,x))g.fillRect((x+4)*scale,(y+4)*scale,scale,scale)
 }
 return out
}
function details(url,story){
 const args=new URLSearchParams(new URL(url).hash.slice(1))
 const id=args.get('room'),seat=Number(args.get('seat'))
 const place=meetingRoom(new URL(url).hash)
 if(args.get('play')==='open')return {scene:'bird',kind:'课间公开局',title:'来凑一局吗？',where:'北校区　/　羽毛球、捉迷藏和纸飞机',ref:'重返善高  /  下课了',tag:'搭 伴',small:'扫码看看，现在有谁在等人'}
 if(args.has('stroll')){
  const code=/^[0-9a-f]{20}$/.test(args.get('stroll'))
  return {scene:'walk',kind:'结伴散步',title:'等你，一起走一段。',where:'北校区　/　指给你看，记忆里的风景。',
   ref:'放学别走  /  两个人的散步',tag:' 同 伴 ',small:code?'扫码结伴，十分钟内一人有效':'扫码进校，再约同学散步'}
 }
 if(args.has('kick'))return {scene:'pitch',kind:'操场踢球',title:'上操场踢两脚？',
  where:'田径场　/　传球、射门，跑回去守一个球。',ref:'北校区  /  放学别走',tag:' 踢 球 ',small:'扫码直接上场，最多十六人'}
 if(args.has('ride')){
  const code=/^[0-9a-f]{16}$/.test(args.get('ride'))
  return {scene:'cycle',kind:'放学骑一程',title:'一起骑这段老路吧。',where:'北校门　/　人民大道，转进施家路。',
   ref:'放学  /  1.8 公里',tag:'同 行',small:code?'扫码并肩骑，限一人加入':'扫码上车，再邀请一位同学'}
 }
 if(args.get('sky')==='exam'&&['1','116'].includes(args.get('spot')))return {scene:'exam',kind:'那年高考',title:'还记得这七条红毯吗？',where:'回到六月的校门口，再一起走一次。',tag:'高 考',ref:'人民大道  /  2025.06',small:'扫码到校门口，写下那时的心情'}
 if(args.get('sky')==='bloom'&&args.get('spot')==='113')return {scene:'spring',kind:'樱花季',title:'钟楼下，又开花了。',where:'一起来泮池西侧，看看树枝间的晚霞。',tag:'四 月',ref:'泮池  /  树下',small:'扫码去树下'}
 if(args.get('spot')==='114'&&args.get('pair')==='1')return {scene:'fountain',kind:'隔水挥手',title:'我在泮池这头。',where:'在石板路上挥挥手，等水花连起两岸。',tag:'挥 手',ref:'泮池  /  两岸',small:'扫码去对岸'}
 if(args.has('fly'))return {scene:'fly',kind:'西看台纸飞机',title:'我来投，你来接。',where:'一架纸飞机，绕过熟悉的看台。',tag:'试 飞',ref:'田径场  /  西看台',small:args.get('fly')==='1'?'扫码去试飞':'扫码加入同一次试飞'}
 if(args.has('race')){
  const relay=args.get('race').startsWith('400')
  return {scene:relay?'relay':'race',kind:relay?'一圈接力':'百米短跑',title:relay?'下一棒，交给你。':'看谁先冲过终点。',
   where:relay?'田径场　/　400 米　·　一起跑完这一圈。':'西直道　/　100 米　·　听到发令就出发。',
   ref:'田径场  /  西直道',tag:relay?'接 棒':'短 跑',small:args.get('race').includes('-')?'开跑前扫码加入同一场':'扫码到起跑线'}
 }
 if(args.get('stone')==='1')return {scene:'stone',kind:'桥边五子棋',title:'过来，陪我下一盘。',where:'蒙子桥　/　东岸石桌　·　我坐这头，你坐那头。',ref:'蒙子桥  /  东岸',tag:'对 弈',small:'扫码到石桌旁，坐下对弈或观棋'}
 if(args.has('hall')){
  const key=args.get('hall')
  const where=/^\d\d-\d\d$/.test(key)?key.slice(0,2)+' 排 '+key.slice(3)+' 座旁':'报告厅'
  return {scene:'stars',kind:'星光接力',title:'灯要暗了，坐我旁边吧。',where:'体艺馆　/　'+where+'　·　一起点亮钟楼。',ref:'报告厅  /  '+where,tag:'举 灯',small:'扫码进报告厅，选座位一起举灯'}
 }
 if(args.has('dinner')){
  const table=args.get('dinner')
  const number=/^[12]-\d{3}$/.test(table)?(table[0]==='1'?'一楼':'二楼')+' '+table.slice(2)+' 桌':'餐厅窗口'
  return {scene:'dinner',kind:'食堂拼桌',title:'放学别走，一起吃饭。',where:'善高食堂　/　'+number+'　·　看谁还记得当年的口味。',ref:'食堂  /  '+number,tag:'同 桌',small:'扫码到食堂，挑个空位坐下'}
 }
 if(args.has('bird')){
  const code=/^[0-9a-f]{16}$/.test(args.get('bird')),style=args.get(code?'style':'bird')
  return {scene:'bird',kind:'课间羽毛球',title:style==='solo'?'九个落点，试试手感。':style==='duel'?'下课来场对打？':'我们能接几拍？',
   where:'食堂前　/　'+(style==='solo'?'九球练习，打中星标。':style==='duel'?'两个人，打一局七分封顶的球。':'两个人一起接住一百秒。'),
   ref:'北校区  /  放学别走',tag:'挥 拍',small:code?'扫码加入本局，开球前有效':style==='solo'?'扫码练习选点和挥拍':'扫码开局，再邀请你的同学'}
 }
 if(args.has('hide')||args.has('planes')){
  const team=args.get('team')==='1',solo=args.has('planes'),guest=/^[a-f0-9]{16}$/.test(args.get('hide'))
  const key=args.get(solo?'planes':guest?'arena':'hide')
  const name=new Map([['shelf','图书馆二层'],['wing','三号楼二楼'],['meal','食堂一楼']]).get(key)
  return {scene:key==='shelf'&&(solo||team)?'planes':key==='wing'&&!solo&&!team?'hide':name?key:'wing',kind:team?'一起找纸飞机':solo?'找纸飞机':'校园捉迷藏',title:team?'一起找，八架纸飞机。':solo?'五架纸飞机，你找得到吗？':'我藏好了，你来找。',
   where:(name||'嘉善高级中学')+'　/　'+(team?'两分钟，叫上队友，一起收齐八架。':solo?'限时两分钟，挑战今天的五架纸飞机。':'被找到的同学，一起来找剩下的人。'),
   ref:'北校区  /  放学别走',tag:solo||team?'纸 翼':'课 间',small:team&&!guest?'扫码发起合作局，最多六人':solo?'扫码挑战，单人就能玩':guest?'扫码加入同一局，开局前有效':'扫码开局，叫上同学一起玩'}
 }
 if(args.has('pages')){
  const n=args.get('pages').split('.').length
  return {scene:'bridge',kind:'故事散步',title:'把善高的故事连起来。',
   where:'北校区　/　'+n+' 篇公开故事，沿途读回忆。',ref:'嘉善高级中学  /  故事散步',tag:'沿 路',
   small:'扫码先读，也能进校看当时的风景'}
 }
 if(args.has('route')){
  const group=args.has('trip'),n=args.get('route').split('.').length
  return {scene:'bridge',kind:group?'同行邀请卡':'回校路线卡',title:group?'一起走完这条路吧。':'还记得这一路吗？',
   where:'北校区　/　'+n+' 站　·　'+(group?'同看校园、各自集章。':'去老地方看看，写下自己的故事。'),
   ref:'2025 · 初夏相册',tag:'同 行',small:group?'扫码选择加入，最多八人':'扫码看沿途风景，手机就能逛'}
 }
 if(args.has('radio')||args.has('quiz')){
  const radio=args.has('radio'),group=/^[a-f0-9]{16}$/.test(args.get(radio?'radio':'quiz'))
  return {scene:radio?'floor':'school',kind:radio?'课间广播':'看图找校园',
   title:radio?'听，还记得这是哪儿吗？':'你认得这五个地方吗？',
   where:group?'同学局　/　各答五道，答完约好教室再回班。':radio?'从一声下课铃开始，听五段声音，认五个地方。':'在善高的平面图上，点出照片里的位置。',
   ref:group?'课间 · 同学局':'2025 · 北校区',tag:radio?'回 声':'寻 景',
   small:group?'扫码进同一局，最多八人':radio?'扫码听声猜校园，手机就能玩':'扫码认一认，今天的五张'}
 }
 if(args.has('court'))return {scene:'hoops',kind:'课间投篮',title:'下楼，投三球。',where:'食堂前　/　一个人练球，也可以约同学对战。',ref:'北校区  /  球场',tag:' 投 篮 ',small:'扫码进球场，开局再约同学'}
 if(new URL(url).hash==='#play')return {scene:'gate',kind:'课间活动单',title:'下课了，回善高吧。',where:'嘉善高级中学　/　打球、骑车，沿着河边走走。',ref:'2025 · 校友复原',tag:'再 会',small:'扫码选一项，访客也能玩'}
 if(place)return {scene:'school',kind:'课间活动单',title:'下课了，回班吗？',where:roomLabel(place)+' 集合　/　做同桌、猜画、拍毕业照',ref:'2025 · 校友复原',tag:'再 会',small:'扫码选一项，访客也能玩'}
 if(story){
  const name=story.pose.place
  const scene=/桥|砖桥港/.test(name)?'bridge':/教室|号楼/.test(name)?'room':/篮球|操场/.test(name)?'hoops':'school'
  return {scene,kind:'校园故事',title:story.title,where:name,tag:'来 信',small:'扫码先读，进校一起接写',ref:when(story.at).slice(0,10).replaceAll('-','.')}
 }
 if(id){
  const where=roomLabel(id),ref=id.replace(/-/g,'  /  ')
  if(seat)return {scene:'room',kind:'同桌邀请',title:'还做同桌吗？',where:where+'　/　第 '+(Math.floor((seat-1)/8)+1)+' 排 '+((seat-1)%8+1)+' 座',ref,tag:'同 桌',small:'扫码回班，座位先到先坐'}
  if(args.get('photo'))return {scene:'school',kind:'毕业合影',title:'人齐了，拍张合影。',where,ref,tag:'留 影',small:'扫码回班，选个动作一起拍'}
  if(args.get('board'))return {scene:'room',kind:'你画我猜',title:'来黑板前，画一局。',where,ref,tag:'课 间',small:'扫码回班，等你来开局'}
  return {scene:'floor',kind:'回班邀请',title:'下课别急着走。',where,ref,tag:'回 班',small:'扫码进教室，和同学坐一会儿'}
 }
 return {scene:'school',kind:'同学邀约',title:'我们在善高见。',where:'嘉善高级中学　/　北校区',ref:'初夏',tag:'再 会',small:'我在线时，扫码来我身边'}
}
function lettering(g,text,y,width){
 let size=78
 const len=t=>g.measureText(t).width
 const fit=()=>{g.font='bold '+size+'px '+serif}
 fit()
 while(size>42&&len(text)>width){size-=2;fit()}
 if(len(text)<=width)g.fillText(text,59,y,width)
 else{
  const chars=Array.from(text)
  let n=0
  while(n<chars.length&&len(chars.slice(0,n+1).join(''))<=width)n++
  g.fillText(chars.slice(0,n).join(''),59,y-32,width)
  g.fillText(chars.slice(n).join(''),59,y+38,width)
 }
}
function print(canvas,qr,picture,d){
 const g=canvas.getContext('2d')
 g.fillStyle=ivory;g.fillRect(0,0,1080,1400)
 g.textBaseline='middle'
 g.fillStyle=green;g.font='bold 42px '+serif
 g.fillText('重返善高',55,68)
 g.font='27px sans-serif';g.fillStyle='#617268';g.fillText('嘉善高级中学　·　北校区',280,69)
 g.textAlign='right';g.fillStyle=rust;g.font='bold 29px '+serif;g.fillText(d.kind,1024,69);g.textAlign='left'
 if(picture){
  const w=picture.naturalWidth,h=picture.naturalHeight,scale=Math.min(w/972,h/547)
  const rw=972*scale,rh=547*scale
  g.drawImage(picture,(w-rw)/2,(h-rh)/2,rw,rh,54,129,972,547)
 }
 else{
  g.fillStyle=green;g.fillRect(54,129,972,547)
  g.font='bold 107px '+serif;g.fillStyle=ivory;g.fillText('下课以后',138,335);g.fillText('一起回善高。',260,500)
 }
 g.fillStyle=green;lettering(g,d.title,797,950)
 g.font='500 36px sans-serif';g.fillStyle='#546758';g.fillText(d.where,60,912,958)
 g.strokeStyle='#abb7a7';g.lineWidth=2;g.setLineDash([9,8]);g.beginPath();g.moveTo(54,984);g.lineTo(1026,984);g.stroke();g.setLineDash([])
 g.save();g.translate(191,1114);g.rotate(-.081)
 g.strokeStyle=g.fillStyle=rust;g.lineWidth=4;g.strokeRect(-124,-62,248,124);g.lineWidth=1.8;g.strokeRect(-115,-53,230,106)
 g.font='bold 52px '+serif;g.textAlign='center';g.fillText(d.tag,0,0)
 g.restore()
 g.fillStyle=green;g.font='bold 39px '+serif;g.fillText(d.small,58,1250,590)
 g.fillStyle='#527065';g.font='24px monospace';g.fillText(d.ref,57,1328,204)
 g.font='21px sans-serif';g.textAlign='right';g.fillText(local()?'本机测试链接':location.hostname,648,1328,359);g.textAlign='left'
 const n=qr.width/10,step=Math.max(1,Math.floor(346/n)),w=step*n
 g.imageSmoothingEnabled=false;g.drawImage(qr,Math.round(857-w/2),Math.round(1190-w/2),w,w)
 g.imageSmoothingEnabled=true
}
export function invitationCard(url,story,spot){
 const d=spot?{kind:'地点邀请卡',title:'还记得这里吗？',where:spot.place+'　/　'+spot.day,ref:'初夏相册 · '+spot.n,tag:'再 会',small:'扫码回来，写下你的一页'}:details(url,story)
 const qr=invitationCode(url),pitch=['pitch','race','relay','fly'].includes(d.scene)
 const el=document.createElement('dialog'),touch=matchMedia('(pointer:coarse)').matches
 el.className='phoneSheet';el.id='sendCard';el.setAttribute('aria-label',d.kind)
 document.body.append(el)
 el.innerHTML='<header><h2>'+d.kind+'</h2><button class="round" aria-label="关闭卡片" data-card="close">'+icon('x')+'</button></header>'+
  '<div class="cardSample"></div><div class="shareFoot"><p class="fine">'+(local()?'这是本机测试地址。跨设备请用公网或局域网地址进校。':'可直接扫码，或保存后发给同学。')+'</p>'+
  '<div class="storyActions">'+(spot?'':pitch?'<button data-card="copy" class="soft">复制链接</button>':'<button data-card="switch" class="soft">换张风景</button>')+'<button data-card="save" class="major">保存邀请卡</button></div></div>'
 const paper=canvas(1080,1400)
 paper.setAttribute('aria-label','带有二维码的校园邀请卡')
 el.querySelector('.cardSample').appendChild(paper)
 const scenes=[...new Set([d.scene,'school','room','night','hall'])]
 let i=0,turn=0
 function paint(){
  const token=++turn,img=new Image(),btn=el.querySelector('[data-card=save]')
  btn.disabled=true
  if(turn===1)print(paper,qr,null,d)
  const finish=()=>{
   if(!el.isConnected||token!==turn)return
   turn++
   if(img.naturalWidth)print(paper,qr,img,d)
   inspectPicture(paper,d.kind,'请只把邀请卡交给想邀请的同学。')
   btn.disabled=false
  }
  img.onload=finish;img.onerror=finish;img.src=spot?.src||scene(scenes[i])
  setTimeout(finish,8500)
 }
 function close(){if(el.open)el.close();el.remove()}
 el.addEventListener('cancel',close)
 el.onclick=e=>{
  const k=e.target.closest('[data-card]')?.dataset.card
  if(k==='close'||e.target===el)close()
  if(k==='copy'&&pitch){
   const fallback=()=>window.prompt('把这个操场链接发给同学',url)
   if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url).then(()=>el.querySelector('.fine').textContent='已复制操场链接，同学进校就能上场。',fallback)
   else fallback()
  }
  if(k==='switch'){i=(i+1)%scenes.length;paint()}
  if(k==='save'){
   saveImage(paper,d.kind,()=>{})
   el.querySelector('.fine').textContent=touch?'可点邀请卡看大图并长按保存。':'已生成图片，请在下载中查看。'
  }
 }
 el.showModal()
 paint()
 return close
}
