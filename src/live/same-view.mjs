import {cameraHash} from '../../shared/camera-place.mjs'
import {momentName,filmSizes} from '../../shared/moment.mjs'
import {esc,icon} from './icons.mjs'
import {dateLabel} from './film-print.mjs'
import {splitInk} from './note.mjs'
import {deliverPicture} from './keep.mjs'
import {invitationCode} from './postcard.mjs'

const serif='"STSong","Noto Serif CJK SC","Songti SC",serif'
const natural=c=>[c.naturalWidth||c.width,c.naturalHeight||c.height]
const copyText=raw=>raw.trim().replace(/\s+/g,' ')
const button=(key,label,t='')=>'<button type="button" data-same="'+key+'" '+t+'>'+label+'</button>'
const value=n=>Math.round(1000*n)/10+'%'
const word='只复制游戏机位。旧照、备注和昵称不会放进链接。'
function paintPhoto(g,img,x,y,w,h){
 const [a,b]=natural(img),scale=Math.min(a/w,b/h)
 g.drawImage(img,(a-w*scale)/2,(b-h*scale)/2,w*scale,h*scale,x,y,w,h)
}
function stamp(g,x,y,r){
 g.save()
 g.lineWidth=r*.3;g.strokeStyle='#632813d0';g.fillStyle='#c64026'
 g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.stroke()
 g.lineWidth=r*.17;g.strokeStyle='#fff5cf';g.stroke()
 g.beginPath();g.arc(x,y,r*.23,0,Math.PI*2);g.fill();g.stroke()
 g.restore()
}
export function angleCard({url,pose,date,game,reference,mark,note}){
 const qr=invitationCode(url)
 const [fw,fh]=filmSizes[pose.moment.lens.frame],aspect=fw/fh
 const pair=!!reference,side=pair&&aspect<1.25
 const w=side?1800:aspect<1?1260:1536
 const margin=48,gap=28,top=165,picW=side?(w-2*margin-gap)/2:w-2*margin
 const picH=Math.round(picW/aspect)
 const mainX=side?margin+picW+gap:margin,mainY=pair&&!side?top+picH+80:top
 const base=mainY+picH,h=base+370
 const paper=Object.assign(document.createElement('canvas'),{width:w,height:h})
 const g=paper.getContext('2d',{alpha:false})
 g.fillStyle='#f4f0e3';g.fillRect(0,0,w,h)
 const dark='#143d34',rust='#a34327',quiet='#52695f'
 const label=(s,x,y,size,c=dark,align='left',font='sans-serif',max=w-96,weight=500)=>{
  g.font=weight+' '+size+'px '+font;g.fillStyle=c;g.textAlign=align;g.fillText(s,x,y,max)
 }
 function rule(y,x=margin,end=w-margin){
  g.fillStyle='#abae9e';g.fillRect(x,y,end-x,1.5)
 }
 const title=pair?'同一机位 · 旧照与重拍':mark||note?'同一机位 · 校园校对':'同一机位'
 label(title,margin,76,46,dark,'left',serif,w-620,750)
 label('重返善高　 /　 嘉善高级中学北校区',w-margin,69,26,quiet,'right')
 rule(103)
 g.imageSmoothingQuality='high'
 if(pair){
  label('01　/　校友提供的参考照',margin,145,25,rust)
  paintPhoto(g,reference,margin,top,picW,picH)
 }
 label((pair?'02':'01')+'　/　游戏取景　·　125',mainX,mainY-20,25,rust)
 label(momentName(pose.moment),mainX+picW,mainY-20,25,quiet,'right')
 paintPhoto(g,game,mainX,mainY,picW,picH)
 if(mark)stamp(g,mainX+picW*mark.x,mainY+picH*mark.y,Math.max(18,picW*.017))
 const max=w-margin*2-318
 label(pose.place,margin,base+81,48,dark,'left',serif,max,750)
 let lines=[],size=38
 const description=note||(mark?'圈出的是想请校友核对的地方。':'用同样的角度看看那天的善高。')
 do{
  g.font='500 '+size+'px sans-serif';lines=splitInk(g,description,max)
  if(lines.length<=3||size<=23)break
  size--
 }while(true)
 for(let i=0;i<lines.length&&i<3;i++)label(lines[i],margin,base+145+i*(size+14),size,dark,'left','sans-serif',max)
 rule(h-88,margin,margin+max)
 label(dateLabel(date)+'　/　'+(mark?'画面标记　'+value(mark.x)+'，'+value(mark.y):'善高随手拍'),margin,h-39,25,quiet,'left','sans-serif',max)
 const unit=qr.width/10,n=unit*Math.floor(254/unit)
 g.imageSmoothingEnabled=false
 g.drawImage(qr,Math.round(w-margin-127-n/2),Math.round(base+161-n/2),n,n)
 label('扫码回到这个角度',w-margin-127,h-39,25,dark,'center')
 return new Promise((yes,no)=>paper.toBlob(b=>b?yes(b):no(Error('print')),'image/png'))
}

