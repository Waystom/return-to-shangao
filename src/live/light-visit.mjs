import {icon,esc} from './icons.mjs'

// Called only after a 3D action, on the canvas that Three.js is about to use.
// Do not open a second test context or ask the visitor to create an account first.
export function canDraw(canvas,portrait=false){
 if(!canvas)return false
 try{
  // Match the renderer's context attributes. When MSAA is unavailable, allow
  // a standard context and retain the browser's own quality selection.
  const ctx=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:portrait?'default':'high-performance'})||
   canvas.getContext('webgl2',{alpha:true,antialias:false})
  return !!ctx&&!ctx.isContextLost()
 }catch{return false}
}

export function lightVisit(api,find,notes){
 let el
 const close=()=>{
  if(el?.open)el.close()
  el?.remove();el=null
 }
 function show(download=false){
  close()
  const hash=new URLSearchParams(location.hash.slice(1))
  const court=Number(hash.get('court')?.slice(1))
  const n=api.unloadedSpot()||Number(hash.get('spot'))||
   (hash.has('room')?69:court>17?25:court>9?37:court?15:hash.has('walk')?76:2)
  const selected=Math.max(0,api.album.findIndex(row=>row[2]===n))
  const [title,path]=api.album[selected]
  el=document.createElement('dialog')
  el.id='visitLight';el.className='phoneSheet'
  el.setAttribute('aria-labelledby','lightTitle')
  document.body.append(el)
  el.innerHTML='<header><h2 id="lightTitle">先看一眼校园</h2><button data-light="close" class="round" aria-label="返回封面">'+icon('x')+'</button></header>'+
   '<div class="phoneBody"><p class="fine">'+(download?
    '三维校园还没载入完整。等网络稳定后可以刷新重试，或先看看相册。':
    '这个浏览器没能开启三维画面。你可以先看相册、玩寻景。要进校走动，请用支持 WebGL 2 的浏览器打开原链接。')+'</p>'+
   '<button data-light="photo" class="lightImage"><img src="'+esc(path)+'" alt=""><span>'+esc(title)+'　↗</span></button>'+
   '<button data-light="photos" class="major">从这张看起　·　相册共 '+api.album.length+' 张</button>'+
   '<button data-light="note" class="soft wide">在这张照片上写手记</button>'+
   '<button data-light="quiz" class="soft wide">看图找校园　·　单人或同学局</button></div>'
  el.oncancel=close
  el.onclick=e=>{
   const k=e.target.closest('[data-light]')?.dataset.light
   if(!k&&e.target!==el)return
   close()
   if(k==='photos'||k==='photo')api.showPhoto(selected)
   if(k==='note')notes.show(selected)
   if(k==='quiz')find.open()
  }
  el.showModal()
 }
 return {show,close,open:()=>!!el?.open}
}
