import {icon,esc} from './icons.mjs'
import {when} from './session.mjs'

const button=(k,text,extra='')=>'<button type="button" data-reel="'+k+'" '+extra+'>'+text+'</button>'
const $=id=>document.getElementById(id)
const number=i=>String(i+1).padStart(2,'0')
// A shared reading walk opens a paper reader first. Borrow a single
// pre-login preview connection. No credentials, body, profile or location
// are written into the URL, a second cookie, or a persistent cache.
export function editionReader(ids,token,start,done){
 const dlg=document.createElement('dialog')
 dlg.id='sgPaperWalk';dlg.setAttribute('aria-label','故事散步')
 let at=0,articles=[],timer,sock,finished=false
 const ready=()=>articles.some(Boolean)
 const available=k=>articles.findIndex((a,i)=>a&&i>k)
 function previous(){for(let i=at-1;i>=0;i--)if(articles[i])return i;return -1}
 function stop(){
  clearTimeout(timer)
  if(!sock)return
  sock.onmessage=sock.onopen=sock.onerror=sock.onclose=null
  try{sock.close()}catch{}
  sock=null
 }
 function close(clear=true){
  if(finished)return
  finished=true;stop()
  dlg.close();dlg.remove();articles=[]
  if(clear)done()
 }
 function leaf(i){
  if(!articles[i])return
  at=i
  const page=articles[at],body=$('paperScene')
  for(const b of dlg.querySelectorAll('[data-reel=pick]'))b.setAttribute('aria-current',String(+b.dataset.i===i))
  dlg.querySelector('[aria-current=true]').scrollIntoView({block:'nearest',inline:'nearest'})
  body.innerHTML='<small>第 '+(i+1)+' 处　 /　'+esc(page.place)+'</small><h3>'+esc(page.title)+'</h3>'+
   '<div class="paperFrom">'+esc(page.name)+'　'+when(page.at).slice(0,10)+'</div><p>'+esc(page.text)+'</p>'
  body.scrollTop=0
  const prev=dlg.querySelector('[data-reel=prev]'),next=dlg.querySelector('[data-reel=next]')
  prev.disabled=previous()<0
  next.disabled=available(i)<0
  $('paperNo').textContent=(i+1)+' / '+ids.length
 }
 function state(list){
  stop()
  articles=list||[]
  const missing=articles.filter(a=>!a).length
  const body=$('paperWalkText')
  if(!ready()){
   body.innerHTML='<div class="paperNone">'+(list?'暂时没有可读的篇目。':'没有展开信纸，请稍后再试。')+
    '<div>'+button('close','回封面')+button('reload','重试')+'</div></div>'
   return
  }
  body.innerHTML='<div id="paperTOC">'+articles.map((a,i)=>button('pick','<span>'+number(i)+'</span>'+
   '<b>'+esc(a?a.title:'暂时不可读')+'</b>',(a?'':'disabled ')+'data-i="'+i+'"')).join('')+'</div>'+
   '<article id="paperScene" tabindex="0" aria-live="polite"></article>'
  $('paperStep').innerHTML='<small>'+(missing?missing+' 处暂不可读，会自动跳过。':'')+'点「在现场读」才载入三维校园。</small>'+
   '<div>'+button('prev',icon('back'),'aria-label="上一篇"')+'<b id="paperNo"></b>'+button('next',icon('forward'),'aria-label="下一篇"')+
    button('enter',icon('view')+' 在现场读')+'</div>'
  leaf(available(-1))
 }
 function begin(){
  stop()
  $('paperStep').innerHTML=''
  $('paperWalkText').innerHTML='<div class="paperNone">正在展开 '+ids.length+' 篇故事…</div>'
  const target=new URL('/live',location.href)
  target.protocol=location.protocol==='https:'?'wss:':'ws:'
  try{
   sock=new WebSocket(target)
   timer=setTimeout(()=>state(null),14000)
   sock.onopen=()=>sock.send(JSON.stringify({t:'preview',pages:ids,...(token?{token}:{})}))
   sock.onerror=sock.onclose=()=>state(null)
   sock.onmessage=e=>{
    let m
    try{m=JSON.parse(e.data)}catch{}
    state(m?.t==='preview'&&Array.isArray(m.pages)&&m.pages.length===ids.length?m.pages:null)
   }
  }catch{state(null)}
 }
 const actions={
  next:()=>leaf(available(at)),prev:()=>leaf(previous()),pick:i=>leaf(i),
  reload:begin,close:()=>close(),enter(){
   if(!articles[at])return
   const id=ids[at]
   close();start(ids,id)
  }
 }
 dlg.innerHTML='<header><div><small>重返善高　 /　 校友来信</small><h2>故事散步</h2></div>'+
  button('close',icon('x'),'aria-label="回封面"')+'</header><section id="paperWalkText"></section><footer id="paperStep"></footer>'
 dlg.onclick=e=>{
  if(e.target===dlg)return close()
  const btn=e.target.closest('[data-reel]');if(btn&&!btn.disabled)actions[btn.dataset.reel]?.(+btn.dataset.i)
 }
 dlg.oncancel=e=>{e.preventDefault();close()}
 document.body.appendChild(dlg);dlg.showModal()
 begin()
 function key(e){
  e.stopImmediatePropagation()
  if(e.ctrlKey||e.metaKey||e.altKey)return true
  const k=({ArrowLeft:'prev',ArrowRight:'next',Escape:'close'})[e.code]
  if(k){e.preventDefault();if(!e.repeat)actions[k]()}
  return true
 }
 return {close,key}
}
