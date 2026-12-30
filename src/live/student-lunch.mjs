import {V,PI,sin,cos,clamp,smooth} from './student-mesh.mjs'
import {aimArm,basis} from './student-arms.mjs'
import {recipe} from '../../shared/lunch.mjs'
import {wells} from '../grounds/lunchware.mjs'
import {T} from '../vendor/district117.mjs'

// The animated props are specified in metres in the diner's local space.
// A single tool position drives both the mesh and the wrist IK target.
// The fingers close 180 mm behind the fine ends of the chopsticks.
const stickReach=.18
const xAxis=V(1,0,0)
const rise=t=>smooth(t,.216,.573)*(1-smooth(t,.677,.968))
const enter=t=>smooth(t,.006,.217)*(1-smooth(t,.73,.993))
function mealPose(meal,h,z,mouth,waver){
 if(meal.dish<0)return null
 const t=clamp(meal.eating||0)
 const menu=recipe(meal.dish),[id,side,cup]=menu
 const sip=t>0&&meal.slot===2
 const pick=t>0&&!sip
 // Before and after eating, bridge two ridges on the right side of the tray.
 const restTip=V(-.132,h+.050,z-.014)
 const restDir=V(-1,.001,-.011).normalize()
 let grip,tip=restTip.clone(),dir=restDir.clone()
 const dip=enter(t),up=rise(t)
 const lastBite=(meal.bites&3)===3
 const putDown=lastBite&&pick?smooth(t,.733,.993):0
 const stillFood=(!lastBite||pick)
 const ready=stillFood?(sip?1-dip:1-putDown):0
 const high=V(-.038,h+.12+.011*waver,z-.095)
 const idle=V(-.788,-.321,-.483).normalize()
 tip.lerp(high,ready)
 dir.lerp(idle,ready).normalize()
 let bite,drink
 if(pick){
  const n=meal.slot===1?2:id===5||id===0||id>=6?0:1
  const [x,y]=wells[n]
  const to=V(x+(n===1?.012:n===0?.035:-.012),h+(n===0?.072:.049),z-y)
  const p=V(n===2?-.38:-.74,-.571,-.68).normalize()
  const atMouth=V(-.813,.218,.54).normalize()
  // Go down first, lift the bite clear of the raised tray and then draw it
  // back. A curved path keeps the sticks from crossing the cup or a face.
  tip.lerp(to,dip).lerp(mouth,up)
  tip.y+=.068*sin(PI*up)
  tip.x+=.025*sin(PI*up)
  dir.lerp(p,dip).lerp(atMouth,up).normalize()
  if(t>.185&&t<.634)bite={slot:meal.slot,choice:menu[meal.slot],size:smooth(t,.179,.259)*(1-smooth(t,.559,.638))}
 }
 const phase=smooth(t,.046,.253)*(1-smooth(t,.777,.982))
 if(sip){
  // Match each vessel to its actual contact surface. The rim of the bowl,
  // either straw bend or the neck of the bottle follows the mouth.
  const edge=cup===0?V(0,.042,.047):cup===3?V(0,.169,0):V(.017,.189,.004)
  const angle=(cup===0?.284:cup===3?1.263:.263)*smooth(t,.359,.62)*(1-smooth(t,.691,.894))
  const [x,y]=wells[3]
  const q=new T.Quaternion().setFromAxisAngle(xAxis,angle)
  const position=V(x,h,z-y).lerp(mouth.clone().sub(edge.applyQuaternion(q)),up)
  position.x+=.047*sin(up*PI)
  const at=V(cup===0?.043:.034,cup===0?.022:.066,.008).applyQuaternion(q).add(position)
  grip=stillFood?high.clone().addScaledVector(idle,-stickReach):V(.231,h+.035,z+.149)
  grip.lerp(at,phase)
  grip.y+=.031*sin(phase*PI)
  drink={position,q}
 }else{
  grip=tip.clone().addScaledVector(dir,-stickReach)
  if(!stillFood||putDown>0)grip.lerp(V(.231,h+.035,z+.149),stillFood?putDown:1)
 }
 return {grip,tip,dir,drink,bite,up,ready,phase}
}

