import {notebook} from './notebook.mjs'
import {esc,icon} from './icons.mjs'
import {passages} from './reading-view.mjs'
import {showNote} from './note.mjs'
import {invitationCard} from './postcard.mjs'
import {dismissPicture} from './keep.mjs'
import {periods} from '../../shared/moment.mjs'

export const prompts=Object.freeze({
 2:'你记得泮池的水里，除了钟楼还映着什么吗？',
 1:'毕业以后，再走过校门时，你先看向哪里？',
 75:'第一次来报到，你在校门口拍过照吗？',
 63:'站在东岸，你能认出自己以前常去的那扇窗吗？',
 90:'那几年，你最常在几点抬头看钟？',
 91:'如果有人从楼下喊你，你希望听到谁的声音？',
 94:'过小木桥的时候，你会在石窗前停一下吗？',
 95:'坐在石桌边，你会把书翻到哪一页？',
 102:'想找个地方安静一会儿，你会坐在园子里的哪儿？',
 101:'如果用这扇圆窗拍一张照，你会把谁框进去？',
 31:'放学出校门，转过身看校名的那天有什么特别？',
 4:'如果校史馆给你们班留一个展柜，你会放什么进去？',
 97:'沿着金色长廊走，你记得脚步声还是说笑声？',
 98:'如果能在展板上添一张旧照片，你想选哪张？',
 99:'你家里还有什么印着这枚校徽的东西？',
 76:'一楼走到头再折回去，够不够聊完一件心事？',
 61:'哪一次实验做到下课了，你还不想收手？',
 65:'生物课上，哪一次观察让你忍不住招呼同桌来看？',
 55:'还记得楼梯下那扇门后面是什么吗？',
 68:'隔着两排楼，你能一眼认出对面的谁？',
 77:'拐上这条走廊，你通常会先去哪里？',
 78:'站在办公室门口，你会先在心里排练哪句话？',
 79:'有没有一道题，你到现在还记得当时是怎么讲的？',
 80:'从最后一间教室出来，最常听见什么？',
 81:'谁和你一起走过这段靠河的楼梯？',
 82:'在半层拐弯时，你有没有正巧碰到想见的人？',
 83:'走过四间教室和楼梯间，在窗台边停一会儿。那天你看见了什么？',
 69:'从最后一排看过去，你最熟悉的是谁的背影？',
 30:'离上课还有一分钟，你在往回赶，还是趴着吹风？',
 29:'那场喊楼，你站在哪里？',
 72:'再沿这条树荫走一遍，你会在哪儿回头？',
 51:'如果今晚能来观测星空，你想约谁一起抬头看？',
 8:'从这头过连廊去上课，你们一路都聊些什么？',
 88:'进综合实践楼的第一堂课，你还记得做了什么吗？',
 89:'沿玻璃栏板往下看，你最先认出了哪里？',
 33:'机房里，你和哪位同学总坐在一起？',
 85:'如果轮到你站上讲台，你会怎么开场？',
 86:'坐在后排，有什么小事只有你们几个知道？',
 53:'课间来平台透口气，你想跟同桌分享什么好消息？',
 15:'下课铃一响，你和谁最先冲到球场？',
 11:'从超市出来，你手里通常攥着哪样东西？',
 27:'在食堂一楼，你们有没有一张总爱坐的桌子？',
 59:'如果还能排一次队，你最想点哪道菜？',
 74:'桥那头的课，你还记得哪一节？',
 60:'坐在岸边的石桌旁，你最喜欢哪个季节的风？',
 109:'过桥回头，和你一起走来的人都到齐了吗？',
 13:'走到体艺馆门口，你最期待里面有什么活动？',
 24:'体艺馆里，哪一次掌声让你印象最深？',
 26:'一听见哪首歌，你就会想起这间音乐教室？',
 25:'球从篮筐里落下时，你第一个看向谁？',
 111:'路过体育馆时，你会想起哪一场比赛？',
 46:'上一次走出图书馆，你手里抱着什么书？',
 47:'沿着书架慢慢找，你有没有偶然翻到一本喜欢的书？',
 71:'课间只够读几页，你会先拿起哪本杂志？',
 49:'思宇报告厅里，有哪句话你后来还常常想起？',
 36:'坐在看台上，你曾经为谁喊哑过嗓子？',
 14:'跑到最后一个弯道时，你听见了什么？',
 37:'晚上回寝室，一路上最热闹的是哪一段？',
 16:'熄灯后，通常是谁先忍不住开口说话？',
 38:'从寝室阳台望出去，你记得哪天的晚霞？',
 39:'门楼灯亮的时候，还有谁和你一起慢慢往回走？'
})
const prompt=n=>prompts[n]||'如果再回到这里，你会想起哪一天？'
const memoryHash=n=>'#note='+n
export function photoIndex(album,hash){
 return album.findIndex(row=>memoryHash(row[2])===hash)
}
// The current drafts are page-local. A user may explicitly save or import a
// device snapshot. Links, QR codes and chat events contain none of the text.
export function photoNotes(api,move,openRoute){
 const drafts=new Map()
 let el,hideCard
 const book=notebook(api.album,drafts,show,()=>{
  label(api.albumIndex())
  const grid=document.getElementById('contactSheet')
  if(grid)Array.from(grid.children).forEach((b,j)=>b.classList.toggle('hasNote',has(j)))
 },openRoute)
 const has=i=>drafts.has(api.album[i]?.[2])
 function label(i){
  const button=document.getElementById('writepic')
  button.textContent=has(i)?'继续手记':'在这里写'
 }
 function close(clear=true){
  if(!el)return
  hideCard?.();hideCard=null
  dismissPicture()
  label(api.albumIndex())
  const returnHash=el.dataset.back||''
  if(el.open)el.close()
  el.remove();el=null
  if(clear&&book.open())book.refresh()
  if(clear&&photoIndex(api.album,location.hash)>=0)history.replaceState(null,'',location.pathname+location.search+returnHash)
 }
 const opened=()=>!!el?.open||book.open()
 function show(i,back){
  if(!api.album[i])return false
  if(el)close(false)
  const [title,src,n,,,day]=api.album[i],place=title.replaceAll('＊','')
  const href=location.origin+location.pathname+memoryHash(n)
  const box=el=document.createElement('dialog')
  box.id='photoNote'
  if(back)box.dataset.back=back.hash
  box.setAttribute('aria-labelledby','notePlace')
  box.innerHTML='<div class="notePicture"><img alt="'+esc(place)+'" src="'+esc(src)+'"><div><small><span>初夏相册　/　</span>模型取景 '+String(n).padStart(2,'0')+'　·　'+periods[day+1]+'</small><h2 id="notePlace">'+esc(place)+'</h2></div></div>'+
   '<button data-note="catalog">'+(back?.book?'回手记本':back?.route?'回路线':back?'回成绩单':'换个地点')+'</button><button data-note="close" aria-label="关闭手记">'+icon('x')+'</button>'+
   '<section><div class="noteIntro"><h3>校园手记</h3>'+(back?.book?'':'<button data-note="book">'+icon('book')+'手记本</button>')+'<button data-note="clear">清空</button></div>'+
   '<label>标题　<small>选填</small><input maxlength="40" id="noteTitle" autocomplete="off" placeholder="'+esc(place)+'"></label>'+
   '<label>正文<textarea maxlength="1500" id="noteBody" rows="4" placeholder="'+esc(back?.memory||prompt(n))+'"></textarea></label>'+
   '<p id="noteTip" role="status"></p><div class="noteActions"><button data-note="save">'+icon('camera')+' 留一页</button><button data-note="enter">进校继续写　›</button></div>'+
   '<footer><p>邀同学在这里写　·　只分享地点</p><div class="noteActions"><button data-note="copy">'+icon('share')+' 复制地点链接</button><button data-note="card">'+icon('qr')+' 邀请卡</button></div>'+
   '<input id="noteLink" aria-label="不含草稿的地点链接" readonly hidden></footer></section>'
  document.body.appendChild(box)
  const find=s=>box.querySelector(s),heading=find('#noteTitle'),body=find('#noteBody')
  const tip=t=>{find('#noteTip').textContent=t}
  const draft=drafts.get(n)
  heading.value=draft?.title||'';body.value=draft?.text||''
  const values=()=>({title:heading.value,text:body.value})
  function edit(){
   if(heading.value||body.value)drafts.set(n,values())
   else drafts.delete(n)
   find('[data-note=clear]').disabled=!drafts.has(n)
   tip(back?.book?'本页有修改时，回手记本再手动保存。':'刷新会丢失草稿。点「手记本」存档，或「留一页」存图。')
  }
  heading.oninput=body.oninput=edit
  edit()
  box.oncancel=e=>{e.preventDefault();close()}
  box.onclick=async e=>{
   const b=e.target.closest('[data-note]'),key=b?.dataset.note
   if(key==='close')return close()
   if(key==='book'){close();book.show(back);return}
   if(key==='catalog'){
    close()
    if(!back)api.showPhoto(i,true)
    return
   }
   if(key==='clear'){
    if(!confirm('清空这个地点在当前页的草稿？'))return
    heading.value=body.value='';edit();return
   }
   if(key==='card'){
    hideCard=invitationCard(href,null,{src,place,n,day:periods[day+1]})
    return
   }
   if(key==='copy'){
    const address=find('#noteLink')
    try{
     await navigator.clipboard.writeText(href)
     if(el!==box)return
     address.hidden=true
     tip(['localhost','127.0.0.1','[::1]'].includes(location.hostname)?'已复制本机链接，跨设备请用公网地址。':'地点链接已复制，里面没有你的文字。')
    }catch{
     if(el!==box)return
     address.value=href;address.hidden=false;address.focus();address.select()
     tip('请复制下方地点链接，里面没有你的文字。')
    }
   }
   if(key==='enter'){
    const go=move({n,day,...values(),title:heading.value.trim()||place})
    if(typeof go!=='function')return tip(go)
    close();back?.leave();go()
   }
   if(key==='save'){
    if(!body.value.trim()){body.focus();tip('写下第一句话，就能把它和眼前的校园存成手记。');return}
    b.disabled=true
    try{
     const frame=find('.notePicture img')
     await frame.decode()
     if(el!==box)return
     const story={title:heading.value.trim()||place,text:body.value,pose:{place}}
     await showNote({frame,story,lines:passages(story.text),day},()=>el===box)
    }catch{tip('图片暂未载入，请稍后重试。正文仍在这一页。')}
    finally{b.disabled=false}
   }
  }
  find('[data-note=close]').autofocus=true
  box.showModal()
  return true
 }
 document.getElementById('writepic').onclick=()=>show(api.albumIndex())
 document.getElementById('bookpic').onclick=()=>book.show()
 return {show,opened,label,has,book:entry=>book.show(null,entry),plan:(ids,back)=>book.show(back,null,ids),close(clear=true){close(clear);book.close(clear)},
  offer(back){
   if(location.hash==='#book'){book.show();return true}
   return show(photoIndex(api.album,location.hash),back)
  }
 }
}
