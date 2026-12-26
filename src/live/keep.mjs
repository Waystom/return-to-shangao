import {icon,esc} from './icons.mjs'
const $=id=>document.getElementById(id)
let current
function download(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
export const touchImages=()=>matchMedia('(pointer:coarse)').matches
export function deliverPicture(blob,name,notice,options={}){
 if(!blob){notice('暂时没有生成图片，请重试');return}
 if(!touchImages()&&!options.preview){
  download(blob,name);notice(options.success||'图片已生成，请在本机下载中查看');return
 }
 // Use a real image in touch browsers that do not implement HTML downloads.
 // Revoke its object URL when dismissed. Never persist it or upload the file.
 current?.()
 const url=URL.createObjectURL(blob)
 const file=new File([blob],name,{type:blob.type})
 const dlg=document.createElement('dialog')
 dlg.className='phoneSheet';dlg.id='keepPic'
 const title=options.title||'保存图片'
 dlg.setAttribute('aria-label',title)
 let share=false
 try{share=typeof navigator.share==='function'&&navigator.canShare?.({files:[file]})}catch{}
 const canCopy=window.ClipboardItem&&navigator.clipboard?.write&&blob.type==='image/png'
 const how=touchImages()?'长按图片保存，或点下方下载。':'右键可另存图片。'
 dlg.innerHTML='<header><h2>'+esc(title)+'</h2><button type="button" class="round" data-keep="close" aria-label="收起图片">'+icon('x')+'</button></header>'+
  '<div class="keepImage"><img alt="'+esc(title)+'" src="'+esc(url)+'"></div>'+
  '<footer><p class="fine" role="status">'+how+esc(options.tip||'图片只在本机生成，分享前请先征得同学同意。')+'</p>'+
  '<div class="storyActions">'+(share?'<button type="button" data-keep="share" class="soft">'+icon('share')+' 系统分享</button>':
  canCopy?'<button type="button" data-keep="copy" class="soft">复制图片</button>':'')+
  '<button type="button" data-keep="download" class="major">下载图片</button></div></footer>'
 const tell=t=>{dlg.querySelector('.fine').textContent=t}
 function close(){
  if(current!==close)return
  current=null
  if(dlg.open)dlg.close()
  dlg.remove();URL.revokeObjectURL(url)
 }
 current=close
 dlg.onclick=async e=>{
  const key=e.target.closest('[data-keep]')?.dataset.keep
  if(e.target===dlg||key==='close')return close()
  if(key==='download'){
   download(blob,name)
   tell('已请求浏览器下载。如果没看到文件，请长按上方图片。')
  }
  if(key==='share'&&share){
   try{await navigator.share({files:[file]})}
   catch(e){if(e.name!=='AbortError')tell('系统分享暂时不可用。'+how)}
  }
  if(key==='copy'&&canCopy){
   try{await navigator.clipboard.write([new ClipboardItem({'image/png':blob})]);tell('图片已复制，可以粘贴到聊天里。')}
   catch{tell('当前浏览器无法复制图片。'+how)}
  }
 }
 dlg.addEventListener('cancel',e=>{e.preventDefault();close()})
 document.body.appendChild(dlg);dlg.showModal()
 notice('图片已生成')
}
export const dismissPicture=()=>current?.()
export function pictureKey(e){
 if(!$('keepPic')?.open)return false
 if(e.code==='Escape'){e.preventDefault();dismissPicture()}
 e.stopImmediatePropagation()
 return true
}
export function inspectPicture(canvas,title,tip){
 canvas.tabIndex=0
 canvas.setAttribute('role','button')
 canvas.setAttribute('aria-label',title+'，查看大图和保存')
 canvas.title='查看大图和保存'
 function peek(){
  if(!canvas.isConnected)return
  canvas.toBlob(blob=>{
   if(canvas.isConnected)deliverPicture(blob,'重返善高_'+title+'.png',()=>{},{preview:true,title,tip})
  },'image/png')
 }
 canvas.onclick=peek
 canvas.onkeydown=e=>{if(e.code==='Space'||e.code==='Enter'){e.preventDefault();peek()}}
}
