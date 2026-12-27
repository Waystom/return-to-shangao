import {parseRoute,routeHash} from '../../shared/itinerary.mjs'
import {points} from '../../shared/find-spots.mjs'
import {chart,jerseys,inks} from '../../shared/find.mjs'
import {periods} from '../../shared/moment.mjs'
import {prompts} from './photo-note.mjs'
import {invitationCard,invitationCode} from './postcard.mjs'
import {companions} from './companions.mjs'
import {esc,icon} from './icons.mjs'
import {deliverPicture,dismissPicture} from './keep.mjs'
import {routeTicket} from './route-ticket.mjs'

const $=id=>document.getElementById(id)
const button=(id,text,cls='',attrs='')=>'<button type="button" class="'+cls+'" data-route="'+id+'" '+attrs+'>'+text+'</button>'
const two=x=>String(x).padStart(2,'0')
const count=m=>m.toString(2).split('1').length-1
const randomCode=()=>'trip'+Array.from(crypto.getRandomValues(new Uint8Array(8)),x=>x.toString(16).padStart(2,'0')).join('')
const closeX=button('close',icon('x'),'routeX','aria-label="离开路线"')
const updateHash=hash=>history.replaceState(null,'',location.pathname+location.search+hash)
const current=(el,j)=>el.querySelector('[data-at="'+j+'"]')