export function carryLunch(joints,meal,scale,t,phase,drive,crouch,sit){
 const {bones,root,chest,head,sides}=joints
 const hips=bones[root],spine=bones[chest],face=bones[head]
 const seated=!!meal.seat
 const sway=seated?0:.007*sin(phase)*drive
 const z=seated?-.441:-.386-.013*drive
 const h=seated?.788+(meal.seat.startsWith('meal:2-')?.02:0):(1063-303*crouch-17*drive+3*cos(t*2.1)+8*sin(2*phase)*drive)*scale
 const tick=seated?clamp(meal.eating||0):0
 const offset=seated?1.451*Number(meal.seat.slice(-1)):0
 const breathe=sin(t*1.83+offset)
 if(seated){
  const dip=enter(tick),reach=rise(tick)
  const lookAway=smooth(cos(t*.75+offset),.29,.99)*(1-dip)
  spine.rotation.x-=.037+.016*breathe+.078*dip
  spine.rotation.z+=.014*sin(t*1.31+offset)
  face.rotation.x+=.02*breathe-.076+.224*lookAway-.073*dip+(meal.slot===2?.171:.112)*reach
  face.rotation.y+=.061*sin(t*.821+offset)*(1-dip)+.074*dip
  face.rotation.z+=.037*sin(t*.911+offset)
 }
 const joint=hips.quaternion.clone().multiply(spine.quaternion)
 const base=hips.position.clone().add(spine.position.clone().applyQuaternion(hips.quaternion))
 let service=null
 if(seated){
  const lip=V(0,-6,-107).applyQuaternion(face.quaternion).add(face.position)
  const mouth=lip.applyQuaternion(joint).add(base).multiplyScalar(scale)
  service=mealPose(meal,h,z,mouth,breathe)
 }
 for(const side of sides){
  const {s,arm,fingers}=side
  const shoulder=base.clone().add(bones[arm].position.clone().applyQuaternion(joint))
  let finger=V(-s*.56,.068,-.84).normalize()
  const palm=V(sway+.19*s,h-.026,z+.016)
  const lateral=V(.114,-s,-.082*s)
  let curl=s*-.153
  if(seated){
   const reach=service?.up||0
   const moving=s>0&&service
   const left=s<0
   finger=V(-.31*s,-.029,-.917).normalize()
   palm.set(s*(.237+.005*breathe),h+.032,z+.144+.011*sin(t*.827+offset))
   lateral.set(.24,s,-.042)
   curl=-s*.156
   if(moving){
    palm.copy(service.grip)
    if(service.drink){
     finger.lerp(V(-.364,.041,-.919),service.phase).lerp(V(-.73,.427,-.527),reach).normalize()
     lateral.set(.782,.732,-.491).lerp(V(.017,-1,-.19),service.phase)
     curl-=.963*service.phase
    }else{
     finger.lerp(V(-.628,-.322,-.691),service.ready).lerp(V(-.818,.273,.423),reach).normalize()
     lateral.set(.782,.732,-.491)
     curl-=1.055*service.ready
    }
   }else if(left){
    palm.x+=.027; palm.z-=.015; palm.y+=.013
   }
  }
  const limit=V(s*.734,-1,.29)
  const orientation=basis(finger,lateral)
  const pinch=s>0&&service?service.ready:0
  const wrist=palm.multiplyScalar(1/scale).addScaledVector(finger,-65)
  if(pinch)wrist.addScaledVector(V(21,30,26).applyQuaternion(orientation),pinch)
  aimArm(bones,side,shoulder,joint,wrist,orientation,limit,1)
  bones[fingers].rotation.z=curl
 }
 return {x:sway,y:h,z,service}
}
