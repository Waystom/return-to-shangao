import {act,esc,icon} from './icons.mjs'
import {isLunch,steelTray,setTray,lunchSize,order,recipe,recipeNames,courses,counterAt,windows,choices,trayAt} from '../../shared/lunch.mjs'
import {tableFor,atTable,byTable,diningSeats,dinnerSeat,floorZ,inDiningRoom,nearbyTables,occupants,tables,available} from '../../shared/restaurant.mjs'
import {questions} from '../../shared/table-talk.mjs'
import {store} from './session.mjs'
import {lunchPicture} from './lunch-sketch.mjs'
import {readingTray} from './reading-tray.mjs'
import {eating} from './lunch-art.mjs'

const btn=(op,name,arg='',css='',extra='')=>act('meal'+op,name,css,arg,extra)
const idx=i=>String(i+1).padStart(2,'0')
const span=t=>'<span>'+esc(t)+'</span>'
const kitchen=i=>idx(i)+' 号 · '+windows[i]
const badges=['主餐','配菜','汤饮']
const title=(small,t)=>'<div class="mn-title"><small>'+esc(small)+'</small><h3>'+esc(t)+'</h3></div>'
const mini=(code,bites=0)=>'<div class="mn-sample"><canvas data-tray="'+code+'" data-picked="'+bites+'" role="img" aria-label="'+recipeNames(code).join('、')+'"></canvas></div>'
const chip=(t,cls='')=>'<small class="mn-chip '+cls+'">'+esc(t)+'</small>'
const tip=t=>'<p class="mn-tip">'+esc(t)+'</p>'
const shelf=()=>store.get('lastDinner',-1)
const day=()=>new Date(Date.now()+28800000).getUTCDay()
const dayFood=()=>day()===2?order(7,3,2):order(...choices[(day()+4)%6])
const customer=()=>matchMedia('(pointer:coarse)').matches
export function canteen(api,s,ui,motion,origin,card){
 let code=dayFood(),at=4,current='',goal='',panel='',round=null,choice=0
 let gl,quick=null,tasteBar=null,tasteShown='',until=0,tasteUntil=0,pause=false
 let pending=null,seatAgain=null,asked=-1
 let remembered=null,atDinner=null
 const mine=()=>s.meals.get(s.id)
 const sitting=()=>tableFor(mine()?.seat)
 const idFor=()=>byTable.get(current)||sitting()
 const pose=()=>motion.getPose()
 const name=id=>id===s.id?'我':s.players.get(id)?.name||'同学'
 const placed=()=>inDiningRoom(pose())
 const send=(op,extra={})=>s.send({t:'lunch',op,...extra})
 const atLink=t=>origin()+'/#dinner='+(t?.id||'1')
 const tableNow=t=>occupants(s.meals,t)
 const selectionAt=t=>available(t,tableNow(t),pose())
 const show=(next,reset=true)=>{panel=next;ui.open('dinner',panel,reset)}
 const currentPanel=()=>ui.on()==='dinner'
 const refresh=()=>{if(currentPanel())show(panel,false)}
 const question=()=>questions[choice]
 function fit(){
  const taken=new Set()
  if(atDinner){if(remembered)taken.add(atDinner.table)}else for(const meal of s.meals.values()){
   const seat=diningSeats.get(meal.seat)
   if(seat)taken.add(seat.table)
  }
  gl?.furnish?.dining(taken)
  gl?.invalidate()
 }
 function setup(scene){
  gl=scene;fit()
  quick=document.getElementById('dinnerQuick')
  tasteBar=document.getElementById('tasteBar')
 }
 function linked(){
  const value=new URLSearchParams(location.hash.slice(1)).get('dinner')
  if(value==null)return null
  if(byTable.has(value))return byTable.get(value)
  if(value===''||value==='1'||value==='2')return {u:value==='2'?1:0}
  return null
 }
 function arrive(){
  const dst=linked()
  if(!dst||!motion.loaded||!s.ready)return false
  history.replaceState(null,'',location.pathname+location.search)
  if(dst.id){
   goal=dst.id;visit(dst)
  }else walkIn(4,dst.u,true)
  return true
 }

 function visit(t){
  if(!t)return
  goal=current=t.id
  if(!atTable(pose(),t)||sitting()&&sitting()!==t){
   if(!ui.goTo(t.point))return
  }
  show('table')
 }
 function approach(i,u){
  const dest={...trayAt(i,u),zone:'campus',yaw:-Math.PI*.5,pitch:-.223,z:floorZ(u)}
  return ui.goTo(dest)
 }
 function walkIn(i=4,u=placed()?pose().u:0,defaultOrder=false){
  if(defaultOrder){
   const main=recipe(isLunch(shelf())?shelf():dayFood())[0]
   i=main<6?main:main===6?0:6
  }
  if(!approach(i,u))return
  choose(i,defaultOrder)
 }
 function choose(i,initial=false){
  if(i===7){show('return');return}
  const saved=shelf()
  at=i
  code=initial&&isLunch(saved)?saved:setTray(initial?dayFood():order(...choices[i]),steelTray(saved))
  show('pick')
 }
 function nearby(p,list,chair){
  if(!inDiningRoom(p))return
  if(chair?.kind==='dining'){
   const active=round&&round.answer==null&&round.host!==s.id&&round.mine<0
   const q=mine(),label=active?'同桌出题了':q?.bites===7?'吃完了 · 看饭票':'拼桌 · '+chair.label
   list.push({t:'lunch',id:chair.table,label,d:0,score:-12})
   return
  }
  if(chair)return
  const service=counterAt(p)
  if(service>=0){
   const qt=service===7?'餐具回收':'打饭 · '+kitchen(service)
   list.push({t:'lunch',id:'w'+service,label:qt,d:Math.abs(p.x+99.34),score:p.yaw&&Math.sin(p.yaw)>.54?2.62:.13})
  }
  for(const {t,d,score} of nearbyTables(p).slice(0,3)){
   const looking=t.id===goal
   const count=tableNow(t).filter(Boolean).length
   list.push({t:'lunch',id:t.id,d,label:(count?'拼桌 · ':'坐下 · ')+t.label,
    score:score+(looking?-3:mine()?.dish>=0?-1.21:.51)})
  }
  if(!list.some(m=>m.t==='lunch')||mine()?.dish>=0){
   const holding=mine()?.dish>=0
   list.push({t:'lunch',id:'menu',label:holding?'端着餐盘 · 去找座':'食堂 · 看看今天吃什么',d:0,score:holding&&service!==7?.117:5.5})
  }
 }
 function interact(id){
  if(id==='menu')return open()
  if(byTable.has(id))return visit(byTable.get(id))
  const i=Number(id.slice(1))
  if(i>=0&&i<=7&&counterAt(pose())===i)return choose(i)
  open()
 }
 function open(){
  if(sitting())return visit(sitting())
  if(!placed())return walkIn(4,0,true)
  if(mine()?.dish>=0)return show('walk')
  const i=counterAt(pose())
  if(i>=0)return choose(i)
  const near=nearbyTables(pose())[0]
  if(near)return visit(near.t)
  walkIn(4,pose().u,true)
 }

 function seating(t){
  const ids=tableNow(t)
  const mine=ids.indexOf(s.id)
  const suggested=selectionAt(t)
  const seat=i=>{
   const id=ids[i],selected=i===mine,lead=mine<0&&!id&&suggested===t.seats[i]
   const text=id?esc(name(id)):lead?'坐这里':'空位'
   return btn('Sit',span(String(i+1))+'<b>'+text+'</b>',i,'mn-chair'+(selected?' me':lead?' lead':id?' used':''),
    'aria-label="'+(i+1)+' 号座 '+text+'"'+(id||panel==='invite'?' disabled':''))
  }
  return '<section class="mn-plan" aria-label="六人桌座位"><div>'+(mine>=3?[2,1,0]:[3,4,5]).map(seat).join('')+
   '</div><p><span>食堂 '+t.label+'</span>'+(mine>=0&&panel!=='invite'?'<small>点空位换座</small>':'')+'<em>'+ids.filter(Boolean).length+' / 6</em></p><div>'+
   (mine>=3?[5,4,3]:[0,1,2]).map(seat).join('')+'</div></section>'
 }
 function notes(t){
  const stories=Array.from(s.stories.values()).filter(a=>!s.blocked(a.owner)&&dinnerSeat(a.pose)?.table===t.id)
   .sort((a,b)=>b.at-a.at)
  if(!stories.length)return ''
  const links=stories.map(a=>btn('Read',icon('book')+'<span><b>'+esc(a.title)+'</b><small>'+
   (a.visibility==='private'?'仅自己':esc(a.name))+'　·　'+new Date(a.at).toLocaleDateString('zh-CN')+'</small></span>'+icon('forward'),a.id))
  return '<div class="mn-notes"><h3 class="mn-label">这张桌上的故事　'+stories.length+'</h3><div class="mn-parties">'+links.slice(0,3).join('')+'</div>'+
   (links.length>3?'<details><summary>还有 '+(links.length-3)+' 篇</summary><div class="mn-parties">'+links.slice(3).join('')+'</div></details>':'')+'</div>'
 }
 function storyPanel(d){
  const m=mine()
  if(!sitting()||!isLunch(m?.dish))return ''
  const withPlate=d?.moment?.dish===m.dish&&d?.moment?.tableSeat===m.seat
  return '<label class="mn-keepsake">'+mini(m.dish)+'<span><b>在故事里摆上这份'+recipeNames(m.dish)[0]+'</b>'+
   '<small>只保存自己的菜品搭配，读者可以点同款。</small></span>'+
   '<input type="checkbox" id="includeMeal" value="'+m.dish+'" data-seat="'+m.seat+'"'+(withPlate?' checked':'')+'></label>'
 }
 function notePanel(a){
  const seat=dinnerSeat(a?.pose)
  if(!seat)return ''
  const dish=a.pose.moment.dish
  return '<div class="mn-after">'+(isLunch(dish)?mini(dish)+'<p>'+recipeNames(dish).join('　·　')+'</p>':'')+
   '<div>'+btn('Visit',icon('pin')+'去 '+byTable.get(seat.table).num+' 桌',seat.table,'soft')+
   (isLunch(dish)?btn('Again',icon('bowl')+'打份同款',a.id,'major'):'')+'</div></div>'
 }
 function previewSpace(form){
  const seat=sitting()&&mine().seat
  if(!seat)return {}
  const opt=form.querySelector('#includeMeal')
  if(opt?.checked&&opt.dataset.seat===seat&&mine().dish===+opt.value)return {tableSeat:seat,dish:+opt.value}
  return {tableSeat:seat}
 }
 function fromStory(p){
  const seat=dinnerSeat(p)
  return seat?byTable.get(seat.table).point:null
 }
 function reading(p){
  const prev=atDinner
  remembered?.();remembered=null
  atDinner=dinnerSeat(p)
  if(atDinner)remembered=readingTray(gl,atDinner,p.moment.dish)
  if(prev||atDinner)fit()
 }
 function companies(exclude=''){
  const groups=[]
  for(const [id,m] of s.meals){
   const table=tableFor(m.seat)
   if(!table||table.id===exclude||groups.includes(table)||s.blocked(id)||id===s.id)continue
   groups.push(table)
  }
  if(!groups.length)return ''
  return '<h3 class="mn-label">已经入座的同学</h3><div class="mn-parties">'+groups.map(t=>{
   const ids=tableNow(t).filter(Boolean)
   return btn('Visit',icon('people')+'<span><b>'+esc(ids.slice(0,3).map(name).join('、'))+
    (ids.length>3?' 等人':'')+'</b><small>'+t.label+'　'+ids.length+' / 6</small></span>'+icon('forward'),t.id)
  }).join('')+'</div>'
 }
 function pick(){
  const list=recipe(code),names=recipeNames(code)
  const first=at
  const saved=shelf()
  const meta=(pose().u?'二楼':'一楼')+'　 /　'+kitchen(first)
  return '<div class="mn-counter"><div class="mn-order">'+title(meta,names[0])+
   mini(code)+'<p>'+names.slice(1).join('　+　')+'</p><div class="mn-random">'+
   btn('Tray',steelTray(code)?'换浅色盘':'换钢盘')+btn('Random',icon('reverse')+'换个搭配')+(isLunch(saved)?btn('Saved','上次那份'):'')+'</div></div>'+
   '<div class="mn-supply">'+courses.map((line,i)=>'<div class="mn-row"><h4>'+badges[i]+'</h4>'+
    '<div>'+line.map((item,j)=>btn('Select',item,i+'-'+j,'','aria-pressed="'+(list[i]===j)+'"')).join('')+'</div></div>').join('')+
    tip('按回忆搭配的菜单，每一份都免费。')+'</div></div>'+
   '<div class="mn-submit">'+btn('Take','端走，自己逛','walk','minor')+
   btn('Take',byTable.has(goal)?'打好饭 · 回 '+byTable.get(goal).num+' 桌':'打好饭 · 帮我找座','auto','major')+'</div>'+
   (mine()?.dish>=0?tip('重新打饭会更换手里的餐盘。'):'')+companies()
 }
 function walk(){
  const m=mine()
  if(!m||m.dish<0)return noLunch()
  const to=byTable.get(goal),ready=!!(to&&selectionAt(to))
  return '<div class="mn-mini">'+mini(m.dish,m.bites)+'<div>'+
   title('手里的餐盘',recipeNames(m.dish)[0])+tip(recipeNames(m.dish).slice(1).join(' · '))+'</div></div>'+
   btn('Auto',ready?'回 '+to.label:'附近找个空位','','major')+companies()+
   '<div class="mn-line">'+btn('ToCounter','换份饭菜')+btn('Drop','去回收餐盘')+'</div>'+
   btn('Clear','先收起餐盘','','mn-link')
 }
 function noLunch(){
  return title('食堂','一起吃饭吧')+btn('ToCounter','去窗口打饭','','major')+companies()
 }
 function drop(){
  return title('08 号　/　餐具回收','把餐盘放在这里。')+
   (mine()?.dish>=0?btn('Return','放回餐盘','','major'):tip('手里没有餐盘'))+
   btn('ToCounter','去打饭','','minor')
 }

 function serve(){
  const t=idFor()
  if(!t)return noLunch()
  const m=mine()
  const f=selectionAt(t),taken=tableNow(t).filter(Boolean)
  const seated=sitting()===t
  const friends=taken.filter(id=>s.id!==id&&s.meals.get(id)?.dish>=0)
  const active=m&&m.dish>=0
  const line=active?recipeNames(m.dish):null
  const tableHeader=seated?(round&&round.answer==null?round.host===s.id?'等同桌来猜。':'同桌出了一道题':'来，坐会儿。'):
    !f?'这桌坐满了':taken.length?'来拼一桌吧。':'喜欢坐哪个位置？'
  const controls=btn('Invite',icon('share')+'发桌号','', 'mn-invite')
  let content='<div class="mn-table-head">'+title(t.label,tableHeader)+controls+'</div>'
  if(!seated){
   content+=seating(t)
   content+=f?btn('Sit',taken.length?'坐到同学身边':'就坐这里',f.index,'major'):btn('Auto','找下一张空桌','','major')
   content+=btn('ToCounter',active?'去窗口换菜':'先打饭，再回这张桌子','','minor')+
    tip('公开餐桌 · 一张桌最多坐六人。起身或离线后，座位会空出来。')
   return content+notes(t)+companies(t.id)
  }
  if(round&&round.table===t.id)content+=talkCard()
  if(active){
   content+='<div class="mn-plate"><section>'+mini(m.dish,m.bites)+'<div class="mn-eat">'+
    line.map((v,i)=>btn('Eat',(m.bites&(1<<i)?'✓ ':'')+v,i,'','title="'+(i===2?'喝一口':'尝一口')+'"'+(m.bites&(1<<i)?' disabled':''))).join('')+
     '</div></section>'+tip(m.bites===7?'吃完了 · 带着餐盘去回收口吧。':'点菜名尝一口，也可以关掉菜单低头看看。')+'</div>'
  }
  if(!active||m.bites===7){
   if(friends.length)content+='<div class="mn-same">'+friends.map(id=>btn('Same',icon('bowl')+'跟 '+esc(name(id))+' 来份同款'+span(recipeNames(s.meals.get(id).dish)[0]),id)).join('')+'</div>'
   if(!active)content+=btn('ToCounter','去窗口打饭，再回来坐','','minor')
  }
  if(!round)content+=btn('Quiz',icon('people')+'猜你会选'+span('出题给同桌猜')+icon('forward'),'','mn-play')
  content+=seating(t)
  content+='<div class="mn-line">'+btn('Talk',icon('chat')+'附近聊天')+btn('Story',icon('story')+'写下这顿饭')+'</div>'
  content+=notes(t)
  if(active)content+=btn('Print',icon('ticket')+'保存这桌的饭票','','minor')
  content+='<div class="mn-line">'+btn('Rise','起身走走')+(active?btn('Drop','去回收餐盘'):'')+'</div>'
  return content
 }
 function options(row,type,mine=-1,disabled=false,open=-1){
  return '<div class="mn-options">'+row.slice(1).map((v,i)=>btn(type,'<i>'+('ABC'[i])+'</i><b>'+esc(v)+'</b>'+
   (i===open?'✓':''),i,i===open?'win':'','aria-pressed="'+(i===mine)+'" '+(disabled?'disabled':''))).join('')+'</div>'
 }
 function ask(){
  return title('猜你会选　/　同桌来猜','选好后，让同学猜你的答案。')+
   '<section class="mn-quiz"><div>'+chip('题 '+idx(choice))+btn('Refresh',icon('reverse')+'换一道')+'</div>'+
   '<h3>'+esc(question()[0])+'</h3>'+options(question(),'Ask')+'</section>'+
   tip('点一个选项就能出题。同桌都猜完会自动揭晓，只有你们这桌能看见。等候四分钟后自动结束。')+
   btn('Back','回到餐桌','','minor')
 }

 function talkCard(){
  const r=round,host=r.host===s.id,row=questions[r.q],done=r.answer!=null
  const voted=r.mine!==-1
  const me=host?'我':esc(name(r.host))
  let label=done?'答案揭晓':host?'我出的题':voted?'我猜好了':'猜猜 '+me+' 会怎么选'
  let html='<section class="mn-quiz"><div>'+chip(label)+span((done?'猜对 ':'已猜 ')+(done?r.guesses.filter(([,v])=>v===r.answer).length:r.ids.length)+' 人')+'</div>'+
    '<h3>'+esc(row[0])+'</h3>'
  if(done){
   html+='<b class="mn-solution">'+me+' 选了「'+row[r.answer+1]+'」</b><div class="mn-guesses">'+
    r.guesses.map(([id,v])=>'<span class="'+(v===r.answer?'win':'')+'">'+esc(name(id))+' · '+esc(row[v+1])+(v===r.answer?'　✓':'')+'</span>').join('')+'</div>'
  }else{
   html+=options(row,'Guess',r.mine,voted)
   if(!host&&voted)html+=tip('已投一票，等同学一起揭晓。')
  }
  if(host&&!done)html+='<div class="mn-line">'+btn('Cancel','收回题目')+(r.ids.length?btn('Reveal','现在揭晓'):btn('Invite','喊同学来猜'))+'</div>'
  else if(done)html+=btn('Quiz','再出一题','','minor')
  return html+'</section>'
 }
 function invite(){
  const t=idFor()
  if(!t)return noLunch()
  return title('约在食堂　/　'+t.label,'这边，一起来吃饭。')+
   seating(t)+tip('链接带同学到桌旁，自行选空座。桌子是公开的，不会锁位。')+
   '<input class="mn-copy" aria-label="同学邀请链接" id="dinnerURL" value="'+esc(atLink(t))+'" readonly>'+
   '<div class="mn-line">'+btn('Copy',icon('share')+'复制桌号链接','','major')+btn('Card',icon('ticket')+'邀同学 / 发卡')+'</div>'+
   btn('Back','回到餐桌','','mn-link')
 }
 function html(){
  const fn={pick,table:serve,ask,invite,walk,return:drop}[panel]||noLunch
  return '<div class="mn-body '+panel+'">'+fn()+'</div>'
 }
 function mount(){
  const modal=document.getElementById('liveModal')
  modal.dataset.dining=panel
  paintCanvases()
 }
 function paintCanvases(){
  for(const canvas of document.querySelectorAll('#liveModal canvas[data-tray]')){
   const sketch=lunchPicture(+canvas.dataset.tray,+canvas.dataset.picked)
   canvas.width=sketch.width;canvas.height=sketch.height
   canvas.getContext('2d').drawImage(sketch,0,0)
  }
 }

 function offerSeat(t,i){
  if(!t)return
  const chair=i==null?selectionAt(t):t.seats[i]
  if(!chair||tableNow(t)[chair.index]){ui.notice('这把椅子已经有人了');refresh();return}
  if(!atTable(pose(),t)&&!ui.goTo(t.point))return
  current=goal=t.id
  if(!motion.dining(chair.id))return
  pending={t,chair}
 }
 function auto(){
  const p=pose()
  let t=byTable.get(goal)
  if(!t||!selectionAt(t)){
   const cost=t=>Math.hypot(t.x-p.x,t.y-p.y)
   const near=tables.filter(t=>t.u===p.u).sort((a,b)=>cost(a)-cost(b))
   t=near.find(t=>!tableNow(t).some(Boolean))||near.find(selectionAt)
  }
  if(!t)return ui.notice('这层餐桌都坐满了')
  offerSeat(t)
 }
 async function copy(){
  const target=document.getElementById('dinnerURL')
  if(!target)return
  try{
   await navigator.clipboard.writeText(target.value)
   ui.notice('已复制桌号链接，发给同学就能到桌边。')
  }catch{
   target.focus();target.select()
   let ok=false
   try{ok=document.execCommand('copy')}catch{}
   ui.notice(ok?'桌号链接已复制':'链接已选中，请手动复制。')
  }
 }
 function select(v){
  const [slot,k]=v.split('-').map(Number)
  const spec=recipe(code)
  spec[slot]=k;code=setTray(order(...spec),steelTray(code))
  refresh()
  document.querySelector('#liveModal [data-do="mealSelect"][data-arg="'+v+'"]')?.focus({preventScroll:true})
 }
 function take(mode){
  if(pause||!s.ready)return
  const bay=counterAt(pose())
  if(bay<0||bay>6)return ui.notice('请到打饭窗口再试一次。')
  pause=true;seatAgain=mode
  motion.sendLocation(true)
  if(!send('take',{dish:code})){pause=false;seatAgain=null}
 }
 function nextQ(){
  const before=choice
  do choice=Math.floor(Math.random()*questions.length)
  while(choice===before||choice===asked)
 }
 function action(k,v){
  if(k==='dinner'){open();return true}
  if(!k?.startsWith('meal'))return false
  const t=idFor()
  switch(k.slice(4)){
   case 'Quick':open();break
   case 'ToCounter':walkIn(4,placed()?pose().u:0,true);break
   case 'Visit':visit(byTable.get(v));break
   case 'Back':show('table');break
   case 'Sit':offerSeat(t,+v);break
   case 'Rise':ui.close();motion.stand();goal='';break
   case 'Select':select(v);break
   case 'Saved':code=shelf();refresh();break
   case 'Tray':
    code=setTray(code,!steelTray(code));refresh()
    document.querySelector('#liveModal [data-do="mealTray"]')?.focus({preventScroll:true})
    break
   case 'Random':code=setTray((code+1+Math.floor(Math.random()*(lunchSize-1)))%lunchSize,steelTray(code));refresh();break
   case 'Take':take(v);break
   case 'Drop':
    if(approach(7,pose().u)){motion.sendLocation(true);send('return')}
    break
   case 'Return':motion.sendLocation(true);send('return');break
   case 'Clear':send('clear');ui.close();break
   case 'Auto':auto();break
   case 'Invite':show('invite');break
   case 'Card':if(t)card(atLink(t));break
   case 'Copy':copy();break
   case 'Eat':
    if(mine()&&!eating(mine(),performance.now())){
     send('bite',{dish:mine().dish,slot:+v});ui.close()
     api.faceKick(motion.seat?.yaw??pose().yaw,motion.third?-.286:-.665)
    }else ui.notice('刚尝了一口，慢慢吃。')
    break
   case 'Same':send('same',{id:v});break
   case 'Talk':ui.open('chat');break
   case 'Story':ui.open('compose','dinner');break
   case 'Read':{
    const a=s.stories.get(v)
    if(a&&!s.blocked(a.owner)&&dinnerSeat(a.pose)?.table===t?.id)ui.open('read',v)
    else ui.notice('这篇故事已不在这张餐桌上')
    break
   }
   case 'Again':{
    const note=s.stories.get(v)
    const seat=dinnerSeat(note?.pose)
    const dish=note?.pose?.moment?.dish
    if(!seat||s.blocked(note.owner))return true
    const dest=byTable.get(seat.table)
    if(!isLunch(dish))visit(dest)
    else{
     goal=dest.id
     const main=recipe(dish)[0]
     const i=main<6?main:main===6?0:6
     if(approach(i,dest.u)){at=i;code=dish;show('pick')}
    }
    break
   }
   case 'Quiz':nextQ();show('ask');break
   case 'Refresh':nextQ();refresh();break
   case 'Ask':asked=choice;send('ask',{q:choice,choice:+v});break
   case 'Guess':if(round)send('guess',{round:round.id,choice:+v});break
   case 'Reveal':if(round)send('reveal',{round:round.id});break
   case 'Cancel':if(round)send('cancel',{round:round.id});break
   case 'Print':
    if(mine()?.dish>=0&&t)print(t,mine())
    break
  }
  return true
 }

 function print(t,meal){
  // This ticket belongs to the local player. Omit names, answers and links.
  const time=new Date(),date=[time.getFullYear(),idx(time.getMonth()),idx(time.getDate()-1)].join('.')
  const names=recipeNames(meal.dish),count=tableNow(t).filter(Boolean).length
  const card=document.createElement('canvas')
  card.width=960;card.height=1416
  const c=card.getContext('2d')
  const ink='#193c34',accent='#b94926'
  c.fillStyle='#153d35';c.fillRect(0,0,960,1416)
  c.save();c.fillStyle='#fcf5df'
  c.beginPath();c.roundRect(61,64,838,1288,26);c.fill()
  c.globalAlpha=.08
  for(let i=0;i<62000;i++){c.fillStyle=i%2?ink:'#d9986d';c.fillRect(Math.random()*822+69,Math.random()*1260+78,1.47,1.47)}
  c.restore()
  function text(v,x,y,size,colour=ink,align='left',bold=700){
   c.textAlign=align;c.fillStyle=colour
   c.font=bold+' '+size+'px "Noto Serif CJK SC","Songti SC","Microsoft YaHei",sans-serif'
   c.fillText(v,x,y,714)
  }
  function cut(y){
   c.lineWidth=2;c.setLineDash([12,9]);c.strokeStyle='#9a9b85'
   c.beginPath();c.moveTo(100,y);c.lineTo(860,y);c.stroke()
   c.fillStyle='#153d35'
   for(const x of [61,899]){c.beginPath();c.arc(x,y,19,0,2*Math.PI);c.fill()}
  }
  text('重 返 善 高',120,146,35)
  text('食堂 · '+t.label,835,146,31,ink,'right')
  text(count>=2?'这桌又坐到一起了。':'还是记忆里那一份。',120,258,56)
  text('NO. '+t.id+'     /     '+date,120,313,27,accent)
  const pic=lunchPicture(meal.dish,0,1056)
  c.shadowColor='rgba(31,28,10,.26)';c.shadowBlur=31;c.shadowOffsetY=17
  c.drawImage(pic,118,312,724,482);c.shadowColor='transparent'
  cut(826)
  for(let i=0;i<names.length;i++){
   text(badges[i],123,914+70*i,28,'#776c51')
   text(names[i],305,914+70*i,41)
   text('× 1',824,914+70*i,29,ink,'right')
  }
  text('同桌人数',123,1140,29,'#776c51')
  text(count+' 人',825,1140,39,accent,'right')
  cut(1199)
  text('放学别走，明天还约在这儿。',480,1279,35,accent,'center')
  const a=document.createElement('a')
  a.download='重返善高_食堂_'+t.id+'_'+date+'.png'
  a.href=card.toDataURL('image/png');a.click()
 }

 function event(m){
  if(['offline','ended','welcome'].includes(m.t)){
   round=null;pending=seatAgain=null;pause=false;tasteUntil=0
   if(m.t!=='welcome')s.meals.clear()
   if(currentPanel())ui.close()
   fit()
   if(m.t==='welcome'&&m.reconnect&&mine()?.dish>=0)ui.notice('重新连上了，餐盘还在，选个座位吧。')
  }
  if(m.t==='error'&&m.request==='lunch'){
   if(pending){current=pending.t.id;pending=null;if(placed())show('table')}
   pause=false;seatAgain=null
   ui.notice(m.message)
   return true
  }
  if(m.t==='leave'){
   fit()
   if(currentPanel()&&panel!=='pick')refresh()
  }
  if(m.t==='tableTalk'){
   const previous=round
   round=m.round
   if(round?.table!==sitting()?.id)round=null
   if(currentPanel()&&panel==='ask'&&round?.id!==previous?.id)show('table')
   else if(currentPanel()&&panel!=='invite')refresh()
   if(round&&previous?.id!==round.id&&s.id!==round.host){
    ui.notice('同桌出了道题，来猜猜 '+name(round.host)+' 会怎么选。')
   }
   if(!currentPanel()&&round?.answer!=null&&previous?.answer==null)ui.notice('答案揭晓了，打开餐桌看看。')
   api.invalidate()
   return true
  }
  if(['story','delete','account'].includes(m.t)&&currentPanel()&&panel==='table')refresh()
  if(m.t!=='lunch')return false
  if(['rise','seat','sync'].includes(m.op))fit()
  if(m.id===s.id){
   if(m.op==='take'){
    const arrive=seatAgain==='auto'
    seatAgain=null;pause=false
    if(!arrive)motion.fx('counter')
    store.set('lastDinner',m.dish)
    ui.close()
    if(arrive)auto()
    else ui.notice('餐盘端好了，走到喜欢的桌边坐下。')
   }
   if(m.op==='seat'){
    pending=null;if(!m.changed)round=null
    if(motion.seat?.id===m.seat){
     if(m.dish>=0)motion.fx('tray')
     const hint=customer()?'打开餐桌一起吃':'按 Q 打开餐桌，移动起身'
     ui.notice(motion.seat.label+' · '+hint)
     current=goal=motion.seat.table
    }
   }
   if(m.op==='rise'){
    round=null
    if(currentPanel()&&['table','ask','invite'].includes(panel))ui.close()
   }
   if(m.op==='bite'){
    motion.fx(m.slot===2?'cup':'chopsticks')
    tasteUntil=performance.now()+1640
    if(m.bites===7)ui.notice('吃完啦，打开餐桌保存饭票。')
   }
   if(m.op==='return'){motion.fx('return');goal='';ui.close();ui.notice('餐盘已回收，去操场走走吧。')}
   if(m.op==='clear'&&!m.seat&&!placed())goal=''
   if(m.op==='same'){motion.fx('tray');ui.close();ui.notice('同款已上桌，低头看看。')}
  }else if(m.op==='seat'&&sitting()&&tableFor(m.seat)===sitting()){
   if(!m.changed)ui.notice(name(m.id)+' 坐到了同一桌。')
  }
  if(currentPanel()&&panel!=='pick')refresh()
  return true
 }
 function key(e){
  if(!tasteBar||tasteBar.hidden||!sitting()||!s.ready||e.isComposing||e.shiftKey)return false
  const m=/^(?:Digit|Numpad)([1-3])$/.exec(e.code)
  if(!m)return false
  e.preventDefault();e.stopImmediatePropagation()
  if(!e.repeat)tasteBar.querySelector('[data-do="mealEat"][data-arg="'+(+m[1]-1)+'"]:enabled')?.click()
  return true
 }
 function showTaste(seated,now){
  const m=seated?mine():null
  const show=m?.dish>=0&&!api.reading()&&!ui.on()
  if(tasteBar.hidden===show)tasteBar.hidden=!show
  if(!show)return
  const busy=!!eating(m,now)
  const id=m.dish+':'+m.bites+':'+busy
  if(id===tasteShown)return
  tasteShown=id
  tasteBar.innerHTML=m.bites===7&&!busy?
   btn('Print',icon('bowl')+'存饭票')+btn('Drop','还餐盘')+btn('Rise','起身'):
   recipeNames(m.dish).map((label,k)=>{
    const done=(m.bites&(1<<k))!==0
    return btn('Eat','<kbd>'+(k+1)+'</kbd><span>'+label+'</span>',k,done?'done':'',
      'aria-label="'+(done?'吃完了':k===2?'喝一口':'尝一口')+' · '+label+'"'+(busy||done?' disabled':''))
   }).join('')
 }
 function tick(off){
  if(!quick)return false
  const now=performance.now(),visible=!off&&s.ready&&!ui.hunt?.inGame&&!api.photographing()&&placed()
  if(quick.hidden===visible)quick.hidden=!visible
  const seated=visible&&motion.seat?.kind==='dining'
  if(quick.classList.contains('mn-seated')!==seated)quick.classList.toggle('mn-seated',seated)
  showTaste(seated,now)
  const front=visible&&!motion.third&&(seated||mine()?.dish>=0)
  if(quick.classList.contains('mn-front')!==!!front)quick.classList.toggle('mn-front',!!front)
  if(visible&&now>until){
   until=now+280
   const text=sitting()?'餐桌':mine()?.dish>=0?'找座':'打饭'
   if(quick.lastElementChild.textContent!==text)quick.lastElementChild.textContent=text
  }
  return visible&&now<tasteUntil
 }
 function back(){
  if(!currentPanel())return false
  if(['ask','invite'].includes(panel))show('table')
  else ui.close()
  return true
 }
 return {setup,linked,arrive,open,visit,reading,paintCanvases,storyPanel,notePanel,previewSpace,fromStory,interact,nearby,action,event,html,mount,tick,back,key,
  get table(){return sitting()},get round(){return round},get goal(){return goal}}
}
