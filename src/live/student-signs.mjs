import {T} from '../vendor/district117.mjs'
import {V,smooth,sin,cos,TAU} from './student-mesh.mjs'
import {basis,aimArm} from './student-arms.mjs'

const axis=(x,y,z)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const mix=(a,b,t)=>a+(b-a)*t
// The hand lies along the negative local y axis. Point the thumb and palm
// independently so the flat palms, rather than the knuckles, make contact.
function hands(j,base,chest,side,target,along,across,pole,curl,k){
 const {bones}=j,{arm,fingers,s}=side
 const shoulder=base.clone().add(bones[arm].position.clone().applyQuaternion(chest))
 aimArm(bones,side,shoulder,chest,target,basis(along,across),pole,k)
 bones[fingers].rotation.z=mix(bones[fingers].rotation.z,curl*s,k)
}
export function perform(j,g,scale){
 const {t,kind,span}=g
 const high=kind==='five',heart=kind==='heart',applause=kind==='applause',rest=kind==='stretch'
 const {bones,root,chest,head,sides}=j
 const ready=high?smooth(t,.72,1.33):smooth(t,0,rest?.86:.51)
 const k=ready*(1-smooth(t,high?2.15:span-.72,high?2.8:span))
 const lean=heart?.03:applause?-.092:rest?.067:high?-.078:.031
 const wave=heart?.118*sin((t-.25)*2.1):rest?.17*sin(1.83*t):high?.024:.04*cos(t*3.1)
 const spine=bones[chest],hip=bones[root],face=bones[head]
 const clap=applause?(1-cos(TAU*(t-.55)/.31))*.5:0
 const jump=kind==='cheer'?.5+.5*cos((t-.52)*7.9):0
 if(high&&g.steps>0){
  const step=sin(t*TAU*1.87)*g.steps
  for(const {thigh,shin,foot,s} of sides){
   const lift=Math.max(0,s*step),knee=lift*.42,angle=step*s*.168
   bones[thigh].rotation.x+=angle+knee*.54
   bones[shin].rotation.x-=knee
   bones[foot].rotation.x+=knee*.46-angle
  }
 }
 if(k<.0001)return
 hip.rotation.y*=1-k
 spine.quaternion.slerp(axis(lean+.014*clap,high?.111:0,wave),k)
 face.quaternion.slerp(axis(-lean+(heart?-.027:high?(g.gaze||0):applause?.032*cos(t*6):.098),0,wave*-.6+(heart?.113:0)),k)
 const body=hip.quaternion.clone().multiply(spine.quaternion)
 const base=hip.position.clone().add(spine.position.clone().applyQuaternion(hip.quaternion))
 const local=v=>v.applyQuaternion(body).add(base)
 const pole=(s,y=-1,z=.2)=>V(s,y,z).applyQuaternion(body)
 for(const side of sides){
  const {s}=side
  const aim=(...params)=>hands(j,base,body,side,...params,k)
  if(applause){
   const x=28+125*clap,h=242+13*sin(t*7.2+s)
   aim(local(V(s*x,h,-303-22*clap)),V(.16*s*clap,.736,-.68),V(1,0,0),pole(s*.91),-.081)
  }else if(heart){
   const wrist=local(V(s*132,769,-126))
   aim(wrist,pole(-s*.92,-.385,.1),pole(s*.38,-.847,.25),pole(s*1.3,.29,-.26),-.056)
  }else if(rest){
   aim(local(V(s*104,814,-87)),pole(-s*.88,.426,-.041),pole(-s*.476,-.85,-.07),pole(s,.36,-.1),-.2)
  }else if(high&&s>0){
   const contact=smooth(t,1.35,1.798)*(1-smooth(t,1.91,2.27))
   const tangent=V(.184*(1-contact),1,-.053*(1-contact)).normalize()
   const palm=V(238*(1-contact),g.top/scale-48*(1-contact),mix(-178,-g.gap*.5/scale+25,contact))
   const wrist=palm.addScaledVector(tangent,-56)
   aim(wrist,tangent,V(.185*(1-contact),0,1),V(1.15,-.89,.23),.116)
  }else if(high){
   aim(local(V(-196,-52,-231)),pole(-.22,-.61,-.88),pole(1,0,-.21),pole(-.74,-1,.86),-.46)
  }else{
   const sideJump=s>0?jump:.64+.34*jump
   aim(local(V(s*(349+72*sideJump),618+137*sideJump,-102)),pole(s*.24,1,-.05),pole(1,-s*.238,.16),pole(s,.34,.28),-.55)
  }
 }
}