// Drawing the ordered viewing locations is not pedestrian routing. Keep true
// camera dots and offset overlapping labels, including adjacent classrooms.
export function stationMap(stops){
 const labels=[],dots=stops.map(n=>[points[n][0]-chart.left,chart.top-points[n][1]])
 for(const [x,y] of dots){
  scan:for(let r=0;r<=150;r+=7){
   for(let t=0;t<16;t++){
    const X=x+Math.cos(t*Math.PI/8)*r,Y=y+Math.sin(t*Math.PI/8)*r
    if(X<16||X>chart.width-16||Y<16||Y>chart.height-16)continue
    if(labels.every(([a,b])=>Math.hypot(X-a,Y-b)>31)){
     labels.push([X,Y]);break scan
    }
   }
  }
 }
 const poly=dots.map(xy=>xy.join(',')).join(' ')
 return '<div class="routeMap"><img alt="嘉善高级中学北校区平面图" src="assets/campus.jpg">'+
  '<svg viewBox="0 0 348 460" aria-hidden="true"><polyline stroke="#184b43" fill="none" stroke-width="6" points="'+poly+'"/>'+
  '<polyline stroke="#fff0b7" fill="none" stroke-dasharray="6 4" stroke-width="3" points="'+poly+'"/>'+
  dots.map(([x,y],i)=>'<line x1="'+x+'" y1="'+y+'" x2="'+labels[i][0]+'" y2="'+labels[i][1]+'" stroke="#0d382f" stroke-width="3"/><circle fill="white" stroke="#013327" cx="'+x+'" cy="'+y+'" r="3"/>').join('')+'</svg>'+
  labels.map(([x,y],i)=>button('point',i+1,'','aria-label="查看第 '+(i+1)+' 站" data-at="'+i+'" style="left:'+x*100/348+'%;top:'+y*100/460+'%"')).join('')+'</div>'
}
export function campusRoute(api,activity,plan,visit,lens){
 const album=new Map(api.album.map(([name,src,n,,,day])=>[n,{n,src,day,name:name.replaceAll('＊',''),estimate:name.includes('＊')}]))
 let box,stops=[],code='',at=0,marks=0,paired=0,page='',link,hideCard,quick,remote,request=0
 const shots=new Map()
 const photo=n=>shots.has(n)?{...album.get(n),...shots.get(n)}:album.get(n)
 function drop(n){
  if(!shots.has(n))return
  URL.revokeObjectURL(shots.get(n).src);shots.delete(n)
 }
 const open=()=>!!box?.open
 const url=(group=code)=>location.origin+location.pathname+routeHash(stops,group)
 const find=s=>box?.querySelector(s)
 const state=()=>link?.state||remote
 const tally=()=>count(marks)+' / '+stops.length
 const done=()=>marks===(1<<stops.length)-1
 const feedback=s=>{const node=find('.routeStatus');if(node)node.textContent=s}
 const back=()=>({hash:routeHash(stops,code),route:true,leave:()=>close(false)})
 function clean(){
  request++;hideCard?.();hideCard=null
  dismissPicture()
 }
 function disconnect(){
  link?.close();link=null;remote=null
 }
 function close(clear=true){
  if(!box)return
  clean();disconnect();lens.close()
  for(const n of shots.keys())drop(n)
  if(box.open)box.close()
  box.remove();box=null
  $('routeDock')?.remove();quick=null
  if(clear&&parseRoute(location.hash))updateHash('')
  if(api.opened()&&!api.busy())$('render').focus({preventScroll:true})
 }
 function quickLabel(){
  if(quick){
   quick.innerHTML=icon('ticket')+' 路线 '+(at+1)+'/'+stops.length
   $('routeLens').classList.toggle('hasShot',shots.has(stops[at]))
  }
 }
 function enter(){
  const spot=album.get(stops[at])
  const go=visit()
  if(typeof go==='string'){feedback(go);return}
  if(!quick){
   quick=buttonElement()
   const dock=document.createElement('div'),camera=document.createElement('button')
   dock.id='routeDock';camera.id='routeLens';camera.title='本站随拍'
   camera.setAttribute('aria-label','本站随拍')
   camera.innerHTML=icon('camera')+'<span>随拍</span>'
   camera.onclick=()=>{
    if(!box||box.open||lens.open()||!api.opened()||api.busy())return
    const n=stops[at]
    lens.show(album.get(n),shot=>{
     drop(n);shots.set(n,shot);quickLabel()
     quick.click()
     feedback('随拍只在你的路线里。离开前记得存图。')
    })
   }
   dock.append(quick,camera)
   $('bbQuick').prepend(dock)
  }
  quickLabel()
  box.close()
  go(spot,state()?.status==='online'?state().me:0)
 }
 function buttonElement(){
  const b=document.createElement('button')
  b.id='routeQuick';b.type='button'
  b.onclick=()=>{
   if(!box||box.open)return
   api.stop();updateHash(routeHash(stops,code))
   box.showModal();show()
  }
  return b
 }
 function people(){
  const bar=find('.routeCompany')
  if(!bar)return
  const s=state()
  if(!code){
   bar.innerHTML='<span>自己逛，或约同学一起来</span>'+button('ask',icon('people')+' 邀请同行','tripGo')
  }else if(!s||s.status==='error'){
   bar.innerHTML='<span>'+esc(s?.error||'加入后共享颜色、所选站点和盖章进度')+'</span>'+button('join',s?'重试':'加入同行','tripGo')
  }else if(s.status==='wait'){
   bar.innerHTML='<span>连接中，随时可以继续看。</span>'+button('leave','取消同行')
  }else{
   const all=s.people.length>1&&s.people.every(p=>count(p.marks)===stops.length)
   const order=[...s.people].sort((a,b)=>Number(b.i===s.me)-Number(a.i===s.me)||a.i-b.i)
   const people=order.map(({i,at:j,marks:m})=>{
    const me=i===s.me
    const label=(me?'我 · ':'')+jerseys[i]+'　第'+(j+1)+'站'
    return button('peer','<b>'+label+'</b><span>印章 '+count(m)+'/'+stops.length+'</span>','tripPeer',
     'data-at="'+j+'" data-i="'+i+'" style="--team:'+inks[i]+'" aria-label="'+label+'，'+(me?'这是你':'同看这一站')+'" '+(me?'disabled':''))
   }).join('')
   const prev=bar.querySelector('.tripRow')?.scrollLeft||0
   bar.innerHTML='<div class="tripInfo"><b>'+order.length+' 人同行</b><span>'+(all?'大家都集齐啦！':order.length===1?'发邀请等同学':'点颜色同看一站')+'</span>'+button('leave','退出同行')+'</div><div class="tripRow">'+people+'</div>'
   bar.querySelector('.tripRow').scrollLeft=prev
  }
 }
 function changed(s){
  if(!box)return
  remote=s
  const own=s.people.find(p=>p.i===s.me)
  if(own&&(marks!==(marks|own.marks)||paired!==(paired|s.paired))){
   const minted=(s.paired&~paired)&(1<<at)
   marks|=own.marks;paired|=s.paired
   if(page==='stops')refresh(!!minted)
  }
  people()
  const n=find('.routeShareStatus')
  if(n&&code)n.textContent=s.status==='online'?s.people.length+' 人同行中':s.status==='wait'?'正在连接同行组…':s.error
 }
 function join(create){
  disconnect()
  if(create){code=randomCode();updateHash(routeHash(stops,code))}
  link=companions(code,stops,()=>({at,marks}),changed)
  if(create)share()
  else show()
 }
 function select(n,stamp=false){
  if(!Number.isInteger(n)||n<0||n>=stops.length)return
  if(stamp){
   if(marks&1<<n)return
   marks|=1<<n
  }else if(n===at&&page==='stops')return
  at=n;quickLabel()
  link?.send(stamp?'stamp':'page',n)
  if(page!=='stops')return show()
  refresh(stamp)
 }
 function refresh(pressed=false){
  const place=photo(stops[at]),marked=!!(marks&1<<at)
  box.dataset.station=at
  const joint=!!(paired&1<<at)
  const img=find('.routeScene img')
  if(img.getAttribute('src')!==place.src){
   img.alt=place.name;img.src=place.src
  }
  find('.routeScene').classList.toggle('taken',!!place.mode)
  find('.routePhotos').hidden=!place.mode
  find('.routeScene small').textContent='第 '+two(at+1)+' 站　/　'+periods[place.day+1]+(place.mode?' · 我的随拍':place.estimate?' · 估建':' · 模型取景')
  find('#routeLocation').textContent=place.name
  find('.routeMemory').textContent=prompts[place.n]||'再回到这里，你会想起哪一天？'
  find('.routeSign').classList.toggle('together',joint)
  find('.routeSign').innerHTML=marked?'<span class="'+(pressed?'fresh':'')+'">善 高<b>'+two(at+1)+'</b>'+(joint?'同 行':'打 卡')+'</span>':''
  find('.routeCount').textContent=done()?'集齐 '+stops.length+' 枚':'已盖 '+tally()
  for(let j=0;j<stops.length;j++){
   const item=current(find('.routeStops'),j)
   item.setAttribute('aria-current',String(j===at))
   item.classList.toggle('signed',!!(marks&1<<j))
   item.querySelector('em').textContent=(paired&1<<j)?'同行':(marks&1<<j)?'✓':''
   item.classList.toggle('joined',!!(paired&1<<j))
   if(j===at){
    const group=item.parentElement
    if(item.offsetTop<group.scrollTop||item.offsetTop+item.offsetHeight>group.scrollTop+group.clientHeight)group.scrollTop=item.offsetTop-(group.clientHeight-item.offsetHeight)/2
    if(item.offsetLeft<group.scrollLeft||item.offsetLeft+item.offsetWidth>group.scrollLeft+group.clientWidth)group.scrollLeft=item.offsetLeft-(group.clientWidth-item.offsetWidth)/2
   }
  }
  const command=find('.routeNext')
  const end=done()
  command.dataset.route=end?'ticket':marked?'next':'stamp'
  command.innerHTML=end?icon('ticket')+' 留张纪念票':marked?'去下一站 '+icon('forward'):'盖个章'
  feedback(end?(shots.size?'纪念票含 '+shots.size+' 张随拍。扫码只会打开原路线。':paired?'集齐了，其中 '+count(paired)+' 站有同行章。':'这一程走完了。纪念票只带风景和路线。'):
   joint?'这一站，你和同学一起盖了同行章。':code&&marked?'等同学在这一站也盖章，就能拿到同行章。':marked?'这一站盖过章了，下一个地方见。':'')
 }
 function show(){
  clean();page=box.dataset.pane='stops'
  const items=stops.map((n,j)=>button('point','<span>'+two(j+1)+'</span><b>'+esc(album.get(n).name)+'</b><em></em>','','data-at="'+j+'"')).join('')
  box.innerHTML='<header><h2>'+icon('ticket')+' 回校路线</h2>'+button('map',icon('pin')+' 地图')+button('share',icon('share')+' 分享','shareTrip')+closeX+'</header>'+
   '<div class="routeBody"><section><div class="routeScene"><img alt=""><div class="routePhotos" hidden>'+button('getpic','存原图')+button('resetpic','移除随拍')+'</div><div class="routeSign"></div><div class="routePlace"><small></small><h3 id="routeLocation" aria-live="polite"></h3></div></div>'+
   '<p class="routeMemory"></p></section><aside><div class="routeMeta"><span class="routeCount" aria-live="polite"></span>'+button('plan','重新选站')+'</div>'+
   '<div class="routeStops">'+items+'</div><div class="routeCompany"></div></aside></div>'+
   '<footer><p class="routeStatus" aria-live="polite"></p><div class="routeActions">'+button('write',icon('edit')+' 写手记')+button('enter',icon('portal')+' 去现场')+button('stamp','盖个章','routeNext')+'</div></footer>'
  people();refresh()
 }
 function panel(mode,title,body){
  clean();page=box.dataset.pane=mode
  box.innerHTML='<header>'+button('back',icon('back')+' 返回')+'<h2>'+title+'</h2>'+closeX+'</header>'+body
  find('[data-route=back]').focus({preventScroll:true})
 }
 function map(){
  panel('map','沿途站点','<div class="routeMapShell">'+stationMap(stops)+'</div><p class="routeCaption">点编号回到这一站。连线表示选站顺序。</p>')
  current(box,at).setAttribute('aria-current','true')
 }
 function ask(){
  panel('ask','邀请同行','<div class="routeAsk"><span>'+icon('people')+'</span><h3>约同学走同一条路。</h3>'+
   '<p>最多 8 人。加入后，同行的人能看到你的代表色、选中的站点和已盖的章。手记和实际走动的位置不会发到同行组。</p>'+
   '<p>点同伴的颜色，和对方看同一站。两人都盖过章，这一站就会亮起「同行章」。</p>'+
   button('start','开始同行，生成邀请','shareTrip')+button('share','只分享路线')+'</div>')
 }
 function share(){
  panel('share',code?'同行邀请':'分享路线','<div class="routeShare"><div id="routeQR"></div><div><h3>'+stops.length+' 站，'+(code?'一起回来。':'再走一遍。')+'</h3>'+
   '<p class="routeNames">'+stops.map(n=>esc(album.get(n).name)).join(' → ')+'</p><p>'+(code?'请只转给想邀请的同学。打开后点「加入同行」，共享颜色、站点和印章。':'链接里只有站点和顺序。收到的人可以自己逛、写手记。')+'</p>'+
   '<b class="routeShareStatus"></b><input readonly id="routeURL" aria-label="复制路线地址" value="'+esc(url())+'">'+
   '<div class="routeActions">'+button('card',icon('qr')+' 邀请卡')+button('copy','复制链接','shareTrip')+'</div>'+
   (!code?button('ask','想实时集章？邀请同行','tripInline'):'')+'<p class="routeStatus" aria-live="polite"></p></div></div>')
  $('routeQR').append(invitationCode(url()))
  if(code&&state())changed(state())
 }
 async function copy(){
  const node=$('routeURL')
  try{
   await navigator.clipboard.writeText(node.value)
   if(node.isConnected)feedback(['localhost','127.0.0.1','[::1]'].includes(location.hostname)?'已复制本机地址。跨设备请用公网或局域网链接。':'链接已复制，不含手记和随拍。')
  }catch{
   if(!node.isConnected)return
   node.focus();node.select();feedback('请复制上方链接，里面没有手记和随拍。')
  }
 }
 async function act(el){
  const k=el.dataset.route
  if(k==='close')return exitRoute()
  if(k==='exit')return close()
  if(k==='getpic'){
   const place=photo(stops[at])
   if(place.blob)deliverPicture(place.blob,'重返善高_'+place.name.replaceAll(' ','')+'_'+place.mode+'.jpg',feedback,
    {title:place.name,preview:true,tip:'照片只在本机生成，分享前请先征得同学同意。'})
   return
  }
  if(k==='resetpic'){drop(stops[at]);quickLabel();refresh();return}
  if(k==='back')return show()
  if(k==='map')return map()
  if(k==='plan'){
   if(shots.size&&!confirm('重选路线后，这些随拍会被清除。照片保存好了吗？'))return
   return plan(stops,back())
  }
  if(k==='share')return share()
  if(k==='copy')return copy()
  if(k==='card'){hideCard=invitationCard(url());return}
  if(k==='ask')return ask()
  if(k==='start'||k==='join')return join(k==='start')
  if(k==='leave'){
   disconnect();code='';updateHash(routeHash(stops));show()
   feedback('已退出同行，可以继续自己逛。');return
  }
  if(k==='point'||k==='peer')return select(+el.dataset.at)
  if(k==='next'){
   for(let i=1;i<=stops.length;i++){
    const j=(at+i)%stops.length
    if(!(marks&1<<j))return select(j)
   }
  }
  if(k==='stamp')return select(at,true)
  if(k==='write')return activity('note','note='+stops[at],back())
  if(k==='enter')return enter()
  if(k==='ticket'&&done()){
   const token=++request
   el.disabled=true;feedback('正在整理沿途的风景…')
   try{await routeTicket(stops.map(photo),url(''),()=>request===token,feedback,paired)}
   catch{if(token===request)feedback('图片还没载入，可以稍后再试。')}
   finally{if(el.isConnected)el.disabled=false}
  }
 }
 function exitRoute(){
  if(!shots.size)return close()
  panel('exit','收好随拍了吗？','<div class="routeAsk"><p>这里有 '+shots.size+' 张现场随拍，只在当前路线保留。离开后无法恢复。'+(done()?'返回路线可以存一张纪念票。':'可以回到路线继续盖章。')+'</p>'+
   button('back','返回路线','shareTrip')+button('exit','清除随拍并离开')+'</div>')
 }
 function offer(){
  const route=parseRoute(location.hash)
  if(!route||route.stops.some(n=>!album.has(n)))return false
  close(false)
  stops=route.stops;code=route.code;at=0;marks=0;paired=0
  box=document.createElement('dialog');box.id='sgRoute';box.setAttribute('aria-label','回校路线')
  box.oncancel=e=>{e.preventDefault();if(page==='stops')exitRoute();else show()}
  box.onclick=e=>{
   const el=e.target.closest('[data-route]')
   if(el&&!el.disabled)act(el)
  }
  box.onkeydown=e=>{
   if(page!=='stops'||e.altKey||e.ctrlKey||e.metaKey||!['ArrowLeft','ArrowRight'].includes(e.key))return
   e.preventDefault();select((at+(e.key==='ArrowLeft'?-1:1)+stops.length)%stops.length)
  }
  document.body.append(box);box.showModal();show()
  find('[data-route=map]').focus({preventScroll:true})
  return true
 }
 return {offer,open,close}
}