// Nothing is posted on the student's behalf. The ordinary camera roll,
// public story, clipboard URL and the optional comparison print are separate.
export function sameView(shot,game,plate,back){
 const {pose,date}=shot
 const hash=cameraHash(pose)
 if(!hash)return null
 const url=location.origin+location.pathname+hash
 let mark=null,working=false
 const root=document.createElement('dialog')
 root.id='sameView';root.setAttribute('aria-label','同一机位')
 const [fw,fh]=filmSizes[pose.moment.lens.frame]
 const find=s=>root.querySelector(s)
 const issue=document.getElementById('join')?.getAttribute('href')
 const render=(img,label,cls)=>'<button type="button" class="samePhoto '+cls+'" data-same="mark" aria-label="'+label+'，点图标记">'+img+
  '<small>'+label+'</small><i hidden aria-hidden="true"></i></button>'
 root.innerHTML='<header><div><small>重返善高　/　'+esc(pose.place)+'</small><h2>同一机位</h2></div>'+
  button('close',icon('x'),'aria-label="返回照片"')+'</header>'+
  '<div id="samePanel"><section id="samePhotos">'+
  (plate?render('','参考照','sameOld'):'')+render('<img alt="游戏取景">','游戏画面','sameNow')+'</section>'+
  '<div id="sameTools"><div id="sameLocate"><span>点图圈出想校对的地方</span>'+button('undo','去掉标记','hidden')+'</div>'+
  '<textarea aria-label="校对说明" maxlength="72" rows="2" placeholder="选填。这里和你记得的善高有什么不同？"></textarea>'+
  (plate?'<label class="oldConsent"><input type="checkbox">在生成的校对图上附旧照</label>':'')+
  '<p id="sameStatus" role="status">'+word+'</p><input id="sameLink" readonly hidden aria-label="机位链接">'+
  '<p class="samePolicy">校对图只在本机生成。'+(issue?'<a rel="noopener noreferrer" target="_blank" href="'+esc(issue)+'">去 GitHub 投稿 ↗</a>':'')+'</p></div></div>'+
  '<footer>'+button('copy',icon('share')+'复制机位')+button('make',icon('qr')+'生成机位卡')+'</footer>'
 const gallery=find('#samePhotos'),stampBtn=find('[data-same=make]'),old=find('input[type=checkbox]')
 const status=msg=>find('#sameStatus').textContent=msg
 find('.sameNow img').src=game.src
 if(plate){
  // The wipe and opacity belong to the viewfinder, never the proof sheet.
  plate.style.removeProperty('clip-path')
  plate.style.removeProperty('opacity')
  find('.sameOld').prepend(plate)
 }
 document.body.append(root);root.showModal()
 gallery.dataset.pair=plate?'yes':'no'
 gallery.dataset.aspect=fw>fh?'wide':'tall'
 gallery.style.setProperty('--shape',String(fw/fh))
 const refresh=()=>{
  find('[data-same=undo]').hidden=!mark
  find('#sameLocate span').textContent=mark?'标记位置　'+value(mark.x)+'，'+value(mark.y):'点图圈出想校对的地方'
  for(const i of gallery.querySelectorAll('i')){
   i.hidden=!mark
   if(mark){i.style.left=mark.x*100+'%';i.style.top=mark.y*100+'%'}
  }
  stampBtn.innerHTML=icon('qr')+(old?.checked?'生成对照卡':mark||copyText(find('textarea').value)?'生成校对卡':'生成机位卡')
 }
 if(old)old.onchange=()=>{
  status(old.checked?'对照卡上会有旧照。分享前请确认授权，避开人脸和个人信息。':word)
  refresh()
 }
 find('textarea').oninput=refresh
 const close=()=>{
  root.close();root.remove()
  back()
 }
 root.oncancel=e=>{e.preventDefault();close()}
 root.onclick=async e=>{
  const b=e.target.closest('[data-same]'),k=b?.dataset.same
  if(k==='close')return close()
  if(!b||working)return
  if(k==='mark'){
   const r=b.getBoundingClientRect(),clamp=n=>Math.min(1,Math.max(0,n))
   mark=e.detail?{x:clamp((e.clientX-r.left)/r.width),y:clamp((e.clientY-r.top)/r.height)}:{x:.5,y:.5}
   refresh()
  }else if(k==='undo'){mark=null;refresh()}
  else if(k==='copy'){
   try{
    await navigator.clipboard.writeText(url)
    status('机位链接已复制。'+(['127.0.0.1','localhost'].includes(location.hostname)?'本机链接只能在这台设备上打开。':'朋友打开后可以按同一角度重拍。'))
   }catch{
    const link=find('#sameLink')
    link.hidden=false;link.value=url;link.focus();link.select()
    status('选中的机位链接可以手动复制。')
   }
  }else if(k==='make'){
   working=b.disabled=true
   const source=old?.checked?plate:null,words=copyText(find('textarea').value)
   try{
    await game.decode()
    if(!root.open)return
    const card=await angleCard({url,pose,date,game,reference:source,mark,note:words})
    if(!root.open)return
    deliverPicture(card,'重返善高_同一机位_'+dateLabel(date)+'.png',status,{title:'同一机位',preview:true,
     tip:source?'这张图含有旧照。公开时请先征得照片作者及入镜同学的同意。':'二维码只有游戏机位，照片和标注不上传。'})
   }catch{status('这次没能生成图片，可以先复制机位。')}
   finally{working=b.disabled=false}
  }
 }
 return close
}
