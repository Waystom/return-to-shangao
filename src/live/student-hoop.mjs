import {T} from '../vendor/district117.mjs'
import {V,clamp,smooth,sin,cos} from './student-mesh.mjs'

// Chest / set / release, in metres relative to the player. A long hold changes
// the weight on the knees, not the ball height. The network clock can rewind
// power at the top of a charge without restarting this pose.
function cycle({phase,t=0,power=0}={}){
 const release=phase==='release'
 const charge=phase==='charge'?smooth(t,0,.32):+(release||phase==='lift')
 const lift=phase==='lift'?smooth(t,0,.14):+release
 return {charge,lift,power:clamp(power),t:release?Math.max(0,t):0}
}
export function palmBall(hoop){
 const {charge:u,lift:v}=cycle(hoop||{})
 return {x:.026+.058*u+.011*v,y:1.198+.46*u+.352*v,
  z:-.355+.033*u+.002*v-.075*sin(Math.PI*u)}
}
const lerp=(a,b,k)=>a+(b-a)*k
function basis(d,x){
 const y=d.clone().normalize().negate()
 const z=x.clone().cross(y).normalize()
 return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(y.clone().cross(z),y,z))
}
function armFrame(dir){
 return basis(dir,V(1,0,0))
}
const unit=x=>x.clone().normalize()
function orient(bone,parent,q,k){
 bone.quaternion.slerp(parent.clone().invert().multiply(q),k)
}
// Analytic two-link arm solve. The pole vector keeps the shooting elbow
// underneath the ball and allows the guide hand to move away independently.
function reach(bones,side,base,joint,ball,charge,lift,t,k,scale){
 const {arm,hand,fore,s,fingers}=side
 const shoulder=base.clone().add(bones[arm].position.clone().applyQuaternion(joint))
 const guide=s<0
 const roll=charge*(guide?.12:1)
 const normal=V(s*(1-.835*roll),-.235-.56*roll,.333+.363*roll).normalize()
 const tangent=V(0,.87,-.45).lerp(V(-.099,.59,.807),roll)
 tangent.addScaledVector(normal,-tangent.dot(normal)).normalize()
 // Wrist lies 65mm behind the palm. Target the surface of a radius 120mm
 // basketball, allowing for the thickness of the individual student's palm.
 const wrist=ball.clone().addScaledVector(normal,.12/scale+23).addScaledVector(tangent,-65)
 const follow=smooth(t,0,guide?.26:.164)
 let grip=basis(tangent,normal.clone().multiplyScalar(s))
 const axis=V(1,0,0)
 if(guide){
  const off=smooth(lift,.16,.96)
  wrist.lerp(shoulder.clone().add(V(91,288,-350)),off*.84)
  wrist.lerp(shoulder.clone().add(V(131,79,-379)),follow)
  grip.premultiply(new T.Quaternion().setFromAxisAngle(axis,-(.29*off+.73*follow)))
 }else{
  // Lead with the elbow, then turn the wrist as the ball leaves the palm.
  wrist.lerp(shoulder.clone().add(V(-62,414,-311)),follow)
  grip.premultiply(new T.Quaternion().setFromAxisAngle(axis,-2.68*smooth(t,.018,.19)))
 }
 const dir=wrist.sub(shoulder)
 const d=clamp(dir.length(),118,527.95),u=unit(dir)
 const pole=V(s*lerp(.855,guide?.947:.277,charge),-1,lerp(-.27,-.93,charge))
 pole.addScaledVector(u,-pole.dot(u)).normalize()
 const a=(d*d+275*275-253*253)/(2*d)
 const elbow=u.clone().multiplyScalar(a).addScaledVector(pole,Math.sqrt(Math.max(0,275*275-a*a)))
 const up=armFrame(elbow),down=armFrame(u.multiplyScalar(d).sub(elbow))
 orient(bones[arm],joint,up,k)
 orient(bones[fore],up,down,k)
 orient(bones[hand],down,grip,k)
 bones[fingers].rotation.z=lerp(bones[fingers].rotation.z,s*(-.145-.12*follow),k)
}
export function shoot(joints,hoop,scale){
 const {t,charge,lift,power}=cycle(hoop)
 const k=1-smooth(t,.305,.85)
 if(!k)return
 const {bones,root,chest,head,sides}=joints
 const hips=bones[root],spine=bones[chest],face=bones[head]
 const ball=palmBall(hoop),target=V(ball.x,ball.y,ball.z).multiplyScalar(1/scale)
 const shorter=clamp((.001055-scale)/.000126)
 const rise=lift*(1-smooth(t,.039,.233))
 const toes=rise*(.321+.237*shorter)
 const ankleHeight=80*cos(toes)+170*sin(toes)
 const step=80*sin(toes)+170*(1-cos(toes))
 const bend=35*(1-charge)+(69+32*power)*charge*(1-lift)+47*sin(Math.PI*charge)
 const land=46*smooth(t,.096,.243)*(1-smooth(t,.252,.575))
 const h=ankleHeight+778-bend-land
 const hop=rise*(Math.max(0,shorter-.52)*159)
 hips.position.lerp(V(0,h+hop,-step+bend*.48),k)
 hips.rotation.y*=1-k
 const lean=.077+.073*charge-.146*rise
 spine.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(-lean,.036*charge,-.042*rise)),k)
 face.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(lean+.27+.105*charge,-.024,0)),k)
 const joint=hips.quaternion.clone().multiply(spine.quaternion)
 const base=hips.position.clone().add(spine.position.clone().applyQuaternion(hips.quaternion))
 for(const side of sides){
  const {s,thigh,shin,foot,arm}=side
  const z=bend*.48+32*s,drop=h-ankleHeight
  const d=Math.hypot(z,drop)
  const a=Math.atan2(z,drop)+Math.acos(clamp((400**2+d*d-385**2)/(800*d),-1,1))
  const b=-Math.acos(clamp((d*d-400**2-385**2)/(800*385),-1,1))
  bones[thigh].rotation.set(lerp(bones[thigh].rotation.x,a,k),0,lerp(bones[thigh].rotation.z,.07*s,k))
  bones[shin].rotation.x=lerp(bones[shin].rotation.x,b,k)
  bones[foot].rotation.x=lerp(bones[foot].rotation.x,-a-b-toes,k)
  bones[arm].position.y+=k*(lift*12+rise*11)
  reach(bones,side,base,joint,target,charge,lift,t,k,scale)
 }
}
