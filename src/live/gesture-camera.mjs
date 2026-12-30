import {nearGate} from '../../shared/placards.mjs'
import {stature} from './student-look.mjs'
import {motions,meet,closeForFive} from '../../shared/gestures.mjs'

const {sin,cos,min,max,hypot,abs,PI}=Math
export function roomToMeet(a,b,api){
 if(!closeForFive(a,b))return false
 const {pair}=meet([a,b],motions.five.peak)
 const boom=api.rooms()?.boom
 const dx=b.x-a.x,dy=b.y-a.y,d=hypot(dx,dy)
 if(d>.16&&boom){
  for(const z of [.76,1.27,1.52]){
   if(boom(a.x,a.y,a.z+z,dx/d,dy/d,0,d)<d-.052)return false
  }
 }
 // Sample both approaches and the final two footholds. This also catches a
 // seated desk, railing or step between two students on the same storey.
 for(let i=0;i<2;i++){
  const p=i?b:a,q=pair[i]
  const n=Math.ceil(hypot(p.x-q.x,p.y-q.y)/.105)
  for(let j=1;j<=n;j++){
   const z=api.landingFloor(p.x+(q.x-p.x)*j/n,p.y+(q.y-p.y)*j/n)
   if(!Number.isFinite(z)||abs(z-q.z)>.14)return false
  }
 }
 return true
}
function chooseAngle(mid,yaw,aim,dist,pair,api){
 const boom=api.rooms()?.boom
 if(!boom)return {yaw,dist}
 let best=-1,pick
 const angles=pair?[0,PI,.36,-.36,PI-.36,PI+.36]:[0,.42,-.42,.93,-.93,-1.34,1.34]
 for(const offset of angles){
  const a=yaw+offset,u=sin(a),v=cos(a)
  let far=dist
  for(const side of [0,.173,-.173]){
   const near=boom(mid.x+side*v,mid.y-side*u,mid.z+aim,u,v,0,dist+.32)
   far=min(far,near-.24)
  }
  const value=far-(pair?abs(sin(offset)):abs(offset))*.18
  if(value>best){best=value;pick={yaw:a,dist:far}}
  if(value>=dist-.01)break
 }
 return pick
}
export function signShow(data,players,id,start,place){
 const {kind,actors,code}=data
 const high=kind==='five',own=actors.some(q=>q.id===id)
 const {span,peak}=motions[kind]
 const heights=actors.map(q=>stature(players.get(q.id)?.look))
 const tall=max(...heights)
 const top=min(...heights)*.787+.306
 const layout=high&&meet(actors,peak)
 const mid=high?layout.mid:actors[0]
 const placard=kind==='placard',gateway=placard&&nearGate({...mid,zone:'campus'})
 const front=gateway?Math.atan2(mid.x-1.69,mid.y+81.5):actors[0].yaw
 const frame=high?layout.face+PI/2:front+(placard?.025:.12)
 const sample={kind,style:data.style,t:0,span,top,gap:layout?.gap||0}
 const show={kind,style:data.style,code,own,place,actors,start,span,peak,end:start+span*1000,t:0,pose:new Map(),members:new Set(actors.map(q=>q.id))}
 let lens=null,ratio=0
 show.advance=now=>{
  const raw=(now-start)*.001
  // Keep the contact frame even when a low-FPS client skips over it.
  const time=own&&show.t<peak&&raw>=peak?peak:raw
  show.t=time
  if(time<0)return
  const walking=high?meet(actors,time).pair:actors
  for(const [i,q] of actors.entries()){
   const {x,y,z,yaw,steps=0}=walking[i]
   const gaze=high?Math.atan2((heights[1-i]-heights[i])*.938,layout.gap)*.856:0
   show.pose.set(q.id,{x,y,z,yaw:gateway?front:yaw,action:'idle',pitch:0,gesture:{...sample,t:time,steps,gaze}})
  }
 }
 show.camera=(cam,api)=>{
  if(show.t<0)return false
  const lifted=kind==='heart'||kind==='stretch'||kind==='cheer'
  const focus=tall*(lifted?.59:.526)
  if(!lens||Math.abs(cam.aspect-ratio)>.03){
   ratio=cam.aspect
   const half=Math.tan(cam.fov*PI/360)
   const d=max((focus+(placard?.299:.211))/half,(high?.91:placard?.623:.79)/max(.21,ratio*half))
   lens=chooseAngle(mid,frame,focus,d,high,api)
  }
  if(!lens||lens.dist<(high?.94:.71))return false
  const {yaw,dist}=lens,step=high?.045:.034
  const r=dist*(1-step*sin(PI*show.t/span))
  const center=mid.z+(dist<1.44?max(focus,tall*.81):focus)
  cam.position.set(mid.x+sin(yaw)*r,center+(placard?.224:.107),-mid.y-cos(yaw)*r)
  cam.lookAt(mid.x,center,-mid.y)
  return true
 }
 return show
}
