// A shared link first opens a plain letter. No WebGL, 3D downloads or player
// slot are needed until the recipient explicitly chooses to enter.
import {esc,icon} from './icons.mjs'
import {when} from './session.mjs'
export function storyLetter(id,token,continueTo){
 const el=document.createElement('dialog')
 el.id='storyLetter'
 el.className='phoneSheet'
 el.setAttribute('aria-label','来自善高的故事')
 document.body.append(el)
 const url=new URL('/live',location.href)
 url.protocol=location.protocol==='https:'?'wss:':'ws:'
 let sock,timer,received=false
 function close(){
  clearTimeout(timer);received=true
  sock?.close()
  if(el.open)el.close()
  el.remove()
 }
 function paint(content,controls=''){
  el.innerHTML='<header><h2>重返善高</h2><small>同学来信</small><button class="round" data-letter="later" aria-label="先回封面">'+icon('x')+'</button></header>'+
   '<div class="phoneBody">'+content+'</div><div class="letterFoot">'+controls+'</div>'
 }
 const later='<button class="quiet wide" data-letter="later">先回封面</button>'
 const enter='<button class="major" data-letter="enter">进校看接写</button>'
 function failed(){
  if(received)return
  received=true
  paint('<p class="fine">这次没能展开信纸。可以从封面进校，再试一次。</p>',later)
  sock?.close()
 }
 el.addEventListener('cancel',close)
 el.onclick=e=>{
  const k=e.target.closest('[data-letter]')?.dataset.letter
  if(!k&&e.target!==el)return
  close()
  if(k==='enter'||k==='visit')continueTo(k)
 }
 paint('<p class="fine">正在展开同学的来信…</p>',later)
 el.showModal()
 try{
  sock=new WebSocket(url)
  timer=setTimeout(failed,12500)
  sock.onopen=()=>{if(!received)sock.send(JSON.stringify({t:'preview',id,...(token?{token}:{})}))}
  sock.onerror=failed
  sock.onclose=failed
  sock.onmessage=e=>{
   if(received)return
   let m
   try{m=JSON.parse(e.data)}catch{return failed()}
   if(m.t!=='preview')return failed()
   const a=m.article
   received=true;clearTimeout(timer);sock.close()
   if(!a){
    paint('<p class="fine" id="letterMissing">这篇故事暂时无法查看。你还可以去校园里读别的故事。</p>','<button class="major" data-letter="enter">去校园看看</button>'+later)
    return
   }
   paint('<div class="letterSky" aria-hidden="true"></div><article class="storySheet"><small>'+esc(a.place)+'</small><h3>'+esc(a.title)+'</h3><p>'+esc(a.text)+'</p><footer>'+esc(a.name)+'　'+when(a.at)+'</footer></article>',
    '<p class="fine">选择进校后，首次约需载入 13 至 21 MB 的校园资源。</p><div class="storyActions">'+enter+
    '<button class="soft" data-letter="visit">'+icon('pin')+' 去故事现场</button></div>')
  }
 }catch{failed()}
 return close
}
