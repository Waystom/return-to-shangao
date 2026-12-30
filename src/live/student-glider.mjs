import {basis,aimArm} from './student-arms.mjs'
import {V} from './student-mesh.mjs'

// The right hand pinches the centre crease. Both palms cup the sides of
// an arriving plane. No scaling of either upper arm or forearm.
export function paperPose(j,m,scale,pitch){
 const {bones,root,head,chest,sides}=j
 const back=bones[chest],waist=bones[root],face=bones[head]
 const k=m.raise
 if(k<.0001)return
 const both=!!m.catch
 const thrust=m.flick*(1-(m.throwPast||0))
 const lean=both?.109:.077*thrust-.057*m.draw
 back.rotation.x+=(-lean-back.rotation.x)*k
 back.rotation.y+=(-.443*m.draw+.161*thrust-back.rotation.y)*k
 back.rotation.z+=(.026*m.draw-back.rotation.z)*k
 face.rotation.x+=(.93*pitch+.024+lean-face.rotation.x)*k
 face.rotation.y+=(-back.rotation.y-face.rotation.y)*k
 const body=waist.quaternion.clone().multiply(back.quaternion)
 const base=waist.position.clone().add(back.position.clone().applyQuaternion(waist.quaternion))
 for(const side of sides){
  const {s,arm,fore,fingers,hand}=side
  if(!both&&s<0){
   const out=.299+.572*m.draw+.602*thrust
   bones[arm].rotation.x+=(.218+.607*m.draw-.436*thrust-bones[arm].rotation.x)*k
   bones[arm].rotation.z+=(-out-bones[arm].rotation.z)*k
   bones[fore].rotation.x+=(.35+.155*m.draw-bones[fore].rotation.x)*k
   bones[hand].rotation.y+=(.4-bones[hand].rotation.y)*k
   continue
  }
  const shoulder=base.clone().add(bones[arm].position.clone().applyQuaternion(body))
  const wrist=V(m.side+(both?.099:.034)*s,m.h-(both?.074:.082),-m.forward+(both?.078:.07)).divideScalar(scale)
  const dir=both?V(-s*.788,.442,-.711):V(-s*.273,.611,-.762)
  const grip=basis(dir,V(1,s*.257,s*.376))
  aimArm(bones,side,shoulder,body,wrist,grip,V(s*.734,-1,.789),k)
  bones[fingers].rotation.z+=(-s*(both?.622:.84)-bones[fingers].rotation.z)*k
 }
}
