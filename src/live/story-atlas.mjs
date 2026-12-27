import {station,streetIndex,stopPose,roadRows,laneTitle} from './street-stories.mjs'
import {getAsset} from '../assets.mjs'
import {act,icon,esc} from './icons.mjs'
import {when,store,distance} from './session.mjs'
import {roomOf} from '../../shared/rooms.mjs'
import {roomLabel} from './seats.mjs'

// Same projection as the Blender ortho plate used by campus-map.mjs.
// Keep the 1.8 km route separate. A street pose can overlap the campus in XY.
const box={left:-238,top:330,w:348,h:460}
export function atlasPoint(p){
 if(p?.zone!=='campus')return null
 const x=p.x-box.left,y=box.top-p.y
 if(!(x>=0&&y>=0&&x<=box.w&&y<=box.h))return null
 return {x:Math.min(326,Math.max(22,x)),y:Math.min(438,Math.max(22,y))}
}
const gap=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y)
export function pinGroups(list){
 const groups=[],out=[]
 // Choose well-separated, actual story points. Adding a story can change the
 // visual group, but the active selection follows its story id rather than rank.
 for(const a of list){
  const pt=atlasPoint(a.pose)
  if(!pt){out.push(a);continue}
  const room=roomOf(a.pose)
  let g=null,nearest=46
  for(const candidate of groups){
   const d=gap(pt,candidate.pt)
   if(d<nearest){g=candidate;nearest=d}
   if(room&&candidate.wing===room[0]&&d<51){g=candidate;break}
  }
  if(g)g.list.push(a)
  else groups.push({pt,list:[a],wing:room[0]})
 }
 return {groups,out}
}
const position=pt=>'style="left:'+(100*pt.x/box.w).toFixed(3)+'%;top:'+(100*pt.y/box.h).toFixed(3)+'%"'
const marks=[
 // Labels sit over the building; the corresponding guide index has a safe arrival.
 ['校门',0,0,-94],['钟楼',1,1,-8],['图书馆',19,53,-41],['三号楼',5,-68,51],
 ['蒙子桥',22,-139,66],['球场',14,-76,136],['食堂',26,-71,185],['体艺馆',23,-173,194],
 ['操场',35,25,150],['宿舍',15,-67,260],['北球场',16,53,266],['校史馆',3,-68,-29],
 ['实验楼',2,-85,-71],['实践楼',8,-75,93],['二号楼',4,-85,11]
]
export function placeLabel(a){
 const room=roomOf(a.pose)
 return room?roomLabel(room):a.pose.place
}
const normalize=q=>q.toLowerCase().normalize('NFKC').replace(/([一二三123])号教学楼/g,'$1号楼').replace(/[一二三四五]/g,x=>'一二三四五'.indexOf(x)+1).replace(/[\s·＊、/号]/g,'')
const $=k=>document.getElementById(k)
const tip=t=>'<p class="fine">'+t+'</p>'
const perPage=32
let imageURL=null
function photo(){
 if(!imageURL)imageURL=getAsset('./assets/campus.jpg').then(r=>{if(!r.ok)throw Error();return r.blob()}).then(b=>URL.createObjectURL(b)).catch(()=>{imageURL=null;return ''})
 const el=$('memoryPlate')
 if(el)imageURL.then(url=>{if(!el.isConnected)return;if(url)el.src=url;else el.alt='底图载入失败，可按地点找故事'})
}
export function atlas(api,s,ui,motion,life){
 let tab='all',index=0,selected='',query='',map=false,floor='',outCount=0
 let road=false,lane=''
 const saves=()=>s.guest?'guest.stars':s.id+'.stars'
 let stars=new Set(),focusIds=null
 const load=()=>{
  const data=store.get(saves(),[])
  stars=new Set(Array.isArray(data)?data.filter(id=>s.stories.has(id)):[])
 }
 const reset=()=>{tab='all';index=0;selected='';query='';map=road=false;lane='';floor='';focusIds=null}
 const starTitle=id=>stars.has(id)?'已收藏':'收藏'
 const star=id=>{
  if(!s.stories.has(id))return
  if(stars.has(id))stars.delete(id)
  else stars.add(id)
  if(!store.set(saves(),[...stars]))ui.notice('仅本次进校有效，浏览器未允许本机存档')
  else ui.notice(stars.has(id)?'已放进本机收藏夹':'已从收藏夹移除')
  if($('starStory'))$('starStory').textContent=starTitle(id)
 }
 function list(here){
  const room=life.here(),q=normalize(query.trim())
  return [...s.stories.values()].filter(a=>{
   if(s.blocked(a.owner))return false
   const p=a.pose
   if(focusIds&&!focusIds.has(a.id))return false
   if(tab==='roomJournal'&&(!room||roomOf(p)!==room))return false
   if(tab==='nearby'&&(p.zone!==here.zone||Math.abs(p.z-here.z)>=2.8||distance(here,p)>=16))return false
   if(tab==='mine'&&a.owner!==s.id||tab==='myStars'&&!stars.has(a.id))return false
   if(floor!==''&&(p.zone!=='campus'||Math.round(p.u)!==+floor))return false
   if(q&&!normalize([a.title,a.name,p.place,placeLabel(a),station(p)?.[1]].join(' ')).includes(q))return false
   return true
  }).sort((a,b)=>tab==='nearby'?distance(a.pose,here)-distance(b.pose,here):b.at-a.at)
 }
 function pins(groups,here,group){
  const current=atlasPoint(here)
  const dots=groups.map(g=>{
   const herePin=current&&gap(current,g.pt)<23
   const active=g===group,label=esc(placeLabel(g.list[0]))+'附近 · '+g.list.length+' 篇'
   return act('pinStories',g.list.length,'atlasPin'+(herePin?' pinHere':''),g.list[0].id,position(g.pt)+' aria-label="'+label+'" title="'+label+'" aria-pressed="'+active+'"')
  })
  const labels=[]
  for(const [label,i,x,y]of marks){
   const pt=atlasPoint({x,y,zone:'campus'})
   if(!pt||groups.some(g=>gap(g.pt,pt)<48)||labels.some(p=>Math.abs(p.x-pt.x)<68&&Math.abs(p.y-pt.y)<39))continue
   labels.push(pt)
   dots.push(act('storyWalk',label,'atlasSite'+(current&&gap(pt,current)<24?' pinHere':''),i,position(pt)+' aria-label="去'+label+'"'))
  }
  if(current&&!groups.some(g=>gap(current,g.pt)<23)&&!labels.some(p=>gap(p,current)<24))dots.push('<span class="atlasYou" '+position(current)+' aria-label="你的位置"></span>')
  return dots.join('')
 }
 function render(){
  const here=motion.getPose(),all=list(here),root=$('journalResults')
  if(!root)return
  const route=map&&road?streetIndex(all):null
  const {groups,out}=map&&!road?pinGroups(all):{groups:[],out:[]}
  if(route&&lane==='other'&&!route.side.length)lane=''
  const group=map&&selected?groups.find(g=>g.list.some(a=>a.id===selected)):null
  outCount=out.length
  if(selected&&!group&&!(selected==='outside'&&out.length))selected=''
  if(route){
   $('milePlate').innerHTML=roadRows(route,here,lane)
  }else if(map){
   $('memoryDots').innerHTML=pins(groups,here,group)
   $('memoryOuter').hidden=out.length===0
   $('memoryOuter').textContent='图外及沿街　'+out.length+' 篇'
   $('memoryOuter').setAttribute('aria-pressed',selected==='outside')
  }
  const entries=route?(lane==='other'?route.side:route.lines.get(lane)||route.street):group?group.list:selected==='outside'?out:all
  const n=entries.length,pages=Math.ceil(n/perPage)
  index=Math.max(0,Math.min(pages-1,index))
  const title=route?laneTitle(lane):focusIds?'此处的故事':group?placeLabel(entries[0])+'附近':selected?'图外及沿街':tab==='myStars'?'本机收藏':tab==='nearby'?'周围 16 米':tab==='roomJournal'&&life.here()?roomLabel(life.here()):tab==='mine'?'我写的故事':query?'搜索结果':'校园里的回忆'
  const pager=pages>1?'<div class="tools">'+(index?act('prevStories','上一页','soft'):'')+tip((index+1)+' / '+pages)+(index<pages-1?act('nextStories','下一页','soft'):'')+'</div>':''
  const head='<div class="storySummary"><b>'+esc(title)+'</b><span>'+n+' 篇</span>'+(route?act('roadBack','按站找','quiet'):focusIds?act('all','看全校','quiet'):selected?act('pinStories','全部','quiet',''):'')+'</div>'
  const blank=query||floor!==''?'没有符合条件的故事':tab==='myStars'?'还没有收藏的故事':'这里还没有故事'
  const info=query||floor!==''?'试试其他地点、标题或同学的昵称。':tab==='myStars'?'打开故事点收藏，就能在这台设备上找到它。':map?route?'点站名右边的箭头，回到沿途写一段回忆。':'点地图上的地名走过去，写下第一段回忆。':'每篇故事都会记住作者当时的位置和朝向。'
  root.innerHTML=head+pager+(n?entries.slice(index*perPage,(index+1)*perPage).map(a=>{
   const d=distance(here,a.pose),range=a.pose.zone!==here.zone?(a.pose.zone==='street'?'校外':'校内'):d>=1000?(d/1000).toFixed(1)+' 公里':Math.round(d)+' 米'
   return act('read','<span>'+esc(placeLabel(a))+' · '+range+(a.pose.moment?.lens?'　取景':'')+'</span><b>'+esc(a.title)+'</b><small>'+esc(a.name)+'　'+when(a.at).slice(0,10)+(a.visibility==='private'?(ui.mail?.posted(a.id)?'　已寄出的原稿':'　仅自己'):'')+(stars.has(a.id)?'　已收藏':'')+'</small>','entry',a.id)
  }).join(''):'<section class="blank">'+icon('story')+'<b>'+blank+'</b>'+tip(info)+'</section>')+pager
 }
 function html(){
  const here=motion.getPose()
  if(tab==='roomJournal'&&!life.here())tab='all'
  const tabs=[['all',road?'沿街':'全校'],['nearby','附近'],...(!road&&life.here()?[['roomJournal','本班']]:[]),['mine','我写的'],['myStars','收藏']]
  const controls='<div class="storyActions">'+act('compose',icon('edit')+(s.guest?' 在这里试写':' 在这里写故事'),'major')+act('storyMap',icon(map?'story':'pin')+(map?' 收起地图':' 故事地图'),'soft')+'</div>'+
   '<div class="storySearch"><input type="search" maxlength="50" aria-label="按地点、标题、昵称搜索" id="findStory" placeholder="搜地点、标题、同学昵称" value="'+esc(query)+'">'+
    '<select '+(map&&road?'hidden ':'')+'id="findFloor" aria-label="筛选楼层">'+['全部楼层','一层','二层','三层','四层','五层'].map((label,i)=>{
     const v=i===0?'':String(i-1)
     return '<option value="'+v+'"'+(floor===v?' selected':'')+'>'+label+'</option>'
    }).join('')+'</select></div>'+
    '<div class="segments">'+tabs.map(([key,label])=>act(key,label,'','','aria-pressed="'+(key===tab)+'"')).join('')+'</div>'
  const plate=map?'<div class="memoryMap"><div id="plateSwitch">'+act('storyArea','北校区','','inside','aria-pressed="'+!road+'"')+
   act('storyArea',icon('bike')+' 放学路','','road','aria-pressed="'+road+'"')+'</div>'+
   (road?'<div id="milePlate"></div>':'<div class="memoryBase"><img alt="" id="memoryPlate"><div id="memoryDots"></div></div><div class="mapKey"><i></i>我在这里　·　点数字看故事，点地名去现场</div>'+act('pinStories','','quiet','outside','id="memoryOuter" hidden'))+'</div>':''
  return '<div id="journalHead">'+controls+'</div>'+plate+'<div id="journalResults"></div>'+'<div class="storyActions">'+act('walkEdit',icon('book')+' 故事散步','quiet')+act('film',icon('camera')+' 随手拍','quiet')+act('mailbox',icon('mail')+' 校园信箱','quiet')+'</div>'+'<small class="nowPlace">当前位置　'+esc(here.place)+'</small>'
 }
 function mount(){
  $('findStory').oninput=e=>{query=e.target.value;selected=lane='';index=0;render()}
  $('findFloor').onchange=e=>{floor=e.target.value;selected='';index=0;render()}
  if(map&&!road)photo()
  render()
 }
 function action(k,v){
  if(k==='starStory'){star(v);return true}
  if(k==='roadBack'){
   const el=$('plateSwitch')
   if(el)el.scrollIntoView({block:'start',behavior:'smooth'})
   return true
  }
  if(k==='roadGo'){
   const pose=stopPose(v)
   if(map&&road&&pose)ui.goTo(pose)
   return true
  }
  if(k==='roadRead'){
   if(!map||!road||v&&v!=='other'&&!stopPose(v))return true
   lane=lane===v?'':v;index=0;render()
   if(matchMedia('(max-width:760px)').matches)$('journalResults').scrollIntoView({block:'start',behavior:'smooth'})
   else $('journalResults').scrollTop=0
   return true
  }
  if(k==='storyMap'||k==='storyArea'){
   focusIds=null;map=k==='storyArea'||!map;selected='';index=0;lane=''
   road=map&&(k==='storyArea'?v==='road':motion.getPose().zone==='street')
   if(road){floor='';if(tab==='roomJournal'||tab==='nearby'&&motion.getPose().zone!=='street')tab='all'}
   if(tab==='spot')tab='all'
  }
  else if(['all','nearby','roomJournal','mine','myStars'].includes(k)){
   if(ui.on()!=='journal')reset()
   tab=k;focusIds=null;selected='';index=0;lane=''
   if(k==='roomJournal')road=false
   if(k==='nearby'&&map){road=motion.getPose().zone==='street';if(road)floor=''}
  }else if(k==='pinStories'){
   if(v==='outside'&&!outCount)return true
   selected=v===selected?'':v;index=0;render()
   if(matchMedia('(max-width:760px)').matches&&selected)$('journalResults').scrollIntoView({block:'start',behavior:'smooth'})
   else $('journalResults').scrollTop=0
   return true
  }else if(k==='storyWalk'){
   if(marks.some(([,i])=>i===+v)){
    ui.close();api.jump(+v);motion.sendLocation(true)
   }
   return true
  }else if(['prevStories','nextStories'].includes(k)){index+=k==='nextStories'?1:-1}
  else return false
  ui.open('journal')
  return true
 }
 return {html,mount,action,render,reset,load,starTitle,roadStories(){
  reset();road=map=true
  const here=motion.getPose(),id=station(here)?.[0]
  if(id&&list(here).some(a=>station(a.pose)?.[0]===id))lane=id
  ui.open('journal')
  if(matchMedia('(max-width:760px)').matches&&$('journalResults')?.querySelector('.entry'))$('journalResults').scrollIntoView({block:'start'})
 },spot(ids){
  reset()
  focusIds=new Set(ids);tab='spot'
  ui.open('journal')
 },get map(){return map}}
}
