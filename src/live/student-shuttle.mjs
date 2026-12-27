import {T} from '../vendor/district117.mjs'
import {basis,aimArm} from './student-arms.mjs'
import {V,clamp,smooth,builder,sin,cos,TAU} from './student-mesh.mjs'
import {contact,strokeHeight} from '../../shared/shuttle.mjs'

// Centre of the string bed relative to the grip in millimetres.
export const bed=487
export function badmintonRacket(){
 const {loft,sweep,finish}=builder()
 const navy=0x102439,accent=0xbaff42,rubber=0x4974cc,white=0xf4f7e7
 loft(navy,[[-81,15,15],[-77,17,17],[-63,13,13],[78,13,13],[120,4,4],[355,4.7,4.7],[369,8,8]],12)
 loft(accent,[[69,14,14],[76,14,14],[84,11,11]],12)
 loft(white,[[105,8,8],[110,7,7],[119,5,5],[265,4.7,4.7]],10)
 sweep(rubber,Array.from({length:122},(_,i)=>[13*sin(-i*.52),-61+i,13*cos(-i*.52),1.68]),5)
 function rim(a,b,c,r,x=105,y=132){
  sweep(c,Array.from({length:Math.ceil(52*(b-a))+1},(_,i)=>{
   const k=TAU*(a+(b-a)*i/Math.ceil(52*(b-a)))
   return [x*sin(k),bed+y*cos(k),0,r,r*1.28]
  }),7)
 }
 rim(0,1,navy,6.7);rim(-.22,.22,accent,7.4);rim(.3,.407,rubber,7.9);rim(.593,.7,rubber,7.9)
 for(let i=-7;i<=7;i++){
  const q=i/7.8,b=Math.sqrt(1-q*q)
  sweep(white,[[-104*b,bed+132*q,0,1.14],[104*b,bed+132*q,0,1.14]],4)
  sweep(white,[[105*q,bed-131*b,0,1.14],[105*q,bed+131*b,0,1.14]],4)
 }
 return finish()
}

const mix=(a,b,t)=>a.lerp(b,t)
// Keep the sweet spot on the same flight even when the two players differ
// by 24 cm. A wrist leads the frame through the preparation and follow-through.
export function playStroke(joints,swing,scale,prop){
 const {bones,root,chest,head,sides}=joints,{t,reach,slide,stride=0,phase=t*12}=swing
 const hips=bones[root],spine=bones[chest],face=bones[head]
 const side=sides[1],guide=sides[0]
 const up=smooth(t,-.46,-.196)*(1-smooth(t,-.196,0))
 const strike=smooth(t,-.196,0)*(1-smooth(t,.006,.171))
 const cross=smooth(t,0,.215)*(1-smooth(t,.216,.554))
 const reset=smooth(t,.232,.574)
 const running=Math.min(1,Math.hypot(slide,stride))
 const lean=.088+running*.04-.11*up-.058*strike+.14*cross
 const wind=.46*up-.085*strike-.49*cross
 const knee=36+22*reach+46*up-49*strike+43*cross+21*running*sin(phase)**2
 const toe=.23*strike
 const ankle=80*cos(toe)+146*sin(toe)
 const height=ankle+776-knee
 hips.position.set(17*up-18*cross+22*slide,height,.58*knee-21*strike)
 hips.rotation.y=wind*.36
 spine.rotation.set(-lean,wind*.66,-.092*slide+.035*up+.084*cross,'YXZ')
 face.rotation.set(lean+.15+.24*reach-.19*cross,-wind*.76,-.035*up)
 for(const k of sides){
  const {s,thigh,shin,foot}=k
  const lift=Math.max(0,cos(phase)*s)*running
  const z=hips.position.z+s*(-68-27*up+32*cross+195*sin(phase)*stride)
  const delta=height-ankle-126*lift,length=clamp(Math.hypot(z,delta),130,784.9)
  const a=Math.atan2(z,delta)+Math.acos(clamp((400**2+length**2-385**2)/(800*length),-1,1))
  const b=-Math.acos(clamp((length**2-400**2-385**2)/(800*385),-1,1))
  const hip=bones[thigh].rotation
  hip.x=a
  hip.z=s*(.117+.031*reach+(.081+.15*sin(phase))*Math.abs(slide))-.073*slide
  bones[shin].rotation.x=b
  bones[foot].rotation.x=-a-b-toe-lift*.31
  bones[foot].rotation.z=-hip.z
 }
 const joint=hips.quaternion.clone().multiply(spine.quaternion)
 const base=hips.position.clone().add(spine.position.clone().applyQuaternion(hips.quaternion))
 const shoulder=base.add(bones[side.arm].position.clone().applyQuaternion(joint))
 const mm=.001/scale
 const direction=V(.24,.82,-.53)
 const grip=shoulder.clone().add(V(94+32*running,-176-.052*slide,-321+49*running))
 const loop=smooth(t,-.464,-.195),drive=smooth(t,-.195,0),follow=smooth(t,0,.237)
 const arc=sin(Math.PI*drive)*124
 const target=V(contact.right,strokeHeight,-contact.front).multiplyScalar(1/scale)
 const shaft=target.clone().sub(shoulder)
 shaft.z*=.59
 shaft.normalize()
 const at=target.addScaledVector(shaft,-bed*mm)
 const ready=grip.clone(),hold=direction.clone()
 mix(grip,shoulder.clone().add(V(306,201,-95)),loop)
 mix(direction,V(.42,.72,.54),loop)
 mix(grip,at,drive);mix(direction,shaft,drive);grip.y+=arc*.39;direction.y+=arc*.0018
 mix(grip,shoulder.clone().add(V(-211,-124,-360)),follow)
 mix(direction,V(-.927,-.12,-.38),follow)
 direction.y+=sin(Math.PI*follow)*.252
 mix(grip,ready,reset);mix(direction,hold,reset)
 direction.normalize()
 const x=direction.clone().cross(V(.185-.19*drive,0,1)).normalize(),z=x.clone().cross(direction)
 const normal=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,direction,z))
 const tangent=direction.clone().multiplyScalar(.616).addScaledVector(z,-.79).normalize()
 const wrist=grip.clone().addScaledVector(tangent,-68).addScaledVector(x,18)
 const span=wrist.clone().sub(shoulder)
 if(span.length()>527){
  const offset=span.clone().setLength(527).sub(span)
  wrist.add(offset);grip.add(offset)
 }
 prop.position.copy(grip);prop.scale.setScalar(mm);prop.quaternion.copy(normal)
 aimArm(bones,side,shoulder,joint,wrist,basis(tangent,x.clone()),V(.804,-1,.34),1,V(1,1.4,-1))
 bones[side.fingers].rotation.z=-.88
 const k=clamp(1-.45*running)
 bones[guide.arm].rotation.set(.495+.66*up-.305*cross,0,-.356-.25*strike-.209*up,'ZXY')
 bones[guide.fore].rotation.set(.525*k,.143,0)
 bones[guide.hand].rotation.set(.103,0,.076)
}
