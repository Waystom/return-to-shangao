import {T} from '../vendor/district117.mjs'
import {canDraw} from './light-visit.mjs'
import {createStudent} from './student.mjs'
import {options,parseLook} from './student-look.mjs'

const groups=[['轮廓','shape stature face skin eyes brow'],['发型','hair tint glasses'],['穿搭','uniform trim bag shoes mark']]
export function wardrobe(el,initial,onChange){
 let look=parseLook(initial),tab=0,closeUp=false,angle=.22,drag,stop,frame,doll
 el.innerHTML='<section class="portraits"><div class="mirror"><canvas aria-label="三维形象预览，左右拖动旋转"></canvas><button type="button" data-zoom>看面部</button><small>拖动可旋转</small></div><div class="selectLook"><div class="segments"></div><div class="options"></div></div></section>'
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
  el.querySelector('.options').innerHTML=options.filter(o=>pick.includes(o.key)).map(o=>
   '<div><b>'+o.label+'</b><div>'+o.choices.map((t,i)=>'<button type="button" data-field="'+o.key+'" data-choice="'+i+'" aria-pressed="'+(i===look[o.key])+'">'+t+'</button>').join('')+'</div></div>').join('')
 }
 function zoom(v){
  closeUp=v;el.querySelector('[data-zoom]').textContent=v?'看全身':'看面部'
 }
 el.onclick=e=>{
  const k=e.target.dataset
  if(k.zoom!==undefined)zoom(!closeUp)
  if(k.section!=null){tab=Number(k.section);select();zoom(tab===1);el.querySelector('.options').scrollTop=0}
  if(k.field){
   look[k.field]=Number(k.choice)
   for(const b of e.target.parentElement.children)b.setAttribute('aria-pressed',b===e.target)
   if(['face','skin','eyes','brow','hair','glasses','tint'].includes(k.field))zoom(true)
   if(['shape','stature','uniform','shoes','trim','bag'].includes(k.field))zoom(false)
   if(k.field==='bag')angle=2.67
   else if(Math.cos(angle)<0)angle=.24
   build()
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
  doll.animate({t:now*.001,action:'idle',held:'',pitch:0},dt)
  doll.group.rotation.y=angle
  const y=closeUp?d*.886:d*.49
  const range=closeUp?Math.max(1.29,.95/cam.aspect):Math.max(d*2.57,1.82/cam.aspect)
  cam.position.set(0,y+(closeUp?.063:.21),-range);cam.lookAt(0,y,0)
  ctx.render(scene,cam)
 }
 build();select();tick(performance.now())
 return ()=>{stop=true;cancelAnimationFrame(frame);doll.dispose();ctx.dispose();ctx.forceContextLoss();el.onclick=null}
}
