import {closet,same,uniforms,picker,shelf,shuffle} from './closet.mjs'
import {T} from '../vendor/district117.mjs'
import {canDraw} from './light-visit.mjs'
import {createStudent} from './student.mjs'
import {options,parseLook} from './student-look.mjs'

const groups=[['轮廓','shape stature face skin eyes brow'],['发型','hair tint glasses'],['穿搭','uniform trim bag shoes mark'],['衣橱','']]
export function wardrobe(el,initial,onChange,scope='guest'){
 const blank=parseLook(initial),undo=[],cabinet=closet(scope)
 let look={...blank},tab=0,closeUp=false,angle=.117,drag,stop,frame,doll,confirm=null,pose=0
 el.innerHTML='<section class="portraits"><div class="mirror">'+
  '<canvas tabindex="0" aria-label="三维形象预览，用左右键或拖动旋转"></canvas>'+
  '<button type="button" data-zoom>看面部</button><button type="button" data-move>换动作</button>'+
  '<small aria-live="polite">左右拖动旋转</small></div>'+
  '<div class="selectLook"><div class="segments"></div><div class="options"></div>'+
  '<div class="restyle"><button type="button" data-history="undo" disabled>撤销</button><div><span role="status"></span><button type="button" data-fold hidden>向下看 ↓</button></div>'+
  '<button type="button" data-history="first" disabled>初始形象</button></div></div></section>'
 const question=el.querySelector('[role=status]'),list=el.querySelector('.options')
 const more=el.querySelector('[data-fold]')
 let timer
 const message=text=>{clearTimeout(timer);question.textContent=text;if(text)timer=setTimeout(()=>question.textContent='',1840)}
 function scrollHint(){
  const extent=list.scrollHeight-list.clientHeight
  const next=list.scrollTop<extent-4
  const dest=tab===3&&list.querySelector('.kitLine')
  const kits=dest&&dest.getBoundingClientRect().bottom>list.getBoundingClientRect().bottom
  more.hidden=extent<6
  if(more.hidden){list.classList.remove('below');return}
  more.dataset.target=next?(kits?'slots':'next'):'top'
  more.textContent=next?(kits?'我的搭配 ↓':'向下看 ↓'):'回顶部 ↑'
  list.classList.toggle('below',next)
 }
 const watch=new ResizeObserver(scrollHint)
 watch.observe(list)
 list.onscroll=scrollHint
 const drawHistory=()=>{
  el.querySelector('[data-history=undo]').disabled=!undo.length
  el.querySelector('[data-history=first]').disabled=same(blank,look)
 }
 const stages=['站好','挥手','行走','比心','举牌']
 const cv=el.querySelector('canvas')
 if(!canDraw(cv,true))return null
 const ctx=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true})
 ctx.setPixelRatio(Math.min(devicePixelRatio,2));ctx.outputColorSpace=T.SRGBColorSpace
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(26,1,.025,16)
 scene.add(new T.HemisphereLight(0xfff9f0,0xe3dbd2,1.94))
 for(const [c,intensity,p]of [[0xffeed9,1.93,[-1,2,-1.91]],[0xd9eeff,2.54,[2,2,1.8]]]){
  const l=new T.DirectionalLight(c,intensity);l.position.set(...p);scene.add(l)
 }
 function build(){
  if(doll){scene.remove(doll.group);doll.dispose()}
  doll=createStudent(look);scene.add(doll.group);onChange({...look})
 }
 function select(){
  el.querySelector('.segments').innerHTML=groups.map(([t],i)=>'<button type="button" data-section="'+i+'" aria-pressed="'+(tab===i)+'">'+t+'</button>').join('')
  const pick=groups[tab][1].split(' ')
  list.innerHTML=tab===3?shelf(look,cabinet,confirm):options.filter(o=>pick.includes(o.key)).map(o=>
   '<div><b>'+o.label+'</b><div>'+o.choices.map((t,i)=>picker(look,o,i)).join('')+'</div></div>').join('')
  drawHistory()
  scrollHint()
 }
 function redraw(){
  const old=list.scrollTop
  select()
  list.scrollTop=old
 }
 function zoom(v){
  closeUp=v;el.querySelector('[data-zoom]').textContent=v?'看全身':'看面部'
 }
 function change(v,text='',remember=true){
  confirm=null
  const next=parseLook(v)
  if(!same(look,next)){
   if(remember)undo.push(look)
   if(undo.length>36)undo.shift()
   look=next;build()
  }
  message(text)
  redraw()
 }
 function kit(action,i){
  if(action==='school'){
   angle=.101;zoom(false)
   change({...look,...uniforms[i][2]},'已试穿')
  }else if(action==='use'){
   const data=cabinet.current()[i]
   angle=.131;zoom(false)
   if(data)change(data,'已试穿')
  }else if(action==='no'){confirm=null;redraw()}
  else if(action==='yes'||action==='keep'||action==='forget'){
   if(action==='yes'){
    if(confirm?.i!==i)return
    action=confirm.action
   }else if(cabinet.current()[i]){
    confirm={action,i}
    message('')
    redraw();return
   }
   const removing=action==='forget'
   const ok=cabinet.save(i,removing?null:look)
   message(ok?removing?'已移除':'已存本机':'本机存储不可用')
   confirm=null
   redraw()
  }
 }
 el.onclick=e=>{
  const button=e.target.closest('button'),k=button?.dataset
  if(!k)return
  if(k.fold!==undefined){
   if(k.target==='slots'){
    const a=list.querySelector('.kitLine')
    if(a)list.scrollTop+=a.getBoundingClientRect().top-list.getBoundingClientRect().top-23
   }else if(k.target==='top')list.scrollTop=0
   else list.scrollTop+=Math.max(47,list.clientHeight*.84)
   scrollHint()
  }
  if(k.zoom!==undefined)zoom(!closeUp)
  if(k.move!==undefined){
   pose=(pose+1)%stages.length
   el.querySelector('small').textContent=stages[pose]
   angle=.125
   zoom(false)
  }
  if(k.section!=null){
   tab=Number(k.section);confirm=null;message('');select();zoom(tab===1);list.scrollTop=0
   if(tab===3)angle=.124
   el.querySelector('[data-section="'+tab+'"]').focus({preventScroll:true})
  }
  if(k.history==='undo'&&undo.length)change(undo.pop(),'已撤销',false)
  if(k.history==='first')change(blank,'已恢复')
  if(k.kit)kit(k.kit,Number(k.slot))
  if(k.field){
   if(['face','skin','eyes','brow','hair','glasses','tint'].includes(k.field))zoom(true)
   if(['shape','stature','uniform','shoes','trim','bag'].includes(k.field))zoom(false)
   if(k.field==='bag')angle=2.67
   else if(Math.cos(angle)<0)angle=.24
   change({...look,[k.field]:Number(k.choice)})
   el.querySelector('[data-field="'+k.field+'"][data-choice="'+k.choice+'"]').focus({preventScroll:true})
  }
 }
 cv.onkeydown=e=>{
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){
   e.preventDefault();e.stopPropagation();angle+=e.code==='ArrowLeft'?-.251:.251
  }
 }
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);drag=e.clientX}
 cv.onpointermove=e=>{if(drag==null)return;angle+=(e.clientX-drag)*.018;drag=e.clientX}
 cv.onlostpointercapture=cv.onpointercancel=cv.onpointerup=()=>{drag=null}
 let prev=0
 function tick(now){
  if(stop)return
  frame=requestAnimationFrame(tick)
  if(now-prev<32)return
  const dt=Math.min(.09,(now-prev)/1000);prev=now
  const w=cv.clientWidth,h=cv.clientHeight
  if(!w||!h)return
  if(Math.abs(cam.aspect-w/h)>.001||Math.abs(cv.width-w*ctx.getPixelRatio())>1){
   cam.aspect=w/h;cam.updateProjectionMatrix();ctx.setSize(w,h,false)
  }
  const d=doll.height
  const action=pose===1?'wave':pose===2?'walk':'idle'
  const t=now*.001,gesture=pose===3?{kind:'heart',t:1.693+.275*Math.sin(t*2),span:3.5}:
   pose===4?{kind:'placard',style:3,t:2.37+.69*Math.sin(t),span:4.65}:null
  doll.animate({t,action,gesture,held:'',pitch:0},dt)
  doll.group.rotation.y=angle
  const y=closeUp?d*.886:pose===3?d*.566:d*.49
  const range=closeUp?Math.max(1.29,.95/cam.aspect):Math.max(d*(pose===3?2.891:2.57),(pose===4?1.966:1.82)/cam.aspect)
  cam.position.set(0,y+(closeUp?.063:.21),-range);cam.lookAt(0,y,0)
  ctx.render(scene,cam)
 }
 build();select();tick(performance.now())
 const destroy=()=>{stop=true;clearTimeout(timer);watch.disconnect();list.onscroll=null;cancelAnimationFrame(frame);doll.dispose();ctx.dispose();ctx.forceContextLoss();el.onclick=null}
 destroy.shuffle=()=>{angle=.186;zoom(false);change(shuffle(look),'仅换装扮')}
 return destroy
}
