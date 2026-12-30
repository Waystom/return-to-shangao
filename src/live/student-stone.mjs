import {V,sin,smooth} from './student-mesh.mjs'
import {basis,aimArm} from './student-arms.mjs'

// The playing surface is 772 mm above the feet. The east and west stools
// share a single local-space solution. Keep elbows tucked inside the rim
// until the forearm has cleared the tabletop; don't elongate the arms.
export function stonePose(joints,state,scale,t){
 const {bones,root,chest,sides,head}=joints
 const waist=bones[root],back=bones[chest]
 const pulse=sin(t*1.7+state.i*2)
 const k=state.cast
 back.rotation.x=-.167-.153*k+.02*pulse
 back.rotation.y=.066*k
 bones[head].rotation.x=-.256+.129*k+.024*pulse
 bones[head].rotation.y=state.focus+.019*pulse
 const joint=waist.quaternion.clone().multiply(back.quaternion)
 const base=waist.position.clone().add(back.position.clone().applyQuaternion(waist.quaternion))
 for(const side of sides){
  const {s,arm,fingers}=side
  const put=s===1?k:0
  const shoulder=base.clone().add(bones[arm].position.clone().applyQuaternion(joint))
  const watch=state.i%2
  const h=watch||s<0?.65:.779+(scale-.001)*34
  const w=watch||s<0?.117:state.i===0?.185:.136
  const z=watch||s<0?.272:state.i===0?.431:.454
  const wrist=V(s*(w+(.214-w)*put),h+(.915-h)*put+.022*sin(Math.PI*put),-(z+(.515-z)*put)).divideScalar(scale)
  const grip=basis(V(-s*(.224-.175*put),-.021-.101*put,-1),V(.121+.311*put,s,-.049*s))
  aimArm(bones,side,shoulder,joint,wrist,grip,V(s*.524,-1,.54),1)
  bones[fingers].rotation.z=-s*(.1+.097*put)
 }
}
export const casting=age=>smooth(age,0,176)*(1-smooth(age,209,736))
