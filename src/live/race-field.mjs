import {T} from '../vendor/district117.mjs'
import {course,laneWidth,position,offset,running,ranking,clamp,ease} from '../../shared/track.mjs'
import {meet,pacePieces,timerAt} from '../grounds/meet.mjs'
import {campusPlan} from '../grounds/form.mjs'
import {paintSchool} from '../grounds/materials.mjs'
import {makePiece,colorsFor} from '../grounds/realize.mjs'
import {campusIndex} from '../campus-index.mjs'

function clock(group){
 const canvas=document.createElement('canvas')
 canvas.width=512;canvas.height=192
 const c=canvas.getContext('2d',{alpha:false}),tex=new T.CanvasTexture(canvas)
 tex.colorSpace=T.SRGBColorSpace
 tex.minFilter=T.LinearFilter;tex.generateMipmaps=false
 const panel=new T.Mesh(new T.PlaneGeometry(1.62,.613),
  new T.MeshBasicMaterial({map:tex,toneMapped:false}))
 panel.name='压线计时 · 金色秒表'
 panel.position.set(timerAt.x,1.087,-timerAt.y-.131)
 panel.rotation.y=Math.PI
 group.add(panel)
 let last=''
 return (ms,go,done)=>{
  const seconds=Math.max(0,ms/1000)
  const word=go?(done?'完  赛':ms<0?'预  备':'计  时'):'检  录'
  const time=seconds.toFixed(2).padStart(5,'0')
  if(last===time+word)return
  last=time+word
  c.fillStyle='#191b1c';c.fillRect(0,0,512,192)
  c.textAlign='center';c.font='bold 40px sans-serif'
  c.fillStyle=done?'#64efce':'#f3dc9a';c.fillText(word,256,47)
  c.font='bold 127px monospace';c.fillStyle='#ffb032';c.fillText(time,256,160)
  tex.needsUpdate=true
 }
}
const {sin,cos,PI}=Math
export function raceField(){
 let gl,root,printed,band,groupId
 const board=new Map()
 function setup(world){gl=world}
 function parts(plan,group){
  const colors=colorsFor(plan.colors),compact=campusIndex(T)
  for(const p of plan.parts)group.add(makePiece(p,colors,gl.worldmat,compact))
 }
 function build(){
  root=new T.Group()
  root.name='运动会 · 西直道'
  const plan=campusPlan()
  paintSchool(plan);meet(plan)
  parts(plan,root)
  gl.scene.add(root);printed=clock(root)
 }
 function set(mode,me,group){
  if(!gl)return
  if(!mode){
   if(root)root.visible=false
   groupId=''
   return
  }
  if(!root)build()
  root.visible=true
  const key=mode===100?'sprint':'team'+group.length
  if(groupId!==key){
   if(band)band.visible=false
   groupId=key
   if(!board.has(key)){
    const p=campusPlan(),group3=new T.Group()
    paintSchool(p)
    const marks=group.slice(0,-1).map(r=>r.from+r.length)
    pacePieces(p,mode,mode===400?marks:[])
    parts(p,group3);board.set(key,group3);root.add(group3)
   }
   band=board.get(key)
  }
  band.visible=true
  band.position.x=mode===100?-me*laneWidth:0
 }
 function update(h,t,go){
  if(!root?.visible)return
  const finish=h.mode===400?h.rows.at(-1).finish:ranking(h)[0]?.finish
  printed(finish??(Math.floor(t/78)*78),go,finish!=null)
 }
 return {setup,set,update}
}

// Camera poses have no bearing on simulation. For relay heats everybody
// can follow the live baton, with a longer boom during each exchange.
const angles=['跟跑','第一人称','侧拍']
export function cameraRig(){
 let view=0,last=-1,focus=0
 const aim=new T.Vector3(),goal=new T.Vector3(),from=new T.Vector3()
 const quiet=matchMedia('(prefers-reduced-motion:reduce)')
 function draw(cam,h,me,t,busy,lock){
  if(!h)return true
  const relay=h.mode===400
  const current=relay?running(h):-1
  const lane=relay?(current>=0?current:h.rows.length-1):me
  const r=h.rows[lane]
  const active=!busy&&t>=-5900&&r.finish==null
  const m=position(h,lane,t),{d,velocity:v,reach,leanIn,stepCycle,launch,lean}=m.run
  const age=(t-(r.started??0))*.001
  const aspect=cam.aspect,narrow=aspect<.91
  const first=active&&view===1&&lane===me
  const weak=quiet.matches?0:1
  const swing=cos(stepCycle*2*PI)
  const phase=clamp(v*.125)
  const open=reach||leanIn||0
  if(first){
   const bob=-.011*phase*weak*cos(stepCycle*4*PI)
   const eye=1.588-.292*launch-.135*lean+bob
   const p=offset(m,.016*weak*phase*swing,.122+launch*.175+.148*lean)
   cam.position.set(p.x,m.z+eye,-p.y)
   cam.rotation.set(-.094-.131*launch+weak*.003*swing*phase,-m.yaw+.043*(relay?1:0),0,'YXZ')
   return false
  }
  const side=view===2||busy
  const out=relay?-1:me<4?-1:1
  // Infield cameras look back at the stands on a sprint, and avoid
  // passing through the relay flags near the measuring line.
  if(side){
   const distance=narrow?4.18:4.637
   const front=relay?Math.max(reach,leanIn):0
   const fore=busy?2.964:.831-.967*phase+front*4.044
   const p=offset(m,relay?distance-3.847*front:out*distance,fore)
   from.set(p.x,1.364+(busy?.47:0)+.434*open,-p.y)
   const q=offset(m,relay?.17+.158*front:0,busy?0:.362)
   goal.set(q.x,1.004,-q.y)
  }else{
   const boom=(narrow?4.394:3.973)+.435*phase+.763*open
   const shift=(relay?.571:(me%2?-.427:.427))*(narrow?.35:1)
   const level=relay?Math.min(.635,.635*ease((age+.15)/.65)):0
   const sideP=course(h.mode,d-boom,relay?0:lane,shift+(relay?Math.max(.006,level)+.183*open:0))
   const look=course(h.mode,d+(relay?1.716:1.643),relay?0:lane,relay?.218:0)
   const wave=.025*swing*phase*weak
   from.set(sideP.x,2.018+.668*phase+.393*open+wave,-sideP.y)
   goal.set(look.x,.996+.18*phase,-look.y)
  }
  // A one-pole damper only on changes of baton carrier, not on yaw.
  // The 0.7 m lateral offset converges in under a quarter turn.
  const dt=(t-last)*.001
  if(relay&&last>=0&&dt>=0&&dt<.1&&!side&&!lock){
   aim.lerp(goal,clamp(dt*19,.16,1))
  }else aim.copy(goal)
  focus=lane;last=t
  cam.position.copy(from)
  cam.lookAt(aim)
  return true
 }
 return {
  next(){view=(view+1)%angles.length;last=-1;return angles[view]},
  reset(){view=0;last=-1},
  get index(){return view},get name(){return angles[view]},get focus(){return focus},draw
 }
}
