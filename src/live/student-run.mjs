import {T} from '../vendor/district117.mjs'
import {V,builder,clamp,smooth,sin,cos,TAU,PI} from './student-mesh.mjs'
import {aimArm,basis} from './student-arms.mjs'
import {strideLength} from '../../shared/track.mjs'

const lerp=(a,b,t)=>a+(b-a)*t
const up=V(0,1,0)
let wand
export function batonMesh(rig,fabric){
 if(!wand){
  const m=builder()
  m.loft(0xd43822,[[-146,14,14],[-144,18,18],[-138,19,19],[138,19,19],[144,18,18],[146,14,14]],12)
  for(const d of [-132,-118,0,114,128]){
   m.loft(d?0xffdf98:0x952316,[[d,19.75,19.75],[d+5,19.75,19.75]],12)
  }
  for(const d of [-1,1]){
   m.loft(0x792827,[[d*146.2-.7,12,12],[d*146.2+.7,12,12]],12)
   m.loft(0xef7653,[[d*146.3-1,15,15],[d*146.3+1,15,15]],12)
  }
  wand=m.finish()
 }
 const baton=new T.Mesh(wand,fabric);baton.name='接力棒'
 baton.visible=false;rig.add(baton)
 return baton
}

// Pose in millimetres in the rig's right/up/back frame. The foot rolls
// about the toe when pushing off. Heel and forefoot contact use the actual
// support points of student-body's sole rather than the ankle centre.
export function sole(angle){
 const u=cos(angle),v=sin(angle)
 return Math.max(80*u+56*v,76*u+61*v,80*u-168*v,76*u-179*v,61*u-191*v)
}
function swingFoot(out,t,start,final){
 const rows=[start,[.488,.427,-1.26],[.184,.516,-1.01],[-.277,.403,-.51],
  [-.477,.273,.022],[-.44,.158,.143],final]
 const knots=[0,.16,.356,.554,.73,.856,1]
 let i=1
 while(i<knots.length-1&&t>knots[i])i++
 const u=(t-knots[i-1])/(knots[i]-knots[i-1]),v=1-u
 const a=rows[Math.max(0,i-2)],b=rows[i-1],c=rows[i],d=rows[Math.min(i+1,6)]
 for(let j=0;j<3;j++){
  // Cubic Hermite, with a softer bottom at the ends of the flight.
  const m=i===1?c[j]-b[j]:.5*(c[j]-a[j])
  const n=i===6?c[j]-b[j]:.5*(d[j]-b[j])
  out[j]=b[j]*(1+2*u)*v*v+m*u*v*v+c[j]*(1+2*v)*u*u-n*u*u*v
 }
}
function stepLeg(bones,side,phase,hip,launch,pace,speed,scale){
 const {s,thigh,shin,foot}=side
 const length=strideLength(speed)/scale
 const contact=lerp(.229,.168,smooth(speed,4.9,9.15))
 const stride=Math.min(702,length*contact)
 const hit=-stride*.441,lift=hit+stride
 let z=0,ankle=81,pitch=0
 if(phase<=contact){
  const f=phase/contact
  pitch=.045*(1-smooth(f,0,.149))-.526*smooth(f,.421,1)
  z=hit+stride*f
  ankle=sole(pitch)+2
 }else{
  const out=[]
  swingFoot(out,(phase-contact)/(1-contact),[lift*.001,(sole(-.526)+2)*.001,-.526],
    [hit*.001,(sole(.045)+2)*.001,.045])
  z=1000*out[0];ankle=1000*out[1];pitch=out[2]
 }
 const init=launch*(1-smooth(speed,1.1,5.36))
 z=lerp(z*pace,(s===1?311:-159),init)
 pitch=lerp(pitch*pace,s===1?-.397:0,init)
 ankle=Math.max(sole(pitch)+1,lerp(80+(ankle-80)*pace,sole(pitch)+2,init))
 // Exact planar leg lengths. Limit the swing (not the height of a planted
 // shoe) near full extension. Never lengthen a leg to reach the ground.
 const down=clamp(hip-ankle,82,784.5)
 const maxReach=Math.sqrt(784.51**2-down**2)
 z=clamp(z,-maxReach,maxReach)
 const len=Math.hypot(z,down)
 const a=Math.atan2(-z,down)+Math.acos(clamp((400**2+len*len-385**2)/(800*len),-1,1))
 const b=-Math.acos(clamp((len*len-400**2-385**2)/(800*385),-1,1))
 bones[thigh].rotation.set(a,0,s*.013)
 bones[shin].rotation.set(b,0,0)
 bones[foot].rotation.set(pitch-a-b,-s*(.014+.036*(1-pace)),0)
}
function carry(bones,side,joint,shoulder,palm,dir,pole,grip){
 const {s,fingers}=side
 const aim=basis(dir,V(1,s*.175,-s*.116))
 const handle=V(-26*s,-95,-3).applyQuaternion(aim)
 const wrist=palm.clone().sub(handle)
 const dirToWrist=wrist.clone().sub(shoulder)
 // Clamp the prop to the same annulus used by the two-bone IK.
 palm.copy(shoulder).add(dirToWrist.setLength(clamp(dirToWrist.length(),118,527.95))).add(handle)
 aimArm(bones,side,shoulder,joint,wrist,aim,pole,1)
 bones[fingers].rotation.z=-(.728+.668*grip)*s
 return aim
}
export function trackPose(joints,baton,run,scale,time){
 const {bones,root,chest,sides,head}=joints
 const waist=bones[root],spine=bones[chest]
 const {velocity:v,lane:i,lean=0,reach=0,leanIn=0,switchHand:swap=0}=run
 const cycle=run.stepCycle==null?time*1.91:run.stepCycle
 const p=cycle+.496*(i%2)
 const pace=smooth(v,.5,3.65)
 const launch=run.launch??0
 const stride=cos(TAU*p)
 const land=cos((p-.078)*2*TAU)
 const hip=lerp(855,790-34*land,pace)-107*launch*(1-pace)-17*lean
 waist.position.set(5*stride*pace,hip,0)
 waist.rotation.set(0,0,0)
 const leanTorso=.032+pace*.198+launch*.447+lean*.452+run.waiting*.038
 const twist=-.189*stride*pace*(1-.78*Math.max(reach,leanIn))
 spine.rotation.set(-leanTorso,twist,.039*stride*pace,'YXZ')
 bones[head].rotation.set(.678*leanTorso-.061-.16*launch,-.66*twist,.007)
 if(run.waiting)bones[head].rotation.y=-.68*(1-leanIn)
 const joint=spine.quaternion
 const base=waist.position.clone().add(spine.position)
 const crossing=run.relay&&run.lane>0&&run.baton&&swap>0&&swap<1?sin(PI*swap)**.62:0
 const pinching=run.baton?(run.leftHand?-1:1):0
 // Receiving with the left hand keeps both students clear of each other.
 // The left and right palm then meet in front of the chest; the baton
 // changes hands once, with no second prop hidden inside the first.
 const joining=run.baton&&run.lane>0
 const batonDirection=V(0,1,-.114).normalize()
 for(let j=0;j<2;j++){
  const side=sides[j],{s,arm}=side
  const phase=(p+(j?0:.5)+100)%1
  stepLeg(bones,side,phase,hip,launch,pace,v,scale)
  const shoulder=base.clone().add(bones[arm].position.clone().applyQuaternion(joint))
  const pull=-stride*s
  const stage=smooth(pull,-1,1)*pace
  const front=lerp(.056,.413,stage)+.109*(1-pace)*launch
  const glide=(pinching===s?1:0)
  const weight=Math.max(glide,crossing)
  const dy=lerp(-.504,.063,stage)+pace*.088
  const palm=shoulder.clone().add(V(s*(.043-.069*stage),dy,-front+.244*pace*(1-stage)+.064*lean).divideScalar(scale))
  const dir=V(-s*.119,lerp(-.888,.562,stage)+.41*pace,-.35-.65*pace)
  const left=s<0
  const pole=V(s*.469,-.92,.69)
  let high=left&&joining
  if(lean){
   palm.lerp(shoulder.clone().add(V(s*.137,-.279,.28).divideScalar(scale)),lean)
   dir.lerp(V(0,-.92,.33),lean)
  }
  if(launch>.01){
   const k=launch*(1-pace)
   palm.lerp(shoulder.clone().add(V(s*.041,s===1?-.27:-.419,s===1?-.397:.27).divideScalar(scale)),k)
   dir.lerp(V(-.046,-.481,-.908),k)
  }
  const taking=left?leanIn:reach
  if(taking>0){
   const transfer=V(s*.365,left?1.17:1.027,-.169).divideScalar(scale)
   palm.lerp(transfer,taking)
   dir.lerp(V(s*.227,.046,-1),taking)
   pole.lerp(V(s*.13,-.728,.615),taking)
  }
  if(crossing>0){
   palm.lerp(V(.008*s,left?1.201:1.078,-.438).divideScalar(scale),crossing)
   dir.lerp(V(-s*.77,.05,-.654),crossing)
   pole.lerp(V(s*.92,-.657,.36),crossing)
  }
  const q=carry(bones,side,joint,shoulder,palm,dir,pole,weight)
  if(glide&&baton){
   const handDir=V(0,0,1).applyQuaternion(q)
   if(handDir.y<0)handDir.negate()
   const fit=Math.max(taking,crossing)
   handDir.lerp(batonDirection,fit).normalize()
   const span=lerp(35,65,fit)
   baton.position.copy(palm).addScaledVector(handDir,high?-span:span)
   baton.quaternion.setFromUnitVectors(up,handDir)
   baton.visible=true
  }
 }
}
