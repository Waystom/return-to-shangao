import {T} from '../vendor/district117.mjs'
import {createStudent} from './student.mjs'
import {cards} from '../../shared/placards.mjs'
import {motions} from '../../shared/gestures.mjs'
import {canDraw} from './light-visit.mjs'

// 5 poses, one temporary context. Retain just the tiny 2D pictures for the
// current look. No second render loop or profile pictures on the server.
let cached=null
export function previews(el,look){
 const key=JSON.stringify(look)
 if(key===cached?.key)return place(el,cached.images)
 const start=()=>{
  if(!el.open||key===cached?.key)return
  const canvas=document.createElement('canvas')
  if(!canDraw(canvas,true))return
  const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true})
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(29,1,.05,9)
  const sun=new T.DirectionalLight(0xffefd7,2.09),rim=new T.DirectionalLight(0xe3edff,1.6)
  sun.position.set(-1.2,1.7,-2);rim.position.set(1,1,1.8)
  scene.add(sun,rim,new T.HemisphereLight(0xfff9ef,0xcfdad4,1.93))
  const images={}
  renderer.setSize(184,184,false)
  let doll
  try{
   doll=createStudent(look);scene.add(doll.group)
   for(const kind of ['wave','applause','heart','cheer','stretch']){
    const cv=document.createElement('canvas'),ctx=cv.getContext('2d')
    cv.width=cv.height=184
    const high=kind==='cheer'||kind==='heart'||kind==='stretch'
    const t=high?.833:.781
    camera.position.set(.1,t*doll.height+.084,-doll.height*(high?1.52:1.214))
    camera.lookAt(0,t*doll.height,0)
    doll.group.rotation.y=kind==='applause'?.42:kind==='heart'?.05:-.184
    const gesture=kind==='wave'?null:{kind,t:motions[kind].peak,span:motions[kind].span}
    for(let i=0;i<6;i++)doll.animate({t:.473+i*.145,gesture,action:kind==='wave'?'wave':'idle'},.145)
    renderer.render(scene,camera)
    ctx.drawImage(canvas,0,0)
    images[kind]=cv
   }
   cached={key,images}
   place(el,images)
  }finally{
   doll?.dispose()
   renderer.dispose()
   renderer.forceContextLoss()
  }
 }
 requestAnimationFrame(start)
}
function place(el,images){
 for(const c of el.querySelectorAll('canvas[data-pose]')){
  const pic=images[c.dataset.pose]
  if(pic)c.getContext('2d').drawImage(pic,0,0)
 }
}
export function gesturePrint(shot,kind,place,stamp,style){
 const c=document.createElement('canvas'),vertical=shot.width<shot.height
 c.width=vertical?960:1480;c.height=vertical?1440:1090
 const g=c.getContext('2d')
 const w=c.width-76,h=c.height-296
 const scale=Math.max(w/shot.width,h/shot.height)
 g.fillStyle='#fffaf0';g.fillRect(0,0,c.width,c.height)
 g.save();g.beginPath();g.rect(38,90,w,h);g.clip()
 g.drawImage(shot,38+(w-shot.width*scale)*.5,90+(h-shot.height*scale)*.5,shot.width*scale,shot.height*scale)
 g.restore()
 g.font='600 26px sans-serif';g.fillStyle='#2b6054'
 g.fillText('嘉 善 高 级 中 学    /    北 校 区',45,57)
 g.textAlign='right';g.fillText(stamp, c.width-46,57)
 g.textAlign='left'
 g.fillStyle='#133d35';g.font='700 59px "Noto Serif CJK SC",serif'
 const line={placard:cards[style]?.[4],five:'这一掌，算我们约好了。',heart:'比个心，留在这里。',applause:'这次，掌声给你。',cheer:'下课了，去操场吧！',stretch:'课间，伸个懒腰。'}
 g.fillText(line[kind],41,c.height-104,c.width-230)
 g.fillStyle='#57736a';g.font='500 29px sans-serif'
 g.fillText(place,46,c.height-45,c.width-230)
 const x=c.width-119,y=c.height-98
 g.translate(x,y);g.rotate(-.12);g.textAlign='center'
 g.strokeStyle='#b44829';g.fillStyle='#b44829';g.lineWidth=3
 g.beginPath();g.arc(0,0,65,0,Math.PI*2);g.stroke()
 g.beginPath();g.arc(0,0,59,0,Math.PI*2);g.lineWidth=1;g.stroke()
 g.font='700 30px "Noto Serif CJK SC",serif';g.fillText('重返',0,-8);g.fillText('善高',0,30)
 return c
}
