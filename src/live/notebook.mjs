import {isRoute,maxStops} from '../../shared/itinerary.mjs'
import {esc,icon} from './icons.mjs'
import {download} from './keep.mjs'
import {bookKey,maxBook,encodeBook,decodeBook,comparePages,samePage} from './book-data.mjs'
import {composeBooklet,disposeBooklet} from './book-print.mjs'

const pad=n=>String(n).padStart(2,'0')
const button=(id,label,cls='',disabled=false,atts='')=>'<button type="button" data-book="'+id+'" class="'+cls+'" '+(disabled?'disabled ':'')+atts+'>'+label+'</button>'
const stamp=()=>new Date().toISOString().slice(0,10)
const fromDevice=()=>{
 try{return localStorage.getItem(bookKey)}catch{return undefined}
}

// A notebook is just the drafts open on this page. Only an explicit action
// can save a snapshot, read a stored page, choose a backup file, or print.
export function notebook(album,pages,edit,changed,openRoute){
 const places=new Map(album.map(([name,src,n,,,day],i)=>[n,{n,i,day,src,place:name.replaceAll('＊','')}]))
 const preview=entry=>entry.text.replace(/\s+/g,' ').trim().slice(0,100)
 let box,back,clipping,stage='',generation=0,batch,action,selected,resize,paper,number=0
 const open=()=>!!box?.open
 const find=q=>box?.querySelector(q)
 const say=s=>{const p=find('#bookStatus');if(p)p.textContent=s}
 const load=raw=>decodeBook(raw,places)
 const controls=(i,t)=>'<div class="bookLine"><b>'+t+'</b><small>'+i+'</small></div>'
 const closeButton=button('close',icon('x'),'bookX',false,'aria-label="关闭手记本"')
 function clean(){
  generation++
  disposeBooklet();resize?.disconnect();resize=null;paper=null
 }
 function close(clear=true){
  clean()
  if(box){
   if(box.open)box.close()
   box.remove();box=null
  }
  batch=null;selected=null;back=null;action=null;clipping=null
  if(clear&&location.hash==='#book')history.replaceState(null,'',location.pathname+location.search)
  changed()
 }
 function render(name,title,body,footer='',status=''){
  clean();stage=name
  box.dataset.shelf=stage
  box.innerHTML='<header>'+(name!=='shelf'?button('back','‹ 返回','bookBack'):'<span>'+icon('book')+'</span>')+
   '<h2 id="bookTitle">'+title+'</h2>'+closeButton+'</header>'+
   '<div id="bookScroll">'+body+'</div>'+
   '<footer><p id="bookStatus" aria-live="polite">'+esc(status)+'</p>'+footer+'</footer>'
  box.scrollTop=0
  find('.bookX').focus({preventScroll:true})
 }
 function item(n,entry,mode='edit'){
  const p=places.get(n)
  const text='<img loading="lazy" alt="" src="'+p.src+'"><span><small>'+pad(n)+'　'+esc(p.place)+'</small>'+
   '<b>'+esc(entry.title||p.place)+'</b><i>'+esc(preview(entry)||'只写了标题')+'</i></span>'
  if(mode==='check')return '<label class="bookItem"><input type="checkbox" data-choose="'+n+'" '+(selected.has(n)?'checked':'')+'>'+text+'</label>'
  if(mode==='preview')return '<div class="bookItem">'+text+'</div>'
  return button('edit',text+'<strong>续写 ›</strong>','bookItem',false,'data-place="'+n+'"')
 }
 function shelf(msg=''){
  if(!open())return
  batch=null;action=null;selected=null;clipping=null
  const size=pages.size,raw=fromDevice(),available=raw!==undefined
  const match=!!raw&&raw===encodeBook(pages)
  const note=match?'与本机副本一致':!available?'浏览器未开放本机存储':raw?'本机另有存档，点击「读取」查看':size?'还没备份，刷新后会丢失':'手动保存，只存在这里'
  const cover='<div class="shelfBand"><small>嘉善高级中学　/　北校区</small><h3>'+(size?'写过的 '+size+' 个地方':'从一张照片开始。')+'</h3><p>初夏相册　·　61 个地点</p></div>'
  const add='<div class="bookStarts">'+button('choose','＋ 挑个地方写','bookAdd')+button('plan',icon('ticket')+' 组路线','bookAdd')+'</div>'
  const list=Array.from(pages,([n,row])=>item(n,row)).join('')
  const footer='<div class="bookTools">'+button('save','存到本机','go',!size||match||!available)+button('read','读取')+button('download','备份文件','',!size)+button('select','排印','',!size)+'</div>'
  render('shelf','我的手记本',cover+add+list,footer,msg||note)
 }
 function plan(ids=[]){
  selected=new Set(ids)
  const cards=Array.from(places,([n,p])=>button('stop','<img alt="" loading="lazy" src="'+p.src+'"><span>'+esc(p.place)+'</span><small></small>','',false,'data-place="'+n+'"')).join('')
  render('plan','按顺序挑地点','<div class="shelfPlaces">'+cards+'</div>',
   '<div class="bookTools">'+button('undo','撤回一站')+button('route','打开路线','go',true)+'</div>')
  recount()
 }
 function recount(){
  const ids=Array.from(selected),n=ids.length
  for(const b of box.querySelectorAll('[data-book=stop]')){
   const order=ids.indexOf(+b.dataset.place)
   b.setAttribute('aria-pressed',String(order>=0))
   b.querySelector('small').textContent=order<0?'':String(order+1)
   b.disabled=n>=maxStops&&order<0
  }
  find('[data-book=undo]').disabled=!n
  find('[data-book=route]').disabled=n<2
  find('[data-book=route]').textContent=n?'打开路线 · '+n+' 站':'打开路线'
  say(n===maxStops?'已选满 8 站。再点一次可以移除。':n?'已选　'+ids.map(i=>places.get(i).place).join(' → '):'挑 2 到 8 处，只分享地点和顺序。再点一次可以移除。')
 }
 function choose(){
  const cards=Array.from(places,([n,p])=>button('edit','<img alt="" loading="lazy" src="'+p.src+'"><span>'+pad(n)+'　'+esc(p.place)+'</span>'+(pages.has(n)?'<small>续写</small>':''),'',false,'data-place="'+n+'"')).join('')
  render('choose',clipping?'挑一张配图':'挑个地方写','<div class="shelfPlaces">'+cards+'</div>','',clipping?'只把文字和所选地点放进本页，不会发布或改变真实站位。':'选好地点就可以动笔，内容不会自动发布。')
 }
 function reviewEntry(n){
  const entry={title:clipping.title,text:clipping.text}
  const previous=pages.get(n),replacing=previous&&!samePage(previous,entry)
  const rows=item(n,entry,'preview')+(replacing?
   '<div class="bookLine">即将替换这一份</div>'+item(n,previous,'preview'):'')
  const buttons=button('change','换张配图')+button('add',replacing?'替换原稿':'记下这一页','go',false,'data-place="'+n+'"')
  render('entry','写进手记本',rows,'<div class="bookTools">'+buttons+'</div>','只放进本页的手记本，不会发出故事。要长期保留请再备份。')
 }
 function read(prompt=''){
  const raw=fromDevice()
  render('read','读取手记','<div class="shelfInfo"><h3>从哪里继续？</h3>'+
   '<p>内容只在这台设备上处理。打开前先预览，不影响已经写下的手记。</p>'+
   button('restore','读取本机副本','go',!raw)+button('upload','选择备份文件　·　JSON')+
   '<input id="bookFile" type="file" accept=".json,application/json" hidden>'+
   '<p>'+(raw?'存在这个浏览器里的副本可由使用该浏览器的人读取。':raw===null?'这个浏览器还没有保存过副本。':'本机存储不可用，仍可从文件读取。')+'</p>'+
   (raw?button('forget','移除本机副本','warn'):'')+'</div>','',prompt)
  const input=find('#bookFile')
  input.onchange=async()=>{
   const f=input.files?.[0]
   if(!f)return
   const token=generation
   try{
    if(f.size>maxBook)throw Error()
    const raw=await f.text()
    if(token===generation)previewImport(load(raw))
   }catch{if(token===generation)read('文件无法识别。请选择游戏导出的手记 JSON 文件。')}
  }
 }
 function previewImport(source){
  const {fresh,conflicts,same}=comparePages(pages,source)
  batch={source,fresh,conflicts}
  const summary='<div class="shelfInfo"><h3>读到 '+source.size+' 处手记</h3>'+
   '<p>新增 '+fresh.length+' 处　·　稿子不同 '+conflicts.length+' 处　·　完全相同 '+same.length+' 处</p>'+
   (conflicts.length?'<p>以下地点已经有另一份稿子。选「只添新地点」会保留现在的版本。</p>':'')+'</div>'
  const rows=[...conflicts,...fresh].map(n=>
   controls('第 '+pad(n)+' 号',conflicts.includes(n)?'同地点新稿':'新增地点')+item(n,source.get(n),'preview')).join('')
  const actions=button('merge',conflicts.length?'只添新地点':'加入手记本','go',!fresh.length)+(conflicts.length?button('replace','同地点用导入稿','warn'):'')+button('cancel','取消')
  render('merge','核对手记',summary+rows,'<div class="bookTools">'+actions+'</div>','导入后只修改当前页。本机副本不会自动变化。')
 }
 function confirmAction(kind){
  const raw=fromDevice()
  let count
  if(raw)try{count=load(raw).size}catch{}
  action={kind,raw}
  const [heading,hint,ok]={
   save:['存到这个浏览器？','保存当前全部 '+pages.size+' 处手记，使用这个浏览器的其他人也能读取。清除网站数据会丢失。'+
    (raw?'将完整替换旧副本'+(count?'的 '+count+' 处手记':'')+'，建议先备份。':''),'确认保存'],
   forget:['移除本机副本？','只删除这个浏览器中保存的整本副本。已在当前页打开的手记仍会保留，刷新后消失。','移除副本'],
   replace:['用导入稿替换？','当前页有 '+(batch?.conflicts.length||0)+' 处稿子不同。选用导入稿后，这些地点的当前文字将被替换。','确认替换'],
   download:['下载可继续编辑的备份？','文件包含当前打开的 '+pages.size+' 处手记全文和地点编号，请自行保管。换设备时打开手记本，点「读取」选择这个 JSON 文件。','下载备份']
  }[kind]
  render('confirm','手记本','<div class="shelfInfo"><h3>'+heading+'</h3><p>'+hint+'</p></div>','<div class="bookTools">'+button('cancel','取消')+button('confirm',ok,kind==='forget'||kind==='replace'?'warn':'go')+'</div>')
 }
 function merge(replace=false){
  const {source,fresh,conflicts}=batch
  const entries=replace?[...fresh,...conflicts]:fresh
  for(const n of entries)pages.set(n,source.get(n))
  changed()
  shelf('本页已读取 '+entries.length+' 处。要保留更改请手动备份。')
 }
 function confirm(){
  const {kind,raw}=action
  if(kind==='replace')return merge(true)
  if(kind==='download'){
   const data=new Blob([encodeBook(pages)],{type:'application/json'})
   download(data,'重返善高-手记备份-'+stamp()+'.json')
   shelf('已请求下载。请在文件或下载列表中确认备份已保存。')
   return
  }
  if(raw!==fromDevice())return shelf('另一页修改了副本，请先读取最新版本。')
  try{
   if(kind==='forget'){
    localStorage.removeItem(bookKey)
    shelf('本机副本已移除。尚在当前页的稿子仍然保留。')
   }else if(kind==='save'){
    const text=encodeBook(pages)
    load(text)
    localStorage.setItem(bookKey,text)
    if(fromDevice()!==text)throw Error()
    shelf('已保存到此浏览器。下次打开手记本，点「读取」继续。')
   }
  }catch{shelf('本机存储不可用。当前页的稿子还在，请用备份文件。')}
 }
 function select(msg=''){
  const list=Array.from(pages,([n,row])=>item(n,row,'check')).join('')
  render('select','挑选手记','<div class="shelfInfo"><p>按勾选顺序排印，或选 2 到 8 处组成路线。路线里只有地点，没有文字。</p></div>'+list,
   '<div class="bookTools">'+button('all','全选')+button('route','组路线','',true)+button('proof','预览排版','go',!selected.size)+'</div>',msg||'可以在打印窗口另存为 PDF，具体选项由浏览器提供。')
  tally()
 }
 function tally(){
  const n=selected.size
  find('[data-book=all]').textContent=n===pages.size?'清空选择':'全选'
  find('[data-book=route]').disabled=!isRoute([...selected])
  const proof=find('[data-book=proof]')
  proof.disabled=!n;proof.textContent=n?'预览 '+n+' 处':'预览排版'
  for(const input of box.querySelectorAll('[data-choose]')){
   const index=Array.from(selected).indexOf(+input.dataset.choose)
   input.checked=index>=0
   input.parentElement.dataset.order=index<0?'':String(index+1)
  }
 }
 function flip(delta){
  if(!paper)return
  const leaves=paper.children
  number=Math.max(0,Math.min(number+delta,leaves.length-1))
  const target=find('.bookPreview'),leaf=leaves[number].cloneNode(true)
  target.replaceChildren(leaf)
  find('[data-book=prev]').disabled=number===0
  find('[data-book=next]').disabled=number===leaves.length-1
  const reflow=()=>{
   if(!target.isConnected)return
   const k=Math.min((target.clientWidth-12)/leaf.offsetWidth,(target.clientHeight-12)/leaf.offsetHeight)
   leaf.style.transform='translate(-50%,-50%) scale('+k+')'
  }
  resize?.disconnect()
  resize=new ResizeObserver(reflow);resize.observe(target);reflow()
  say('第 '+(number+1)+' / '+leaves.length+' 页　·　A4 纵向')
 }
 async function proof(){
  if(!selected.size)return
  render('proof','排印预览','<div class="bookPreview"></div>','<div class="bookTools">'+button('prev','上一页','',true)+button('next','下一页','',true)+button('print','打印 / 存 PDF','go',true)+'</div>','正在按页面宽度排版…')
  const token=generation
  try{
   const pagesToPrint=new Map(Array.from(selected,n=>[n,pages.get(n)]))
   const ready=await composeBooklet(pagesToPrint,places,()=>token===generation)
   if(!ready||token!==generation)return
   paper=ready;number=0;flip(0)
   find('[data-book=print]').disabled=false
  }catch{
   if(token===generation)select('图片或版面暂时无法载入，请稍后再试。')
  }
 }
 function goBack(){
  if(stage==='shelf'||clipping||stage==='plan'&&back?.route)close()
  else if(stage==='proof')select()
  else if(stage==='confirm'&&action.kind==='replace')previewImport(batch.source)
  else if(stage==='confirm'&&action.kind==='forget'||stage==='merge')read()
  else shelf()
 }
 function press(btn){
  const k=btn.dataset.book
  if(k==='close')return close()
  if(k==='back'||k==='cancel')return goBack()
  if(k==='read')return read()
  if(k==='restore'){
   try{previewImport(load(fromDevice()))}catch{read('无法读取本机副本，当前页内容仍保留。')}
   return
  }
  if(k==='upload')return find('#bookFile').click()
  if(k==='merge')return merge()
  if(['save','forget','download','replace'].includes(k))return confirmAction(k)
  if(k==='confirm')return confirm()
  if(k==='choose'||k==='change')return choose()
  if(k==='add'&&clipping){
   const n=+btn.dataset.place
   if(!places.has(n))return
   pages.set(n,{title:clipping.title,text:clipping.text})
   changed();shelf('已记下这一页。刷新之前，记得保存或备份。')
   return
  }
  if(k==='edit'){
   const n=+btn.dataset.place,spot=places.get(n)
   if(!spot)return
   if(clipping)return reviewEntry(n)
   edit(spot.i,{hash:location.hash,book:true,leave:()=>{
    const leave=back?.leave
    close();leave?.()
   }})
   return
  }
  if(k==='plan')return plan()
  if(k==='stop'){
   const n=+btn.dataset.place
   if(selected.has(n))selected.delete(n)
   else if(selected.size<maxStops)selected.add(n)
   recount();return
  }
  if(k==='undo'){selected.delete([...selected].at(-1));recount();return}
  if(k==='route'&&isRoute([...selected])){
   const leave=back?.leave,ids=Array.from(selected)
   close();leave?.();openRoute(ids);return
  }
  if(k==='select'){selected=new Set();select();return}
  if(k==='all'){selected=selected.size===pages.size?new Set():new Set(pages.keys());tally();return}
  if(k==='proof')return proof()
  if(k==='next'||k==='prev')return flip(k==='next'?1:-1)
  if(k==='print'&&paper){
   if(typeof window.print!=='function')return say('当前浏览器不支持打印，可用备份文件换到电脑。')
   try{window.print()}catch{say('无法启动打印。可用备份文件换到电脑。')}
  }
 }
 function show(origin,entry,ids){
  if(open())return
  back=origin
  box=document.createElement('dialog')
  box.id='sgBook';box.setAttribute('aria-labelledby','bookTitle')
  box.oncancel=e=>{e.preventDefault();goBack()}
  box.onclick=e=>{
   const btn=e.target.closest('[data-book]')
   if(btn&&!btn.disabled)press(btn)
  }
  box.onchange=e=>{
   if(!e.target.matches('input[data-choose]'))return
   const n=+e.target.dataset.choose
   if(e.target.checked)selected.add(n);else selected.delete(n)
   tally()
  }
  document.body.appendChild(box)
  box.showModal()
  if(ids)return plan(ids)
  if(entry){
   clipping=entry
   if(places.has(entry.n))reviewEntry(entry.n)
   else choose()
  }else shelf()
 }
 return {show,close,open,refresh:()=>{if(open())shelf()}}
}
