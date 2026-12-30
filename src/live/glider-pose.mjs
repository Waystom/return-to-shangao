// All player/prop transforms here are in metres. The points below also
// drive the wrist targets; there is no independent animation on the plane.
import {deck,launchSite,sample,safePoint,receiverAt,catchPoint,terrain,blend,limit,smooth,radians} from '../../shared/glider.mjs'
import {stature} from './student-look.mjs'
const {sin,cos,PI,hypot,atan2,min,max}=Math
export function fromHand(lead,o){
 const a=lead.yaw
 return {
  x:lead.x+sin(a)*o.forward+cos(a)*o.side,
  y:lead.y+cos(a)*o.forward-sin(a)*o.side,
  z:lead.z+o.h,yaw:a-PI/2,pitch:o.pitch,roll:o.roll
 }
}
function windUp(p,t,time,h,pull){
 const waist=h/1.7
 const lift=smooth(t,-.736,-.26)
 const flick=smooth(t,-.321,0)
 const throwPast=smooth(t,.038,.398)
 const draw=lift*(1-flick)
 const bend=draw*(.677+.323*p.power/100)
 return {pitch:p.tilt*radians+.12*draw+.0027*sin(3.13*time),
  roll:.084*draw+.012*sin(2.331*time)*(1-flick),
  h:blend(1.412*waist+sin(time*2.1)*.006+.024*pull,1.534,flick)+.182*bend-.31*throwPast,
  forward:blend(.417-.046*pull,.537,flick)-.386*bend-.091*throwPast,
  side:.182+.153*bend+.062*(1-flick)-.212*throwPast,
  raise:1-smooth(t,.133,.56),draw:bend,flick,throwPast}
}
function posture(f,commands,press,accepted,t){
 const k=f?.grabAt??30,a=t-k
 const at=receiverAt(f,commands,t)
 const prior=receiverAt(f,commands,t-.09)
 const pace=hypot(at.x-prior.x,at.y-prior.y)/.09
 const success=f&&(accepted!=null?accepted==='caught':catchPoint(f,commands,press)==='caught')
 const lift=press==null?0:smooth(t,press-.016,press+.17)*
  (1-smooth(t,press+.75,press+1.137))
 const want=success?smooth(a,-.184,0):0
 const grab=max(lift,want)
 const recoil=success?smooth(a,.015,.397):0
 const y0=at.y
 if(success)at.y=blend(y0,f.goal.y,want)
 // Turn the body with a sidestep, then square up before the catch.
 const sideAtSpeed=atan2(at.y-prior.y,.273)
 const yaw=-PI/2+sideAtSpeed*(1-grab)*(1-smooth(a,-.681,-.25))
 const hand={forward:.437-.129*recoil,h:1.416-at.z-.22*recoil,side:0,raise:grab,draw:0,flick:0,catch:true}
 const v=blend(1,0,grab)
 const pos={...safePoint(at),yaw,action:pace>4?'run':pace>.151?'walk':'idle',pitch:.14*v,wing:hand}
 return {success:!!success,pos,after:recoil}
}
export function flightView(game,aim,f,t,time,leadLook,charge=0){
 const lead=launchSite()
 const p=f?.p||aim
 lead.yaw+=p.angle*radians
 const held=windUp(p,t,time,stature(leadLook),charge)
 lead.wing=held
 const partner=game.group.length>1
 const take=partner?posture(game.pair?f:null,game.controls||[],game.press,game.caught,t):null
 const flying=f&&t>=0
 let plane=flying?sample(f,t):fromHand(lead,held)
 const {pos:receiver,success=false,after=0}=take||{}
 if(flying&&success&&t>=f.grabAt){
  const ready=fromHand(receiver,receiver.wing)
  const a=smooth(t-f.grabAt,0,.304)
  plane={...ready,pitch:blend(plane.pitch,-.113,a),roll:plane.roll*(1-a),
   yaw:blend(plane.yaw,.064,a)}
 }else if(flying){
  const rest=smooth(t,f.t-.021,f.t+.266)
  plane.x+=.178*rest
  plane.z=blend(plane.z,terrain(plane.x,plane.y)+.034,rest)
  plane.pitch=blend(plane.pitch+.052,.024,rest)
  plane.roll=blend(plane.roll,-.075,rest)
  const dx=plane.x-lead.x,dy=plane.y-lead.y
  lead.pitch=atan2(plane.z-deck-1.58,max(1,hypot(dx,dy)))
 }
 if(receiver){
  const dx=plane.x-receiver.x,dy=plane.y-receiver.y
  receiver.pitch=limit(atan2(plane.z-1.51,max(.5,hypot(dx,dy))),-.38,.63)
 }
 return {lead,receiver,plane,success,after}
}
